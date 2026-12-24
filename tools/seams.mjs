// The clips a flat video plays over its whole frame, and the seams between them: the moments one clip gives way to
// another, or to the frame's own page, so the moments the picture changes its style. preview.mjs and review.mjs lay out
// the frame before and the frame after each seam side by side, and preview.mjs, review.mjs, render.mjs, and check.mjs
// say what is wrong with the clips in their places:
//   errors     a clip that follows the voice and stands at another moment than it was shot for, or that runs out before
//              it leaves the screen.
//   warnings   any other clip that runs out before it leaves the screen; a moment between two clips in which the page
//              flashes by; and a clip whose picture at a seam is nearly empty or nearly black.
// hold: true on the element says the clip is meant to stop on its last frame.
// What the two frames have to do with each other, such as whether a thing both show keeps its color and its place, no
// check sees: the sheet is for the eye.
import { existsSync } from "node:fs";
import { basename, dirname, extname, join } from "node:path";
import { spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { builtOn, clipRecords, clipTime, run } from "./lib.mjs";

const FPS = 30;
// A clip may end this much before it leaves the screen: rounding to whole frames, not a picture that stands still.
const SLACK = 0.08;
// How far a clip may stand from the moment it was shot for, in seconds.
const OFF = 1.5 / FPS;
// A page that shows between two clips for less than this is a flash, not a scene.
const FLASH = 0.2;
// A frame is judged at this size, in shades of grey. A point has detail when the shade steps by more than STEP to the
// next one. With fewer points than EMPTY the frame is a bare backdrop, and with its brightest shade under DARK it is
// black. A backdrop with a pattern of its own, such as a grid, has detail with nothing on it: that is for the eye.
const GRID = { width: 108, height: 192 };
const STEP = 6;
const EMPTY = 0.015;
const DARK = 40;

const at = (time) => `${time.toFixed(2)} s`;
const hundredth = (value, round) => Math.round(round(value * 100 + (round === Math.ceil ? -1e-6 : 1e-6))) / 100;

// The videos of a flat scene and the seams between those of the whole frame, or null for a picture that has no clip over
// its whole frame and none in a window, or whose scene can't run outside the page: the scene checks say why.
// stage: what syncStage gives. Each seam: { at, before, after, frames }, where before and after are the videos on
// screen on its two sides, or null for the frame's own page, and frames are the two moments to look at.
export async function clipPlan(dir, stage) {
  const assets = join(dir, "composition", "assets");
  const basis = builtOn(dir);
  if (basis?.world.id !== "flat") return null;
  let planned;
  let motion;
  try {
    const { build } = await import(pathToFileURL(join(assets, "stage", "build.js")).href);
    const { planElements } = await import(pathToFileURL(join(assets, "stage", "elements.js")).href);
    const { kit, world } = build(stage);
    planned = planElements(world, kit).elements;
    motion = kit.motion;
  } catch {
    return null;
  }
  const records = clipRecords(dir);
  const videos = planned.filter((element) => element.type === "video").map((element, order) => {
    const name = /^clips\/([^/]+)\.mp4$/.test(element.src) ? basename(element.src, extname(element.src)) : null;
    return {
      id: element.id, src: element.src, name, order, record: (name && records[name]) || null, start: element.start,
      from: element.from, until: element.until, whole: element.source?.place === "frame", hold: element.source?.hold === true,
      enters: element.enter === "none" ? 0 : motion.enter, leaves: element.exit === "none" ? 0 : motion.exit,
    };
  });
  if (!videos.length) return null;
  const whole = videos.filter((video) => video.whole).sort((a, b) => a.from - b.from || a.order - b.order);
  // The clip on top at a moment: the one that came in last.
  const top = (time) => whole.filter((video) => time >= video.from && time < video.until).at(-1) ?? null;
  const edges = [...new Set(whole.flatMap((video) => [video.from, video.until]))].filter((time) => time > 1e-3 && time < stage.duration - 1e-3).sort((a, b) => a - b);
  const seams = [];
  for (const time of edges) {
    const [before, after] = [top(time - 1e-4), top(time + 1e-4)];
    if (before === after) continue;
    // Before a clip that fades out over the page it starts to go, and after a clip that fades in it is fully there.
    const leaving = before && !after ? time - before.leaves : time;
    const settled = after && after.from === time ? time + after.enters : time;
    seams.push({ at: time, before, after, frames: [Math.max(0, hundredth(leaving - 0.6 / FPS, Math.floor)), Math.min(stage.duration - 0.01, hundredth(settled + 0.1 / FPS, Math.ceil))] });
  }
  return { videos, whole, seams, frameStyle: basis.style.id };
}

// The style on one side of a seam, and the clip that shows it.
export const sideOf = (plan, video) => (video ? { style: video.record?.style.id ?? "own file", clip: video.name ?? video.src } : { style: plan.frameStyle, clip: "the frame's page" });

// How much there is in a frame of a clip: detail, the share of points where its shade steps, and bright, a shade that
// only the brightest fiftieth of it passes. Null when the file has no such frame.
function look(file, time) {
  const { width, height } = GRID;
  const shot = spawnSync("ffmpeg", ["-v", "error", "-ss", Math.max(0, time).toFixed(3), "-i", file, "-frames:v", "1", "-vf", `scale=${width}:${height}:flags=area,format=gray`, "-f", "rawvideo", "-"], { maxBuffer: 1 << 24 });
  const shades = shot.stdout;
  if (shades?.length !== width * height) return null;
  let steps = 0;
  for (let y = 0; y < height - 1; y++) {
    for (let x = 0; x < width - 1; x++) {
      const i = y * width + x;
      if (Math.max(Math.abs(shades[i] - shades[i + 1]), Math.abs(shades[i] - shades[i + width])) > STEP) steps++;
    }
  }
  return { detail: steps / ((width - 1) * (height - 1)), bright: [...shades].sort((a, b) => a - b)[Math.floor(shades.length * 0.98)] };
}

// What is wrong with the clips of a video in their places: { errors, warnings }, in words.
export function clipIssues(dir, plan) {
  const errors = [];
  const warnings = [];
  if (!plan) return { errors, warnings };
  const slug = basename(dir);
  const files = new Map();
  const fileOf = (video) => join(dir, "composition", video.src);
  const lengthOf = (video) => {
    if (!files.has(video.src)) {
      const told = existsSync(fileOf(video)) ? Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nk=1:nw=1", fileOf(video)], { allowFailure: true }).stdout) : NaN;
      files.set(video.src, Number.isFinite(told) && told > 0 ? told : null);
    }
    return files.get(video.src);
  };

  // A clip shot on a stretch of the voice stands on that stretch. Shown again elsewhere, it may stand where it likes.
  const timed = new Map();
  for (const video of plan.videos) if (video.record?.time) timed.set(video.name, [...(timed.get(video.name) ?? []), video]);
  for (const [name, places] of timed) {
    const { from, to } = places[0].record.time;
    const shot = clipTime(dir, { from, to, seconds: places[0].record.seconds });
    if (shot.problem) continue; // the clip's own state says so
    const away = places.map((video) => video.from - video.start - shot.start);
    if (away.some((gap) => Math.abs(gap) <= OFF)) continue;
    const { id, from: comes, start } = places[0];
    errors.push(`Clip ${name} was shot for ${at(shot.start)} of the video (--from ${from}), and "${id}" plays it ${start ? `so that its first frame falls on ${at(comes - start)}` : `from ${at(comes)}`}, so what happens in it misses its words by ${Math.abs(away[0]).toFixed(2)} s. Bring "${id}" in at ${at(shot.start + start)}, or shoot the clip again with --from where it stands.`);
  }

  for (const video of plan.videos) {
    const length = lengthOf(video);
    if (!length || video.hold) continue;
    // A clip of the whole frame is on screen until it leaves or a later one covers it.
    const covered = video.whole ? plan.whole.filter((other) => other.from > video.from || (other.from === video.from && other.order > video.order)).map((other) => other.from + other.enters) : [];
    const until = Math.min(video.until, ...covered);
    const ends = video.from + length - video.start;
    if (until - ends <= SLACK) continue;
    const said = `Clip ${video.name ?? video.src} runs out at ${at(ends)}, and "${video.id}" shows it until ${at(until)}: for ${(until - ends).toFixed(2)} s the picture stands still. ${video.record ? "Shoot it longer" : "Give it a longer file"}, let it leave sooner, or, when it is meant to stop on its last frame, add hold: true to the element.`;
    (video.record?.time ? errors : warnings).push(said);
  }

  plan.seams.forEach((seam, index) => {
    const next = plan.seams[index + 1];
    if (seam.before && !seam.after && next?.after && next.at - seam.at < FLASH) warnings.push(`Between "${seam.before.id}" and "${next.after.id}" the frame's page flashes by for ${(next.at - seam.at).toFixed(2)} s, at ${at(seam.at)}. Let the first leave at the moment the next comes in.`);
    for (const [video, time, side] of [[seam.before, seam.frames[0], "ends"], [seam.after, seam.frames[1], "starts"]]) {
      const length = video && lengthOf(video);
      if (!length) continue;
      const seen = look(fileOf(video), Math.min(Math.floor((video.start + time - video.from) * FPS + 1e-4) / FPS, length - 1 / FPS) + 0.2 / FPS);
      const what = !seen ? null : seen.bright < DARK ? "nearly black" : seen.detail < EMPTY ? "nearly empty" : null;
      if (what) warnings.push(`Clip ${video.name ?? video.src} ${side} on a frame that is ${what}, at the seam at ${at(seam.at)}. Let the cut fall where there is something to see, unless the emptiness is meant.`);
    }
  });
  return { errors, warnings };
}

export function printClipIssues({ errors, warnings }) {
  for (const message of errors) console.log(`ERROR    ${message}`);
  for (const message of warnings) console.log(`WARNING  ${message}`);
}

// The sheets of seams. Each pair is the frame before a seam and the frame after it, with a ruler between them: ten
// steps down the frame, so a thing both show can be held to its height. Two pairs to a row, four rows to a sheet.
// stills: two for each seam, in order. file: the first sheet; the next ones add a number to its name. Gives their paths.
export function seamSheets(stills, file) {
  const [WIDTH, HEIGHT, RULER, GAP, ACROSS, DOWN] = [360, 640, 28, 36, 2, 4];
  const sheets = [];
  const pairs = Array.from({ length: stills.length / 2 }, (_, index) => stills.slice(index * 2, index * 2 + 2));
  for (let first = 0; first < pairs.length; first += ACROSS * DOWN) {
    const batch = pairs.slice(first, first + ACROSS * DOWN);
    const pair = { width: 2 * WIDTH + RULER + GAP, height: HEIGHT + GAP };
    const graph = batch.flatMap((_, index) => {
      const ticks = Array.from({ length: 9 }, (_, step) => `drawbox=x=${WIDTH}:y=${Math.round(((step + 1) * HEIGHT) / 10) - 1}:w=${RULER}:h=${step === 4 ? 5 : 2}:color=white:t=fill`).join(",");
      return [
        `[${index * 2}:v]scale=${WIDTH}:${HEIGHT},setsar=1,pad=${WIDTH + RULER}:${HEIGHT}:0:0:black,${ticks}[a${index}]`,
        `[${index * 2 + 1}:v]scale=${WIDTH}:${HEIGHT},setsar=1[b${index}]`,
        `[a${index}][b${index}]hstack=2,pad=${pair.width}:${pair.height}:0:0:white[p${index}]`,
      ];
    });
    const layout = batch.map((_, index) => `${(index % ACROSS) * pair.width}_${Math.floor(index / ACROSS) * pair.height}`).join("|");
    graph.push(batch.length === 1 ? "[p0]format=yuvj420p[sheet]" : `${batch.map((_, index) => `[p${index}]`).join("")}xstack=inputs=${batch.length}:layout=${layout}:fill=white,format=yuvj420p[sheet]`);
    const target = sheets.length ? join(dirname(file), `${basename(file, ".jpg")}-${sheets.length + 1}.jpg`) : file;
    run("ffmpeg", ["-v", "error", "-y", ...batch.flat().flatMap((still) => ["-i", still]), "-filter_complex", graph.join(";"), "-map", "[sheet]", "-frames:v", "1", "-q:v", "3", "-strict", "unofficial", target]);
    sheets.push(target);
  }
  return sheets;
}

// The seams as lines of a table: where each is, what is on its two sides, and which frames the sheet shows.
export function seamTable(plan) {
  const side = (video) => {
    const { style, clip } = sideOf(plan, video);
    return `${style} (${clip})`;
  };
  return [
    "| # | Time, s | Before | After | Frames at, s |",
    "|---|---|---|---|---|",
    ...plan.seams.map((seam, index) => `| ${index + 1} | ${seam.at.toFixed(2)} | ${side(seam.before)} | ${side(seam.after)} | ${seam.frames.map((time) => time.toFixed(2)).join(", ")} |`),
  ];
}
