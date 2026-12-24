// Frames for the independent review: one sheet per phrase of the voice, so the picture can be compared
// with what the voice says while it says it. A video without a voice gets one sheet per scene of scenes.json
// instead, so the picture can be compared with the plan.
// A flat video that plays clips over its whole frame also gets a sheet of seams: the frame before and the frame after
// each change of clip, side by side.
// The frames come from the scene itself, as tools/preview.mjs captures them, so the review needs no render:
// the scene draws the captions, and the review doesn't hear the sound.
// Usage: node tools/review.mjs <project-name>             runs the scene checks, makes the sheets and
//                                                          output/review/phrases.md, or output/review/scenes.md
//                                                          for a video without a voice
//        node tools/review.mjs <project-name> --at 12.4 13  saves larger single frames to look closer
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { clipsState, fail, isVoiceless, projectDir, readJson, run, sceneCheck, sceneFingerprint, snapshot, syncStage, voiceState } from "./lib.mjs";
import { clipIssues, clipPlan, printClipIssues, seamSheets, seamTable } from "./seams.mjs";

const name = process.argv[2];
const dir = projectDir(name);
// Frames of an old voice or old timing would send the review the wrong way. syncStage stops on out-of-date timing.
if (!isVoiceless(dir)) {
  const voice = voiceState(dir);
  if (!voice.ok) fail(`${voice.reason}. Make the voice first: node tools/voice.mjs ${name}`);
}
const timing = syncStage(dir);
// Frames of clips whose words have moved would send it the wrong way too.
const clips = clipsState(dir);
if (!clips.ok) fail(`${clips.reason}. Shoot it again: node tools/clip.mjs ${name} --moved`);
const folder = join(dir, "output", "review");
// The files the frames are made from. The sheets record them, so a closer look can tell it shows the same scene.
const madeFrom = sceneFingerprint(dir);
const record = join(folder, "made-from.json");
const last = timing.duration - 0.05;
const clamp = (time) => Math.min(Math.max(time, 0), last);
const seconds = (time) => time.toFixed(2);

// Captures every time in one pass of the engine and returns the still of each, in order.
function capture(times) {
  const shots = join(folder, ".shots");
  rmSync(shots, { recursive: true, force: true });
  return { shots, files: snapshot(join(dir, "composition"), times, shots) };
}

// Stills side by side, `across` to a row, each `width` x `height`.
function sheet(stills, file, { width, height, across }) {
  const args = ["-v", "error", "-y"];
  const graph = [];
  stills.forEach((still, index) => {
    args.push("-i", still);
    graph.push(`[${index}:v]scale=${width}:${height},setsar=1[f${index}]`);
  });
  if (stills.length === 1) {
    graph.push("[f0]format=yuvj420p[sheet]");
  } else {
    const layout = stills.map((_, index) => `${(index % across) * width}_${Math.floor(index / across) * height}`).join("|");
    graph.push(`${stills.map((_, index) => `[f${index}]`).join("")}xstack=inputs=${stills.length}:layout=${layout},format=yuvj420p[sheet]`);
  }
  args.push("-filter_complex", graph.join(";"), "-map", "[sheet]", "-frames:v", "1", "-q:v", "3", "-strict", "unofficial", file);
  run("ffmpeg", args);
}

// A closer look at single moments, of the same scene the sheets show.
const at = process.argv.indexOf("--at");
if (at >= 0) {
  const times = process.argv.slice(at + 1).flatMap((value) => value.split(",")).filter(Boolean).map(Number);
  if (!times.length || times.some((time) => !Number.isFinite(time) || time < 0 || time > timing.duration)) {
    fail(`Pass times between 0 and ${timing.duration.toFixed(2)} seconds after --at.`);
  }
  if (!existsSync(record) || readJson(record).madeFrom !== madeFrom) {
    fail(`The scene changed after the review sheets were made, or there are none. Make them first: node tools/review.mjs ${name}`);
  }
  mkdirSync(join(folder, "frames"), { recursive: true });
  const { shots, files } = capture(times.map(clamp));
  times.forEach((time, index) => {
    sheet([files[index]], join(folder, "frames", `${seconds(time)}.jpg`), { width: 720, height: 1280, across: 1 });
    console.log(`output/review/frames/${seconds(time)}.jpg`);
  });
  rmSync(shots, { recursive: true, force: true });
  process.exit(0);
}

// The scene checks pass before anyone looks at the picture. A pass on these same files, such as the preview's, counts.
{
  const checked = sceneCheck(dir);
  if (!checked.ok) fail(`The scene checks fail. Fix the scene before the review:\n${checked.errors.map((line) => `- ${line}`).join("\n")}`);
}

// The clips the video plays, in their places.
const plan = await clipPlan(dir, timing);
const issues = clipIssues(dir, plan);
if (issues.errors.length) fail(`The clips don't fit their places. Fix them before the review:\n${issues.errors.map((line) => `- ${line}`).join("\n")}`);
printClipIssues(issues);
const seams = plan?.seams ?? [];

const opening = [0.05, 0.5, 1, 1.5, 2.25, 3].filter((time) => time < timing.duration).map(clamp);

// Captures the opening and every row's times in one pass, then lays out the opening sheet and one sheet per row.
// Frames from an earlier review would mislead, so the folders start empty.
function sheets(rows, kind) {
  for (const old of ["scenes", "phrases", "frames"]) rmSync(join(folder, old), { recursive: true, force: true });
  rmSync(join(folder, "phrases.md"), { force: true });
  rmSync(join(folder, "scenes.md"), { force: true });
  mkdirSync(join(folder, kind), { recursive: true });
  for (const old of readdirSync(folder)) if (/^seams(-\d+)?\.jpg$/.test(old)) rmSync(join(folder, old));
  const { shots, files } = capture([...opening, ...rows.flatMap((row) => row.times), ...seams.flatMap((seam) => seam.frames)]);
  sheet(files.slice(0, opening.length), join(folder, "opening.jpg"), { width: 360, height: 640, across: 3 });
  let next = opening.length;
  rows.forEach((row, index) => {
    row.file = `output/review/${kind}/${String(index + 1).padStart(2, "0")}.jpg`;
    sheet(files.slice(next, next + row.times.length), join(dir, row.file), { width: 360, height: 640, across: row.times.length });
    next += row.times.length;
  });
  const made = seams.length ? seamSheets(files.slice(next), join(folder, "seams.jpg")) : [];
  rmSync(shots, { recursive: true, force: true });
  writeFileSync(record, `${JSON.stringify({ madeFrom }, null, 2)}\n`);
  return made.length ? [
    "## Seams",
    "",
    `The picture changes its style, or its clip, at these moments. ${made.map((path) => `\`output/review/${basename(path)}\``).join(", ")} ${made.length > 1 ? "show" : "shows"} the frame before and the frame after each, side by side, two seams to a row, in the order of the table. The ruler between the two has ten steps down the frame.`,
    "",
    ...seamTable(plan),
    "",
  ] : [];
}

// A video without a voice: one sheet per scene, as it starts, in its middle, and as it ends.
if (isVoiceless(dir)) {
  const plan = readJson(join(dir, "scenes.json")).scenes ?? [];
  // What the plan says about a scene: its fields with words in them, other than the id.
  const about = (id) => {
    const scene = plan.find((item) => item.id === id) ?? {};
    return Object.entries(scene).filter(([key, value]) => key !== "id" && typeof value === "string" && value.trim()).map(([key, value]) => `${key}: ${value.trim()}`).join("; ");
  };
  const rows = timing.scenes.map((scene) => {
    const inset = Math.min(0.1, (scene.end - scene.start) / 5);
    return { id: scene.id, start: scene.start, end: scene.end, about: about(scene.id), times: [scene.start + inset, (scene.start + scene.end) / 2, scene.end - inset].map(clamp) };
  });
  const cuts = sheets(rows, "scenes");
  const lines = [
    "# Frames for the review",
    "",
    "This video has no voice. Its scenes come from scenes.json.",
    "",
    `\`output/review/opening.jpg\` shows the first seconds: ${opening.map(seconds).join(", ")} s, three to a row.`,
    "",
    "Each scene sheet shows the picture as the scene starts, in its middle, and as it ends, left to right.",
    "",
    "| # | Scene | Time, s | Plan | Frames at, s | Sheet |",
    "|---|---|---|---|---|---|",
    ...rows.map((row, index) => `| ${index + 1} | ${row.id} | ${seconds(row.start)}–${seconds(row.end)} | ${(row.about || "—").replace(/\|/g, "/").replace(/\n/g, " ")} | ${row.times.map(seconds).join(", ")} | ${row.file} |`),
    "",
    ...cuts,
    `To look closer at a moment: node tools/review.mjs ${name} --at <seconds>`,
    "",
  ];
  writeFileSync(join(folder, "scenes.md"), lines.join("\n"));
  console.log(`${rows.length} scene sheets and the opening sheet. Index: output/review/scenes.md`);
  process.exit(0);
}

// Where the voice is silent on purpose: the places of the words it waits before.
const rests = new Set((timing.pauses ?? []).map((item) => item.word));
const quiet = new Set((timing.pauses ?? []).filter((item) => item.wordless).map((item) => item.scene));

// Phrases: sentences, split at a comma or a dash once they run past 1.2 seconds, and at 3.5 seconds at most.
const phrases = [];
let words = [];
timing.words.forEach((word, index) => {
  words.push(word);
  const length = word.end - words[0].start;
  const sentence = /[.?!…]["”’')]*$/.test(word.text);
  const clause = /[,;:—–]["”’')]*$/.test(word.text) || /^[—–]$/.test(word.text);
  if (sentence || (clause && length >= 1.2) || length >= 3.5 || rests.has(index + 1)) {
    phrases.push(words);
    words = [];
  }
});
if (words.length) phrases.push(words);

// Each phrase: as it starts, in the middle, and just after it ends, when the result shows.
// A phrase longer than 2.5 seconds gets one more frame.
const rows = phrases.map((list, index) => {
  const start = list[0].start;
  const end = list.at(-1).end;
  // The result shows before the next phrase, and before a scene without words takes its place.
  const taken = timing.scenes.find((scene) => quiet.has(scene.id) && scene.start >= end - 1e-6)?.start ?? Infinity;
  const after = Math.min(end + 0.3, phrases[index + 1]?.[0].start ?? end + 0.3, taken);
  const inside = end - start > 2.5 ? [start + (end - start) / 3, start + (2 * (end - start)) / 3] : [(start + end) / 2];
  return { text: list.map((word) => word.text).join(" "), start, end, times: [start + 0.1, ...inside, after].map(clamp) };
});

// The silences a viewer has time to look at get sheets too: every scene without words, with what the plan says
// about it, and every other pause of a second or more.
const LONG_PAUSE = 1;
if (rests.size) {
  const plan = readJson(join(dir, "scenes.json")).scenes;
  const about = (id) => (plan.find((scene) => scene.id === id)?.visual ?? "—").trim().replace(/\s+/g, " ");
  const wordless = timing.scenes.filter((scene) => quiet.has(scene.id));
  for (const { id, start, end } of wordless) {
    const inset = Math.min(0.1, (end - start) / 5);
    rows.push({ text: `No words. Scene ${id}, the plan: ${about(id)}`, start, end, times: [start + inset, (start + end) / 2, end - inset].map(clamp) });
  }
  for (const word of rests) {
    let from = timing.words[word - 1]?.end ?? 0;
    const to = timing.words[word]?.start ?? timing.duration;
    const waits = timing.pauses.find((item) => item.word === word && !item.wordless);
    // What is left of the silence beside its scenes without words.
    const gaps = [];
    for (const scene of wordless.filter((item) => item.start >= from - 1e-6 && item.end <= to + 1e-6)) {
      gaps.push([from, scene.start]);
      from = scene.end;
    }
    gaps.push([from, to]);
    for (const [start, end] of gaps) {
      if (end - start >= LONG_PAUSE) rows.push({ text: `No words. The voice waits.${waits ? ` Scene ${waits.scene}, the plan: ${about(waits.scene)}` : ""}`, start, end, times: [start + 0.1, (start + end) / 2, end - 0.1].map(clamp) });
    }
  }
  rows.sort((a, b) => a.start - b.start);
}
// A scene whose plan has a counterpoint means its picture to show something other than its words: each phrase
// that starts in it carries that counterpoint, so the review holds the picture to it.
const planned = readJson(join(dir, "scenes.json")).scenes ?? [];
const counterpoint = new Map(planned.filter((scene) => typeof scene.counterpoint === "string" && scene.counterpoint.trim()).map((scene) => [scene.id, scene.counterpoint.trim().replace(/\s+/g, " ")]));
for (const row of rows) {
  if (row.text.startsWith("No words")) continue;
  const scene = timing.scenes.find((item) => row.start >= item.start - 1e-6 && row.start < item.end - 1e-6);
  if (scene && counterpoint.has(scene.id)) row.counterpoint = counterpoint.get(scene.id);
}
const against = rows.some((row) => row.counterpoint);
const cuts = sheets(rows, "phrases");

const lines = [
  "# Frames for the review",
  "",
  `\`output/review/opening.jpg\` shows the first seconds: ${opening.map(seconds).join(", ")} s, three to a row.`,
  "",
  "Each phrase sheet shows the picture as the phrase starts, in its middle, and just after it ends, left to right. Captions in the frames show the words.",
  ...(rests.size ? ["", "A row that starts with \"No words\" is a silence the plan asks for. Its sheet shows the picture as the silence starts, in its middle, and as it ends."] : []),
  ...(against ? ["", "A row with a counterpoint is a phrase whose picture the plan means to show something other than its words, or to argue with them. The counterpoint says what the viewer should see instead."] : []),
  "",
  `| # | Time, s | Voice |${against ? " Counterpoint |" : ""} Frames at, s | Sheet |`,
  `|---|---|---|${against ? "---|" : ""}---|---|`,
  ...rows.map((row, index) => `| ${index + 1} | ${seconds(row.start)}–${seconds(row.end)} | ${row.text.replace(/\|/g, "/")} |${against ? ` ${(row.counterpoint ?? "").replace(/\|/g, "/")} |` : ""} ${row.times.map(seconds).join(", ")} | ${row.file} |`),
  "",
  ...cuts,
  `To look closer at a moment: node tools/review.mjs ${name} --at <seconds>`,
  "",
];
writeFileSync(join(folder, "phrases.md"), lines.join("\n"));
console.log(`${rows.length} phrase sheets and the opening sheet${cuts.length ? ", and the seams" : ""}. Index: output/review/phrases.md`);
