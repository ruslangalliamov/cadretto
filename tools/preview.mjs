// Checks the scene and captures still frames, without a full render.
// Usage: node tools/preview.mjs <project-name> [seconds ...]
//        node tools/preview.mjs <project-name> --seams
// Without times it captures each scene just after it starts and at its middle, and, in a flat video that plays clips
// over its whole frame, makes preview/seams.jpg: the frame before and the frame after each change of clip, side by
// side. --seams makes only that sheet.
import { rmSync } from "node:fs";
import { join } from "node:path";
import { clipsState, fail, hyperframes, printCheck, projectDir, sceneCheck, snapshot, syncStage } from "./lib.mjs";
import { clipIssues, clipPlan, printClipIssues, seamSheets, seamTable } from "./seams.mjs";

const dir = projectDir(process.argv[2]);
const timing = syncStage(dir);
const seamsOnly = process.argv.includes("--seams");
const asked = process.argv.slice(3).filter((value) => value !== "--seams").flatMap((value) => value.split(",")).filter(Boolean).map(Number);
if (asked.some((value) => !Number.isFinite(value) || value < 0 || value > timing.duration)) {
  fail(`Times must be between 0 and ${timing.duration.toFixed(2)} seconds.`);
}
const times = asked.length
  ? asked
  : timing.scenes.flatMap((scene) => [Math.min(scene.start + 0.4, scene.end), (scene.start + scene.end) / 2]);

// The scene checks, or their answer from the last pass when nothing they depend on changed since.
const checked = sceneCheck(dir);
printCheck(checked);
// The clips the video plays: whether each still stands on its words, and what is wrong where one gives way to another.
const clips = clipsState(dir);
if (!clips.ok) console.log(`ERROR    ${clips.reason}. Shoot it again: node tools/clip.mjs ${process.argv[2]} --moved`);
const plan = await clipPlan(dir, timing);
const issues = clipIssues(dir, plan);
printClipIssues(issues);
const passed = checked.ok && clips.ok && !issues.errors.length;

const folder = join(dir, "preview");
if (seamsOnly) {
  if (!plan?.seams.length) fail("The video has no seams: no clip over its whole frame gives way to another.");
  syncStage(dir, { sceneChecks: false });
  seams();
  syncStage(dir);
  process.exit(passed ? 0 : 1);
}
rmSync(folder, { recursive: true, force: true });
// The frames need the picture alone: the scene checks above have given their answer, so the capture turns them off,
// and back on as soon as it is done.
syncStage(dir, { sceneChecks: false });
const shot = hyperframes(dir, ["snapshot", "--at", times.map((value) => value.toFixed(2)).join(","), "--no-end", "--json", "--output", folder]);
const sheets = !asked.length && plan?.seams.length ? seams : null;
let result;
try {
  result = JSON.parse(shot.stdout.slice(shot.stdout.indexOf("{")));
} catch {
  fail(`Snapshots failed:\n${(shot.stdout + shot.stderr).slice(-1200)}`);
}
if (!result.ok) fail(`Snapshots failed:\n${shot.stdout.slice(-1200)}`);
sheets?.();
syncStage(dir);

console.log("\nFrames:");
for (const frame of result.frames) console.log(`  ${frame.time.toFixed(2)} s  ${frame.path}`);
for (const sheet of result.contactSheets ?? []) console.log(`Contact sheet: ${sheet}`);
process.exit(passed ? 0 : 1);

// The frames on both sides of each seam, and their sheets.
function seams() {
  const shots = join(folder, ".seams");
  const made = seamSheets(snapshot(join(dir, "composition"), plan.seams.flatMap((seam) => seam.frames), shots), join(folder, "seams.jpg"));
  rmSync(shots, { recursive: true, force: true });
  console.log(`\nSeams, the frame before and the frame after each, two to a row: ${made.join(", ")}\n${seamTable(plan).join("\n")}`);
}
