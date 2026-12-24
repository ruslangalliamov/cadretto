// Shows where Instagram Reels and YouTube Shorts lay their buttons and text over the video, so you can check
// that nothing important hides under them. The frames come from the scene, so it needs no render. The scene checks
// already stop text under them; the sheets are for the picture itself. The video is not changed.
// Usage: node tools/overlay.mjs <project-name> [seconds ...]
// Without times it takes the opening and the middle of each scene.
// Writes output/review/overlay-instagram.jpg and output/review/overlay-youtube.jpg, 8 frames to a sheet.
// More frames go on more sheets: overlay-instagram-2.jpg, overlay-youtube-2.jpg, and so on.
import { mkdirSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { APPS } from "../stage/frame.js";
import { fail, projectDir, run, snapshot, syncStage } from "./lib.mjs";

const dir = projectDir(process.argv[2]);
const timing = syncStage(dir);
const asked = process.argv.slice(3).flatMap((value) => value.split(",")).filter(Boolean).map(Number);
if (asked.some((value) => !Number.isFinite(value) || value < 0 || value > timing.duration)) {
  fail(`Times must be between 0 and ${timing.duration.toFixed(2)} seconds.`);
}
const moments = asked.length ? asked : [0.3, ...timing.scenes.map((scene) => (scene.start + scene.end) / 2)];
const PER_SHEET = 8;
const batches = Array.from({ length: Math.ceil(moments.length / PER_SHEET) }, (_, index) => moments.slice(index * PER_SHEET, (index + 1) * PER_SHEET));

const folder = join(dir, "output", "review");
mkdirSync(folder, { recursive: true });
// Sheets from an earlier run go, so every sheet in the folder matches this run's frames.
for (const file of readdirSync(folder)) if (/^overlay-[a-z]+(-\d+)?\.jpg$/.test(file)) rmSync(join(folder, file));
const shots = join(folder, ".overlay-shots");
rmSync(shots, { recursive: true, force: true });
const stills = snapshot(join(dir, "composition"), moments, shots);

for (const [id, platform] of Object.entries(APPS)) {
  const boxes = platform.zones
    .flatMap(({ x, y, w, h }) => [
      `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=0xff3b3b@0.42:t=fill`,
      `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=0xffffff@0.75:t=4`,
    ])
    .join(",");
  batches.forEach((batch, number) => {
    const args = ["-v", "error", "-y"];
    const graph = [];
    batch.forEach((_, index) => {
      args.push("-i", stills[number * PER_SHEET + index]);
      graph.push(`[${index}:v]${boxes},scale=270:480,setsar=1[f${index}]`);
    });
    const file = join(folder, `overlay-${id}${number ? `-${number + 1}` : ""}.jpg`);
    if (batch.length === 1) {
      graph.push("[f0]format=yuvj420p[sheet]");
    } else {
      const layout = batch.map((_, index) => `${(index % 4) * 270}_${Math.floor(index / 4) * 480}`).join("|");
      graph.push(`${batch.map((_, index) => `[f${index}]`).join("")}xstack=inputs=${batch.length}:layout=${layout}:fill=black,format=yuvj420p[sheet]`);
    }
    args.push("-filter_complex", graph.join(";"), "-map", "[sheet]", "-frames:v", "1", "-q:v", "3", "-strict", "unofficial", file);
    run("ffmpeg", args);
    console.log(`${platform.name}: ${file}, frames at ${batch.map((moment) => moment.toFixed(1)).join(", ")} s`);
  });
  for (const zone of platform.zones) console.log(`  red: ${zone.label}`);
}
rmSync(shots, { recursive: true, force: true });
console.log("Each sheet holds up to 8 frames: 4 across, then the next row.");
