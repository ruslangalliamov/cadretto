// Shows a script next to the channel's latest videos: how each opens and how it ends, and what the new one says again.
// Usage: node tools/repeats.mjs <project-name>
// The other videos are the ones in the channel's history.md that have a voice and whose scripts are still here.
// The sheet is for reading: a move made again in other words shows only there. The counts under it are word for word.
// Nothing here is a fault by itself, and nothing stops: the channel's sections say what to change and what to keep.
// Free, and it changes no file.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { channelOf, isVoiceless, projectDir, readJson, script, sectionText } from "./lib.mjs";

const SHEET = 8; // the latest videos on the sheet
const OPENING = 2; // sentences of an opening on the sheet
const QUESTION = 3; // a question is looked for in this many first sentences
const START = 3; // words that make two openings the same
const CHAIN = 4; // words in a row that make a repeat
const LINES = 8; // repeats listed, the rest only counted

const dir = projectDir(process.argv[2]);
const channel = channelOf(dir);
const name = basename(dir);

const note = (line) => {
  console.log(line);
  process.exit(0);
};
if (isVoiceless(dir)) note("This video has no voice, so there is no script to compare.");
if (!existsSync(join(dir, "scenes.json"))) note("There is no scenes.json yet, so there is no script to compare.");
const mine = load(name);
if (!mine) note("scenes.json holds no words that can be read, so there is no script to compare.");
const others = pastVideos().map(load).filter(Boolean);
if (!others.length) note("The channel's history has no other video with a script, so there is nothing to compare with.");

console.log(`${name}, next to the latest of ${others.length} other ${others.length === 1 ? "video" : "videos"} of the channel.\n`);
show("This script", mine);
for (const video of others.slice(-SHEET).reverse()) show(video.name, video);
if (mine.spaced) counts();
else console.log("Nothing is counted: the script's language puts no spaces between words.");

// A video's script, cut into sentences and words. Null when it has none: no voice, no scenes.json, or one that can't be read.
function load(project) {
  const folder = join(channel, "projects", project);
  if (!existsSync(join(folder, "scenes.json"))) return null;
  try {
    if (isVoiceless(folder)) return null;
    const language = languageOf(folder);
    const text = script(readJson(join(folder, "scenes.json")).scenes).replace(/\s+/g, " ").trim();
    if (!text) return null;
    const sentences = [...new Intl.Segmenter(language, { granularity: "sentence" }).segment(text)].map((part) => part.segment.trim()).filter(Boolean);
    return { name: project, sentences, words: sentences.map(wordsOf), spaced: hasSpaces(text, language) };
  } catch {
    return null;
  }
}

// The language the script is cut up in. One that can't be read is taken as English: here it only says where a sentence ends.
function languageOf(folder) {
  const brief = join(folder, "brief.json");
  if (!existsSync(brief)) return "en";
  try {
    return Intl.getCanonicalLocales(readJson(brief).language || "en")[0];
  } catch {
    return "en";
  }
}

// The channel's other finished videos, in the order of its history: each row of the table that names a project folder.
function pastVideos() {
  const history = join(channel, "history.md");
  if (!existsSync(history)) return [];
  const rows = readFileSync(history, "utf8").split("\n").filter((line) => line.trim().startsWith("|"));
  const named = rows.map((row) => row.split("|").map((cell) => cell.trim()).find((cell) => /^[\w-]+$/.test(cell) && existsSync(join(channel, "projects", cell, "scenes.json"))));
  return [...new Set(named.filter((project) => project && project !== name))];
}

// Words as they are compared: parted by spaces, in lower case, without the punctuation around them.
function wordsOf(text) {
  return text.toLowerCase().replace(/[‘’]/g, "'").split(/\s+/).map((word) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "")).filter(Boolean);
}

// Whether the language parts its words by spaces, judged by the text itself.
function hasSpaces(text, language) {
  const real = [...new Intl.Segmenter(language, { granularity: "word" }).segment(text)].filter((part) => part.isWordLike).length;
  return text.split(" ").length > real / 2;
}

function show(title, { sentences }) {
  console.log(`${title}\n  opens: ${sentences.slice(0, OPENING).join(" ")}\n  ends:  ${sentences.at(-1)}\n`);
}

function counts() {
  const counted = others.filter((video) => video.spaced);
  console.log("Word for word. A move made again in other words shows only in the sheet above.");
  openings(counted);
  questions();
  firstWords(counted);
  listChains("Said before", chainsIn(counted.map((video) => ({ from: video.name, lines: video.words }))));
  listChains("Also in the channel's sections", chainsIn(channelTexts()));
}

function openings(videos) {
  const start = (video) => video.words[0] ?? [];
  const same = videos
    .map((video) => {
      const differs = start(mine).findIndex((word, index) => word !== start(video)[index]);
      return { name: video.name, length: differs < 0 ? start(mine).length : differs };
    })
    .filter(({ length }) => length >= START)
    .sort((a, b) => b.length - a.length);
  if (!same.length) console.log(`- No other video opens with the same ${START} words.`);
  for (const { name: video, length } of same) console.log(`- Opens with the same ${length} words as ${video}: "${start(mine).slice(0, length).join(" ")}"`);
}

function questions() {
  const asks = ({ sentences }) => sentences.slice(0, QUESTION).some((sentence) => /[?？؟]/.test(sentence));
  console.log(`- A question in the first ${QUESTION} sentences: ${asks(mine) ? "yes" : "no"} here, yes in ${others.filter(asks).length} of ${others.length} other videos.`);
}

function firstWords(videos) {
  const tally = (list) => {
    const firsts = list.flatMap((video) => video.words.map((words) => words[0])).filter(Boolean);
    const count = new Map();
    for (const word of firsts) count.set(word, (count.get(word) ?? 0) + 1);
    return { count, total: firsts.length };
  };
  const here = tally([mine]);
  const there = tally(videos);
  const often = [...here.count].filter(([, times]) => times > 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (!often.length) return console.log(`- All ${here.total} sentences start with different words.`);
  const told = often.map(([word, times]) => `"${word}" ${times} (${Math.round(((there.count.get(word) ?? 0) / (there.total || 1)) * 100)}% in the other videos)`);
  console.log(`- Sentences start most often, of ${here.total} here, with: ${told.join(", ")}.`);
}

// Every text of the channel folder: its sections and the files they point to.
function channelTexts() {
  const files = readdirSync(channel, { recursive: true }).map(String).filter((file) => file.endsWith(".md") && file !== "history.md" && !/^(projects|sounds|music|cover)[\\/]/.test(file));
  return files.sort().map((file) => ({ from: file, lines: sectionText(channel, file.slice(0, -3)).split("\n").map(wordsOf) }));
}

// The longest runs of words of this script, inside one sentence, that stand in the sources word for word.
function chainsIn(sources) {
  const where = new Map();
  for (const { from, lines } of sources) {
    for (const words of lines) {
      for (let i = 0; i + CHAIN <= words.length; i += 1) {
        const chain = words.slice(i, i + CHAIN).join(" ");
        where.set(chain, (where.get(chain) ?? new Set()).add(from));
      }
    }
  }
  const found = new Map();
  for (const words of mine.words) {
    for (let i = 0; i + CHAIN <= words.length; i += 1) {
      let said = where.get(words.slice(i, i + CHAIN).join(" "));
      if (!said) continue;
      let end = i + CHAIN;
      for (; end < words.length; end += 1) {
        const next = where.get(words.slice(end - CHAIN + 1, end + 1).join(" "));
        const both = next && [...said].filter((from) => next.has(from));
        if (!both?.length) break;
        said = new Set(both);
      }
      found.set(words.slice(i, end).join(" "), [...said]);
      i = end - CHAIN;
    }
  }
  return [...found].sort((a, b) => b[1].length - a[1].length || b[0].length - a[0].length);
}

function listChains(title, chains) {
  if (!chains.length) return console.log(`- ${title}: nothing of ${CHAIN} words or more in a row.`);
  console.log(`- ${title}, ${CHAIN} words or more in a row:`);
  for (const [chain, from] of chains.slice(0, LINES)) console.log(`    "${chain}": ${from.slice(0, 3).join(", ")}${from.length > 3 ? ` and ${from.length - 3} more` : ""}`);
  if (chains.length > LINES) console.log(`    and ${chains.length - LINES} more`);
}
