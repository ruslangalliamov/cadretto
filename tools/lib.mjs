// Shared helpers for the production tools.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Warnings the engine gives every video, whatever its world. They need no fix.
const EXPECTED = {
  film_silent: "the sound is added after the picture is rendered",
  audio_none: "the sound is added after the picture is rendered",
};

// Where the channel folders are. This is the only place in the code that says so: move the folders, change this line.
// A channel folder holds the channel's sections, its settings in channel.json, its videos in projects/, its sound
// effects in sounds/, and its music in music/.
export const CHANNELS = join(ROOT, "channels");

// The channels there are: each folder in CHANNELS with a channel.json.
export function channelNames() {
  if (!existsSync(CHANNELS)) return [];
  return readdirSync(CHANNELS).filter((name) => existsSync(join(CHANNELS, name, "channel.json"))).sort();
}

// Where the styles are, and the only place in the code that says so. A custom style, made for the user, comes first: an update of the system
// never writes into library/custom-styles, and a system style that comes with one under the id of a custom style doesn't
// take its place.
export const SYSTEM_STYLES = join(ROOT, "library", "system-styles");
export const CUSTOM_STYLES = join(ROOT, "library", "custom-styles");

const stylesIn = (home) => (existsSync(home) ? readdirSync(home).filter((id) => existsSync(join(home, id, "style.json"))).sort() : []);
export const styleIds = () => [...new Set([...stylesIn(CUSTOM_STYLES), ...stylesIn(SYSTEM_STYLES)])];
// The folder of a style, or null when there is no such style.
export const styleFolder = (id) => [CUSTOM_STYLES, SYSTEM_STYLES].map((home) => join(home, String(id))).find((folder) => existsSync(join(folder, "style.json"))) ?? null;
export const isCustomStyle = (id) => existsSync(join(CUSTOM_STYLES, String(id), "style.json"));
export const noStyle = (id) => `No style "${id}" in library/custom-styles or library/system-styles. Styles: ${styleIds().join(", ") || "none"}.`;

// What a new channel folder is made from: every section with its explanation and nothing else, the settings, and
// the history.
export const CHANNEL_TEMPLATE = join(ROOT, "channel-template");

// The sections of a channel folder, in the order the stages read them.
export const SECTIONS = ["about", "ideas", "story", "voice", "staging", "sound", "checks", "packaging"];

// What the user wrote in a section: the file without its title and without the explanation, the first block of
// lines that start with ">" under the title. "" when there is nothing else, or no file: the section is empty.
export function sectionText(channel, name) {
  const path = join(channel, `${name}.md`);
  if (!existsSync(path)) return "";
  return readFileSync(path, "utf8")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/^\uFEFF?\s*#[^\n]*(\r?\n|$)/, "")
    .replace(/^\s*(?:>[^\n]*(?:\r?\n|$))+/, "")
    .split("\n")
    .filter((line) => !/^\s*#+\s/.test(line))
    .join("\n")
    .trim();
}

// The folder of a channel: the one named, or the only one there is.
export function channelDir(name) {
  const names = channelNames();
  if (name) {
    if (!names.includes(name)) fail(`No channel ${name} in ${CHANNELS}. Channels: ${names.join(", ") || "none"}.`);
    return join(CHANNELS, name);
  }
  if (names.length === 1) return join(CHANNELS, names[0]);
  if (!names.length) fail(`No channel folder in ${CHANNELS} yet. Make one: node tools/channel.mjs new <channel>. A channel folder needs a channel.json.`);
  fail(`There are several channels: ${names.join(", ")}. Name one with --channel <name>.`);
}

// The channel a project belongs to: projects live in <channel>/projects/<project>.
export const channelOf = (dir) => dirname(dirname(dir));

// The cover page of a video: the layout, the style's cover look, and the style's fonts.
// The layout is the channel's own cover/ when it has one, or the system's in tools/cover/. The style gives the
// font and colors, and the ground its frames stand on, in its cover/cover.css, which the page loads as look.css.
export function coverPage(page, { style, channel, fonts }) {
  const look = join(styleFolder(style) ?? fail(noStyle(style)), "cover", "cover.css");
  const own = channel && existsSync(join(channel, "cover", "index.html")) ? join(channel, "cover") : null;
  cpSync(own ?? join(ROOT, "tools", "cover"), page, { recursive: true });
  if (existsSync(look)) cpSync(look, join(page, "look.css"));
  cpSync(fonts, join(page, "fonts"), { recursive: true });
}

// A typewriter apostrophe stands apart from its letters in a tight cover font. The typographic one sits in the word:
// can't → can’t, drivers' → drivers’, '90s → ’90s. Quotation marks stay as written: they differ by language.
const apostrophes = (text) => text.replace(/(?<=[\p{L}\p{N}])'|'(?=\p{N})/gu, "’");

// What the cover page is told, in its data.js: the hook, and the lowest row of the frame the picture can reach. A
// world that stands its picture in the safe area says so, with "coverArea": "safe" in its world.json. That area runs
// lower in a video without a voice. For any other world the layout has its own measure.
// A video in one of its style's palettes gets a cover in the same colors: the palette's variables go to the end of the
// page's look.css, as the world sets them over the video's page, so the style's cover.css reads them as the video does.
export async function coverData(page, { text, style, composition, timing }) {
  const told = { text: apostrophes(text) };
  if (pictureParts(style).world.coverArea === "safe") {
    const { areas } = await import(pathToFileURL(join(composition, "assets", "stage", "frame.js")).href);
    told.bottom = areas(timing).SAFE.bottom;
  }
  writeFileSync(join(page, "data.js"), `export const COVER = ${JSON.stringify(told)};\n`);
  const palette = await videoPalette(composition);
  if (palette) {
    const colors = Object.entries(palette.colors).map(([name, color]) => `  --${name.replace(/^--/, "")}: ${color};`);
    appendFileSync(join(page, "look.css"), `\n/* The video's palette, "${palette.name}". */\n:root {\n${colors.join("\n")}\n}\n`);
  }
}

// The palette a video's scene names in what createWorld returns, with its colors from the copy of the style's look.js
// the video is built on. The scene is asked in Node with a stand-in kit that answers anything; a scene that can't be
// asked that way is read for palette: "<name>", comments left out. A style without palettes, or a scene that names
// none, gives none.
async function videoPalette(composition) {
  const look = join(composition, "assets", PART_FOLDERS.style, "look.js");
  const scene = join(composition, "assets", "scene.js");
  if (!existsSync(look) || !existsSync(scene)) return null;
  const { palettes } = await import(pathToFileURL(look).href).catch(() => ({}));
  if (!palettes) return null;
  let name;
  try {
    name = (await import(pathToFileURL(scene).href)).createWorld(standIn()).palette;
  } catch {
    const code = readFileSync(scene, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
    if (!/\bpalette\s*:/.test(code)) return null;
    name = code.match(/\bpalette\s*:\s*["'`]([^"'`]+)["'`]/)?.[1];
    if (!name) fail(`The cover can't tell which palette the scene names. Write palette: "<name>" in what createWorld returns. Palettes of the style: ${Object.keys(palettes).join(", ")}.`);
  }
  if (name === undefined || name === null) return null;
  if (typeof name !== "string") fail("The scene's palette must be the name of one of the style's palettes, in quotes.");
  if (!palettes[name]) fail(`The scene names palette "${name}", which the style doesn't have. Its palettes: ${Object.keys(palettes).join(", ")}.`);
  return { name, colors: palettes[name] };
}

// A kit for asking a scene what it returns, outside the page: every property and call gives another stand-in, which
// counts as 0 and iterates as empty.
function standIn() {
  return new Proxy(function () {}, {
    get: (_, key) => (key === Symbol.toPrimitive ? () => 0 : key === Symbol.iterator ? function* () {} : key === "then" ? undefined : standIn()),
    apply: () => standIn(),
  });
}

// A project is found by its name in every channel.
export function projectDir(slug) {
  if (!slug) fail(`Pass a project name, for example: node tools/${basename(process.argv[1] ?? "voice.mjs")} my-video`);
  const found = channelNames().map((name) => join(CHANNELS, name, "projects", slug)).filter((dir) => existsSync(dir));
  if (found.length > 1) fail(`Several channels have a project named ${slug}: ${found.join(", ")}. Rename one.`);
  if (!found.length) fail(`No project named ${slug} in ${CHANNELS}. Create it with tools/new-project.mjs.`);
  return found[0];
}

export function readJson(path) {
  if (!existsSync(path)) fail(`Missing file: ${path}`);
  return JSON.parse(readFileSync(path, "utf8"));
}

export function writeJson(path, value) {
  writeAtomic(path, `${JSON.stringify(value, null, 2)}\n`);
}

// Writes under a temporary name first, then renames, so an interrupted write never leaves half a file.
export function writeAtomic(path, data) {
  writeFileSync(`${path}.tmp`, data);
  renameSync(`${path}.tmp`, path);
}

// A setting from the environment, or else from the .env file next to AGENTS.md. "" when it isn't set: an empty
// value counts as not set.
export function envValue(name) {
  if (process.env[name]) return process.env[name];
  const file = join(ROOT, ".env");
  if (existsSync(file)) {
    for (const line of readFileSync(file, "utf8").split("\n")) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      const value = match?.[1] === name ? match[2].replace(/^["']|["']$/g, "").trim() : "";
      if (value) return value;
    }
  }
  return "";
}

export function env(name) {
  const value = envValue(name);
  if (!value) fail(`${name} is not set. Put your key after "${name}=" in the .env file next to AGENTS.md.`);
  return value;
}

export function run(command, args, options = {}) {
  const result = spawnSync(command, args, { encoding: "utf8", maxBuffer: 1 << 28, ...options });
  if (result.error) fail(`${command} could not start: ${result.error.message}`);
  if (result.status !== 0 && !options.allowFailure) {
    fail(`${command} failed:\n${(result.stderr || result.stdout || "").slice(-1800)}`);
  }
  return result;
}

export function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

// Marks tie the picture to a moment in the voice. In scenes.json they are written as {key}, which says
// the word "key", or {key|spoken words}. The key stays the same when the words are translated.
const MARK = /\{([A-Za-z][\w-]*)(?:\|([^{}]+))?\}/g;

// A pause in the voice, written in a scene's text as {pause 1.5}: the voice waits that many seconds there.
const PAUSE = /\s*\{pause\s+(\d+(?:\.\d+)?)\}\s*/g;

// A scene's text without its pauses: the words and the marks.
const unpaused = (scene) => (scene.text ?? "").replace(PAUSE, " ").trim();

const wordCount = (text) => spoken(text).split(/\s+/).filter(Boolean).length;

export function spoken(text) {
  return text.replace(MARK, (_, key, words) => words ?? key);
}

// The spoken text of every scene, joined the way the voice reads it. A scene without words adds nothing.
export function script(scenes) {
  return scenes.map((scene) => spoken(unpaused(scene))).filter(Boolean).join(" ");
}

// How many words each scene says.
export const sceneWords = (scene) => wordCount(unpaused(scene));

// Where the voice of a video is silent on purpose, in order: the pauses in the text of its scenes, and its scenes
// without words, which give their length in "seconds". word: the place in the whole script, by how many words come
// before it. scene: the scene the silence belongs to. wordless: the silence is the whole scene.
// The words stay the same, so a change here needs new timing, not a new voice.
export function silencePlan(scenes) {
  const plan = [];
  let word = 0;
  for (const scene of scenes) {
    if (!sceneWords(scene)) {
      if (typeof scene.seconds !== "number" || !Number.isFinite(scene.seconds) || scene.seconds <= 0) {
        fail(`Scene "${scene.id}" in scenes.json has no words, so it needs "seconds": how long it runs, a number above 0.`);
      }
      plan.push({ word, seconds: scene.seconds, scene: scene.id, wordless: true });
      continue;
    }
    let from = 0;
    const text = scene.text;
    for (const found of text.matchAll(PAUSE)) {
      word += wordCount(text.slice(from, found.index));
      from = found.index + found[0].length;
      const seconds = Number(found[1]);
      if (seconds > 0) plan.push({ word, seconds, scene: scene.id });
    }
    word += wordCount(text.slice(from));
  }
  return plan;
}

// Which words each mark covers, counted across the whole script.
export function readMarks(scenes) {
  const tagged = scenes.map(unpaused).filter(Boolean).join(" ").replace(MARK, (_, key, words) => `\u0001${key}\u0002${words ?? key}\u0003`);
  const marks = {};
  let open = null;
  tagged.split(/\s+/).filter(Boolean).forEach((token, index) => {
    const start = token.match(/\u0001([^\u0002]+)\u0002/);
    if (start) {
      if (marks[start[1]]) fail(`The mark {${start[1]}} is used twice in scenes.json. Give each mark its own key.`);
      open = start[1];
      marks[open] = { first: index, last: index };
    }
    if (open) marks[open].last = index;
    if (token.includes("\u0003")) open = null;
  });
  return marks;
}

// ---- What each result is made from. Every result remembers its inputs, so an out-of-date one is caught.

// The SHA-256 of a file, or null when there is no such file.
export function fileHash(path) {
  return existsSync(path) ? createHash("sha256").update(readFileSync(path)).digest("hex") : null;
}

// The language of a video, from "language" in brief.json: a language tag such as "en" or "pt-BR". English when
// the brief gives none. The voice speaks it, and the picture writes its numbers and their words in it.
export function videoLanguage(brief) {
  const language = String(brief?.language || "en").trim().toLowerCase();
  try {
    Intl.getCanonicalLocales(language);
  } catch {
    fail(`"language" in brief.json is "${brief.language}", which is not a language tag. Use one such as "en", "es", or "pt-br".`);
  }
  return language;
}

// What the voice is made from: the spoken words, the voice and its settings, and the language.
// A change to any of them needs a new voice.
export function voicePlan(dir) {
  const brief = readJson(join(dir, "brief.json"));
  const { voice } = readJson(join(dir, "direction.json"));
  if (!voice?.id) fail("direction.json needs voice.id.");
  const { scenes } = readJson(join(dir, "scenes.json"));
  // Marks such as {cam} are for the picture. The voice reads only the words.
  const text = script(scenes);
  const settings = { stability: voice.stability ?? 0.5, similarity_boost: voice.similarity ?? 0.75 };
  const model = voice.model ?? "eleven_v4";
  const language = videoLanguage(brief);
  // English is the default, and English voices made before the language counted keep their key.
  const key = { text, id: voice.id, model, settings, ...(language === "en" ? {} : { language }) };
  const fingerprint = createHash("sha256").update(JSON.stringify(key)).digest("hex");
  return { text, id: voice.id, model, settings, language, fingerprint };
}

// Whether the saved voice was made from the current words, voice, and language,
// and whether the saved audio and its word timing come from the same voiceover.
export function voiceState(dir, plan = voicePlan(dir)) {
  const audioPath = join(dir, "audio", "voice.mp3");
  const rawPath = join(dir, "audio", "voice.alignment.json");
  if (!existsSync(audioPath) || !existsSync(rawPath)) return { ok: false, missing: true, reason: "There is no voice yet" };
  const raw = readJson(rawPath);
  const audio = fileHash(audioPath);
  if (raw.fingerprint !== plan.fingerprint) {
    return { ok: false, reason: "The words, the voice, or the language changed after the voice was made" };
  }
  // A voice saved before audio hashes were kept has no hash to compare. It is trusted once and gets one.
  if (raw.audio !== undefined && raw.audio !== audio) {
    return { ok: false, reason: "The saved audio and its word timing come from different voiceovers" };
  }
  return { ok: true, raw, audio, legacy: raw.audio === undefined };
}

// ---- Videos without a voice. Their direction.json says "voiceless": true. Nothing is spoken: each scene in
// scenes.json gives its length in "seconds", and tools/timing.mjs writes timing.json from those lengths.

export function isVoiceless(dir) {
  const path = join(dir, "direction.json");
  return existsSync(path) && readJson(path).voiceless === true;
}

// The tool that writes a video's timing: from the voiceover, or from the scene lengths.
export const timingTool = (dir) => (isVoiceless(dir) ? "timing" : "voice");

// What the timing of a video without a voice is made from: each scene's id and length, in order.
// A change to any of them needs new timing. Other fields of a scene don't move the timing.
export function planFingerprint(scenes) {
  const list = (Array.isArray(scenes) ? scenes : []).map((scene) => [scene?.id ?? null, scene?.seconds ?? null]);
  return createHash("sha256").update(JSON.stringify(list)).digest("hex");
}

// The scenes of a video without a voice, checked: each needs its own id and a length above 0 seconds.
export function scenePlan(scenes) {
  if (!Array.isArray(scenes) || !scenes.length) fail('scenes.json needs "scenes": a list with at least one scene.');
  const problems = [];
  const seen = new Set();
  scenes.forEach((scene, index) => {
    const id = scene?.id;
    if (typeof id !== "string" || !id.trim()) {
      problems.push(`Scene ${index + 1} needs an "id".`);
      return;
    }
    if (seen.has(id)) problems.push(`Two scenes are named "${id}". Give each scene its own id.`);
    seen.add(id);
    if (typeof scene.seconds !== "number" || !Number.isFinite(scene.seconds) || scene.seconds <= 0) {
      problems.push(`Scene "${id}" needs "seconds": how long it runs, a number above 0.`);
    }
  });
  if (problems.length) fail(`scenes.json can't be timed:\n${problems.map((line) => `- ${line}`).join("\n")}`);
  return { scenes: scenes.map(({ id, seconds }) => ({ id, seconds })), fingerprint: planFingerprint(scenes) };
}

// Whether timing.json was made from the current words and the saved audio, or, for a video without a voice,
// from the current scene lengths.
export function timingState(dir, timing = readJson(join(dir, "timing.json")), scenes = readJson(join(dir, "scenes.json")).scenes) {
  if (isVoiceless(dir)) {
    if (timing.plan === undefined) return { ok: false, reason: "timing.json was not written from the scene lengths" };
    if (timing.plan !== planFingerprint(scenes)) {
      return { ok: false, reason: "The scenes or their lengths in scenes.json changed after the timing was written" };
    }
    return { ok: true };
  }
  if (timing.plan !== undefined) return { ok: false, reason: "timing.json was written from scene lengths, but this video has a voice" };
  if (timing.text !== undefined && timing.text !== script(scenes)) {
    return { ok: false, reason: "The words in scenes.json changed after the voice was made" };
  }
  if (JSON.stringify(timing.pauses ?? []) !== JSON.stringify(silencePlan(scenes))) {
    return { ok: false, reason: "The pauses or the scenes without words in scenes.json changed after the word timing was made" };
  }
  if (timing.voice !== undefined && timing.voice !== fileHash(join(dir, "audio", "voice.mp3"))) {
    return { ok: false, reason: "The voice audio changed after the word timing was made" };
  }
  return { ok: true };
}

// Every file in a folder, as paths inside it. Files and folders whose names start with a dot are left out:
// the engine keeps its own notes in composition/.hyperframes/.
function listFiles(folder, prefix = "") {
  const files = [];
  for (const name of readdirSync(folder).sort()) {
    if (name.startsWith(".")) continue;
    const path = join(folder, name);
    const file = prefix ? `${prefix}/${name}` : name;
    if (statSync(path).isDirectory()) files.push(...listFiles(path, file));
    else files.push(file);
  }
  return files;
}

// Every file a video is made from, with its hash: the project's own files, and the system's shared files
// it used, such as sound effects and the channel's music. assets/timing.js is left out: syncStage writes it
// from timing.json, scenes.json, and the language in brief.json, which are counted.
export function buildInputs(dir, shared) {
  const project = {};
  // Without a voice, direction.json also says whether the channel's music plays. A video in another language
  // than English writes its numbers in that language, so brief.json counts too. An English video leaves it
  // out, as videos made before the language reached the picture did.
  const own = ["scenes.json", "timing.json", "audio/voice.mp3", ...(isVoiceless(dir) ? ["direction.json"] : []), ...(pictureLanguage(dir) === "en" ? [] : ["brief.json"])];
  for (const file of own) project[file] = fileHash(join(dir, file));
  // With a voice, "musicLevel" and "musicFade" in direction.json change how the music is mixed. Each counts by its
  // value, and only when it is there, so a video mixed before it existed stays current.
  const direction = join(dir, "direction.json");
  const { musicLevel, musicFade } = !isVoiceless(dir) && existsSync(direction) ? readJson(direction) : {};
  if (musicLevel !== undefined) project[MUSIC_LEVEL_INPUT] = musicLevel;
  if (musicFade !== undefined) project[MUSIC_FADE_INPUT] = JSON.stringify(musicFade);
  for (const file of listFiles(join(dir, "composition"))) {
    if (file !== "assets/timing.js") project[`composition/${file}`] = fileHash(join(dir, "composition", file));
  }
  const system = Object.fromEntries(shared.map((file) => [file, fileHash(join(ROOT, file))]));
  return { project, system };
}

// How buildInputs names the music's level and fades of a video with a voice among the files it is made from.
export const MUSIC_LEVEL_INPUT = "direction.json: musicLevel";
export const MUSIC_FADE_INPUT = "direction.json: musicFade";
// What only the sound of a video is made from, among the project's inputs: the music's level and fades, and direction.json of a
// video without a voice, which says whether its music plays. Every shared input is a sound effect, a list of them,
// or the music. The rest makes the picture. The voice counts as the picture's too: the word timing comes from it.
const SOUND_INPUTS = new Set([MUSIC_LEVEL_INPUT, MUSIC_FADE_INPUT, "direction.json"]);

// The inputs of the picture that differ between a build record and the project now. When there are none, only the
// sound changed, and node tools/render.mjs <project-name> --sound-only mixes it again over the picture already made.
export function pictureChanges(record, now) {
  const keys = new Set([...Object.keys(record.project), ...Object.keys(now.project)]);
  return [...keys].filter((file) => !SOUND_INPUTS.has(file) && record.project[file] !== now.project[file]);
}

// Whether output/video.mp4 is the file the last render made, and the project still holds the files it was made from.
export function buildState(dir) {
  const video = join(dir, "output", "video.mp4");
  const recordPath = join(dir, "output", "build.json");
  if (!existsSync(video)) return { ok: false, reason: "There is no video yet" };
  if (!existsSync(recordPath)) return { ok: false, reason: "The video has no build record, so nothing ties it to the project's files" };
  const record = readJson(recordPath);
  if (fileHash(video) !== record.video) return { ok: false, reason: "output/video.mp4 is not the file the last render made" };
  const now = buildInputs(dir, Object.keys(record.system));
  const changed = [];
  for (const side of ["project", "system"]) {
    for (const file of new Set([...Object.keys(record[side]), ...Object.keys(now[side])])) {
      if (record[side][file] !== now[side][file]) changed.push(file);
    }
  }
  if (changed.length) {
    const named = changed.slice(0, 6).join(", ") + (changed.length > 6 ? ` and ${changed.length - 6} more` : "");
    return { ok: false, reason: `Changed since the render: ${named}`, changed, soundOnly: !pictureChanges(record, now).length };
  }
  // picture: the build whose picture the video shows. A video whose sound was mixed again keeps an earlier one's.
  const build = record.video.slice(0, 12);
  return { ok: true, build, picture: record.picture ?? build };
}

// ---- What a video's picture is built on. Every project holds its own copy of three parts of the system:
// the stage, which every video shares, the style's world, and the style's look. A copy keeps a video building
// after the system is updated. composition/built-on.json names the version of each part.

const BUILT_ON = "built-on.json";
// Where each part's copy sits in composition/assets.
const PART_FOLDERS = { stage: "stage", world: "world", style: "look" };

// A short hash of every file in a folder. The stage's page is left out: each project fills in its own.
export function folderFingerprint(folder) {
  const hash = createHash("sha256");
  for (const file of listFiles(folder)) {
    if (file !== "index.html") hash.update(file).update(readFileSync(join(folder, file)));
  }
  return hash.digest("hex").slice(0, 12);
}

// The three parts a style's videos are built on, as they are in the system now.
export function pictureParts(styleId) {
  const styleDir = styleFolder(styleId) ?? fail(noStyle(styleId));
  const style = readJson(join(styleDir, "style.json"));
  const worldDir = join(ROOT, "worlds", String(style.world));
  if (!style.world || !existsSync(join(worldDir, "world.json"))) fail(`style.json of "${styleId}" must name its world, a folder in worlds/.`);
  const world = readJson(join(worldDir, "world.json"));
  const stage = readJson(join(ROOT, "stage", "stage.json"));
  return {
    stage: { folder: join(ROOT, "stage"), version: stage.version },
    world: { folder: worldDir, id: world.id, version: world.version, picture: world.picture, coverArea: world.coverArea },
    style: { folder: join(styleDir, "look"), id: style.id, version: style.version, starter: join(styleDir, "scene.js") },
  };
}

// What a custom style has to catch up with. Its builtFor in style.json names the versions of the stage and the
// world it was last made to work with. The first number of a version goes up only when a style that worked has to be
// changed, and library/style-changes.json says how. Gives { recorded, behind: [{ part, from, to, changes }] }. A system
// style comes with the system it works on, so it is never behind.
export function styleState(styleId) {
  if (!isCustomStyle(styleId)) return { recorded: true, behind: [] };
  const { builtFor } = readJson(join(CUSTOM_STYLES, styleId, "style.json"));
  const parts = pictureParts(styleId);
  if (!builtFor?.stage || !builtFor?.world) return { recorded: false, behind: [] };
  const lines = readJson(join(ROOT, "library", "style-changes.json"));
  const first = (version) => Number(String(version).split(".")[0]);
  const behind = ["stage", "world"].flatMap((part) => {
    const [from, to] = [builtFor[part], parts[part].version];
    if (first(to) <= first(from)) return [];
    const changes = (lines[part === "stage" ? "stage" : parts.world.id] ?? []).filter(({ version }) => first(version) > first(from) && first(version) <= first(to));
    return [{ part: part === "stage" ? "stage" : `${parts.world.id} world`, from, to, changes: changes.map(({ change }) => change) }];
  });
  return { recorded: true, behind };
}

// Stops the tool when nothing can be made in a style yet. A custom style that has a defect, or that an update left
// behind, would give a broken picture, so it is put right before a project or a clip is made in it. A style nobody has
// checked is checked here. The check records the versions the style works with, so it runs once.
export function fitStyle(styleId) {
  if (!styleState(styleId).recorded) {
    console.log(`The style ${styleId} hasn't been checked yet. Checking it first.`);
    const { status } = spawnSync(process.execPath, [join(ROOT, "tools", "styles.mjs"), "check", styleId, "--record"], { cwd: ROOT, stdio: "inherit" });
    if (status !== 0) fail(`The style ${styleId} didn't pass its check, so nothing can be made in it yet. Fix the errors above in library/custom-styles/${styleId}/, as the make-style skill says, and run this again.`);
  }
  if (styleState(styleId).behind.length) fail(`The style ${styleId} was made for an earlier version of the system and has to be brought up to date first. node tools/styles.mjs ${styleId} says what to change, and the make-style skill says how.`);
}

// Copies the three parts into a new project's composition/ and records their versions.
export function copyPicture(dir, styleId) {
  const parts = pictureParts(styleId);
  const composition = join(dir, "composition");
  const assets = join(composition, "assets");
  const record = {
    about: "What this video's picture is built on. The folders in assets/ are copies made when the project was created, so the video keeps building after the system is updated. Nobody edits them.",
    created: new Date().toISOString().slice(0, 10),
  };
  for (const [name, part] of Object.entries(parts)) {
    cpSync(part.folder, join(assets, PART_FOLDERS[name]), { recursive: true, filter: (path) => !basename(path).startsWith(".") });
    record[name] = { ...(part.id ? { id: part.id } : {}), version: part.version, fingerprint: folderFingerprint(part.folder) };
  }
  // The page is the stage's, with the element the world draws into.
  const page = join(assets, PART_FOLDERS.stage, "index.html");
  writeFileSync(join(composition, "index.html"), readFileSync(page, "utf8").replace("<!-- picture -->", parts.world.picture));
  rmSync(page);
  // The style's starter scene, which the video's own scene replaces.
  cpSync(parts.style.starter, join(assets, "scene.js"));
  writeJson(join(composition, BUILT_ON), record);
  return record;
}

// Takes the look of a project's style again, as the style is now, and leaves the video's own scene. It is for a style
// that is still being made along with the video. Gives the new record.
export function refreshLook(dir, styleId) {
  const { style } = pictureParts(styleId);
  const composition = join(dir, "composition");
  const target = join(composition, "assets", PART_FOLDERS.style);
  rmSync(target, { recursive: true, force: true });
  cpSync(style.folder, target, { recursive: true, filter: (path) => !basename(path).startsWith(".") });
  const record = readJson(join(composition, BUILT_ON));
  record.style = { id: style.id, version: style.version, fingerprint: folderFingerprint(style.folder) };
  writeJson(join(composition, BUILT_ON), record);
  return record;
}

// What a project's picture is built on, and which of its copies no longer match the record.
// A project made before versions were kept has no record.
export function builtOn(dir) {
  const path = join(dir, "composition", BUILT_ON);
  if (!existsSync(path)) return null;
  const record = readJson(path);
  const changed = Object.keys(PART_FOLDERS).filter((name) => folderFingerprint(join(dir, "composition", "assets", PART_FOLDERS[name])) !== record[name].fingerprint);
  const text = `style ${record.style.id} ${record.style.version}, world ${record.world.id} ${record.world.version}, stage ${record.stage.version}`;
  return { stage: record.stage, world: record.world, style: record.style, changed, text };
}

// ---- Clips: short scenes in another style that a flat video plays from its composition/clips/. tools/clip.mjs shoots
// them, and the project's clips.json records what each was shot from: the style, its world, and the stage, with their
// versions and fingerprints, the scene and its fingerprint, the length, the engine, the language, and, for a clip that
// follows the voice, the stretch of the voice. The record lies
// outside composition/, so it isn't among what the video is made from: only the clip's file is.

export const CLIPS_RECORD = "clips.json";
export const clipRecords = (dir) => (existsSync(join(dir, CLIPS_RECORD)) ? readJson(join(dir, CLIPS_RECORD)).clips ?? {} : {});

// Every clip of a project: its files in composition/clips/ and its records in clips.json.
export function clipNames(dir) {
  const folder = join(dir, "composition", "clips");
  const files = existsSync(folder) ? readdirSync(folder).filter((file) => file.endsWith(".mp4")).map((file) => basename(file, ".mp4")) : [];
  return [...new Set([...files, ...Object.keys(clipRecords(dir))])].sort();
}

// Where a clip's scene comes from, and its fingerprint: a scene file of the project, by its path from the project
// folder. null when the project has no such file.
// shared: the files beside a scene file that it imports, such as "./pill.js", with the ones they import in turn, each
// by its path from the project folder with its fingerprint, or null when there is no such file. outside: what it imports
// from anywhere else, which a clip can't take along.
export function clipScene(dir, scene) {
  const short = (path) => fileHash(path)?.slice(0, 12) ?? null;
  if (scene.endsWith(".js")) {
    const path = resolve(dir, scene);
    if (!path.startsWith(`${dir}/`) || !existsSync(path)) return null;
    const home = dirname(path);
    const shared = {};
    const outside = [];
    const follow = (from) => {
      for (const name of localImports(readFileSync(from, "utf8"))) {
        const next = resolve(dirname(from), name);
        const file = next.slice(dir.length + 1);
        if (!next.startsWith(`${home}/`)) outside.push(name);
        else if (next !== path && !(file in shared)) {
          shared[file] = short(next);
          if (shared[file]) follow(next);
        }
      }
    };
    follow(path);
    return { file: path.slice(dir.length + 1), path, home, fingerprint: short(path), shared: Object.fromEntries(Object.entries(shared).sort(([a], [b]) => a.localeCompare(b))), outside };
  }
  return null;
}

// The files a module imports by a path, such as "./pill.js". Comments are left out.
function localImports(code) {
  const plain = code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/.*$/gm, "$1");
  return [...plain.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)["'](\.{1,2}\/[^"']+)["']/g)].map((found) => found[1]);
}

// ---- A clip that follows the voice. tools/clip.mjs is told where in the video the clip starts, and hands its scene the
// words, marks, and scenes of that stretch, counted from the clip's own start. Its record keeps the fingerprint of what
// the scene was handed, so a clip whose words have moved since is caught.

// The time of a place in the video: a second, such as "27.8"; a scene of scenes.json or a mark, such as "sore", where it
// starts; "sore:end", where it ends; each with seconds added or taken away, such as "sore-0.15". Gives { time }, or
// { problem } in words.
export function clipPoint(point, { scenes, marks }) {
  const text = String(point).trim();
  if (/^\d+(\.\d+)?$/.test(text)) return { time: Number(text) };
  const find = (name) => {
    const atEnd = name.endsWith(":end");
    const key = atEnd ? name.slice(0, -4) : name;
    const spots = [scenes.find((scene) => scene.id === key), marks[key]].filter(Boolean).map(({ start, end }) => (atEnd ? end : start));
    if (spots.length === 2 && Math.abs(spots[0] - spots[1]) > 0.001) return { problem: `"${key}" is both a scene and a mark in scenes.json, at ${spots.map((time) => time.toFixed(2)).join(" and ")} s. Rename the mark` };
    return spots.length ? { time: spots[0] } : null;
  };
  const whole = find(text);
  if (whole) return whole;
  const shifted = text.match(/^(.+?)([+-]\d+(?:\.\d+)?)$/);
  const found = shifted && find(shifted[1]);
  if (found) return found.problem ? found : { time: found.time + Number(shifted[2]) };
  return { problem: `there is no scene or mark "${shifted ? shifted[1] : text}" in scenes.json. Scenes: ${scenes.map(({ id }) => id).join(", ")}. Marks: ${Object.keys(marks).join(", ") || "none"}` };
}

const CLIP_FPS = 30;
const thousandth = (value) => Math.round(value * 1000) / 1000;

// The stretch of the voice under a clip, in the clip's own seconds. from, to: places in the video, as clipPoint reads
// them; without to, the clip runs for seconds. Gives { start, seconds, slice }, or { problem }.
// The clip is a picture with edges of its own, so whatever it catches in part is cut at them: a scene that began before
// the clip starts at 0, and one that runs on past it ends with the clip. A mark the clip catches any of is there. A word
// is there when the middle of it sounds in the clip, so the tail of the word before a cut isn't taken for the first one.
export function clipTime(dir, { from, to, seconds }) {
  if (!existsSync(join(dir, "timing.json"))) return { problem: "the video has no word timing yet" };
  const timing = readJson(join(dir, "timing.json"));
  const marks = videoMarks(dir, timing, readJson(join(dir, "scenes.json")).scenes);
  const places = { scenes: timing.scenes, marks };
  const begin = clipPoint(from, places);
  const finish = to === undefined ? null : clipPoint(to, places);
  for (const found of [begin, finish]) if (found?.problem) return found;
  const start = thousandth(begin.time);
  if (start < 0 || start >= timing.duration) return { problem: `${from} is at ${start.toFixed(2)} s, and the video runs from 0 to ${timing.duration.toFixed(2)} s` };
  // Up to a place, the clip is as many whole frames long as it takes to get there.
  const length = thousandth(finish ? Math.ceil((finish.time - begin.time) * CLIP_FPS - 1e-6) / CLIP_FPS : seconds);
  if (!(length > 0)) return { problem: `${to} is at ${finish.time.toFixed(2)} s, not after ${from}, at ${start.toFixed(2)} s` };
  const end = start + length;
  const inside = (time) => thousandth(Math.min(Math.max(time - start, 0), length));
  const cut = (item) => ({ ...item, start: inside(item.start), end: inside(item.end) });
  // What the clip catches less than a frame of, it doesn't show.
  const caught = (item) => Math.min(item.end, end) - Math.max(item.start, start) > 1 / CLIP_FPS;
  const middle = (word) => (word.start + word.end) / 2;
  const first = timing.words.filter((word) => middle(word) < start).length;
  const spoken = timing.words.slice(first).filter((word) => middle(word) < end);
  const scenes = timing.scenes.filter(caught).map(cut);
  if (!scenes.length) return { problem: `no scene of the video shows between ${start.toFixed(2)} and ${end.toFixed(2)} s` };
  scenes[0].start = 0;
  scenes.at(-1).end = Math.max(scenes.at(-1).end, length);
  // A pause is kept by the place of its word among the clip's words.
  const pauses = (timing.pauses ?? [])
    .map((pause) => ({ ...pause, word: pause.word - first }))
    .filter((pause) => (pause.wordless ? scenes.some((scene) => scene.id === pause.scene) : pause.word >= 0 && pause.word <= spoken.length));
  const slice = {
    duration: length,
    ...(isVoiceless(dir) ? { voiceless: true } : {}),
    words: spoken.map(cut),
    marks: Object.fromEntries(Object.entries(marks).filter(([, mark]) => Math.min(mark.end, end) - Math.max(mark.start, start) > 0).map(([key, mark]) => [key, cut(mark)])),
    scenes,
    ...(pauses.length ? { pauses } : {}),
  };
  return { start, seconds: length, slice };
}

// The fingerprint of a clip's stretch of the voice. Of the marks only those named count: the ones the clip was shot
// with. So a mark added later for another part of the picture leaves the clip as it is, and one that moved doesn't.
export function clipTimePrint(slice, marks) {
  const kept = Object.fromEntries([...marks].sort().map((key) => [key, slice.marks[key] ?? null]));
  return createHash("sha256").update(JSON.stringify({ ...slice, marks: kept })).digest("hex").slice(0, 12);
}

// The parts of the system a clip of a style is shot on now, as its record names them.
export function clipParts(styleId) {
  const parts = pictureParts(styleId);
  return {
    style: { id: parts.style.id, version: parts.style.version, fingerprint: folderFingerprint(parts.style.folder) },
    world: { id: parts.world.id, version: parts.world.version, fingerprint: folderFingerprint(parts.world.folder) },
    stage: { version: parts.stage.version, fingerprint: folderFingerprint(parts.stage.folder) },
  };
}

// What a clip is now. ok: its file is the one its record names, shot on the system as it is. stale: the file is the
// recorded one, but the parts, the scene, the engine, or the video's language changed since; the clip still plays as it
// was shot, and shooting it again brings it up to date. moved: it was shot on a stretch of the voice, and the words,
// marks, or scenes there are no longer where they were, so what happens in it misses its words: the video can't be made
// until it is shot again. replaced: the file is not the one its record names. missing:
// the record names a clip with no file. own: a file without a record, such as the user's own footage.
export function clipState(dir, name) {
  const video = join(dir, "composition", "clips", `${name}.mp4`);
  const record = clipRecords(dir)[name];
  if (!record) return { name, own: true, reason: "not shot by tools/clip.mjs: no record in clips.json" };
  if (!existsSync(video)) return { name, record, missing: true, reason: "clips.json names it, and it has no file" };
  if (fileHash(video) !== record.clip) return { name, record, replaced: true, reason: "its file is not the one clips.json records: it was replaced after it was shot" };
  const moved = record.time ? clipMoved(dir, record) : null;
  if (moved) return { name, record, moved: true, reason: moved };
  if (!styleFolder(record.style.id)) return { name, record, stale: true, reason: `its style ${record.style.id} is no longer in the library` };
  const now = clipParts(record.style.id);
  const changes = [];
  for (const part of ["style", "world", "stage"]) {
    const label = part === "stage" ? "stage" : `${part} ${now[part].id}`;
    if (record[part].version !== now[part].version) changes.push(`${label} ${record[part].version} → ${now[part].version}`);
    else if (record[part].fingerprint !== now[part].fingerprint) changes.push(`${label} ${now[part].version} changed without a new version`);
  }
  const scene = clipScene(dir, record.scene.file);
  if (!scene) changes.push(`its scene file ${record.scene.file} is missing`);
  else if (scene.fingerprint !== record.scene.fingerprint) changes.push(`its scene file ${record.scene.file} changed`);
  // The files the scene shares with others. A clip shot before a scene could have them has none in its record.
  const before = record.scene.shared ?? {};
  const shared = scene?.shared ?? {};
  for (const file of scene ? new Set([...Object.keys(before), ...Object.keys(shared)]) : []) if (before[file] !== shared[file]) changes.push(`${file}, which its scene uses, changed`);
  if (record.engine !== engineVersion()) changes.push(`engine ${record.engine} → ${engineVersion()}`);
  if (record.language !== pictureLanguage(dir)) changes.push(`the video's language ${record.language} → ${pictureLanguage(dir)}`);
  return changes.length ? { name, record, stale: true, reason: `shot on an older system: ${changes.join(", ")}` } : { name, record, ok: true };
}

// Why a clip shot on a stretch of the voice no longer fits it, or null when it does.
function clipMoved(dir, record) {
  const { from, to, start, marks, fingerprint } = record.time;
  const now = clipTime(dir, { from, to, seconds: record.seconds });
  if (now.problem) return `it was shot from ${from}${to === undefined ? "" : ` to ${to}`} of the voice, and now ${now.problem}`;
  if (clipTimePrint(now.slice, marks) === fingerprint) return null;
  const place = `${start.toFixed(2)} to ${(start + record.seconds).toFixed(2)} s`;
  return `the voice under it changed since it was shot: it was shot on ${place}${now.start !== start || now.seconds !== record.seconds ? `, and now it stands on ${now.start.toFixed(2)} to ${(now.start + now.seconds).toFixed(2)} s` : ", and words there moved"}`;
}

// The clips of a project whose words have moved since they were shot: the video is out of date while there are any.
// The same form as the other states of what a video is made from.
export function clipsState(dir) {
  const moved = Object.keys(clipRecords(dir)).map((name) => clipState(dir, name)).filter((state) => state.moved);
  if (!moved.length) return { ok: true, timed: Object.values(clipRecords(dir)).some((record) => record.time) };
  return { ok: false, timed: true, names: moved.map(({ name }) => name), reason: moved.map(({ name, reason }) => `Clip ${name}: ${reason}`).join("; ") };
}

// ---- The quality report. Its visual review belongs to one picture: the video build named at the top, or the
// picture build under it when only the sound was mixed again since.

export const REVIEW_HEADING = "## Visual review";
export const EARLIER_HEADING = "## Earlier visual review";
export const REVIEW_PLACEHOLDER = "Not written for this render yet. Look at every review sheet, then replace this line with the review.";

export function reportParts(text) {
  const part = (heading, next) => {
    const start = text.indexOf(heading);
    if (start < 0) return null;
    const body = text.slice(start + heading.length);
    const end = next ? body.indexOf(next) : -1;
    return (end >= 0 ? body.slice(0, end) : body).trim();
  };
  return {
    build: text.match(/^Video build: `([0-9a-f]+)`/m)?.[1] ?? null,
    // The build whose picture the review looked at, when only the sound was mixed again since: see buildState.
    picture: text.match(/^Picture build: `([0-9a-f]+)`/m)?.[1] ?? null,
    review: part(REVIEW_HEADING, EARLIER_HEADING),
    earlier: part(EARLIER_HEADING),
  };
}

// The language the picture writes its numbers and their words in: the video's language, or English for a
// project without a brief.
export const pictureLanguage = (dir) => (existsSync(join(dir, "brief.json")) ? videoLanguage(readJson(join(dir, "brief.json"))) : "en");

// The checks a project's channel asks of its pictures: "checks" in the channel's channel.json, or none. A project
// outside a channel folder gets only the checks for defects.
export function channelChecks(dir) {
  const path = join(channelOf(dir), "channel.json");
  if (!existsSync(path)) return {};
  const checks = readJson(path).checks ?? {};
  if (typeof checks !== "object" || Array.isArray(checks)) fail(`"checks" in ${path} must be an object: the name of each check the channel asks for, and its numbers.`);
  return checks;
}

// When each mark of scenes.json is spoken. Marks are moments in the voice: a video without one has none, and neither
// does a mark on words the timing doesn't have, when it is older than the words.
function videoMarks(dir, timing, scenes) {
  const marks = {};
  for (const [key, { first, last }] of Object.entries(isVoiceless(dir) ? {} : readMarks(scenes))) {
    if (timing.words[first] && timing.words[last]) marks[key] = { start: timing.words[first].start, end: timing.words[last].end };
  }
  return marks;
}

// Gives the picture everything it reads: word timing, marks, label text, the video's language, and the real
// length. Run before every preview and render, so edits to scenes.json always show up.
// extra adds fields for one capture, such as { cover: true } for the frame a cover is cut from.
export function syncStage(dir, extra = {}) {
  const timing = readJson(join(dir, "timing.json"));
  const { scenes, labels = {} } = readJson(join(dir, "scenes.json"));
  const timed = timingState(dir, timing, scenes);
  if (!timed.ok) fail(`${timed.reason}. Run: node tools/${timingTool(dir)}.mjs ${basename(dir)}`);
  const marks = videoMarks(dir, timing, scenes);
  // The stage formats numbers, and picks the word that goes with each, in the video's language. The checks the
  // channel asks of its pictures, from "checks" in its channel.json, go along: the scene checks run them besides
  // the checks for defects. They change no frame, so a video doesn't count them among what it is made from.
  const stage = { ...timing, labels, marks, language: pictureLanguage(dir), checks: channelChecks(dir), ...extra };
  writeFileSync(join(dir, "composition", "assets", "timing.js"), `export const TIMING = ${JSON.stringify(stage)};\n`);

  const pagePath = join(dir, "composition", "index.html");
  const page = readFileSync(pagePath, "utf8").replace(/data-duration="[\d.]+"/g, `data-duration="${timing.duration.toFixed(3)}"`);
  writeFileSync(pagePath, page);
  return stage;
}

export function hyperframes(dir, args, options = {}) {
  return engineIn(join(dir, "composition"), args, options);
}

// Runs the engine in any folder that holds a page to capture, such as a cover.
export function engineIn(folder, args, options = {}) {
  return run(process.execPath, [enginePath(), ...args], { cwd: folder, allowFailure: true, ...options });
}

// The engine's own script, which this Node.js runs. The launcher in node_modules/.bin is a link to it on macOS and
// Linux and a script for the command line on Windows, where a program can't start it.
function enginePath() {
  const folder = join(ROOT, "node_modules", "hyperframes");
  const about = join(folder, "package.json");
  if (!existsSync(about)) fail("The video engine isn't installed. Run: npm install");
  const { bin } = readJson(about);
  return join(folder, typeof bin === "string" ? bin : bin.hyperframes);
}

// Captures still frames of the page in `folder` and returns their paths, in the order of `times`.
export function snapshot(folder, times, output) {
  const shot = engineIn(folder, ["snapshot", "--at", times.map((value) => value.toFixed(2)).join(","), "--no-end", "--json", "--output", output]);
  let result;
  try {
    result = JSON.parse(shot.stdout.slice(shot.stdout.indexOf("{")));
  } catch {
    fail(`Snapshots failed:\n${(shot.stdout + shot.stderr).slice(-1200)}`);
  }
  if (!result.ok) fail(`Snapshots failed:\n${shot.stdout.slice(-1200)}`);
  return result.frames.map((frame) => frame.path);
}

// Marks in assets/timing.js that say what one run of the engine is for. A capture of frames alone turns the scene
// checks off with sceneChecks: false. The engine's check says checking: true, and the picture is drawn for it in one
// sharp pass. Each run sets its mark and takes it off when it is done. Should one stop halfway, its mark is taken off
// here, before any check, so no check runs without the scene checks and no mark of a check stays behind.
function pageMarks(dir, marks = {}) {
  const path = join(dir, "composition", "assets", "timing.js");
  const prefix = "export const TIMING = ";
  const text = existsSync(path) ? readFileSync(path, "utf8") : "";
  if (!text.startsWith(prefix)) return;
  const { sceneChecks, checking, ...stage } = JSON.parse(text.slice(prefix.length).trim().replace(/;$/, ""));
  if (sceneChecks === undefined && checking === undefined && !Object.keys(marks).length) return;
  writeFileSync(path, `${prefix}${JSON.stringify({ ...stage, ...marks })};\n`);
}

// Runs the engine's check, which also runs the stage's scene checks.
export function engineCheck(dir) {
  pageMarks(dir, { checking: true });
  let result;
  try {
    result = hyperframes(dir, ["check"]);
  } finally {
    pageMarks(dir);
  }
  const lines = `${result.stdout}\n${result.stderr}`.split("\n").filter((line) => !/check: \w+ \d+\/\d+/.test(line));
  const errors = [];
  const warnings = [];
  const expected = [];
  for (const [n, line] of lines.entries()) {
    const found = line.match(/^\s*([✗⚠])\s+(?:t=[\d., ]+s\s+)?([a-z_]+)[: ]\s*(.*)$/);
    if (!found) continue;
    const [, mark, code, first] = found;
    // A message with line breaks, such as one that quotes a text of several lines, goes on at the left edge. What
    // the engine adds about it, such as where it is, stands indented.
    const rest = lines.slice(n + 1);
    const end = rest.findIndex((next) => !/^\S/.test(next));
    const text = [first, ...rest.slice(0, Math.max(end, 0))].join(" ");
    const message = text.startsWith("Scene check: ") ? text.slice(13) : `${code}: ${text}`;
    if (mark === "✗") errors.push(message);
    else if (EXPECTED[code]) expected.push(`${code} (${EXPECTED[code]})`);
    else warnings.push(message);
  }
  if (result.status !== 0 && !errors.length) errors.push(lines.slice(-12).join("\n"));
  return { ok: result.status === 0, errors, warnings, expected: [...new Set(expected)] };
}

// What the scene checks look at: the files the picture is made from and the checks the channel asks for. Run it after
// syncStage, which writes the page the checks read.
export function sceneFingerprint(dir) {
  return createHash("sha256").update(JSON.stringify({ files: buildInputs(dir, []).project, checks: channelChecks(dir) })).digest("hex");
}

// The version of the engine in node_modules. A new engine, with its own browser, can answer differently.
export function engineVersion() {
  const path = join(ROOT, "node_modules", "hyperframes", "package.json");
  return existsSync(path) ? readJson(path).version : null;
}

// Everything the answer of the scene checks depends on: the files the picture is made from, among them the project's
// copies of the stage, the world, and the look; the page's data as syncStage last wrote it, with the channel's checks;
// the engine's version; and how engineCheck reads the engine's answer.
function checkFingerprint(dir) {
  return createHash("sha256").update(JSON.stringify({
    scene: sceneFingerprint(dir),
    page: fileHash(join(dir, "composition", "assets", "timing.js")),
    engine: engineVersion(),
    reading: `${engineCheck}${JSON.stringify(EXPECTED)}`,
  })).digest("hex");
}

// The scene checks take from seconds to a few minutes. A pass is recorded with the fingerprint of what passed and all
// it reported, warnings and the lines the engine marks as errors without failing, so a tool that comes after, on the same files, gives that answer without running them again.
// A failed check leaves no record.
const CHECKED = join("output", "checked.json");
function recordCheck(dir, checked, fingerprint) {
  const path = join(dir, CHECKED);
  if (!checked.ok) return rmSync(path, { force: true });
  mkdirSync(dirname(path), { recursive: true });
  writeJson(path, { about: "The scene checks passed on these files, and reported this.", scene: fingerprint, errors: checked.errors, warnings: checked.warnings, expected: checked.expected });
}

// The answer of the last pass, when nothing it depends on changed since. Otherwise null.
function previousCheck(dir) {
  pageMarks(dir);
  const path = join(dir, CHECKED);
  if (!existsSync(path)) return null;
  let record;
  try {
    record = JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
  if (record.scene !== checkFingerprint(dir) || !Array.isArray(record.errors) || !Array.isArray(record.warnings) || !Array.isArray(record.expected)) return null;
  return { ok: true, errors: record.errors, warnings: record.warnings, expected: record.expected, before: true };
}

// The scene checks of a project, run after syncStage: the answer of the last pass when nothing changed since, or a
// new run, recorded when it passes.
export function sceneCheck(dir) {
  const before = previousCheck(dir);
  if (before) return before;
  const fingerprint = checkFingerprint(dir);
  const checked = engineCheck(dir);
  recordCheck(dir, checked, fingerprint);
  return checked;
}

export function printCheck({ ok, errors, warnings, expected, before }) {
  for (const message of errors) console.log(`ERROR    ${message}`);
  for (const message of warnings) console.log(`WARNING  ${message}`);
  if (expected.length) console.log(`Expected, no fix needed: ${expected.join("; ")}`);
  if (!ok) console.log(`${errors.length} errors. Fix them before you render.`);
  else if (before) console.log("Scene and engine checks passed. They passed on these same files before, so they were not run again.");
  else console.log("Scene and engine checks passed.");
}
