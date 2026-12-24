// Shoots a clip: a short scene in a style of its own, as a finished video file for the flat world's `video` element,
// so one video can show other styles while its own frame stays in its style.
// Usage:
//   node tools/clip.mjs <project-name> <clip-name> <style-id> <scene> <seconds>                     shoot a clip
//   node tools/clip.mjs <project-name> <clip-name> <style-id> <scene> <seconds> --from <place>      one that follows the voice
//   node tools/clip.mjs <project-name> <clip-name> <style-id> <scene> --from <place> --to <place>   the same, up to a place
//   node tools/clip.mjs <project-name> <clip-name> ... --frames <seconds> ...                       only frames of it, nothing shot
//   node tools/clip.mjs <project-name> <clip-name> --again                                          shoot it again from its record
//   node tools/clip.mjs <project-name> --again                                                      shoot again every clip not current
//   node tools/clip.mjs <project-name> --moved                                                      shoot again those whose words moved
//   node tools/clip.mjs <project-name>                                                              list the clips and whether each is current
// <scene> is a scene file of the project, by its path from the project folder, such as "clip-scenes/gears.js". It is
// written for the style's world, like a video's scene.js, and may export `labels`, the words its labels show. It may
// import files that lie beside it, such as "./pill.js" for a thing several clips show. beat("clip") in it is the whole
// length.
// <place> is where the clip stands in the video: a second, such as 27.8; a scene of scenes.json or a mark, where it
// starts, such as sore; its end, sore:end; each with seconds added or taken away, such as sore-0.15. With --from, the
// clip's scene gets the voice of that stretch: mark(), word(), and beat() answer in the clip's own seconds, and the
// frame keeps the captions' place free, as in any video with a voice. The video that plays the clip draws the captions,
// so the clip doesn't show them, and its checks measure them. A scene the clip catches in part is cut at its edges. A
// clip named by scenes and marks finds its stretch again when it is shot again after the voice changes.
// --frames saves stills of the clip at those of its seconds, in preview/clips/<clip-name>/, to look at before it is
// shot. The clip's own record gives what isn't named.
// The clip lands in composition/clips/<clip-name>.mp4: 1080x1920, 30 frames a second, no sound, and a key frame every
// 10 frames, so the video that plays it finds each frame fast. The project's clips.json records what each clip was shot
// from: the style, its world, and the stage, with their versions and fingerprints, the scene and the files it imports
// with their fingerprints, the length, the engine, and, with --from, the stretch of the voice. When the words there move,
// the clip is out of date and the video that plays it can't be rendered until it is shot again. The record lies outside composition/, so it isn't among what the video is made from: only the
// clip's file is. The same record on the same system shoots the same file, byte for byte, so a clip shot again on
// unchanged parts leaves the video that plays it current.
// A clip is a picture without sound: its scene is checked like a video's before it is shot. Nothing is paid for.
// A custom style nobody has checked yet is checked first. No clip is shot in one that fails the check or is behind.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import {
  CLIPS_RECORD, builtOn, clipNames, clipParts, clipRecords, clipScene, clipState, clipTime, clipTimePrint, copyPicture, engineCheck, engineVersion, fail, fileHash, fitStyle, hyperframes, noStyle,
  pictureLanguage, pictureParts, projectDir, run, snapshot, styleFolder, timingState, timingTool, writeJson,
} from "./lib.mjs";

// How a clip is saved. A key frame every 10 frames: the window that plays a clip looks for its frame before each
// frame of the video, and every look starts at the key frame before it. With one key frame for the whole clip, a
// video with clips renders about twice as slow; with one every 30 frames, a little slower than every 10, at half the
// size; with one in every frame, the clip is twice the size again.
const FPS = 30;
const KEY_EVERY = 10;
const SIZE = { width: 1080, height: 1920 };
const LONGEST = 60;

const usage = "Usage: node tools/clip.mjs <project-name> <clip-name> <style-id> <scene> <seconds> [--from <place>], or with --from <place> --to <place> in place of the seconds, or <project-name> [<clip-name>] --again, or <project-name> --moved for the clips whose words moved, or <project-name> alone to list its clips. --frames <seconds> ... saves frames of a clip and shoots nothing.";
const plain = [];
const options = {};
for (let args = process.argv.slice(2); args.length; ) {
  const arg = args.shift();
  if (arg === "--again" || arg === "--moved") options[arg.slice(2)] = true;
  else if (arg === "--from" || arg === "--to") {
    if (args[0] === undefined || args[0].startsWith("--")) fail(`Give ${arg} a place in the video: a second, a scene, or a mark, such as ${arg} 27.8 or ${arg} sore-0.15.`);
    options[arg.slice(2)] = args.shift();
  } else if (arg === "--frames") {
    options.frames = [];
    while (args.length && !args[0].startsWith("--")) options.frames.push(...args.shift().split(",").filter(Boolean).map(Number));
  } else if (arg.startsWith("--")) fail(`Unknown option ${arg}. ${usage}`);
  else plain.push(arg);
}
const { moved, from, to, frames } = options;
const again = options.again || moved;
const [slug, name, styleId, sceneArg, secondsArg] = plain;
if (!slug) fail(usage);
if (again && (frames || from !== undefined || to !== undefined || styleId)) fail("--again and --moved shoot a clip as its record names it. To change where it stands, its style, its scene, or its length, name them all, without it.");
if (to !== undefined && from === undefined) fail("--to needs --from: the clip runs from one place in the video to another.");
if (to !== undefined && secondsArg !== undefined) fail("Give the clip's length in seconds, or --to a place in the video, not both.");
if (frames && (!name || !frames.length || frames.some((time) => !Number.isFinite(time) || time < 0))) fail("Name the clip, and give --frames the seconds of it to look at, such as --frames 0.5 1.7.");
const dir = projectDir(slug);
const clips = join(dir, "composition", "clips");
const round = (value) => Math.round(value * 1000) / 1000;

// Where a scene comes from: a scene file of the project.
function sceneSource(scene) {
  const source = clipScene(dir, scene);
  if (!source) fail(`No scene file ${scene} in the project ${slug}. A clip's scene is a file of the project, ending in .js: give its path from the project folder, such as clip-scenes/gears.js.`);
  if (source.outside.length) fail(`${source.file} imports ${source.outside.join(", ")}. A clip's scene can take along only files that lie beside it, in ${relative(dir, source.home)}/.`);
  const missing = Object.keys(source.shared).filter((file) => !source.shared[file]);
  if (missing.length) fail(`${source.file} imports ${missing.join(", ")}, and there is no such file in the project.`);
  return source;
}

// The stretch of the voice a clip is shot on, or null for a clip that doesn't follow the voice.
function stretch(place, seconds) {
  if (!place) return null;
  if (!existsSync(join(dir, "timing.json"))) fail(`The video has no word timing yet, so a clip can't follow its voice. Make it first: node tools/${timingTool(dir)}.mjs ${slug}`);
  const timed = timingState(dir);
  if (!timed.ok) fail(`${timed.reason}. Run: node tools/${timingTool(dir)}.mjs ${slug}`);
  const found = clipTime(dir, { ...place, seconds });
  if (found.problem) fail(`The clip can't find its place in the video: ${found.problem}.`);
  return found;
}

const describe = (record) => `${record.style.id} ${record.style.version}, ${record.scene.file}, ${record.seconds} s${record.time ? ` from ${record.time.from}${record.time.to === undefined ? "" : ` to ${record.time.to}`}, ${record.time.start.toFixed(2)} s of the video` : ""}`;

// place: { from, to }, for a clip that follows the voice. stills: the seconds of the clip to take frames of, instead of
// shooting it.
async function shoot(clipName, styleIdNow, scene, asked, place = null, stills = null) {
  const started = Date.now();
  if (!/^[a-z0-9-]+$/.test(clipName)) fail("Use lowercase letters, digits, and hyphens in the clip name.");
  if (!styleFolder(styleIdNow)) fail(noStyle(styleIdNow));
  const voice = stretch(place, asked);
  const seconds = voice?.seconds ?? asked;
  if (!(seconds > 0 && seconds <= LONGEST)) fail(`Give the clip's length in seconds, more than 0 and at most ${LONGEST}, such as 3.`);
  // A clip plays only in the flat world's own picture.
  const project = builtOn(dir);
  if (project && project.world.id !== "flat") fail(`The project ${slug} is in the ${project.world.id} world. A clip plays only in the flat world's own picture, so a video in the ${project.world.id} world can't show it.`);

  const late = stills?.filter((time) => time > seconds) ?? [];
  if (late.length) fail(`The clip runs ${seconds} s, so it has no frame at ${late.join(", ")} s.`);

  fitStyle(styleIdNow);
  const parts = pictureParts(styleIdNow);
  const world = parts.world.id;
  const work = mkdtempSync(join(tmpdir(), `clip-${clipName}-`));
  try {
    copyPicture(work, styleIdNow);
    const composition = join(work, "composition");
    const assets = join(composition, "assets");
    const source = sceneSource(scene);
    let timed;
    let labels;
    const own = await import(pathToFileURL(source.path).href);
    if (typeof own.createWorld !== "function") fail(`The scene file ${source.file} exports no createWorld(kit): write it as a scene of the ${world} world, like a video's scene.js.`);
    timed = { id: "clip", start: 0, end: round(seconds), at: round(seconds / 2) };
    labels = typeof own.labels === "function" ? own.labels() : own.labels ?? {};
    copyFileSync(source.path, join(assets, "scene.js"));
    for (const file of Object.keys(source.shared)) {
      const target = join(assets, relative(source.home, join(dir, file)));
      if (existsSync(target) || target === join(assets, "timing.js")) fail(`${file} has the name of a file every picture has. Give it another name.`);
      mkdirSync(dirname(target), { recursive: true });
      copyFileSync(join(dir, file), target);
    }
    // A clip that follows the voice is a picture of a video with one. Any other has no words, and no captions under it.
    const timing = voice
      ? { ...voice.slice, labels, language: pictureLanguage(dir), clip: { from: voice.start } }
      : { duration: round(seconds), voiceless: true, words: [], scenes: [timed], labels, marks: {}, language: pictureLanguage(dir) };
    const told = (extra = {}) => writeFileSync(join(assets, "timing.js"), `export const TIMING = ${JSON.stringify({ ...timing, ...extra })};\n`);
    told();
    const page = join(composition, "index.html");
    writeFileSync(page, readFileSync(page, "utf8").replace(/data-duration="[\d.]+"/g, `data-duration="${timing.duration.toFixed(3)}"`));

    // The scene is checked like a video's: a clip with a defect would carry it into every video that plays it.
    const checked = engineCheck(work);
    for (const message of checked.ok ? [] : checked.errors) console.log(`ERROR    ${message}`);
    if (stills) {
      for (const message of checked.warnings) console.log(`WARNING  ${message}`);
      const folder = join(dir, "preview", "clips", clipName);
      rmSync(folder, { recursive: true, force: true });
      mkdirSync(folder, { recursive: true });
      told({ sceneChecks: false });
      snapshot(composition, stills, join(work, "stills")).forEach((still, index) => {
        const target = join(folder, `${stills[index].toFixed(2)}.png`);
        copyFileSync(still, target);
        console.log(`${stills[index].toFixed(2)} s of the clip${voice ? `, ${(voice.start + stills[index]).toFixed(2)} s of the video` : ""}: ${relative(dir, target)}`);
      });
      console.log(`Frames only: nothing was shot or recorded. ${checked.ok ? "The scene checks passed." : "The scene has errors, above: fix them before you shoot the clip."}`);
      return checked.ok;
    }
    if (!checked.ok) {
      fail(`The clip's scene has errors, so it was not shot. A scene written for another world than ${world} fails here too: ${styleIdNow} draws in the ${world} world.`);
    }
    for (const message of checked.warnings) console.log(`WARNING  ${message}`);

    const shot = join(work, "clip.mp4");
    const result = hyperframes(work, ["render", "--quality", "high", "--fps", String(FPS), "--keyframe-interval", String(KEY_EVERY / FPS), "--player-ready-timeout", "120000", "--output", shot]);
    if (result.status !== 0) fail(`The clip didn't render:\n${(result.stdout + result.stderr).slice(-1600)}`);
    const info = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-of", "json", shot]).stdout);
    const picture = info.streams.find((stream) => stream.codec_type === "video");
    if (picture?.width !== SIZE.width || picture?.height !== SIZE.height || picture?.r_frame_rate !== `${FPS}/1`) fail(`The clip came out ${picture?.width}x${picture?.height} at ${picture?.r_frame_rate}, not ${SIZE.width}x${SIZE.height} at ${FPS}.`);
    // A clip has no sound: should the engine give it a track, it is dropped without touching the picture.
    if (info.streams.some((stream) => stream.codec_type === "audio")) {
      run("ffmpeg", ["-v", "error", "-y", "-i", shot, "-map", "0:v", "-c", "copy", "-fflags", "+bitexact", `${shot}.mp4`]);
      renameSync(`${shot}.mp4`, shot);
    }

    // The clip and its record replace the old ones together; the clip goes in under a temporary name first.
    mkdirSync(clips, { recursive: true });
    const target = join(clips, `${clipName}.mp4`);
    const before = existsSync(target) ? fileHash(target) : null;
    copyFileSync(shot, `${target}.tmp`);
    renameSync(`${target}.tmp`, target);
    const record = {
      clip: fileHash(target),
      seconds: round(seconds),
      scene: { file: source.file, fingerprint: source.fingerprint, ...(Object.keys(source.shared).length ? { shared: source.shared } : {}) },
      ...(voice ? { time: { ...place, start: voice.start, marks: Object.keys(voice.slice.marks), fingerprint: clipTimePrint(voice.slice, Object.keys(voice.slice.marks)) } } : {}),
      ...clipParts(styleIdNow),
      engine: engineVersion(),
      language: pictureLanguage(dir),
      frames: { ...SIZE, fps: FPS, keyEvery: KEY_EVERY },
    };
    writeJson(join(dir, CLIPS_RECORD), {
      about: `What each clip in composition/clips/ was shot from. node tools/clip.mjs ${slug} <clip-name> --again shoots one again on the system as it is now; node tools/clip.mjs ${slug} lists which are current.`,
      clips: Object.fromEntries(Object.entries({ ...clipRecords(dir), [clipName]: record }).sort(([a], [b]) => a.localeCompare(b))),
    });
    const size = (statSync(target).size / 1048576).toFixed(2);
    const same = before === null ? "" : before === record.clip ? " The same file as before, byte for byte: a video that plays it stays current." : " It differs from the clip it replaced: render the video again.";
    console.log(`Clip ready in ${((Date.now() - started) / 1000).toFixed(1)} s: ${relative(dir, target)}, ${size} MB. Shot from ${describe(record)}.${same}`);
    console.log(`In the scene: { type: "video", src: "clips/${clipName}.mp4", ... }`);
    if (checked.warnings.length) console.log(`The clip's scene checks gave ${checked.warnings.length} warnings, above.`);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

// What the listing calls each state of a clip.
const MARKS = { ok: "CURRENT ", moved: "MOVED   ", stale: "OUTDATED", replaced: "REPLACED", missing: "MISSING ", own: "OWN     " };
const markOf = (state) => MARKS[Object.keys(MARKS).find((key) => state[key])];

const behindOf = (state) => state.moved || state.stale || state.replaced || state.missing;
// A clip as its record names it.
const recorded = ({ style, scene, seconds, time }) => [style.id, scene.file, seconds, time ? { from: time.from, ...(time.to === undefined ? {} : { to: time.to }) } : null];
const place = from === undefined ? null : { from, ...(to === undefined ? {} : { to }) };

if (again) {
  const targets = name ? [name] : clipNames(dir).filter((clipName) => {
    const state = clipState(dir, clipName);
    return moved ? state.moved : behindOf(state);
  });
  if (!targets.length) console.log(moved ? "Every clip that follows the voice stands on its words. Nothing to shoot." : "Every clip shot by this tool is current. Nothing to shoot.");
  for (const clipName of targets) {
    const record = clipRecords(dir)[clipName];
    if (!record) fail(`No record of the clip ${clipName} in clips.json: it can't be shot again. Shoot it: node tools/clip.mjs ${slug} ${clipName} <style-id> <scene> <seconds>`);
    await shoot(clipName, ...recorded(record));
  }
} else if (name) {
  // Frames of a clip that is already shot need only its name.
  const record = clipRecords(dir)[name];
  const known = frames && !styleId && !place && record;
  if (!known && (!styleId || !sceneArg || (secondsArg === undefined && to === undefined))) fail(frames && !styleId ? `No record of the clip ${name} in clips.json. Name its style, scene, and length too. ${usage}` : usage);
  const passed = await shoot(name, ...(known ? recorded(record) : [styleId, sceneArg, Number(secondsArg), place]), frames);
  if (passed === false) process.exit(1);
} else {
  // The list: every clip and what it is. It ends with an error code when one shot by this tool isn't current.
  const all = clipNames(dir).map((clipName) => clipState(dir, clipName));
  if (!all.length) console.log(`No clips in ${relative(dir, clips)} yet.`);
  for (const state of all) console.log(`${markOf(state)} ${state.name}${state.record ? `: ${describe(state.record)}` : ""}${state.ok ? "" : ` — ${state.reason}`}`);
  const behind = all.filter(behindOf);
  if (behind.length) {
    const off = behind.some((state) => state.moved);
    console.log(`\n${behind.length} of ${all.length} clips are not as shot on the system now. An outdated clip still plays as it was shot.${off ? ` A moved one misses its words, and the video can't be rendered until it is shot again: node tools/clip.mjs ${slug} --moved.` : ""} To shoot all of them again: node tools/clip.mjs ${slug} --again. It says for each clip whether the video needs a new render.`);
    process.exit(1);
  }
}
