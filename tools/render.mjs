// Checks the scene, renders the picture, and mixes it with the voice, the sound effects, and the music.
// Usage: node tools/render.mjs <project-name> [--sound-only]
// Run tools/sound.mjs first, so the sound effects and the music exist.
// It also writes output/build.json, what the video was made from, so the quality check can tell an out-of-date video.
// A video without a voice ("voiceless": true in direction.json) needs no voice: its timing comes from tools/timing.mjs.
// --sound-only mixes the sound again and keeps the picture of output/video.mp4, which takes seconds instead of a
// render. It is for a change to the sound alone: the music level, the music, or a sound effect's file. It refuses
// when anything the picture is made from changed since the last render, and asks for the full render.
import { existsSync, renameSync, rmSync } from "node:fs";
import { join, relative } from "node:path";
import { effectPath, mixVideo, musicPlan, sceneSounds, soundKit, trimStrikes } from "./audio.mjs";
import { ROOT, buildInputs, builtOn, clipsState, fail, fileHash, hyperframes, isVoiceless, pictureChanges, printCheck, projectDir, readJson, run, sceneCheck, syncStage, voiceState, writeJson } from "./lib.mjs";
import { clipIssues, clipPlan, printClipIssues } from "./seams.mjs";

const args = process.argv.slice(2);
const soundOnly = args.includes("--sound-only");
const slug = args.find((arg) => !arg.startsWith("--"));
const dir = projectDir(slug);
const record = join(dir, "output", "build.json");
const voiceless = isVoiceless(dir);
if (!voiceless) {
  const voiced = voiceState(dir);
  if (!voiced.ok) fail(`${voiced.reason}. Run: node tools/voice.mjs ${slug}`);
}
// It stops here when the timing is out of date: the words for a video with a voice, the scene lengths without one.
const timing = syncStage(dir);
// So are clips whose words have moved since they were shot: what happens in them would miss the voice.
const clips = clipsState(dir);
if (!clips.ok) fail(`${clips.reason}. Shoot it again: node tools/clip.mjs ${slug} --moved, then render.`);
const silent = join(dir, "output", "picture.mp4");
const final = join(dir, "output", "video.mp4");

// Rendering takes a while, so stop early if the scene or its sounds have errors. A picture kept as it is was
// checked when it was rendered. A pass on these same files, such as the preview's, counts.
const checked = soundOnly ? { ok: true, warnings: [] } : sceneCheck(dir);
if (!checked.ok) {
  printCheck(checked);
  fail("The scene has errors. Fix them in scene.js, brief.json, or scenes.json, then render again.");
}
if (!soundOnly) {
  const issues = clipIssues(dir, await clipPlan(dir, timing));
  if (issues.errors.length) {
    printClipIssues({ ...issues, warnings: [] });
    fail("The clips don't fit their places. Fix them, then render again.");
  }
}
const kit = soundKit(dir);
const events = await sceneSounds(dir, timing, kit);
// A single sound made before its strike was put at the start gets it now, so it lands on the picture.
trimStrikes(kit);

// What the video is made from, taken before rendering: the project's files and the shared sounds it uses.
const shared = [
  ...kit.files.map((file) => relative(ROOT, file)),
  ...[...new Set(events.filter((event) => event.sound !== undefined).map((event) => event.sound))].map((name) => relative(ROOT, effectPath(kit, name))),
  // A video without a voice that doesn't ask for music isn't made from it.
  ...(musicPlan(dir).wanted ? [relative(ROOT, kit.musicFile)] : []),
].filter((file) => existsSync(join(ROOT, file)));
const inputs = buildInputs(dir, shared);

// With --sound-only, the picture of the last render is kept: the video must be the one its record names, and
// nothing the picture is made from may have changed since.
let picture = null;
if (soundOnly) {
  const full = `Render it in full: node tools/render.mjs ${slug}`;
  if (!existsSync(final) || !existsSync(record)) fail(`There is no rendered video with its build record to keep the picture of. ${full}`);
  const last = readJson(record);
  if (fileHash(final) !== last.video) fail(`output/video.mp4 is not the file the last render made, so its picture can't be trusted. ${full}`);
  const changed = pictureChanges(last, inputs);
  if (changed.length) fail(`The picture is made from files that changed since the last render: ${changed.slice(0, 6).join(", ")}${changed.length > 6 ? ` and ${changed.length - 6} more` : ""}. ${full}`);
  picture = last.picture ?? last.video.slice(0, 12);
}

// The old record goes before the video is touched: if the render stops halfway, no record vouches for what is left.
rmSync(record, { force: true });
const started = Date.now();
if (soundOnly) {
  run("ffmpeg", ["-v", "error", "-y", "-i", final, "-map", "0:v", "-c", "copy", silent]);
} else {
  const result = hyperframes(dir, ["render", "--quality", "high", "--fps", "30", "--player-ready-timeout", "120000", "--output", silent]);
  if (result.status !== 0) fail(`Render failed:\n${(result.stdout + result.stderr).slice(-1600)}`);
}

// The new mix goes to its own file first, so the video is replaced only once the mix is whole.
const mixedVideo = join(dir, "output", "video.mixing.mp4");
const sound = mixVideo({ dir, timing, picture: silent, output: mixedVideo, events, kit });
renameSync(mixedVideo, final);
rmSync(silent);
// The versions of the stage, the world, and the style's look the picture is built on, for anyone reading the record.
const built = builtOn(dir);
const versions = built ? { style: `${built.style.id} ${built.style.version}`, world: `${built.world.id} ${built.world.version}`, stage: built.stage.version } : "not recorded: the project was made before versions were kept";
// picture: after --sound-only, the build whose picture the video keeps, so a review of that picture still holds.
writeJson(record, { about: "What output/video.mp4 was made from. tools/check.mjs compares it with the project's files.", video: fileHash(final), builtOn: versions, ...(picture ? { picture } : {}), ...inputs });
if (checked.warnings.length) console.log(`Engine warnings to review: ${checked.warnings.length}. Run tools/preview.mjs to see them.`);
const level = sound.musicLevel ? `, ${Math.abs(sound.musicLevel)} dB ${sound.musicLevel < 0 ? "quieter" : "louder"} than usual` : "";
if (voiceless) {
  const kinds = Object.entries(sound.sounds).map(([name, count]) => `${name === "tone" ? "plucked notes" : name} ${count}`).join(", ");
  console.log(`Sound: no voice, ${sound.effects} sound events${kinds ? ` (${kinds})` : ""}${sound.music ? ` and ${kit.ownMusic ? "its own" : "the channel's"} music` : ", no music"}. The whole mix was turned ${sound.level.gain} dB.`);
} else console.log(`Sound: ${sound.effects} effects${sound.music ? ` and ${kit.ownMusic ? "its own" : "the channel's"} music${level}` : ", no music"}.${sound.voiceOnTop ? ` The rest sits ${sound.voiceOnTop.under} dB under the voice.` : ""}`);
if (soundOnly) console.log(`Sound mixed again over the picture of video build ${picture} in ${((Date.now() - started) / 1000).toFixed(1)} s: ${final}`);
else console.log(`Video ready in ${((Date.now() - started) / 1000).toFixed(1)} s: ${final}`);
