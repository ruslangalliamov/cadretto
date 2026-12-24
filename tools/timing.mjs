// Writes timing.json for a video without a voice: when each scene starts and ends, from the lengths in scenes.json.
// Usage: node tools/timing.mjs <project-name>
// For a video whose direction.json says "voiceless": true. Each scene in scenes.json gives its length in "seconds",
// and the scenes run one after another in the order they are listed. Free: no request is made.
// timing.json remembers the scene lengths it was written from, so previews, renders, and the quality check stop
// when a length changes and the timing is not written again. A video with a voice gets its timing from tools/voice.mjs.
import { join } from "node:path";
import { fail, isVoiceless, projectDir, readJson, scenePlan, syncStage, writeJson } from "./lib.mjs";

const slug = process.argv[2];
const dir = projectDir(slug);
if (!isVoiceless(dir)) {
  fail(`This video has a voice, so its timing comes from the voiceover. Run: node tools/voice.mjs ${slug}\nA video without a voice says "voiceless": true in direction.json.`);
}
const { scenes } = readJson(join(dir, "scenes.json"));
const plan = scenePlan(scenes);

// Times are kept to the millisecond, so lengths such as 2.8 and 4.4 add up without rounding noise.
const round = (value) => Math.round(value * 1000) / 1000;
let start = 0;
const timed = plan.scenes.map(({ id, seconds }) => {
  const scene = { id, start: round(start), end: round(start + seconds) };
  start += seconds;
  return scene;
});
const duration = round(start);

// No words: nothing is spoken. voiceless tells the picture so: its areas and its checks differ without a voice.
// plan names the scene lengths the timing was written from.
const timing = { duration, voiceless: true, plan: plan.fingerprint, words: [], scenes: timed };
writeJson(join(dir, "timing.json"), timing);
syncStage(dir);
console.log(`Timing ready: ${duration.toFixed(2)} s, ${timed.length} scenes, no voice.`);
for (const scene of timed) console.log(`  ${scene.id}: ${scene.start.toFixed(2)} to ${scene.end.toFixed(2)}`);
