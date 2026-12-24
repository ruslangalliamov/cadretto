// Text in its own place in the frame: text that belongs to the whole picture, not to one part, so it has no dot
// and no leader. A big number with its unit and a short note; a board that stays in place, such as how many times
// slower the picture runs or the conditions of an experiment; a scale, a bar that fills with a live value of the
// scene; a title, large words without a plate; a story line, a short phrase without a plate, in the captions'
// size; a fact card, a thing's name and short lines about it; and two sides, the names of the two things compared
// in one picture, each over its half, with what happens to each; and a window card, a window of the ready elements,
// such as a chat message or a notification, flat over the picture. Which of them a video shows, when, and where is
// the scene's choice.
//
// The scene lists such texts in `texts`, next to `callouts`. Each is { kind, text, from, to, value }:
//   kind   what the text is: "number", "board", "scale", "title", "story", "fact", "sides" or "window". Each kind stands in
//          its own place of the frame unless the entry names another, below.
//   text   the key of its words in "labels" in scenes.json. A board takes one key per line, as a list.
//   from, to   when it shows, in seconds. Or scene: the id of a scene of the timing, as beat() gives it, and it shows
//          through that scene; delay and duration move its start and its end, as for a label. With none of these
//          it shows through the whole video.
//   value  the number it shows. A big number's is a fact of the script. A board line puts its number where its
//          words say {n}; a board with several numbers gives value as { key: number }, one per line. A board that
//          says how many times slower the picture runs gives "slow" in place of the number: the stage takes it from
//          the scene's slow, the same number a readout uses, so the two always agree. A scale's value is a
//          function, value(t), read from the scene's pose, with max, the value of the full bar; or { counts }, a
//          count of events as a counter's, such as how many parts have come off.
//   place  the place of the frame it stands in, a name from frame.js: top, top-left, top-right, middle, left,
//          right, bottom, bottom-left, bottom-right, and, in a video without a voice, captions. Left out, the
//          kind's own place. Two sides always stand over the two halves.
// A fact card's lines are under "<key>.1", "<key>.2", and on. Two sides are one entry: { kind: "sides", left, right,
// at, wins }, where left and right are { text, outcome, value, part } for each half, at is the moment the outcome
// shows, and wins, "left" or "right", the side that wins. A scale and each side name their part: the name in parts
// of what fills the bar, or of what stands in that half. A window card is { kind: "window", id, elements, size, grid,
// place, from, to }: elements are the ready elements of elements.js on the card's own grid, with the same fields as
// in the flat world; size is the card's [width, height] in pixels, by default as wide as its place and 300 tall; id
// names it in messages. It looks as the style's screens do, and a style without a look for screens can't show it.
// The stage formats every number for the video's language, with a true minus sign. The words are never written in
// the scene, so a translation changes scenes.json only. A text that starts with the video shows from the first
// frame without fading in, since the first frame becomes the cover.
import { showText, smooth, tally } from "./time.js";
import { READABLE, capOf, mountWindow, planWindow } from "./windows.js";

// Room between two texts that share a place at the same moment, in pixels.
const STACK = 16;
// A text wider than its place shrinks to fit, down to this share of its size. Narrower than that, it is an error.
const SHRINK = 0.75;
// How often the stage looks at the scene's slow while a board shows it, in seconds.
const SLOW_STEP = 0.05;
// How long before a text comes on its place is kept free of labels, in seconds, so a label that came on just
// before it doesn't jump away when it appears.
const LEAD = 0.5;
// How long a scale's number takes to roll over to the next one, and how far apart the leaving and the coming digits
// are, in their own heights: as a counter's. An outcome of two sides opens in the same time.
const ROLL = 0.3;
const DIGIT_STEP = 1.12;
// How finely the stage follows a scale's value, in seconds.
const SCALE_STEP = 1 / 60;

// Every kind of text in its own place: where it stands when the entry names no place, and how it builds its box
// from the scene's entry. A big number stands large just above the captions, over the picture without a plate. A
// board stands on a plate in the top left corner, one line under the other. A scale stands on a plate in the bottom
// left corner, where a readout's plate stands. A title stands large at the top, a story line in the captions' place
// of a video without a voice, both without a plate. A fact card stands on a plate in a top corner, wider than a
// board's: the left one, or the right one when the left is taken while it shows. Two sides stand on plates over the
// two halves of the frame. Labels of parts make way for all of them. width: a place's width for this kind, where it differs. wrap: the words break into balanced lines
// within the place rather than shrink. A new kind adds one line here, its make function below, and its look in
// look.css.
const KINDS = {
  number: { place: "bottom", make: makeNumber },
  board: { place: "top-left", make: makeBoard },
  scale: { place: "bottom-left", make: makeScale },
  title: { place: "top", make: makePlain, wrap: true },
  story: { place: "captions", make: makePlain, wrap: true },
  fact: { place: "top-left", spare: "top-right", width: 720, make: makeFact },
  sides: { place: "half-left", make: makeSide, wrap: true },
  window: { place: "top", make: makeWindow },
};

function node(tag, className, text) {
  const item = document.createElement(tag);
  if (className) item.className = className;
  if (text !== undefined) item.textContent = text;
  return item;
}

// Rolls one node out and the next in, like a counter drum: the old one leaves upwards and the new one comes up
// from below, as a state word and a counter do.
function rollNodes(out, into, e) {
  out.style.transform = `translateY(${-100 * DIGIT_STEP * e}%)`;
  into.style.transform = `translateY(${100 * DIGIT_STEP * (1 - e)}%)`;
}

// A big number: the number large, its unit, and a short note. The note is the entry's own key in "labels"; the
// unit is under "<key>.unit", or under "<key>.unit.<form>" when it takes the plural form of the number, as a
// counter's unit does. A number without a unit, such as a count of things the note names, leaves it out.
function makeNumber(entry, { word, format, plural, once }) {
  const value = typeof entry.value === "number" && Number.isFinite(entry.value) ? entry.value : null;
  if (value === null) once(`The big number "${entry.text}" has no value. Give it value: the number, a fact of the script.`);
  const note = word(entry.text);
  const unit = value === null ? undefined : (word(`${entry.text}.unit.${plural.select(value)}`, true) ?? word(`${entry.text}.unit`, true));
  const box = node("div");
  const figure = node("span", "figure");
  const digits = value === null ? "" : format(value, entry.format);
  figure.appendChild(node("span", "digits", digits));
  if (unit) figure.appendChild(node("span", "unit", unit));
  box.appendChild(figure);
  if (note) box.appendChild(node("span", "note", note));
  const words = [digits, unit, note].filter(Boolean).join(" ");
  return { box, name: words, words };
}

// Words with {n} in them: the number is a node of its own, so the style can color it as it colors every value.
function fill(parent, words, number) {
  words.split("{n}").forEach((part, index) => {
    if (index) parent.appendChild(node("span", "value", number));
    if (part) parent.appendChild(document.createTextNode(part));
  });
  return words.replaceAll("{n}", number);
}

// A board: one line or a few, each the words of one key. {n} in the words is the entry's value, formatted.
function makeBoard(entry, { word, format, once, slowness }) {
  const keys = Array.isArray(entry.text) ? entry.text : [entry.text];
  const box = node("div");
  const lines = keys.map((key) => {
    const words = word(key) ?? key;
    let number = "";
    if (words.includes("{n}")) {
      let value = typeof entry.value === "object" && entry.value !== null ? entry.value[key] : entry.value;
      if (value === "slow") value = slowness(key);
      if (typeof value !== "number" || !Number.isFinite(value)) {
        if (value !== null) once(`Board line "${key}" says {n} but its value is not given. Give the board value: the number, "slow" for how many times slower the picture runs, or { "${key}": number }.`);
        number = "?";
      } else number = format(value);
    }
    return fill(box.appendChild(node("span", "row")), words, number);
  });
  return { box, name: lines.join(" · "), words: lines.join(" ") };
}

// A scale: a bar that fills as a value of the scene grows, such as the tension of a strap or how far a spring is
// wound. The scene gives value(t), read from its pose like a state, or { counts }, a count of events as a counter
// counts them, such as how many parts have come off: tally() in time.js. And max, the value of the full bar; the word
// under "labels" names what fills. The plate holds, as a readout's does, the share of the full bar as a large number,
// in per cent, the word under it, and the bar under that. When the value steps, as at a click, the number rolls over
// to the next one; when it runs on smoothly, the number follows it on every frame. The stage follows the value
// through its time before anything is drawn: learn().
function makeScale(entry, { word, format, once }) {
  const max = typeof entry.max === "number" && Number.isFinite(entry.max) && entry.max > 0 ? entry.max : null;
  if (max === null) once(`The scale "${entry.text}" has no max. Give it max: the value of the full bar, in the units its value(t) gives.`);
  const counted = entry.value?.counts !== undefined;
  const live = typeof entry.value === "function" || (counted && Boolean(tally(entry.value.counts)));
  if (!live) once(`The scale "${entry.text}" has no value(t). Give it value: a function of time that reads the scene's pose, such as how far a spring is wound, or { counts }, a count of events as a counter's, never a number written by hand.`);
  const name = word(entry.text) ?? entry.text;
  const box = node("div");
  const digits = node("span", "digits");
  const cells = [node("span"), node("span")];
  // The widest number, hidden, keeps the plate's width while the number changes.
  digits.append(...cells, node("span", "widest", format(1, { style: "percent" })));
  const bar = node("span", "bar");
  const filled = node("span", "fill");
  bar.appendChild(filled);
  box.append(digits, node("span", "word", name), bar);

  const share = (value) => (max ? Math.min(Math.max(value / max, 0), 1) : 0);
  const level = (value) => Math.round(share(value) * 100);
  const percent = (whole) => format(whole / 100, { style: "percent" });
  let track = null;
  const valueAt = (t) => {
    if (!track) return live && !counted ? entry.value(t) : 0;
    const x = Math.min(Math.max((t - track.from) / SCALE_STEP, 0), track.values.length - 1);
    const k = Math.min(Math.floor(x), track.values.length - 2);
    if (k < 0) return track.values[0];
    return track.values[k] + (track.values[k + 1] - track.values[k]) * (x - k);
  };

  // Follows the value through the scale's time. A change of the shown number that is over within one roll, with no
  // other change a roll before or after it, is a step: the number rolls over at its middle. Changes closer together
  // than that are the value running on: the number follows it.
  function learn(posePicture, from, to) {
    if (!live) return;
    const value = counted ? tally(entry.value.counts) : entry.value;
    const values = [];
    for (let t = from; t <= to + 1e-9; t += SCALE_STEP) {
      posePicture(t);
      values.push(value(t));
    }
    const levels = values.map(level);
    const runs = [];
    for (let i = 1; i < levels.length; i++) {
      if (levels[i] === levels[i - 1]) continue;
      let j = i;
      while (j + 1 < levels.length && levels[j + 1] !== levels[j]) j++;
      runs.push({ start: from + (i - 1) * SCALE_STEP, end: from + j * SCALE_STEP, from: levels[i - 1], to: levels[j] });
      i = j;
    }
    const rolls = runs.filter((run, index) => run.end - run.start <= ROLL
      && (index === 0 || run.start - runs[index - 1].end > ROLL)
      && (index === runs.length - 1 || runs[index + 1].start - run.end > ROLL))
      .map((run) => ({ ...run, at: (run.start + run.end) / 2 }));
    track = { from, values, rolls };
  }

  function update(t) {
    const value = valueAt(t);
    filled.style.transform = `scaleX(${share(value)})`;
    for (const cell of cells) {
      cell.style.transform = "";
      cell.style.visibility = "hidden";
    }
    // As a counter's: after k rolls the number sits in cell k % 2, so a number keeps its own cell for as long as it
    // shows.
    const rolls = track?.rolls ?? [];
    const index = rolls.findIndex((item) => t >= item.at - ROLL / 2 && t < item.at + ROLL / 2);
    if (index >= 0) {
      const roll = rolls[index];
      const [out, into] = [cells[index % 2], cells[(index + 1) % 2]];
      out.textContent = percent(roll.from);
      into.textContent = percent(roll.to);
      out.style.visibility = "visible";
      into.style.visibility = "visible";
      rollNodes(out, into, smooth(roll.at - ROLL / 2, roll.at + ROLL / 2, t));
    } else {
      const shown = cells[rolls.filter((item) => t >= item.at + ROLL / 2).length % 2];
      shown.textContent = percent(level(value));
      shown.style.visibility = "visible";
    }
  }
  const scale = { max, valueAt, part: entry.part, get track() { return track; } };
  return { box, name, words: `${percent(100)} ${name}`, update, learn, scale };
}

// A title or a story line: the words of one key, large, without a plate. A title names the video on its first
// frame, or a part of its story where that part starts; a story line is a short phrase in the captions' place of a
// video without a voice.
function makePlain(entry, { word }) {
  const words = word(entry.text) ?? entry.text;
  const box = node("div");
  box.appendChild(node("span", "words", words));
  return { box, name: words, words };
}

// Digits inside words are numbers: they take the gold of every value. The words themselves are the translator's,
// so a year stays as it is written there.
function withValues(row, words) {
  words.split(/(\d[\d,.  ]*\d|\d)/).forEach((part, index) => {
    if (!part) return;
    row.appendChild(index % 2 ? node("span", "value", part) : document.createTextNode(part));
  });
  return row;
}

// A fact card: the thing's name, then short lines: where it is used, when it was made, a short fact. Each line is a
// fact of the script. The name is under the entry's key, the lines under "<key>.1", "<key>.2", and on, as many as
// there are in a row. The checks hold the card to its place and to the time its words take to read.
function makeFact(entry, { word, once }) {
  const name = word(entry.text) ?? entry.text;
  const rows = [];
  for (let n = 1; word(`${entry.text}.${n}`, true) !== undefined; n++) if (word(`${entry.text}.${n}`, true)) rows.push(word(`${entry.text}.${n}`, true));
  if (!rows.length) once(`The fact card "${entry.text}" has no lines. Add "${entry.text}.1", and more lines after it if it needs them, to "labels" in scenes.json: each a fact in facts.md.`);
  const box = node("div");
  box.appendChild(node("span", "name", name));
  for (const row of rows) box.appendChild(withValues(node("span", "row"), row));
  return { box, name, words: [name, ...rows].join(" ") };
}

// One half of two sides: the name of the thing standing in that half, and from `at` its outcome on a line of its
// own under the name, which opens downwards. The winner's outcome is gold, the other's white. {n} in the outcome is
// the side's value, formatted.
function makeSide(entry, { word, format, once }) {
  const name = word(entry.text) ?? entry.text;
  const box = node("div");
  if (entry.wins) box.classList.add("wins");
  box.appendChild(node("span", "side-name", name));
  if (entry.outcome === undefined) return { box, name, words: name };
  if (typeof entry.at !== "number" || !Number.isFinite(entry.at)) once(`Two sides "${entry.pairName}" have outcomes but no at: the moment the outcome shows, worked out from the scene's pose, such as the moment a nail clears the board.`);
  const words = word(entry.outcome) ?? entry.outcome;
  const number = typeof entry.value === "number" && Number.isFinite(entry.value) ? format(entry.value) : "?";
  if (words.includes("{n}") && number === "?") once(`Outcome "${entry.outcome}" says {n} but its side gives no value.`);
  const open = node("span", "side-open");
  const outcome = node("span", "side-outcome");
  const said = fill(outcome, words, number);
  open.appendChild(outcome);
  box.appendChild(open);
  const at = typeof entry.at === "number" ? entry.at : Infinity;
  function update(t) {
    const e = smooth(at - ROLL / 2, at + ROLL / 2, t);
    open.style.height = "";
    open.style.height = `${open.scrollHeight * e}px`;
    outcome.style.transform = `translateY(${-40 * (1 - e)}%)`;
    outcome.style.opacity = String(e);
  }
  return { box, name, words: `${name} ${said}`, update };
}

// A window card: the ready elements on a card of their own, flat to the viewer, as the style's screens show them.
// The scene's clock times them, so they come in and type at moments of the voice. What they say is held to the voice
// with the kit's claimShows, as on a screen; the card must then be on screen and its words large enough to read.
function makeWindow(entry, { once, timing, clock, windows, width }) {
  const name = `Window card "${entry.id ?? entry.text ?? "window"}"`;
  if (!windows) {
    once(`${name}: this world shows windows itself. Use a window element, not a window card.`);
    return null;
  }
  const page = entry.size ?? [Math.round(width), 300];
  let plan;
  try {
    plan = planWindow({ elements: entry.elements, page, look: windows.look, grid: entry.grid, timing, clock, name });
  } catch (error) {
    once(error.message);
    return null;
  }
  for (const issue of plan.issues) once(issue);
  const box = node("div", "flat screen card");
  Object.assign(box.style, { width: `${page[0]}px`, height: `${page[1]}px` });
  const mounted = mountWindow(plan, box);
  // What the card shows as it is drawn last: how visible it is and its scale, for whether it reads.
  const state = { visible: 0, scale: 1 };
  windows.register(plan, () => {
    const cap = capOf(box);
    if (state.visible < 0.6) return { ok: false, why: "the card isn't on screen" };
    if (cap === null) return { ok: false, why: "the card shows no words" };
    const tall = cap * state.scale;
    return tall >= READABLE ? { ok: true, cap: tall } : { ok: false, cap: tall, why: `its words are ${tall.toFixed(0)} px tall in the frame, a capital letter, under the ${READABLE} px a phone needs` };
  });
  const words = plan.planned.map((element) => [element.text, ...(element.messages ?? []).map((message) => message.text), ...(element.lines ?? []).map((line) => line.text)].filter(Boolean).join(" ")).join(" ");
  return { box, name: entry.id ?? entry.text ?? "window", words, update: (t) => mounted.pose(t), state };
}

// Two sides are one entry of the scene, and two texts on the frame: one over each half.
function halvesOf(entry, index) {
  const pairName = [entry.left?.text, entry.right?.text].join(" | ");
  return ["left", "right"].map((half) => ({
    ...entry,
    ...(entry[half] ?? {}),
    left: undefined,
    right: undefined,
    place: `half-${half}`,
    half,
    pair: index,
    pairName,
    wins: entry.wins === half,
  }));
}

// layer: the overlay's layer. texts: the scene's list. beat(id): the timing of a scene. frame: the areas of this
// video's frame, its places among them. format(number, options), plural: numbers in the video's language.
// slowAt(t): how many times slower than in life the picture runs at t. fade: how labels fade in and out, in
// seconds. needs(text): how long words need on screen. issues: where problems go, as for labels.
// clock: { beat, mark, word } of the video, and windows: what the world gives for window cards, { look, register },
// or nothing in a world that shows windows itself.
export function createPlaced(layer, timing, texts, { beat, frame, format, plural, slowAt, fade, needs, issues, clock, windows }) {
  const once = (message) => issues.includes(message) || issues.push(message);
  const word = (key, optional = false) => {
    const text = timing.labels?.[key];
    if (text === undefined && !optional) once(`Text "${key}" has no words. Add "${key}" to "labels" in scenes.json.`);
    return text;
  };
  const sideOf = (place) => (place.align[0] === 0 ? "left" : place.align[0] === 1 ? "right" : "center");

  const items = [];
  texts.forEach((given, index) => {
    const kind = KINDS[given?.kind];
    if (!kind) {
      once(`Text "${given?.text}" is of kind "${given?.kind}", which the stage does not know. Kinds of text in their own place: ${Object.keys(KINDS).join(", ")}.`);
      return;
    }
    if (given.kind === "sides" && (!given.left?.text || !given.right?.text)) {
      once(`Two sides need left and right, each { text, outcome, part }: the name of the thing in that half, what happens to it, and its name in parts.`);
      return;
    }
    for (const entry of given.kind === "sides" ? halvesOf(given, index) : [given]) {
      const placeName = entry.place ?? kind.place;
      const place = frame.places[placeName];
      if (!place) {
        once(placeName === "captions"
          ? `Text "${entry.text}" stands in the captions' place, which only a video without a voice has free: here the captions stand there. Give it another place with place.`
          : `Text "${entry.text}" stands in place "${placeName}", which this frame does not have. Places: ${Object.keys(frame.places).join(", ")}.`);
        continue;
      }
      const home = entry.scene ? beat(entry.scene) : null;
      const from = entry.from ?? (home ? home.start + (entry.delay ?? 0) : 0);
      const to = entry.to ?? (entry.duration ? from + entry.duration : home ? home.end - 0.1 : timing.duration);
      // A board that says how slow the picture runs reads the scene's slow over its whole time: it must be slowed,
      // and by one number, or the board would say something the picture doesn't do.
      const slowness = (key) => {
        const seen = new Set();
        for (let t = from; t < to; t += SLOW_STEP) seen.add(slowAt(t));
        const [only] = [...seen];
        if (seen.size > 1) {
          once(`Board line "${key}" says how many times slower the picture runs, but from ${from.toFixed(2)} s to ${to.toFixed(2)} s it is slowed by ${[...seen].map((n) => format(n)).join(", then ")}. Show one board for each stretch of slow, with its from and to.`);
          return null;
        }
        if (only === undefined || only === 1) {
          once(`Board line "${key}" says how many times slower the picture runs, but the scene does not slow it from ${from.toFixed(2)} s to ${to.toFixed(2)} s. Give the scene slow for that stretch, or drop the line.`);
          return null;
        }
        return only;
      };
      const width = kind.width ?? place.width;
      const made = kind.make(entry, { word, format, plural, once, slowness, timing, clock, windows, width });
      if (!made) continue;
      const kindName = given.kind === "sides" ? "side" : given.kind;
      made.box.classList.add("placed", kindName);
      // Words that break into lines keep to the width of their place.
      if (kind.wrap) {
        made.box.classList.add("wraps");
        made.box.style.maxWidth = `${width}px`;
      }
      // Which side of the place the text keeps to, so its lines line up with the edge of the frame they stand at.
      made.box.dataset.side = sideOf(place);
      layer.appendChild(made.box);
      items.push({ entry, index, slot: items.length, kind: kindName, place: placeName, width, holder: made.box, text: made.name, from, to, needs: needs(made.words), firstFrame: from <= 0, lastFrame: to >= timing.duration, update: made.update, learn: made.learn, scale: made.scale, pair: entry.pair, spare: kind.spare, state: made.state });
    }
  });

  // A text with a spare place, a fact card, takes it when its own is taken by another text while it shows.
  const meet = (a, b) => a.from < b.to && b.from < a.to;
  const taking = (item, place) => items.some((other) => other !== item && other.place === place && meet(item, other));
  for (const item of items.filter((one) => one.spare && frame.places[one.spare])) {
    if (!taking(item, item.place) || taking(item, item.spare)) continue;
    item.place = item.spare;
    item.holder.dataset.side = sideOf(frame.places[item.place]);
  }

  // Where each text on screen at time t stands: its box, its scale, and how much of its place's width it takes.
  // A text takes its room in its place for all its time, fading included, so the others do not jump.
  function layout(t) {
    const out = new Map();
    const offsets = {};
    for (const item of items) {
      if (t < item.from || t > item.to) continue;
      const place = frame.places[item.place];
      const width = item.holder.offsetWidth;
      const height = item.holder.offsetHeight;
      const fit = Math.min(1, item.width / width);
      const scale = Math.max(fit, SHRINK);
      const [w, h] = [width * scale, height * scale];
      // Texts that share the place stack away from its point: down from the top, up from the bottom.
      const up = place.align[1] === 1;
      const offset = offsets[item.place] ?? 0;
      const left = place.x - place.align[0] * w;
      const top = place.y - place.align[1] * h + (up ? -offset : offset);
      offsets[item.place] = offset + h + STACK;
      out.set(item, { left, top, scale, fit, box: { left, top, right: left + w, bottom: top + h } });
    }
    return out;
  }

  // Poses every text for time t and returns what it drew, as the labels do: its box and how visible it is.
  function draw(t) {
    for (const item of items) if (item.update && t >= item.from && t <= item.to) item.update(t);
    const drawn = [];
    const placed = layout(t);
    for (const item of items) {
      const show = item.firstFrame ? 1 : smooth(item.from, item.from + fade.in, t);
      const hide = item.lastFrame ? 0 : smooth(item.to - fade.out, item.to, t);
      const visible = t >= item.from && t <= item.to ? show * (1 - hide) : 0;
      showText(item.holder, visible);
      if (item.state) item.state.visible = placed.has(item) ? visible : 0;
      if (!placed.has(item)) continue;
      const { left, top, scale, fit, box } = placed.get(item);
      if (item.state) item.state.scale = scale;
      item.holder.style.transformOrigin = "0 0";
      item.holder.style.transform = `translate(${left}px, ${top}px)${scale < 1 ? ` scale(${scale})` : ""}`;
      // Two sides count as one text, as a pair.
      const group = item.pair !== undefined ? `sides:${item.pair}` : undefined;
      drawn.push({ text: item.text, anchor: `place:${item.slot}`, point: { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 }, visible, state: null, placed: true, kind: item.kind, place: item.place, fit, box, group });
    }
    return drawn;
  }

  // The boxes labels make way for at time t: every text on screen, and every text about to come on, where it will
  // stand when it does.
  function taken(t) {
    const boxes = [...layout(t).values()].map((item) => item.box);
    for (const item of items) {
      if (t >= item.from || t < item.from - LEAD) continue;
      const box = layout(item.from).get(item)?.box;
      if (box) boxes.push(box);
    }
    return boxes;
  }

  // Follows every scale through its time, before anything is drawn, as the stage does for counters.
  function learn(posePicture) {
    for (const item of items) item.learn?.(posePicture, item.from, item.to);
  }

  return { items, draw, taken, learn };
}
