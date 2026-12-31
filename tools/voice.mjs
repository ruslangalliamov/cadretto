// Creates the voiceover and word timing from scenes.json.
// Usage: node tools/voice.mjs <project-name>
// Paid request. It reuses the saved audio when the words, the voice, and the language have not changed.
// Pauses, {pause 1.5} in a scene's text, and scenes without words cost nothing: the saved audio stays as it was
// recorded, and timing.json says where the mix lets it wait.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { env, fail, isVoiceless, projectDir, readJson, run, sceneWords, silencePlan, syncStage, voicePlan, voiceState, writeJson } from "./lib.mjs";

const dir = projectDir(process.argv[2]);
if (isVoiceless(dir)) {
  fail(`This video has no voice: direction.json says "voiceless": true. Its timing comes from the scene lengths. Run: node tools/timing.mjs ${process.argv[2]}`);
}
const { scenes } = readJson(join(dir, "scenes.json"));
const plan = voicePlan(dir);
const { text } = plan;
if (!text) fail('No scene in scenes.json has words. A video without a voice says "voiceless": true in direction.json.');
const stray = text.match(/\{[^{}]*\}?|\}/);
if (stray) fail(`The voice would read "${stray[0]}" aloud. A mark is {key} or {key|spoken words}, and a pause is {pause 1.5}.`);
const pauses = silencePlan(scenes);

const audioPath = join(dir, "audio", "voice.mp3");
const rawPath = join(dir, "audio", "voice.alignment.json");
const saved = voiceState(dir, plan);
let raw;

if (saved.ok) {
  raw = saved.raw;
  // A voice saved before audio hashes were kept: note which audio its word timing belongs to.
  if (saved.legacy) {
    raw = { ...raw, audio: saved.audio };
    writeJson(rawPath, raw);
  }
  console.log("Words, voice, and language are unchanged. Reusing the saved audio, no credits spent.");
} else {
  if (!saved.missing) console.log(`Making the voice again. ${saved.reason}.`);
  const key = env("ELEVENLABS_API_KEY");
  const quota = await fetch("https://api.elevenlabs.io/v1/user/subscription", {
    headers: { "xi-api-key": key },
  }).then((response) => response.json());
  const left = quota.character_limit - quota.character_count;
  if (left < text.length) fail(`Not enough ElevenLabs credits: ${left} left, ${text.length} needed.`);

  const url = `https://api.elevenlabs.io/v1/text-to-speech/${plan.id}/with-timestamps?output_format=mp3_44100_128`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify({ text, model_id: plan.model, language_code: plan.language, voice_settings: plan.settings }),
  });
  if (!response.ok) fail(`ElevenLabs returned ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const body = await response.json();
  const audio = Buffer.from(body.audio_base64, "base64");
  raw = { fingerprint: plan.fingerprint, audio: createHash("sha256").update(audio).digest("hex"), alignment: body.alignment };
  // The audio and its word timing are one pair. Both are written under temporary names, and the word timing
  // goes in place first. If saving stops halfway, the pair doesn't match, and the next run makes the voice again.
  writeFileSync(`${audioPath}.tmp`, audio);
  writeFileSync(`${rawPath}.tmp`, `${JSON.stringify(raw, null, 2)}\n`);
  renameSync(`${rawPath}.tmp`, rawPath);
  renameSync(`${audioPath}.tmp`, audioPath);
  console.log(`Generated ${text.length} characters. About ${left - text.length} credits left.`);
}

// The voice starts a moment after the picture, and the closing line stays a moment after it ends.
const LEAD = 0.35;
const TAIL = 1.2;

// Characters to words.
const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = raw.alignment;
const said = []; // each word by the clock of the recording; last: when its last letter starts
let current = null;
characters.forEach((character, index) => {
  if (/\s/.test(character)) {
    if (current) said.push(current);
    current = null;
    return;
  }
  current ??= { text: "", start: starts[index], end: ends[index], last: starts[index] };
  current.text += character;
  current.end = ends[index];
  current.last = starts[index];
});
if (current) said.push(current);

const expected = text.split(/\s+/).filter(Boolean).length;
if (said.length !== expected) fail(`Word timing mismatch: ${said.length} words timed, ${expected} expected.`);

const SAMPLES = 44100;
const decoded = spawnSync("ffmpeg", ["-v", "error", "-i", audioPath, "-f", "s16le", "-ac", "1", "-ar", String(SAMPLES), "-"], { maxBuffer: 1 << 29 });
if (decoded.status !== 0) fail("ffmpeg could not read audio/voice.mp3.");
const samples = new Int16Array(decoded.stdout.buffer.slice(decoded.stdout.byteOffset, decoded.stdout.byteOffset + decoded.stdout.length - (decoded.stdout.length % 2)));

// The service sometimes times a word across the silence next to it: a word that opens a phrase starts with the
// pause before it, and a word that closes one is timed after it was said. Such a word stands on silence, so it is
// moved to its sound. Only the times change, the recording stays as it is.
const STEP = 0.01;
const levels = [];
for (let from = 0; from + STEP * SAMPLES <= samples.length; from += STEP * SAMPLES) {
  let energy = 0;
  for (let k = from; k < from + STEP * SAMPLES; k++) energy += samples[k] ** 2;
  levels.push(10 * Math.log10(Math.max(1, energy / (STEP * SAMPLES)) / 32768 ** 2));
}
// Silence is 30 dB under the loud parts of this voice.
const hush = [...levels].sort((a, b) => a - b)[Math.floor(levels.length * 0.9)] - 30;
const silent = levels.map((level) => level < hush);
const closes = (word) => !word || /[.,!?:;…—–]["'”’»)\]]*$/.test(word.text);
let moved = 0;
said.forEach((word, index) => {
  const at = Math.round(word.start / STEP);
  let first = at;
  while (first < at + 5 && !silent[first]) first++;
  if (!silent[first]) return;
  let last = first;
  while (silent[first - 1]) first--;
  while (silent[last]) last++;
  const [from, to] = [first * STEP, last * STEP]; // the silence the word stands on
  // The closed lips inside a word like "spin" are shorter than this.
  if (to - from < 0.15 || to - word.start < 0.12) return;
  const previous = said[index - 1];
  // The word was said on the side of the silence with more sound left for it. The end of a phrase on that side
  // counts for as much as 0.15 s of sound: that is where a voice pauses.
  const before = previous ? Math.max(0, from - previous.end) + (closes(word) ? 0.15 : 0) : 0;
  const after = Math.max(0, word.end - to) + (closes(previous) ? 0.15 : 0);
  if (after >= before) {
    word.start = Math.min(to, word.end - 0.04);
    word.last = Math.max(word.last, word.start);
  } else {
    let start = Math.max(previous.start + 0.04, Math.min(previous.end, from - 0.12));
    while (start < from - 0.12 && silent[Math.round(start / STEP)]) start += STEP;
    word.start = start;
    word.end = Math.max(from, word.start + 0.04);
    word.last = word.start;
    previous.end = Math.min(previous.end, word.start);
  }
  moved++;
});

const probe = run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", audioPath]);
const recorded = Number(probe.stdout.trim());

// The quietest moment of the recording between two times: a silence put there doesn't cut a word.
function quietest(from, to) {
  const window = Math.round(0.02 * SAMPLES);
  let best = Infinity;
  let at = (from + to) / 2;
  for (let i = Math.round(from * SAMPLES); i + window < Math.min(samples.length, to * SAMPLES); i += 88) {
    let energy = 0;
    for (let k = 0; k < window; k++) energy += samples[i + k] ** 2;
    if (energy < best) {
      best = energy;
      at = (i + window / 2) / SAMPLES;
    }
  }
  return Number(at.toFixed(4));
}

// The silences, from the first to the last. A pause says how long the voice is silent between two words: where the
// recording already rests that long, nothing is added. A scene without words comes after that rest and adds its
// whole length. silence: where the recording waits, by its own clock, and for how long. shift: how much later than
// in the recording the voice is by now. opens: when a scene that starts in a silence starts.
const total = (items) => items.reduce((sum, item) => sum + item.seconds, 0);
const firstWord = new Map();
scenes.reduce((count, scene) => {
  firstWord.set(scene.id, count);
  return count + sceneWords(scene);
}, 0);
const words = [];
const silence = [];
const opens = new Map();
let shift = LEAD;
let end = null;
const sayUntil = (index) => {
  for (const { text: word, start, end: stop } of said.slice(words.length, index)) words.push({ text: word, start: start + shift, end: stop + shift });
};
for (const word of new Set(pauses.map((item) => item.word))) {
  sayUntil(word);
  const items = pauses.filter((item) => item.word === word);
  const cut = items.findIndex((item) => item.wordless);
  const before = cut < 0 ? items : items.slice(0, cut);
  const after = cut < 0 ? [] : items.slice(cut);
  const closing = word === said.length;
  // The silence runs from the end of the word before it, or from the first frame. rest: how long it lasts as
  // recorded, up to the next word, or up to the end of the video.
  const from = word ? words[word - 1].end : 0;
  const rest = (closing ? recorded + (cut < 0 ? TAIL : 0) : said[word].start) + shift - from;
  const held = word ? Math.max(total(before), rest) : total(before);
  // A pause that opens a scene belongs to it: the scene starts with the pause, and its first word comes after.
  before.forEach((item, index) => {
    if (firstWord.get(item.scene) === word && !opens.has(item.scene)) opens.set(item.scene, from + held - total(before.slice(index)));
  });
  let time = from + held;
  for (const item of after) {
    if (!opens.has(item.scene)) opens.set(item.scene, time);
    time += item.seconds;
  }
  if (closing) {
    end = time;
    break;
  }
  const added = time - from - rest;
  if (added > 0) {
    silence.push({ at: word ? quietest(said[word - 1].last, said[word].start) : 0, seconds: Number(added.toFixed(4)) });
    shift += silence.at(-1).seconds;
  }
}
sayUntil(said.length);
// How long the voice runs in the video, its silences between the words included.
const audioLength = recorded + total(silence);
const duration = Math.ceil((end ?? audioLength + LEAD + TAIL) * 30) / 30;

// Each scene runs from its first word to the next scene's first word. One that opens in a silence starts there.
const timed = scenes.map((scene, i) => ({ id: scene.id, start: i === 0 ? 0 : opens.get(scene.id) ?? words[firstWord.get(scene.id)].start }));
timed.forEach((scene, i) => {
  scene.end = timed[i + 1]?.start ?? duration;
});

// timing.json names the audio it was made from, so previews and renders stop if the audio changes without it.
const timing = { lead: LEAD, duration, audioLength, text, voice: raw.audio, ...(pauses.length ? { pauses, silence } : {}), words, scenes: timed };
writeJson(join(dir, "timing.json"), timing);
syncStage(dir);
console.log(`Voice ready: ${audioLength.toFixed(2)} s, ${words.length} words, ${timed.length} scenes.`);
for (const scene of timed) console.log(`  ${scene.id}: ${scene.start.toFixed(2)} to ${scene.end.toFixed(2)}`);
if (moved) console.log(`Moved ${moved} word(s) that were timed on silence to where they are said.`);
if (pauses.length) console.log(`The voice waits in ${new Set(pauses.map((item) => item.word)).size} place(s): ${total(silence).toFixed(2)} s added between its words. The recording is unchanged, no credits spent on that.`);
