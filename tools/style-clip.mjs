// Shoots the clip the library shows for a style: the style in motion, as the panel plays it.
// Usage: node tools/style-clip.mjs                              list the styles and what each has for the library
//        node tools/style-clip.mjs <style-id>                   shoot the clip and its sample into the style's folder
//        node tools/style-clip.mjs <style-id> --full            shoot it at full size instead, as clip-full.mp4
//        node tools/style-clip.mjs <style-id> --frames 0,4,8    only stills at those seconds, to look at; nothing is shot
// The clip's scene is clip/scene.js in the style's folder, with the files that lie beside it. It is written for the
// style's world, like a video's scene.js, and exports `seconds`, how long the clip is. A style without that folder is
// shot from its starter scene, scene.js, for 10 seconds. The scene has no voice, and beat("clip") in it is the whole
// length. It may export captions, [{ at, text }], as a video with a voice has them: each phrase starts at its second
// and its words light up one after another at a calm reading pace. The picture then leaves the captions their place.
// The clip lands beside style.json as clip.mp4: 720x1280, H.264, no sound, pressed to about 3 MB, so the library stays
// light. sample.jpg, the still the library is made of, is the clip's first frame.
// --full leaves those two as they are and saves the same shot as it came out, 1080x1920, as clip-full.mp4 beside them.
// That file is for looking at and stays on this computer.
// --frames saves stills in .work/style-clips/<style-id>/ and shoots nothing: look at them while the scene is written.
// The scene checks run as for a video. What they say is printed and stops nothing: a clip shows a style and tells no
// story, so the eye is its judge. A custom style is checked first, like before any video in it.
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CLIP_RULES, clipFaults } from "../panel/library.mjs";
import { ROOT, copyPicture, engineCheck, fail, fitStyle, hyperframes, isCustomStyle, noStyle, readJson, run, snapshot, styleFolder, styleIds } from "./lib.mjs";

const AIM = 3; // megabytes a clip is pressed to
const WORD = 0.34; // seconds a word of a caption is lit
const REST = 0.4; // seconds between the last word of a caption and the next one, so the two stay apart
const args = process.argv.slice(2);
const flag = (name) => {
  const at = args.indexOf(name);
  if (at < 0) return null;
  const [, value] = args.splice(at, 2);
  return value ?? "";
};
const full = args.includes("--full") && args.splice(args.indexOf("--full"), 1).length > 0;
const asked = flag("--frames");
const stills = asked === null ? null : asked.split(",").map(Number);
const unknown = args.find((arg) => arg.startsWith("--"));
if (unknown) fail(`Unknown option ${unknown}.`);
const [style] = args;
const megabytes = (path) => statSync(path).size / 1024 / 1024;
const sceneOf = (folder) => (existsSync(join(folder, "clip", "scene.js")) ? join(folder, "clip") : folder);

if (!style) {
  for (const id of styleIds()) {
    const folder = styleFolder(id);
    const clip = join(folder, "clip.mp4");
    const from = sceneOf(folder) === folder ? "its starter scene" : "clip/scene.js";
    const faults = existsSync(clip) ? clipFaults(clip).map(({ rule, is }) => (is ? `${rule}: ${is}` : rule)) : [];
    const has = existsSync(clip) ? `clip, ${megabytes(clip).toFixed(1)} MB${faults.length ? `, off: ${faults.join("; ")}` : ""}` : "no clip yet";
    console.log(`${id.padEnd(18)} ${has.padEnd(26)} shot from ${from}`);
  }
  console.log("\nShoot one: node tools/style-clip.mjs <style-id>");
  process.exit(0);
}

const folder = styleFolder(style);
if (!folder) fail(noStyle(style));
if (isCustomStyle(style)) fitStyle(style);
const home = sceneOf(folder);
const own = await import(`${pathToFileURL(join(home, "scene.js")).href}?${Date.now()}`).catch((error) => fail(`${relative(ROOT, join(home, "scene.js"))} doesn't run: ${error.message}`));
if (typeof own.createWorld !== "function") fail(`${relative(ROOT, join(home, "scene.js"))} has no createWorld(kit): a clip's scene is written like a video's scene.js, for the style's world.`);
const seconds = home === folder ? 10 : Number(own.seconds);
const [least, most] = CLIP_RULES.seconds;
if (!(seconds >= least && seconds <= most)) fail(`${relative(ROOT, join(home, "scene.js"))} has to say how long the clip is, ${least} to ${most} seconds: export const seconds = 12;`);
if (stills?.some((time) => !(time >= 0 && time <= seconds))) fail(`The clip is ${seconds} seconds long: --frames takes seconds from 0 to ${seconds}, such as --frames 0,${(seconds / 2).toFixed(0)},${seconds}`);

// The words of the captions with their seconds, as the timing of a voice gives them.
const captions = home === folder ? [] : own.captions ?? [];
const said = captions.flatMap(({ at, text }, index) => {
  const words = String(text ?? "").trim().split(/\s+/).filter(Boolean);
  const until = captions[index + 1]?.at ?? seconds;
  const pace = Math.min(WORD, (until - at - REST) / words.length);
  if (!words.length || !(at >= 0) || !(pace >= 0.15)) fail(`Caption ${index + 1} of the clip, "${text}", needs its second, at, and more time before ${captions[index + 1] ? "the next one" : "the clip ends"}: { at: 2.5, text: "A short phrase" }, in order.`);
  return words.map((word, i) => ({ text: word, start: at + i * pace, end: at + (i + 1) * pace }));
});

const started = Date.now();
const work = mkdtempSync(join(tmpdir(), `style-clip-${style}-`));
const ffmpeg = (...list) => run("ffmpeg", ["-v", "error", "-y", ...list]);
const world = readJson(join(folder, "style.json")).world;
try {
  copyPicture(work, style);
  const composition = join(work, "composition");
  const assets = join(composition, "assets");
  // The scene and the files beside it go where a video's scene lies. A starter scene is there already.
  if (home !== folder) {
    for (const name of readdirSync(home).filter((file) => file.endsWith(".js"))) {
      if (name !== "scene.js" && existsSync(join(assets, name))) fail(`clip/${name} has the name of a file of the picture itself. Give it another name.`);
      copyFileSync(join(home, name), join(assets, name));
    }
  }
  const labels = typeof own.labels === "function" ? own.labels() : own.labels ?? {};
  const timing = { duration: seconds, ...(said.length ? {} : { voiceless: true }), words: said, scenes: [{ id: "clip", start: 0, end: seconds, at: seconds / 2 }], labels, marks: {}, language: "en" };
  const told = (extra = {}) => writeFileSync(join(assets, "timing.js"), `export const TIMING = ${JSON.stringify({ ...timing, ...extra })};\n`);
  told();
  const page = join(composition, "index.html");
  writeFileSync(page, readFileSync(page, "utf8").replace(/data-duration="[\d.]+"/g, `data-duration="${seconds.toFixed(3)}"`));

  if (stills) {
    told({ sceneChecks: false });
    const target = join(ROOT, ".work", "style-clips", style);
    mkdirSync(target, { recursive: true });
    snapshot(composition, stills, join(work, "stills")).forEach((still, index) => {
      const file = join(target, `${stills[index].toFixed(2)}.jpg`);
      ffmpeg("-i", resolve(composition, still), "-vf", `scale=${CLIP_RULES.width}:-2`, "-q:v", "3", "-update", "1", file);
      console.log(relative(ROOT, file));
    });
    console.log(`\nStills of the clip of ${style}, ${((Date.now() - started) / 1000).toFixed(0)} s. Nothing is shot.`);
  } else {
    const checked = engineCheck(work);
    told();
    const shot = join(work, "shot.mp4");
    const made = hyperframes(work, ["render", "--quality", "high", "--fps", "30", "--player-ready-timeout", "120000", "--output", shot]);
    if (made.status !== 0 || !existsSync(shot)) fail(`The clip wasn't shot:\n${(made.stdout + made.stderr).slice(-2000)}`);

    if (full) {
      const large = join(folder, "clip-full.mp4");
      ffmpeg("-i", shot, "-map", "0:v", "-c", "copy", "-movflags", "+faststart", large);
      console.log(`\nThe clip of ${style} at full size: ${relative(ROOT, large)}`);
      console.log(`  ${seconds} seconds, 1080 by 1920, ${megabytes(large).toFixed(0)} MB, shot in ${((Date.now() - started) / 1000).toFixed(0)} s. It stays on this computer; the library keeps its small clip.`);
      rmSync(work, { recursive: true, force: true });
      process.exit(0);
    }

    // Good quality first, then worse, until the clip is about as light as the library wants it.
    const clip = join(folder, "clip.mp4");
    const pressed = join(work, "clip.mp4");
    let quality = 21;
    for (; ; quality += 2) {
      ffmpeg("-i", shot, "-map", "0:v", "-an", "-vf", `scale=${CLIP_RULES.width}:${(CLIP_RULES.width * 16) / 9}:flags=lanczos`, "-c:v", "libx264", "-preset", "slow", "-crf", String(quality), "-pix_fmt", "yuv420p", "-movflags", "+faststart", pressed);
      if (megabytes(pressed) <= AIM || quality >= 33) break;
    }
    copyFileSync(pressed, clip);
    ffmpeg("-i", shot, "-vf", `select=eq(n\\,0),scale=${CLIP_RULES.width}:-2`, "-frames:v", "1", "-q:v", "3", "-update", "1", join(folder, "sample.jpg"));

    // The loop. The clip starts again from its first frame, so the last frame should be as like the first as the
    // frames next to that seam are like each other. Frames in a row that are one drawing, as in a style that moves in
    // steps, say nothing about that: the nearest three changes on each side of the seam are taken.
    const frames = Math.round(seconds * 30);
    const small = (n, name) => ffmpeg("-i", shot, "-vf", `select=eq(n\\,${n}),scale=360:-2`, "-frames:v", "1", "-q:v", "3", "-update", "1", join(work, name));
    small(0, "first.jpg");
    small(frames - 1, "last.jpg");
    const likeness = (text) => [...text.matchAll(/All:([\d.]+)/g)].map((found) => Number(found[1]));
    const [seam] = likeness(run("ffmpeg", ["-v", "info", "-i", join(work, "last.jpg"), "-i", join(work, "first.jpg"), "-filter_complex", "ssim", "-f", "null", "-"], { allowFailure: true }).stderr);
    // FFmpeg reads ":" and "\" in a filter as its own signs, and a path on Windows has both: the file is named
    // without its folder, and FFmpeg runs in that folder.
    const stats = join(work, "steps.txt");
    run("ffmpeg", ["-v", "error", "-i", shot, "-filter_complex", "[0:v]scale=360:-2,split[a][b];[b]trim=start_frame=1,setpts=PTS-STARTPTS[c];[a][c]ssim=stats_file=steps.txt", "-f", "null", "-"], { cwd: work, allowFailure: true });
    const changes = existsSync(stats) ? likeness(readFileSync(stats, "utf8")).filter((value) => value < 0.9995) : [];
    const step = changes.length ? Math.min(...changes.slice(0, 3), ...changes.slice(-3)) : 1;
    const meets = seam >= step - 0.03;

    const weight = megabytes(clip);
    const faults = clipFaults(clip);
    console.log(`\nThe clip of ${style}: ${relative(ROOT, clip)}`);
    console.log(`  ${seconds} seconds, ${weight.toFixed(2)} MB at quality ${quality}${weight > AIM ? `. That is over the ${AIM} MB a clip aims at: a picture this busy doesn't press further` : ""}.`);
    console.log(`  Its first frame: ${relative(ROOT, join(folder, "sample.jpg"))}`);
    console.log(
      meets
        ? `  The loop closes: the last frame is as like the first (${seam.toFixed(3)}) as the frames next to them are like each other (${step.toFixed(3)}).`
        : `  The loop shows a jump: the last frame is less like the first (${seam.toFixed(3)}) than the frames next to them are like each other (${step.toFixed(3)}). Bring the scene back to where it starts, unless the clip is meant to end.`,
    );
    for (const message of checked.errors) console.log(`  Scene check, error: ${message}`);
    for (const message of checked.warnings) console.log(`  Scene check, note: ${message}`);
    if (faults.length) console.log(`  The library will say it is off: ${faults.map(({ rule, is }) => (is ? `${rule} (${is})` : rule)).join(", ")}.`);
    console.log(`  Shot in the ${world} world in ${((Date.now() - started) / 1000).toFixed(0)} s. See it in the library: node tools/panel.mjs`);
  }
} finally {
  rmSync(work, { recursive: true, force: true });
}
