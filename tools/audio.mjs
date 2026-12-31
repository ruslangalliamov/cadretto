// Sound for the videos: the scene's sound events, the channel's sound effects and music, and the mix.
// Each sound effect and the music are made once and kept in the channel folder, sounds/ and music/, or, when they
// are made for one video alone, in the same folders of its project.
// A video without a voice ("voiceless": true in direction.json) is mixed its own way: see mixVideo.
import { existsSync, mkdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { channelOf, env, fail, isVoiceless, readJson, run, writeJson } from "./lib.mjs";

const RATE = 48000;
// Levels the sound effects are stored at. A mix with a voice then sets them against the voice: see VOICE_REFERENCE.
const ONE_SHOT_PEAK = -5; // dBFS
const LOOP_MEAN = -32; // dB
// A mix with a voice sets every other sound against the voice, so the rest sits under any voice the same way.
// The levels hold for a voice at VOICE_REFERENCE. A quieter voice takes the music and the sound effects down by
// as many dB, a louder one takes them up. At a volume of 1, the loudest moment of a sound effect is no louder
// than the voice: a louder one is turned down to it, a quieter one keeps its level.
const VOICE_REFERENCE = -22.5; // LUFS
// The music plays this far under the voice, measured from its file, and dips further while the voice speaks.
// A video's "musicLevel" in direction.json moves it from here: see musicPlan.
const MUSIC_UNDER_VOICE = 8.5; // dB
// While the voice speaks, its momentary loudness stays within this range of its own loudness.
const SPEECH_RANGE = 8; // dB
const CROSSFADE = 2;
// A plucked note is made at this level, so a volume of 1 sits beside the channel's effects.
const TONE_LEVEL = 0.2;
// Without a voice, the music has nothing to sit under: at a volume of 1 it plays beside the mechanism's sounds.
const MUSIC_BESIDE = 0.55;
// Every video ends at this loudness, with a voice or without: the last step turns the whole mix up or down by one
// amount toward it.
const LOUDNESS = -14; // LUFS
// Without a voice, the turn stops before the true peak passes this ceiling, which leaves the encoder room to
// overshoot on sharp clicks. With a voice, a limiter holds the peaks instead: see mixVideo.
const VOICELESS_CEILING = -2; // dBTP

// The sounds a video can use. The channel's: the sound effects its sounds/sounds.json lists, kept next to it, and its
// music, music/music.mp3, made from the description in music/music.json. The video's own come on top: the effects in
// its project's sounds/sounds.json, and the music in its project's music/, which plays in place of the channel's.
// effects: what each effect is made from. folders: where the files of each are kept. musicFile and music: the music
// and what it is made from, or null when nothing describes it. ownMusic: whether the music is the video's own.
// files: the descriptions the sounds come from, which a render records.
export function soundKit(dir) {
  const { style } = readJson(join(dir, "direction.json"));
  const channel = channelOf(dir);
  const listOf = (home) => join(home, "sounds", "sounds.json");
  const effectsOf = (home) => (existsSync(listOf(home)) ? readJson(listOf(home)).effects ?? {} : {});
  const own = effectsOf(dir);
  const effects = { ...effectsOf(channel), ...own };
  const folders = Object.fromEntries(Object.keys(effects).map((key) => [key, join(key in own ? dir : channel, "sounds")]));
  const ownMusic = existsSync(join(dir, "music", "music.mp3")) || existsSync(join(dir, "music", "music.json"));
  const musicHome = join(ownMusic ? dir : channel, "music");
  const described = join(musicHome, "music.json");
  const { prompt, seconds } = existsSync(described) ? readJson(described) : {};
  const music = prompt && seconds ? { prompt, seconds } : null;
  const files = [channel, dir].map(listOf).filter((path) => existsSync(path));
  return { style, effects, folders, music, musicFile: join(musicHome, "music.mp3"), ownMusic, files };
}

export const effectPath = (kit, key) => join(kit.folders[key], `${key}.wav`);

// How far "musicLevel" in direction.json can move the music of a video with a voice from its usual place, in dB.
const MUSIC_LEVEL_RANGE = [-30, 6];

// How the music comes in and goes out: the seconds it fades, at the start and at the end of the video. "musicFade" in
// direction.json gives its own two. Music cut to its first and last beat needs them short, such as [0.01, 0.2].
const MUSIC_FADE = [0.6, 1.6];
const MUSIC_FADE_LEAST = 0.005; // shorter than this, the cut itself would click
const MUSIC_FADE_MOST = 10;

function musicFade(direction) {
  const fade = direction.musicFade ?? MUSIC_FADE;
  const fine = Array.isArray(fade) && fade.length === 2 && fade.every((value) => typeof value === "number" && value >= 0 && value <= MUSIC_FADE_MOST);
  if (!fine) fail(`"musicFade" in direction.json is [in, out]: the seconds the music fades in at the start and out at the end, each from 0 to ${MUSIC_FADE_MOST}. Without it, the music fades ${MUSIC_FADE.join(" and ")} s.`);
  return fade.map((value) => Math.max(value, MUSIC_FADE_LEAST));
}

// Whether the video has music, and how loud. A video with a voice has it when there is music to play: a file, or a
// description to make it from. A channel without either goes without. Its level comes from the voice, in mixVideo,
// moved by "musicLevel" in direction.json when it is there: how many dB quieter (below 0) or louder (above 0) than
// usual, as offset. Without it, the music sits where it always has.
// A video without a voice has it only when its direction.json asks: "music": true, or a number for how many times
// louder than usual, up to 4.
// Either way, fade is how it comes in and goes out: see musicFade.
export function musicPlan(dir) {
  const direction = readJson(join(dir, "direction.json"));
  const fade = musicFade(direction);
  if (!isVoiceless(dir)) {
    const kit = soundKit(dir);
    const offset = direction.musicLevel ?? 0;
    const [low, high] = MUSIC_LEVEL_RANGE;
    if (typeof offset !== "number" || !(offset >= low && offset <= high)) fail(`"musicLevel" in direction.json is how many dB quieter (below 0) or louder (above 0) than usual the music plays under the voice: a number from ${low} to ${high}.`);
    return kit.music || existsSync(kit.musicFile) ? { wanted: true, offset, fade } : { wanted: false };
  }
  if (direction.musicLevel !== undefined) fail('"musicLevel" in direction.json is for a video with a voice. Without one, "music" says whether the music plays and how loud: true, false, or a number up to 4.');
  const { music } = direction;
  if (music === undefined || music === false) return { wanted: false };
  const louder = music === true ? 1 : music;
  if (typeof louder !== "number" || !(louder > 0 && louder <= 4)) fail('"music" in direction.json is true, false, or a number above 0 and up to 4.');
  return { wanted: true, volume: MUSIC_BESIDE * louder, fade };
}

// The sound events the scene returns from createWorld, checked against the effects it can use.
// createWorld runs here outside the page, so it must not use document or window.
// An event is one of:
// - { sound, at, volume }: one of the effects at a moment. An effect that loops also needs until, and can
//   take fade: [in, out], the seconds it fades in and out, such as [0.01, 0.05] for a short sharp burst.
// - { tone, at, volume, ring }: a plucked steel note, such as a tooth of a music box's comb, made here from its
//   pitch in hertz, 20 to 8000. ring is how many seconds it takes to fade to about a third, up to 4; by default
//   lower notes ring longer.
// Any event can take pan, from -1 (left) to 1 (right). volume is 0 to 2, 1 by default.
export async function sceneSounds(dir, stage, kit) {
  const assets = join(dir, "composition", "assets");
  const url = (name) => pathToFileURL(join(assets, name)).href;
  let world;
  try {
    if (existsSync(join(assets, "stage", "build.js"))) {
      const { build } = await import(url("stage/build.js"));
      ({ world } = build(stage));
    } else {
      // A project made before every style shared one stage keeps its own older files.
      const THREE = await import(url("vendor/three-path-tracer.min.js"));
      const { createKit } = await import(url("kit.js"));
      const { createWorld } = await import(url("scene.js"));
      world = createWorld(createKit(THREE, stage, 1080 / 1920));
    }
  } catch (error) {
    fail(`scene.js could not run to read its sounds: ${error.message}\ncreateWorld must not use document or window.`);
  }
  const list = world.sounds ?? [];
  if (!Array.isArray(list)) fail("sounds in scene.js must be a list.");
  const errors = [];
  const events = [];
  const badPan = (event) => event.pan !== undefined && !(typeof event.pan === "number" && event.pan >= -1 && event.pan <= 1);
  list.forEach((event, index) => {
    if (event?.tone !== undefined && event?.sound === undefined) {
      const name = `Sound ${index + 1} (tone ${event.tone})`;
      const volume = event.volume ?? 1;
      if (typeof event.tone !== "number" || !(event.tone >= 20 && event.tone <= 8000)) errors.push(`${name} needs "tone", the pitch, between 20 and 8000 Hz.`);
      else if (typeof event.at !== "number" || !(event.at >= 0) || event.at >= stage.duration) errors.push(`${name} needs "at" between 0 and ${stage.duration.toFixed(2)} seconds.`);
      else if (!(volume >= 0 && volume <= 2)) errors.push(`${name} has volume ${volume}. Use 0 to 2.`);
      else if (event.ring !== undefined && !(typeof event.ring === "number" && event.ring > 0 && event.ring <= 4)) errors.push(`${name} has ring ${event.ring}. Use more than 0 and up to 4 seconds.`);
      else if (badPan(event)) errors.push(`${name} has pan ${event.pan}. Use -1 to 1.`);
      else events.push({ tone: event.tone, at: event.at, volume, ring: event.ring, pan: event.pan ?? 0 });
      return;
    }
    const name = `Sound ${index + 1} ("${event?.sound}")`;
    if (event?.tone !== undefined) {
      errors.push(`${name} names both a sound and a tone. Give it one of them.`);
      return;
    }
    const spec = kit.effects[event?.sound];
    if (!spec) {
      errors.push(`${name} isn't one of the sounds this video can use: ${Object.keys(kit.effects).join(", ") || "none"}. They are listed in sounds/sounds.json of the channel folder, and of the project for this video alone.`);
      return;
    }
    if (typeof event.at !== "number" || !(event.at >= 0) || event.at >= stage.duration) {
      errors.push(`${name} needs "at" between 0 and ${stage.duration.toFixed(2)} seconds.`);
      return;
    }
    if (spec.loop && !(typeof event.until === "number" && event.until > event.at)) {
      errors.push(`${name} loops, so it needs "until" after its "at" (${event.at.toFixed(2)} s).`);
      return;
    }
    const volume = event.volume ?? 1;
    if (!(volume >= 0 && volume <= 2)) {
      errors.push(`${name} has volume ${volume}. Use 0 to 2.`);
      return;
    }
    if (badPan(event)) {
      errors.push(`${name} has pan ${event.pan}. Use -1 to 1.`);
      return;
    }
    const item = { sound: event.sound, at: event.at, until: spec.loop ? Math.min(event.until, stage.duration) : undefined, volume };
    if (event.fade !== undefined) {
      const length = item.until - item.at;
      const fine = Array.isArray(event.fade) && event.fade.length === 2 && event.fade.every((value) => typeof value === "number" && value >= 0 && value <= length);
      if (!spec.loop) errors.push(`${name} is a single sound, so it has no fade. fade is for a sound that runs until a time.`);
      else if (!fine) errors.push(`${name} has fade ${JSON.stringify(event.fade)}. Use [in, out]: seconds, each from 0 to its length, ${length.toFixed(2)} s.`);
      else item.fade = event.fade;
    }
    if (event.pan !== undefined) item.pan = event.pan;
    events.push(item);
  });
  if (errors.length) fail(`The scene's sounds have problems:\n${errors.map((line) => `- ${line}`).join("\n")}`);
  return events.sort((a, b) => a.at - b.at);
}

// ---- Making sound effects and music through ElevenLabs.

async function credits(key) {
  const data = await fetch("https://api.elevenlabs.io/v1/user/subscription", { headers: { "xi-api-key": key } }).then((response) => response.json());
  return { used: data.character_count, left: data.character_limit - data.character_count };
}

async function generate(key, path, body) {
  const response = await fetch(`https://api.elevenlabs.io${path}`, {
    method: "POST",
    headers: { "xi-api-key": key, "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) fail(`ElevenLabs returned ${response.status} for ${path}: ${(await response.text()).slice(0, 300)}`);
  return Buffer.from(await response.arrayBuffer());
}

function level(file) {
  const out = run("ffmpeg", ["-hide_banner", "-i", file, "-af", "volumedetect", "-f", "null", "-"], { allowFailure: true }).stderr;
  return { peak: Number(out.match(/max_volume: (-?[\d.]+) dB/)?.[1]), mean: Number(out.match(/mean_volume: (-?[\d.]+) dB/)?.[1]) };
}

const fingerprint = (spec) => JSON.stringify({ prompt: spec.prompt, seconds: spec.seconds, loop: Boolean(spec.loop) });

// A single sound is placed in the video by the start of its file, so its strike has to be at that start.
// A made sound often has quiet lead-in before the strike: a tap made 0.5 s long can strike 0.2 s in, six
// frames after the picture. The strike is the first sample above STRIKE_SHARE of the file's peak, both
// channels taken together. Everything before it is cut, except STRIKE_LEAD, which fades in so the cut
// makes no click of its own. A sound that loops is left as it is.
const STRIKE_SHARE = 0.1;
const STRIKE_LEAD = 0.0015; // seconds

// Where the strike is in a file, in seconds from its start, or null for a silent file.
export function strikeAt(file) {
  const out = run("ffmpeg", ["-v", "error", "-i", file, "-f", "f32le", "-ac", "2", "-ar", String(RATE), "-"], { encoding: "buffer" });
  const samples = new Float32Array(out.stdout.buffer, out.stdout.byteOffset, out.stdout.byteLength / 4);
  let peak = 0;
  for (const value of samples) peak = Math.max(peak, Math.abs(value));
  if (!(peak > 0)) return null;
  for (let i = 0; i < samples.length; i++) if (Math.abs(samples[i]) > peak * STRIKE_SHARE) return Math.floor(i / 2) / RATE;
  return null;
}

// Cuts the lead-in before the strike of a single sound, and notes it in the sound's .json next to its
// fingerprint: trim.strike is where the strike was in the file as it was made, trim.cut how many seconds
// were cut from its start. A sound with that note is never cut again.
function trimStrike(kit, key) {
  const file = effectPath(kit, key);
  const metaPath = file.replace(/\.wav$/, ".json");
  const meta = readJson(metaPath);
  const strike = strikeAt(file);
  const cut = strike === null ? 0 : Math.max(0, strike - STRIKE_LEAD);
  if (cut > 0) {
    const temporary = file.replace(/\.wav$/, ".trim.wav");
    run("ffmpeg", ["-v", "error", "-y", "-i", file, "-af", `atrim=start=${cut.toFixed(5)},asetpts=PTS-STARTPTS,afade=t=in:d=${STRIKE_LEAD}`, temporary]);
    renameSync(temporary, file);
  }
  const round = (value) => Math.round(value * 10000) / 10000;
  writeJson(metaPath, { ...meta, trim: { strike: strike === null ? null : round(strike), cut: round(cut) } });
  return { key, strike, cut };
}

// Puts the strike at the start of every single sound that is made and not cut yet. Free: it
// changes the files already made. Sounds made before this was done are cut the next time it runs.
export function trimStrikes(kit) {
  return Object.keys(kit.effects)
    .filter((key) => !kit.effects[key].loop && existsSync(effectPath(kit, key)))
    .filter((key) => {
      const meta = effectPath(kit, key).replace(/\.wav$/, ".json");
      return existsSync(meta) && readJson(meta).fingerprint === fingerprint(kit.effects[key]) && readJson(meta).trim === undefined;
    })
    .map((key) => trimStrike(kit, key));
}

// Makes the sound effects that the scene uses and that aren't made yet. Paid, once per effect.
export async function makeEffects(kit, keys) {
  const missing = keys.filter((key) => {
    const meta = effectPath(kit, key).replace(/\.wav$/, ".json");
    return !existsSync(effectPath(kit, key)) || !existsSync(meta) || readJson(meta).fingerprint !== fingerprint(kit.effects[key]);
  });
  if (!missing.length) return [];
  const key = env("ELEVENLABS_API_KEY");
  const before = await credits(key);
  if (before.left < 300 * missing.length) fail(`Not enough ElevenLabs credits to make ${missing.length} sound effects: ${before.left} left.`);
  for (const name of missing) {
    mkdirSync(kit.folders[name], { recursive: true });
    const spec = kit.effects[name];
    const raw = effectPath(kit, name).replace(/\.wav$/, ".raw.mp3");
    // ElevenLabs makes sound effects from 0.5 to 30 seconds long.
    const length = Math.min(30, Math.max(0.5, spec.seconds));
    writeFileSync(raw, await generate(key, "/v1/sound-generation", { text: spec.prompt, duration_seconds: length, loop: Boolean(spec.loop), prompt_influence: 0.6 }));
    const measured = level(raw);
    const gain = spec.loop ? LOOP_MEAN - measured.mean : ONE_SHOT_PEAK - measured.peak;
    run("ffmpeg", ["-v", "error", "-y", "-i", raw, "-af", `aformat=sample_rates=${RATE}:channel_layouts=stereo,volume=${gain.toFixed(2)}dB`, effectPath(kit, name)]);
    rmSync(raw);
    writeJson(effectPath(kit, name).replace(/\.wav$/, ".json"), { fingerprint: fingerprint(spec), feel: spec.feel });
    if (!spec.loop) trimStrike(kit, name);
  }
  const after = await credits(key);
  return { made: missing, credits: after.used - before.used };
}

// Makes the music once from its description in music/music.json, the channel's or the video's own, unless it is there.
export async function makeMusic(kit) {
  if (existsSync(kit.musicFile)) return null;
  if (!kit.music) return null;
  const key = env("ELEVENLABS_API_KEY");
  const before = await credits(key);
  if (before.left < kit.music.seconds * 20) fail(`Not enough ElevenLabs credits to make the music: ${before.left} left.`);
  mkdirSync(dirname(kit.musicFile), { recursive: true });
  writeFileSync(kit.musicFile, await generate(key, "/v1/music", { prompt: kit.music.prompt, music_length_ms: Math.round(kit.music.seconds * 1000), force_instrumental: true }));
  writeJson(join(dirname(kit.musicFile), "music.json"), { source: "generated", style: kit.style, prompt: kit.music.prompt, seconds: kit.music.seconds, made: new Date().toISOString().slice(0, 10) });
  const after = await credits(key);
  return { credits: after.used - before.used };
}

// ---- The mix.

function seconds(file) {
  return Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).stdout.trim());
}

// A plucked steel note, such as a tooth of a music box's comb: the note itself, a quiet octave from the body the
// tooth sits on, and two overtones of the tooth, 6.27 and 17.55 times higher. The overtones die out fast, so the
// pluck is heard first, then a clean ring. ring: the seconds it takes to fade to about a third.
function pluckedNote(hz, ring) {
  const tau = ring ?? Math.min(1.2, Math.max(0.4, 0.9 * (523 / hz) ** 0.4));
  const length = Math.min(4, tau * 6);
  const samples = new Float32Array(Math.round(length * RATE));
  const partials = [[1, 1, 1], [2, 0.1, 0.55], [6.27, 0.3, 0.1], [17.55, 0.12, 0.04]].filter(([ratio]) => ratio * hz < 0.42 * RATE);
  const attack = 0.0015 * RATE;
  for (let n = 0; n < samples.length; n++) {
    const time = n / RATE;
    let value = 0;
    for (const [ratio, level, share] of partials) value += level * Math.sin(2 * Math.PI * ratio * hz * time) * Math.exp(-time / (tau * share));
    samples[n] = value * Math.min(1, n / attack) * TONE_LEVEL;
  }
  return samples;
}

// One channel of 32-bit float samples as a WAV file.
function writeWav(path, samples) {
  const data = Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength);
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write("WAVEfmt ", 8);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(3, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(32, 34);
  header.write("data", 36);
  header.writeUInt32LE(data.length, 40);
  writeFileSync(path, Buffer.concat([header, data]));
}

// The gains of the left and right channel that place a sound at pan, from -1 to 1. The middle keeps it as it is.
function panGains(pan) {
  const angle = ((pan + 1) * Math.PI) / 4;
  return [Math.cos(angle) * Math.SQRT2, Math.sin(angle) * Math.SQRT2];
}

// How loud a file is: integrated loudness in LUFS and true peak in dBTP.
function loudness(file) {
  const out = run("ffmpeg", ["-hide_banner", "-i", file, "-af", "ebur128=peak=true", "-f", "null", "-"], { allowFailure: true }).stderr;
  const summary = out.slice(out.lastIndexOf("Summary:"));
  return { loudness: Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]), peak: Number(summary.match(/Peak:\s+(-?[\d.]+|-inf) dBFS/)?.[1]) };
}

// How loud a file is moment by moment: [seconds, momentary loudness in LUFS over the last 400 ms], every 100 ms.
// Silence reads -120. before: filters to run first.
const STEP = 0.1;
function momentary(file, before = "") {
  const out = run("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-vn", "-af", `${before}ebur128=metadata=1,ametadata=print:key=lavfi.r128.M`, "-f", "null", "-"], { allowFailure: true }).stderr;
  return [...out.matchAll(/pts_time:([\d.]+)\s*\n[^\n]*lavfi\.r128\.M=(\S+)/g)].map((match) => {
    const value = Number(match[2]);
    return [Number(match[1]), Number.isFinite(value) ? value : -120];
  });
}

// The loudest moment of a sound in LUFS: its highest momentary loudness. A sound shorter than 400 ms is measured
// with silence after it.
function loudestMoment(file) {
  return Math.max(-120, ...momentary(file, "apad=pad_dur=0.4,").map(([, value]) => value));
}

// Where the sound of a finished video is first heard and where it is last heard, in seconds. from: when its momentary
// loudness first passes the level start, in LUFS. to: when it stops for good. An ending fades, so there only silence
// counts. Null when nothing is that loud.
const SILENCE = -60; // LUFS
const WINDOW = 0.4; // seconds, the stretch a momentary loudness looks back over
export function heard(file, start) {
  const levels = momentary(file);
  const first = levels.find(([, value]) => value > start);
  const last = levels.findLast(([, value]) => value > SILENCE);
  const round = (value) => Math.round(value * 10) / 10;
  return first && last ? { from: first[0] <= WINDOW ? 0 : round(first[0]), to: round(last[0] - WINDOW + STEP) } : null;
}

// How long a music file plays before it falls silent for good, in seconds. Made music often ends with a few seconds
// of silence, which would leave a hole in the video. Silence here is MUSIC_SILENT under the music's own loudness: in
// a finished video, music that quiet reads as silence. A tail shorter than TAIL_LEAST is the music's own ending and
// counts as music.
const MUSIC_SILENT = 30; // dB
const TAIL_LEAST = 1; // seconds
function musicLength(file, own) {
  const length = seconds(file);
  const last = Number.isFinite(own) ? momentary(file).findLast(([, value]) => value > own - MUSIC_SILENT) : null;
  return last && length - last[0] >= TAIL_LEAST ? last[0] : length;
}

// How the voice stands over the music and the sound effects while it speaks, from two files of the same length:
// the voice, and everything else as it is mixed. under: how many dB under the voice the rest sits at the middle of
// the speech. covered: each stretch where the rest is louder than the voice, from and to in seconds of the video,
// and by how many dB at most. Null when the voice is silent, or when the two files differ in length: the rest would
// read as silent from the end of the shorter one on.
function voiceOnTop(voiceFile, restFile) {
  const own = loudness(voiceFile).loudness;
  if (!Number.isFinite(own)) return null;
  const voice = momentary(voiceFile);
  const rest = momentary(restFile);
  if (Math.abs(voice.length - rest.length) > 1) return null;
  const speech = voice
    .map(([time, value], index) => [time, value, value - (rest[index]?.[1] ?? -120)])
    .filter(([, value]) => value > own - SPEECH_RANGE);
  if (!speech.length) return null;
  const gaps = speech.map(([, , gap]) => gap).sort((a, b) => a - b);
  const covered = [];
  for (const [time, , gap] of speech) {
    if (gap >= 0) continue;
    const last = covered.at(-1);
    if (last && time - last.to <= STEP * 1.5) {
      last.to = time;
      last.louder = Math.max(last.louder, -gap);
    } else covered.push({ from: time, to: time, louder: -gap });
  }
  const round = (value) => Math.round(value * 10) / 10;
  return {
    speech: round(speech.length * STEP),
    under: round(gaps[Math.floor(gaps.length / 2)]),
    covered: covered.map((stretch) => ({ from: round(stretch.from), to: round(stretch.to + STEP), louder: round(stretch.louder) })),
  };
}

// The voice as the video plays it: the recording with the silences of timing.json put in. silence: at, a moment of the
// recording, and seconds, how long it waits there. The recording fades out and in over a few milliseconds around each,
// so the cut doesn't click.
const CUT_FADE = 0.012;
function spaceVoice(file, silence, output) {
  const edges = [0, ...silence.map((item) => item.at), seconds(file)];
  const graph = [`[0:a]aformat=sample_rates=${RATE},asplit=${silence.length + 1}${edges.slice(1).map((_, i) => `[part${i}]`).join("")}`];
  edges.slice(1).forEach((to, i) => {
    const from = edges[i];
    const last = i === silence.length;
    const wait = last ? 0 : silence[i].seconds;
    // Nothing is said before a silence at the very start.
    if (to - from < 1e-3) {
      graph.push(`[part${i}]anullsink`, `anullsrc=r=${RATE}:cl=mono,atrim=0:${wait}[out${i}]`);
      return;
    }
    const steps = [last ? `atrim=start=${from}` : `atrim=${from}:${to}`, "asetpts=PTS-STARTPTS"];
    if (i > 0) steps.push(`afade=t=in:d=${CUT_FADE}`);
    if (!last) steps.push(`afade=t=out:st=${(to - from - CUT_FADE).toFixed(4)}:d=${CUT_FADE}`, `apad=pad_dur=${wait}`);
    graph.push(`[part${i}]${steps.join(",")},aformat=channel_layouts=mono[out${i}]`);
  });
  graph.push(`${edges.slice(1).map((_, i) => `[out${i}]`).join("")}concat=n=${silence.length + 1}:v=0:a=1[out]`);
  run("ffmpeg", ["-v", "error", "-y", "-i", file, "-filter_complex", graph.join(";"), "-map", "[out]", "-c:a", "pcm_s16le", output]);
}

// Joins the silent picture with the voice, the scene's sound events, and the channel's music.
// With a voice, the music and the sound effects are set against the voice (see VOICE_REFERENCE), the music dips
// while the voice speaks, and the mix measures how the voice stands over the rest: voiceOnTop in output/sound.json.
// A "musicLevel" in direction.json moves the music by that many dB and is noted in output/sound.json.
// A video without a voice has no voice to sit the rest under. Its mix keeps every sound at the level the scene
// gave it, with no lift or dip anywhere, and then turns the whole track up or down by one amount: toward
// LOUDNESS, unless its true peak would pass VOICELESS_CEILING. The music plays only when
// direction.json asks for it, and nothing dips it.
export function mixVideo({ dir, timing, picture, output, events, kit }) {
  const slug = basename(dir);
  const voiceless = isVoiceless(dir);
  const effects = events.filter((event) => event.sound !== undefined);
  const tones = events.filter((event) => event.tone !== undefined);
  const missing = [...new Set(effects.map((event) => event.sound))].filter((name) => !existsSync(effectPath(kit, name)));
  if (missing.length) fail(`These sound effects aren't made yet: ${missing.join(", ")}. Run: node tools/sound.mjs ${slug}`);
  const plan = musicPlan(dir);
  if (plan.wanted && voiceless && !existsSync(kit.musicFile)) fail(`direction.json asks for music, and there is no music/music.mp3 yet in the channel folder or in the project. Run: node tools/sound.mjs ${slug}`);
  const music = plan.wanted && existsSync(kit.musicFile) ? kit.musicFile : null;
  const duration = timing.duration;
  // Inputs of the mix: the voice first, then each sound effect, then each note, then the music.
  const inputs = [];
  const input = (file) => {
    inputs.push("-i", file);
    return inputs.length / 2 - 1;
  };
  const graph = [];
  const mixParts = [];
  // follow: how many dB the voice is above VOICE_REFERENCE. Every other sound moves with it, and the voice that
  // dips the music is heard by the dip as if it were at the reference.
  const voiceFile = join(dir, "audio", "voice.mp3");
  const voiceLevel = voiceless ? null : loudness(voiceFile).loudness;
  const follow = Number.isFinite(voiceLevel) ? voiceLevel - VOICE_REFERENCE : 0;
  const fromDb = (db) => 10 ** (db / 20);
  const scaled = (volume, by) => Number((volume * by).toFixed(5));
  const spaced = !voiceless && timing.silence?.length ? join(dir, "audio", "voice.spaced.wav") : null;
  if (!voiceless) {
    if (spaced) spaceVoice(voiceFile, timing.silence, spaced);
    input(spaced ?? voiceFile);
    const lead = Math.round(timing.lead * 1000);
    graph.push(`[0:a]aformat=sample_rates=${RATE}:channel_layouts=stereo,adelay=${lead}|${lead},apad=whole_dur=${duration},asplit=3[voice][keyRaw][voiceCheck]`);
    graph.push(`[keyRaw]volume=${scaled(1, fromDb(-follow))}[key]`);
    mixParts.push("[voice]");
  }
  // Without a voice, each sound starts on its exact sample. With one, on the millisecond, as videos always have.
  const delayOf = (at) => (voiceless ? `${Math.round(at * RATE)}S` : `${Math.round(at * 1000)}`);
  const panOf = (event, stereo) => {
    if (event.pan === undefined) return [];
    const [left, right] = panGains(event.pan);
    return [`pan=stereo|c0=${left}*c0|c1=${right}*${stereo ? "c1" : "c0"}`];
  };

  // Sound effects: each one placed at its moment. Loops repeat until their end and fade out.
  const names = [...new Set(effects.map((event) => event.sound))];
  const labels = [];
  names.forEach((name) => {
    const file = effectPath(kit, name);
    const n = input(file);
    const mine = effects.filter((event) => event.sound === name);
    const effectLevel = voiceless ? 1 : fromDb(follow + Math.min(0, VOICE_REFERENCE - loudestMoment(file)));
    const outs = mine.map((_, i) => `[${name}${i}]`).join("");
    const loop = kit.effects[name].loop ? `,aloop=loop=-1:size=${Math.round(seconds(file) * RATE)}` : "";
    graph.push(`[${n}:a]aformat=sample_rates=${RATE}:channel_layouts=stereo${loop},asplit=${mine.length}${outs}`);
    mine.forEach((event, i) => {
      const steps = [];
      if (event.until !== undefined) {
        const length = event.until - event.at;
        steps.push(`atrim=0:${length.toFixed(3)}`, "asetpts=PTS-STARTPTS");
        if (event.fade) {
          const [fadeIn, fadeOut] = event.fade;
          steps.push(`afade=t=in:d=${fadeIn.toFixed(3)}`, `afade=t=out:st=${(length - fadeOut).toFixed(3)}:d=${fadeOut.toFixed(3)}`);
        } else {
          steps.push(`afade=t=in:d=${Math.min(0.1, length / 4).toFixed(3)}`, `afade=t=out:st=${Math.max(0, length - 0.3).toFixed(3)}:d=${Math.min(0.3, length).toFixed(3)}`);
        }
      }
      const delay = delayOf(event.at);
      steps.push(`volume=${scaled(event.volume, effectLevel)}`, ...panOf(event, true), `adelay=${delay}|${delay}`);
      graph.push(`[${name}${i}]${steps.join(",")}[fx${labels.length}]`);
      labels.push(`[fx${labels.length}]`);
    });
  });

  // Plucked notes: each pitch made once into a file, then placed at every moment it sounds.
  const noteFolder = join(dir, "audio", ".notes");
  rmSync(noteFolder, { recursive: true, force: true });
  if (tones.length) mkdirSync(noteFolder, { recursive: true });
  const pitches = [...new Set(tones.map((event) => `${event.tone}:${event.ring ?? ""}`))];
  pitches.forEach((key, k) => {
    const mine = tones.filter((event) => `${event.tone}:${event.ring ?? ""}` === key);
    const file = join(noteFolder, `${k}.wav`);
    writeWav(file, pluckedNote(mine[0].tone, mine[0].ring));
    const n = input(file);
    graph.push(`[${n}:a]aformat=sample_rates=${RATE}:channel_layouts=mono,asplit=${mine.length}${mine.map((_, i) => `[note${k}x${i}]`).join("")}`);
    mine.forEach((event, i) => {
      const delay = delayOf(event.at);
      const [left, right] = panGains(event.pan ?? 0);
      graph.push(`[note${k}x${i}]volume=${scaled(event.volume, fromDb(follow))},pan=stereo|c0=${left}*c0|c1=${right}*c0,adelay=${delay}|${delay}[fx${labels.length}]`);
      labels.push(`[fx${labels.length}]`);
    });
  });

  // With a voice, a gentle top cut takes the edge off sharp clicks under it. Without one, the bright pluck of
  // a note is part of the sound, so nothing is cut, and every sound goes straight into the one mix below.
  if (labels.length && voiceless) mixParts.push(...labels);
  else if (labels.length) {
    graph.push(`${labels.join("")}amix=inputs=${labels.length}:normalize=0,lowpass=f=14000,apad=whole_dur=${duration}[effects]`);
    mixParts.push("[effects]");
  }

  // The music, looped with a crossfade when the video is longer than the track. Silence at the end of the file is not
  // part of the track: see musicLength.
  if (music) {
    const index = inputs.filter((item) => item === "-i").length;
    inputs.push("-i", music);
    const musicLoudness = loudness(music).loudness;
    const length = musicLength(music, musicLoudness);
    const short = length < seconds(music);
    const cut = short ? `atrim=0:${length},asetpts=PTS-STARTPTS,` : "";
    let copies = 1;
    // A track as long as the video plays once. A second copy would cross over in the video's last two seconds, and
    // the mix loses the music there when the crossing ends exactly with the video. A track's length is read rounded,
    // so one a few hundredths of a second short still counts as long enough: the fade-out covers it. A track that
    // falls silent less than TAIL_LEAST before the video ends has ended with it, and keeps its own ending.
    const spare = short ? TAIL_LEAST : 0.05;
    while (copies * length - (copies - 1) * CROSSFADE < duration - spare && copies < 8) copies += 1;
    const base = `[${index}:a]aformat=sample_rates=${RATE}:channel_layouts=stereo`;
    if (copies === 1) {
      graph.push(`${base}[music0]`);
    } else {
      graph.push(`${base},${cut}asplit=${copies}${Array.from({ length: copies }, (_, i) => `[m${i}]`).join("")}`);
      let chain = "[m0]";
      for (let i = 1; i < copies; i++) {
        graph.push(`${chain}[m${i}]acrossfade=d=${CROSSFADE}[c${i}]`);
        chain = `[c${i}]`;
      }
      graph.push(`${chain}anull[music0]`);
    }
    // A music file too quiet to measure plays as it is. With a voice, "musicLevel" moves it from its usual place.
    const volume = voiceless ? plan.volume : Number.isFinite(musicLoudness) ? scaled(1, fromDb(follow + VOICE_REFERENCE - MUSIC_UNDER_VOICE + plan.offset - musicLoudness)) : 1;
    const [fadeIn, fadeOut] = plan.fade;
    graph.push(`[music0]atrim=0:${duration},asetpts=PTS-STARTPTS,afade=t=in:d=${fadeIn},afade=t=out:st=${Math.max(0, duration - fadeOut)}:d=${fadeOut},volume=${volume}[musicRaw]`);
    if (voiceless) graph.push("[musicRaw]anull[music]");
    else graph.push(`[musicRaw][key]sidechaincompress=threshold=0.02:ratio=5:attack=20:release=450[music]`);
    mixParts.push("[music]");
  } else if (!voiceless) {
    graph.push("[key]anullsink");
  }

  // Mix to a plain file first, then encode at 256 kbps: at 192 kbps the encoder made sharp clicks overshoot past 0 dBFS.
  const mixed = join(dir, "audio", "mix.wav");
  let level = null;
  let onTop = null;
  if (!voiceless) {
    // Beside the mix, the voice and everything else as they go into it, to measure the voice against the rest. The
    // finish after the mix turns them alike, so it doesn't change how they stand. The effects and the music go into
    // a file each and are put together afterwards: a mix fed by another mix sometimes ends at the first sound's end.
    const under = mixParts.splice(1).map((label, i) => {
      graph.push(`${label}asplit=2[part${i}][partCheck${i}]`);
      mixParts.push(`[part${i}]`);
      return `[partCheck${i}]`;
    });
    const checks = { voice: join(dir, "audio", "voice.check.wav"), rest: join(dir, "audio", "rest.check.wav") };
    const parts = under.map((_, i) => join(dir, "audio", `rest${i}.check.wav`));
    const measure = [];
    if (under.length) {
      graph.push(`[voiceCheck]atrim=0:${duration}[voiceOut]`);
      measure.push("-map", "[voiceOut]", "-c:a", "pcm_f32le", checks.voice);
      under.forEach((label, i) => {
        graph.push(`${label}atrim=0:${duration}[restOut${i}]`);
        measure.push("-map", `[restOut${i}]`, "-c:a", "pcm_f32le", parts[i]);
      });
    } else graph.push("[voiceCheck]anullsink");
    graph.push(`${mixParts.join("")}amix=inputs=${mixParts.length}:normalize=0,alimiter=limit=0.9,loudnorm=I=${LOUDNESS}:TP=-1.5:LRA=11,aresample=${RATE}[out]`);
    const levelled = join(dir, "audio", "mix.levelled.wav");
    run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", graph.join(";"), "-map", "[out]", "-c:a", "pcm_f32le", levelled, ...measure]);
    // loudnorm works in one pass and lands short of the loudness it is given, by up to 2 dB for a voice with tall
    // peaks. So what it made is measured and turned the rest of the way, and the limiter holds the peaks.
    const reached = loudness(levelled).loudness;
    const turn = Number.isFinite(reached) ? LOUDNESS - reached : 0;
    run("ffmpeg", ["-v", "error", "-y", "-i", levelled, "-af", `volume=${turn.toFixed(2)}dB,alimiter=limit=0.8:level=false`, "-c:a", "pcm_s16le", mixed]);
    rmSync(levelled);
    if (under.length) {
      const together = parts.length > 1 ? `amix=inputs=${parts.length}:normalize=0,` : "";
      run("ffmpeg", ["-v", "error", "-y", ...parts.flatMap((file) => ["-i", file]), "-filter_complex", `${together}apad=whole_dur=${duration},atrim=0:${duration}`, "-c:a", "pcm_f32le", checks.rest]);
      onTop = voiceOnTop(checks.voice, checks.rest);
      [...Object.values(checks), ...parts].forEach((file) => rmSync(file, { force: true }));
    }
  } else {
    // Every sound at its own level first, then the whole track turned by one amount.
    const raw = join(dir, "audio", "mix.raw.wav");
    // One mix of every sound: a mix fed by another mix ended the track at the first sound's end.
    const together = mixParts.length > 1 ? `amix=inputs=${mixParts.length}:normalize=0,` : "";
    if (mixParts.length) graph.push(`${mixParts.join("")}${together}apad=whole_dur=${duration},atrim=0:${duration}[out]`);
    else graph.push(`anullsrc=r=${RATE}:cl=stereo,atrim=0:${duration}[out]`);
    run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", graph.join(";"), "-map", "[out]", "-c:a", "pcm_f32le", raw]);
    const measured = loudness(raw);
    const gain = Math.min(LOUDNESS - measured.loudness, VOICELESS_CEILING - measured.peak);
    level = { measured: measured.loudness, peak: measured.peak, gain: Number.isFinite(gain) ? Math.round(gain * 100) / 100 : 0 };
    run("ffmpeg", ["-v", "error", "-y", "-i", raw, "-af", `volume=${level.gain}dB`, "-c:a", "pcm_s16le", mixed]);
    rmSync(raw);
  }
  rmSync(noteFolder, { recursive: true, force: true });
  if (spaced) rmSync(spaced);
  run("ffmpeg", ["-v", "error", "-y", "-i", picture, "-i", mixed, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", output]);

  const counts = Object.fromEntries(names.map((name) => [name, effects.filter((event) => event.sound === name).length]));
  if (tones.length) counts.tone = tones.length;
  const summary = { music: music ? "music/music.mp3" : null, ...(music && kit.ownMusic ? { ownMusic: true } : {}), effects: events.length, sounds: counts };
  // Without a voice: how loud the mix came out before the one turn, and by how much it was turned, in dB.
  if (voiceless) Object.assign(summary, { voice: false, level });
  // With a voice and a "musicLevel" in direction.json: how many dB it moved the music from its usual place.
  if (music && !voiceless && plan.offset) summary.musicLevel = plan.offset;
  // With a voice and something under it: how the voice stands over the rest while it speaks. See voiceOnTop.
  if (onTop) summary.voiceOnTop = onTop;
  writeJson(join(dir, "output", "sound.json"), summary);
  return summary;
}
