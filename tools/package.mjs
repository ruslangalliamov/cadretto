// Makes the cover of a finished video: the hook from cover.json over the object, in the channel's cover layout or
// the system's, with the style's cover font and colors.
// Usage: node tools/package.mjs <project-name> [seconds]
// By default the object comes from the moment before the first word, when no caption has started. A video without
// words has no caption to wait for: the object comes from 0.2 s, as the video opens.
// Writes output/cover.jpg and output/review/cover-grid.jpg, the part a profile grid shows.
// It runs only for a checked video: made from the current files, with no failed checks and a visual review of this render.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { REVIEW_HEADING, REVIEW_PLACEHOLDER, buildState, channelOf, coverData, coverPage, fail, noStyle, projectDir, readJson, reportParts, run, snapshot, styleFolder, syncStage } from "./lib.mjs";

const slug = process.argv[2];
const dir = projectDir(slug);
const built = buildState(dir);
if (!built.ok) fail(`${built.reason}. Render and check the video first: node tools/render.mjs ${slug}, then node tools/check.mjs ${slug}.`);
const reportPath = join(dir, "quality-report.md");
const reportText = existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "";
const report = reportParts(reportText);
if (report.build !== built.build) fail(`quality-report.md is not about this video. Run: node tools/check.mjs ${slug}`);
if (/^\| .+ \| Fail \|/m.test(reportText)) fail("quality-report.md has failed checks. Fix them, render, and check again before the cover.");
if (!report.review || report.review.includes(REVIEW_PLACEHOLDER)) {
  fail(`Write the visual review for this render under "${REVIEW_HEADING}" in quality-report.md first. See the quality-check skill.`);
}
// The cover's frame is taken on the style's plain ground, so only the object shows on the cover, over the cover's
// own backdrop.
const timing = syncStage(dir, { cover: true });
const clean = timing.words?.length ? Math.max(0, Math.min(0.2, timing.words[0].start - 0.1)) : Math.min(0.2, timing.duration);
const moment = Number(process.argv[3] ?? clean);
if (!Number.isFinite(moment) || moment < 0 || moment > timing.duration) fail(`The moment must be between 0 and ${timing.duration.toFixed(2)} seconds.`);

const coverFile = join(dir, "cover.json");
if (!existsSync(coverFile)) fail(`Write ${coverFile} first, with the hook: { "text": "Why does a bike {click}?" }. See the package skill.`);
const { text } = readJson(coverFile);
if (!text?.trim()) fail("cover.json needs a non-empty \"text\".");

const { style } = readJson(join(dir, "direction.json"));
const styleDir = styleFolder(style) ?? fail(noStyle(style));

const output = join(dir, "output");
const review = join(output, "review");
const work = join(output, ".cover");
rmSync(work, { recursive: true, force: true });
mkdirSync(review, { recursive: true });

// 1. A clean, full-quality frame of the object, straight from the scene.
const [frame] = snapshot(join(dir, "composition"), [moment], join(work, "frame"));
syncStage(dir);

// 2. The cover page: the layout, the style's cover look and fonts, the frame, and the hook.
const page = join(work, "page");
coverPage(page, { style, channel: channelOf(dir), fonts: join(styleDir, "look", "fonts") });
cpSync(frame, join(page, "frame.png"));
await coverData(page, { text: text.trim(), style, composition: join(dir, "composition"), timing });

// 3. Capture it, then keep a JPEG for upload and the grid crop for review.
const [shot] = snapshot(page, [0], join(work, "shot"));
const cover = join(output, "cover.jpg");
run("ffmpeg", ["-v", "error", "-y", "-i", shot, "-frames:v", "1", "-q:v", "2", "-update", "1", cover]);
const grid = join(review, "cover-grid.jpg");
run("ffmpeg", ["-v", "error", "-y", "-i", shot, "-vf", "crop=1080:1440:0:240", "-frames:v", "1", "-q:v", "3", "-update", "1", grid]);
rmSync(work, { recursive: true, force: true });

console.log(`Cover ready, object from ${moment.toFixed(2)} s: ${cover}`);
console.log(`What a profile grid shows: ${grid}`);
