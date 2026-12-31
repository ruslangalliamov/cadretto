// Automatic quality checks on the finished video, plus review sheets for the agent to look at.
// Usage: node tools/check.mjs <project-name>
// First it checks that the video is made from the project's current files. An out-of-date video is not checked
// further, and nothing is written, so an earlier report can't pass for it.
// It rewrites the table in quality-report.md. The "## Visual review" section you wrote is kept while the video
// stays the same, and after the sound alone is mixed again (render.mjs --sound-only), since the picture is the same.
// After a new render it moves under "## Earlier visual review", and a new one is due.
// A video without a voice ("voiceless": true in direction.json) is checked without the voice's rows: its timing
// must come from the current scene lengths, and its sound must hold the scene's sound events.
// A video with no sound effects and no music planned is checked for the voice alone. Without a voice either, its sound
// track is silent, and loudness is not checked.
// Clips in composition/clips/ shot by tools/clip.mjs are checked against the project's clips.json: a clip replaced after
// it was shot fails, and one shot on parts the system has since changed is a warning. One that follows the voice fails
// when its words have moved since, or when it plays at another moment than it was shot for, or runs out too soon.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { heard, musicPlan, soundKit } from "./audio.mjs";
import {
  EARLIER_HEADING, REVIEW_HEADING, REVIEW_PLACEHOLDER, buildState, builtOn, clipNames, clipState, clipsState, isVoiceless, projectDir, readJson, reportParts, run, sceneCheck,
  syncStage, timingState, voiceState,
} from "./lib.mjs";
import { clipIssues, clipPlan } from "./seams.mjs";

const slug = process.argv[2];
const dir = projectDir(slug);
const timing = readJson(join(dir, "timing.json"));
const video = join(dir, "output", "video.mp4");
const voiceless = isVoiceless(dir);
const results = [];
const check = (name, pass, detail) => results.push({ name, pass, detail });

const built = buildState(dir);
const voiced = voiceless ? null : voiceState(dir);
const clipsNow = clipsState(dir);
const fresh = [
  ...(voiceless
    ? [["Timing made from the current scene lengths", timingState(dir, timing), "yes", `node tools/timing.mjs ${slug}, then node tools/render.mjs ${slug}`]]
    : [
        ["Voice made from the current script", voiced, voiced.legacy ? "yes, saved before audio hashes were kept" : "yes", `node tools/voice.mjs ${slug}, then node tools/render.mjs ${slug}`],
        ["Word timing made from this voice", timingState(dir, timing), "yes", `node tools/voice.mjs ${slug}, then node tools/render.mjs ${slug}`],
      ]),
  ...(clipsNow.timed ? [["Clips shot on the voice as it is now", clipsNow, "yes", `node tools/clip.mjs ${slug} --moved, then node tools/render.mjs ${slug}`]] : []),
  // When only what the sound is made from changed, the picture is kept and the sound mixed again.
  ["Video made from the current files", built, `yes, video build ${built.build}`, `node tools/render.mjs ${slug}${built.soundOnly ? " --sound-only" : ""}`],
];
const stale = fresh.find(([, state]) => !state.ok);
if (stale) {
  for (const [name, state, yes] of fresh) console.log(`${state.ok ? "PASS" : "FAIL"}  ${name}: ${state.ok ? yes : state.reason}`);
  console.log(`\nThe video is out of date, so it was not checked further and quality-report.md was not changed.`);
  console.log(`Run: ${stale[3]}. Then run this check again.`);
  process.exit(1);
}
for (const [name, , yes] of fresh) check(name, true, yes);

// What the picture is built on: the project's copies of the stage, the world, and the style's look.
// Nobody edits them, so a changed copy fails: the record of versions would no longer be true.
const basis = builtOn(dir);
if (basis) {
  const changed = basis.changed.map((name) => (name === "style" ? "the style's look" : `the ${name}`)).join(", ");
  check("Stage, world, and look as copied", !basis.changed.length, basis.changed.length ? `changed in this project: ${changed}. Put the files in composition/assets back as they were` : "yes");
}

// Clips the video plays, shot by tools/clip.mjs and recorded in clips.json. A clip whose file is not the one its record
// names was replaced after it was shot, and nothing says what it shows: that fails. A clip shot on parts the system
// has since changed still plays as it was shot, as the project's own copies of the parts do: that is a warning. A clip
// without a record, such as the user's own footage, is not checked.
const clipStates = clipNames(dir).map((name) => clipState(dir, name));
const replacedClips = clipStates.filter((state) => state.replaced);
if (clipStates.some((state) => state.record)) {
  check("Clips as shot", !replacedClips.length, replacedClips.length ? `${replacedClips.map((state) => `${state.name}: ${state.reason}`).join("; ")}. Shoot it again: node tools/clip.mjs ${slug} ${replacedClips[0].name} --again, then render` : "yes, every clip is the file clips.json records");
}
const clipWarnings = clipStates.filter((state) => state.stale || state.missing).map((state) => `Clip ${state.name} ${state.reason}. ${state.missing ? `Shoot it again or take its record out of clips.json: node tools/clip.mjs ${slug} ${state.name} --again` : `It plays as it was shot. To bring it up to date: node tools/clip.mjs ${slug} ${state.name} --again, and render again if it says the clip changed`}.`);

// How the clips stand in the video: on their words, and to the end of their windows. Nothing of it is asked of a video
// without clips.
const clipPlanNow = await clipPlan(dir, syncStage(dir));
const clipProblems = clipIssues(dir, clipPlanNow);
if (clipPlanNow) check("Clips in their places", !clipProblems.errors.length, clipProblems.errors.join(" / ").replace(/\|/g, "/") || "yes");

const info = JSON.parse(run("ffprobe", ["-v", "error", "-show_streams", "-show_format", "-of", "json", video]).stdout);
const picture = info.streams.find((stream) => stream.codec_type === "video");
const sound = info.streams.find((stream) => stream.codec_type === "audio");
const length = Number(info.format.duration);

check("Vertical 1080x1920", picture.width === 1080 && picture.height === 1920, `${picture.width}x${picture.height}`);
check("30 frames per second", picture.r_frame_rate === "30/1", picture.r_frame_rate);
check(voiceless ? "Has a sound track" : "Has a voice track", Boolean(sound), sound ? sound.codec_name : "none");
check("Length matches the plan", Math.abs(length - timing.duration) < 0.2, `${length.toFixed(2)} s, planned ${timing.duration.toFixed(2)} s`);
if (!voiceless) check("Voice fits the picture", timing.audioLength + timing.lead < length, `voice ends at ${(timing.audioLength + timing.lead).toFixed(2)} s`);

const scan = run("ffmpeg", ["-hide_banner", "-i", video, "-vf", "blackdetect=d=0.25:pix_th=0.03,freezedetect=n=0.0008:d=2.5", "-af", "ebur128=peak=true", "-f", "null", "-"], { allowFailure: true }).stderr;
const black = scan.match(/black_start:[\d.]+/g) ?? [];
const frozen = scan.match(/freeze_start: [\d.]+/g) ?? [];
check("No black gaps", black.length === 0, black.join(", ") || "none");
check("No frozen picture over 2.5 s", frozen.length === 0, frozen.join(", ") || "none");

const summary = scan.slice(scan.lastIndexOf("Summary:"));
const loudness = Number(summary.match(/I:\s+(-?[\d.]+) LUFS/)?.[1]);
const peak = Number(summary.match(/Peak:\s+(-?[\d.]+) dBFS/)?.[1]);
// The render writes what it mixed in. A video with only the voice is not finished, unless no sound effects and
// no music are planned: neither the channel nor the project has any.
const mixed = existsSync(join(dir, "output", "sound.json")) ? readJson(join(dir, "output", "sound.json")) : null;
const kit = soundKit(dir);
const plannedEffects = Object.keys(kit.effects ?? {}).length > 0;
const plannedMusic = musicPlan(dir).wanted;
// A silent track has no loudness to check: no voice, no music asked for, and no sound in the scene.
const silent = voiceless && !plannedEffects && !plannedMusic && mixed?.voice === false && mixed.effects === 0 && !mixed.music;
if (!silent) {
  check("Loudness near -14 LUFS", Math.abs(loudness + 14) <= 1.5, `${loudness} LUFS`);
  check("No clipping", peak <= -0.5, `${peak} dBFS peak`);
}
// One loudness for the whole video hides an opening nobody hears and an ending gone silent. With music, the sound
// is heard within the first EDGE_LIMIT seconds and until the last ones. Music turned down with "musicLevel" may open
// that much quieter. Without music, a scene with no words is as quiet as planned, so only the words are waited for.
// A video of sound events alone sounds where its scene puts them.
const EDGE_LIMIT = 1; // seconds
const HEARD = -32; // LUFS, 18 dB under the whole video
if (!silent && (mixed?.music || !voiceless)) {
  const music = Boolean(mixed?.music);
  const sounds = heard(video, HEARD + Math.min(0, mixed?.musicLevel ?? 0));
  const start = music ? 0 : timing.words[0].start;
  const end = music ? length : timing.words.at(-1).end;
  const again = `then run node tools/render.mjs ${slug} --sound-only`;
  const late = sounds && sounds.from - start >= EDGE_LIMIT;
  const early = sounds && end - sounds.to >= EDGE_LIMIT;
  const detail = !sounds
    ? "nothing is heard in the whole video"
    : [
        late ? `almost silent until ${sounds.from} s. Give the music an opening that is heard, or turn up the sound events there, ${again}` : "",
        early ? `silent from ${sounds.to} s to the end at ${length.toFixed(1)} s. ${music ? `If the music file ends there, use a longer one, ${again}` : `Run node tools/render.mjs ${slug} --sound-only`}` : "",
      ].filter(Boolean).join(" / ") || `heard from ${sounds.from} s to ${Math.min(sounds.to, length).toFixed(1)} s`;
  check("Sound from the start to the end", Boolean(sounds) && !late && !early, detail);
}
const soundDetail = mixed
  ? `${mixed.music ? (mixed.ownMusic ? "its own music" : "channel music") : "no music"}, ${mixed.effects} effects${mixed.effects ? ` (${Object.entries(mixed.sounds).map(([name, count]) => `${name} ${count}`).join(", ")})` : ""}`
  : voiceless ? "no record of the mix" : "voice only";
// Without a voice, the sound events are the whole sound track. Music is the video's own choice. With no sound effects
// to use, the video has the music it asked for, or no sound at all.
if (silent) check("Silent, as planned", true, "no voice, no sound effects, no music: tell the user the video has no sound");
else if (voiceless && !plannedEffects && mixed?.effects === 0) check("Music alone, as planned", mixed.voice === false && Boolean(mixed.music), soundDetail);
else if (voiceless) check("Sound events", mixed?.voice === false && mixed.effects > 0, soundDetail);
// Plucked notes are made from their pitch, so a scene can have them with no sound effects listed.
else if (!plannedEffects && !plannedMusic && !mixed?.effects) check("Voice only, as planned", Boolean(mixed) && !mixed.music, soundDetail);
else check("Music and sound effects", Boolean(mixed) && (Boolean(mixed.music) || !plannedMusic) && (mixed.effects > 0 || !plannedEffects), soundDetail);

// With a voice, the music and the sound effects stay under it. The render measures this as it mixes. A stretch of
// COVERED_LIMIT or more where they are louder than the voice drowns what it says. Music that sits MUSIC_LOST or more
// under it, past what "musicLevel" asked for, isn't heard at all.
const COVERED_LIMIT = 0.5; // seconds
const MUSIC_LOST = 40; // dB
if (!voiceless && mixed && (mixed.music || mixed.effects > 0)) {
  const top = mixed.voiceOnTop;
  const span = (stretch) => Math.round((stretch.to - stretch.from) * 10) / 10;
  const drowned = (top?.covered ?? []).filter((stretch) => span(stretch) >= COVERED_LIMIT);
  const covered = Math.round((top?.covered ?? []).reduce((sum, stretch) => sum + span(stretch), 0) * 10) / 10;
  const lost = Boolean(top && mixed.music) && top.under >= MUSIC_LOST - Math.min(0, mixed.musicLevel ?? 0);
  const detail = !top
    ? `not measured. Run node tools/render.mjs ${slug} --sound-only`
    : lost
      ? `no music is heard under the voice: the rest sits ${top.under} dB under it. Check music/music.mp3, then run node tools/render.mjs ${slug} --sound-only`
      : drowned.length
        ? `louder than the voice at ${drowned.map((stretch) => `${stretch.from}–${stretch.to} s by ${stretch.louder} dB`).join(", ")}. Turn down the sound events there in scene.js, then run node tools/render.mjs ${slug}`
        : `${top.under} dB under the voice in the middle of the speech${covered ? `, louder than it for ${covered} s in short moments under ${COVERED_LIMIT} s` : ", never louder than it"}`;
  check("Voice above the music and sound effects", Boolean(top) && !lost && !drowned.length, detail);
}

// The stage's scene checks: claims about the mechanism, label placement, the opening, and parts passing through each other.
// A pass on these same files, such as the render's, counts.
const engine = sceneCheck(dir);
const engineDetail = engine.ok
  ? engine.warnings.length ? `passed, ${engine.warnings.length} warnings to review` : "passed"
  : engine.errors.slice(0, 3).join(" / ").replace(/\|/g, "/");
check("Scene and engine checks", engine.ok, engineDetail);

// Review sheets: frames evenly spread over the whole video, 8 to a sheet, 4 across and 2 down.
const PER_SHEET = 8;
const count = Math.ceil(Math.ceil(timing.duration / 1.5) / PER_SHEET) * PER_SHEET;
const step = (timing.duration - 0.6) / (count - 1);
const moments = Array.from({ length: count }, (_, index) => 0.3 + index * step);
const folder = join(dir, "output", "review");
// Only this tool's own sheets are replaced: the button-zone sheets from overlay.mjs stay.
mkdirSync(folder, { recursive: true });
for (const file of readdirSync(folder)) if (/^sheet-\d+\.jpg$/.test(file)) rmSync(join(folder, file));
const sheets = [];
for (let first = 0; first < count; first += PER_SHEET) {
  const batch = moments.slice(first, first + PER_SHEET);
  const args = ["-v", "error", "-y"];
  const graph = [];
  batch.forEach((moment, index) => {
    args.push("-ss", moment.toFixed(2), "-i", video);
    graph.push(`[${index}:v]trim=end_frame=1,scale=270:480,setsar=1[f${index}]`);
  });
  const layout = batch.map((_, index) => `${(index % 4) * 270}_${Math.floor(index / 4) * 480}`).join("|");
  graph.push(`${batch.map((_, index) => `[f${index}]`).join("")}xstack=inputs=${batch.length}:layout=${layout},format=yuvj420p[sheet]`);
  const file = join(folder, `sheet-${String(sheets.length + 1).padStart(2, "0")}.jpg`);
  args.push("-filter_complex", graph.join(";"), "-map", "[sheet]", "-frames:v", "1", "-q:v", "3", "-strict", "unofficial", file);
  run("ffmpeg", args);
  sheets.push({ file: `output/review/${basename(file)}`, times: batch });
}

const reportPath = join(dir, "quality-report.md");
const previous = reportParts(existsSync(reportPath) ? readFileSync(reportPath, "utf8") : "");
// The visual review belongs to one picture. A review of another picture moves under "Earlier visual review". When
// only the sound was mixed again, the picture is the one the review looked at, and the review stays.
let review = previous.review;
let earlier = previous.earlier;
let moved = false;
const samePicture = previous.build === built.build || (previous.picture ?? previous.build) === built.picture;
if (!samePicture) {
  if (review && !review.includes(REVIEW_PLACEHOLDER)) {
    earlier = `Written for an earlier render, video build \`${previous.build ?? "unknown"}\`. It may not match the video now.\n\n${review}`;
    moved = true;
  }
  review = null;
}
const reviewDue = !review || review.includes(REVIEW_PLACEHOLDER);
const failed = results.filter((result) => !result.pass);
const lines = [
  "# Quality report",
  "",
  `Video build: \`${built.build}\`. The visual review below is about this video.`,
  "",
  ...(built.picture !== built.build ? [`Picture build: \`${built.picture}\`. Only the sound was mixed again since that render, so a review of its picture holds.`, ""] : []),
  basis ? `Built on: ${basis.text}.` : "Built on: not recorded. The project was made before versions were kept.",
  "",
  "| Check | Result | Detail |",
  "|---|---|---|",
  ...results.map((result) => `| ${result.name} | ${result.pass ? "Pass" : "Fail"} | ${result.detail} |`),
  "",
  ...(engine.warnings.length ? ["Engine warnings to review:", "", ...engine.warnings.map((warning) => `- ${warning}`), ""] : []),
  ...(clipWarnings.length ? ["Clips shot on an older system:", "", ...clipWarnings.map((warning) => `- ${warning}`), ""] : []),
  ...(clipProblems.warnings.length ? ["Clips to look at in their places:", "", ...clipProblems.warnings.map((warning) => `- ${warning}`), ""] : []),
  "## Review sheets",
  "",
  "Each sheet holds 8 frames: 4 across, then the next row.",
  "",
  "| Sheet | Frame times in seconds |",
  "|---|---|",
  ...sheets.map((sheet) => `| ${sheet.file} | ${sheet.times.map((time) => time.toFixed(1)).join(", ")} |`),
  "",
];
lines.push(REVIEW_HEADING, "", review || REVIEW_PLACEHOLDER, "");
if (earlier) lines.push(EARLIER_HEADING, "", earlier, "");
writeFileSync(reportPath, lines.join("\n"));

results.forEach((result) => console.log(`${result.pass ? "PASS" : "FAIL"}  ${result.name}: ${result.detail}`));
for (const warning of [...engine.warnings, ...clipWarnings, ...clipProblems.warnings]) console.log(`WARNING  ${warning}`);
console.log(`Review sheets: ${sheets.map((sheet) => sheet.file).join(", ")}`);
if (moved) console.log(`The visual review of the earlier render moved under "${EARLIER_HEADING.slice(3)}" in quality-report.md.`);
if (reviewDue) console.log(`The visual review for this render is still to write, under "${REVIEW_HEADING}" in quality-report.md.`);
console.log(failed.length ? `${failed.length} checks failed.` : "All automatic checks passed. Now look at every review sheet.");
process.exit(failed.length ? 1 : 0);
