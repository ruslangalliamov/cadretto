// Word-by-word captions, and labels that follow points of the picture. A label can also carry a step number:
// a gold number in a round plate on the part's point, which shows in which order the parts do their work.
import { FRAME } from "./frame.js";
import { createPlaced } from "./placed.js";
import { showText, slowness, smooth, tally } from "./time.js";

const GAP = 8;
const FADE_IN = 0.28;
const FADE_OUT = 0.22;
// How long a state word or a counter's number takes to roll over to the next one. A counter whose events come
// closer together than this rolls faster, in the time to the next event, so its number never lags behind them.
const ROLL = 0.3;
// How long a counter's unit word stays before it changes: the time one word takes to read, 0.5 s and 0.3 s a word.
// A count that runs through a number faster, such as 1 on the way from 0 to 10, keeps the word of where it rests.
const UNIT_HOLD = 0.8;
// How far apart the leaving and the coming digits of a counter are while they roll, in their own heights.
const DIGIT_STEP = 1.12;
// A readout follows its part on every frame: the value shown is the part's mean speed over this many seconds
// around the moment. The number runs through every value in between, like a speedometer, and never jumps. While
// the part speeds up or slows down its last digit cannot be read, only the tens; while it runs steadily the
// number stands still.
const READ_OVER = 0.5;
// How finely the stage follows the part it reads, in seconds.
const READ_STEP = 1 / 60;
// What a readout can measure, and its unit: turns per minute, and speed along the path in metres per second. The
// unit's word is in "labels" under "unit.<unit>".
const READ_UNITS = { turns: "rpm", speed: "mps" };
// What a measure can show its value in, and how many of each unit make a metre. The unit's word is in "labels"
// under "unit.<unit>".
const MEASURE_UNITS = { mm: 1000, cm: 100, m: 1 };
// The drawing of a measure, as on a technical drawing, in pixels of the frame: the arrowhead's length and half its
// width, the gap between a point and its extension line, how far an extension line runs past the measure's line,
// how far the line stands off the points unless the scene says, the gap between a short line and its value, and
// how far a short line runs on past an arrowhead that stands outside.
const ARROW = 36;
const ARROW_HALF = 15;
const EXT_GAP = 12;
const EXT_OVER = 27;
const MEASURE_OFFSET = 80;
const PLATE_GAP = 21;
const TAIL = 39;
const SIDES = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SVG = "http://www.w3.org/2000/svg";
// A number as print sets it: with a true minus sign where the language's format gives a hyphen.
const minus = (text) => text.replace(/-/g, "\u2212");

// Where a roll stands at time t. changes: the moments something changes, in order. The roll is halfway at that
// moment. Returns the index of the change being rolled through and how far it has got, from 0 to 1, or null
// between changes. State words roll this way; a counter rolls the same, in less time when its events crowd.
function rollAt(changes, t) {
  const half = ROLL / 2;
  const index = changes.findIndex((at) => t >= at - half && t < at + half);
  return index < 0 ? null : { index, e: smooth(changes[index] - half, changes[index] + half, t) };
}

// Rolls one node out and the next in, like a counter drum: the old one leaves upwards and the new one comes up
// from below. step: how far apart they are, in their own heights.
function rollNodes(out, into, e, step = 1) {
  out.style.transform = `translateY(${-100 * step * e}%)`;
  into.style.transform = `translateY(${100 * step * (1 - e)}%)`;
}

// How many words of the voice stand on screen at once when the style doesn't say. Long words can make it fewer: a
// caption never takes more room than its place in the frame has.
const CAPTION_WORDS = 5;
// How far the words of a caption may stand out of the captions' place, in pixels, before it counts as out of it.
export const CAPTION_SLACK = 4;
// In a pause the scene's text asks for, a caption stays this many seconds after its last word, unless the next one
// comes within CAPTION_GAP after that: then it stays until then, so the captions don't blink.
const CAPTION_HOLD = 1.2;
const CAPTION_GAP = 0.6;

// Short, even phrases read best. Split at punctuation and pauses first, then balance long clauses.
// most: the most words in one phrase.
// rests: the places of the words the voice waits before on purpose. A phrase never runs across one.
function phrases(words, most, rests) {
  const clauses = [];
  let clause = [];
  words.forEach((word, index) => {
    clause.push(word);
    const next = words[index + 1];
    const stop = /[.!?]$/.test(word.text);
    const comma = /[,:;]$/.test(word.text) && clause.length >= 3;
    const pause = next && (next.start - word.end > 0.32 || rests.has(index + 1));
    if (stop || comma || pause || !next) {
      clauses.push(clause);
      clause = [];
    }
  });
  const groups = [];
  for (const item of clauses) {
    const parts = Math.ceil(item.length / most);
    const size = Math.ceil(item.length / parts);
    for (let i = 0; i < item.length; i += size) groups.push(item.slice(i, i + size));
  }
  return groups;
}

// Where a run of words can be cut in two, the best place first: no word stands alone when there are four or more, and
// the two parts are as even as they can be. widths: how wide each word is, with the gap after it.
function cuts(widths) {
  const all = widths.reduce((sum, width) => sum + width, 0);
  const alone = (cut) => Number(widths.length >= 4 && (cut === 1 || cut === widths.length - 1));
  const uneven = (cut) => Math.abs(all - 2 * widths.slice(0, cut).reduce((sum, width) => sum + width, 0));
  return widths.slice(1).map((_, i) => i + 1).sort((a, b) => alone(a) - alone(b) || uneven(a) - uneven(b));
}

// How many words stand on each row of a caption, as the page has laid them.
function rowsOf(nodes) {
  const middle = (node) => node.offsetTop + node.offsetHeight / 2;
  const rows = [];
  nodes.forEach((node, i) => {
    if (i && middle(node) - middle(nodes[i - 1]) <= node.offsetHeight / 2) rows[rows.length - 1] += 1;
    else rows.push(1);
  });
  return rows;
}

// How long a label needs on screen, fades included: one second, plus 0.3 s for each word after the first.
export function labelNeeds(text) {
  return 0.7 + 0.3 * text.trim().split(/\s+/).length;
}

const clamp = (value, low, high) => Math.min(Math.max(value, low), Math.max(low, high));

// beat(id), mark(), word(): the timing of a scene and of the voice, as the kit gives it to scene.js. windows: what the
// world gives for window cards, if it shows them. frame: the areas of this video's frame.
// The last argument is what else the scene gives, as createWorld returns it:
//   scale    how many metres one unit of the scene is, taken from the object's real size in facts.md: a readout
//            needs it for speed, and a measure for its number.
//   slow     how much slower than in life the picture runs: see slowness() in time.js.
//   texts    the scene's texts in their own place in the frame, as placed.js describes them.
//   anchors  the scene's anchors, the points in the world labels point at: a measure is the distance between two.
export function createOverlay(root, timing, callouts, { beat, mark, word, windows }, frame, { scale, slow, texts = [], anchors = {} } = {}) {
  const { ACTION_TOP, SAFE } = frame;
  // Numbers and the words that go with them follow the video's language: "language" in brief.json, which the
  // tools hand over with the timing. A timing without it, such as one written by hand, is English.
  const language = timing.language ?? "en";
  const numbers = new Intl.NumberFormat(language);
  const plural = new Intl.PluralRules(language);
  // Every number on screen goes through this: the video's language, and a true minus sign.
  const format = (number, options) => minus((options ? new Intl.NumberFormat(language, options) : numbers).format(number));
  // The shade is the dark backing of the captions. A video without captions has none.
  const shade = frame.captions ? '<div class="shade"></div>' : "";
  const layer = document.createElement("div");
  layer.className = "overlay";
  // A clip plays in a video that draws the captions over it. The clip measures them, so its texts keep clear, and
  // doesn't show them.
  if (timing.clip) layer.dataset.in = "video";
  layer.innerHTML = `
    <div class="vignette"></div>
    ${shade}
    <svg class="leaders" viewBox="0 0 ${FRAME.width} ${FRAME.height}"></svg>
    <div class="captions"></div>
  `;
  root.appendChild(layer);

  const issues = [];
  // The real object: metres in one unit of the scene, or null when the scene doesn't say, and how much slower than
  // in life the picture runs at each moment.
  const metres = scale === undefined ? null : typeof scale === "number" && Number.isFinite(scale) && scale > 0 ? scale : null;
  if (scale !== undefined && metres === null) issues.push(`scale is ${JSON.stringify(scale)}. Give how many metres one unit of the scene is, a number above 0, worked out from the object's real size in facts.md.`);
  const slowed = slowness(slow);
  issues.push(...slowed.problems);
  const svg = layer.querySelector(".leaders");
  const captions = layer.querySelector(".captions");
  // The text along the bottom of the frame that no other text may cover: the captions, or, in a video without
  // a voice, the apps' own text, which starts where anchors must end.
  const bottomText = () => (frame.captions
    ? { top: captions.offsetTop, bottom: captions.offsetTop + captions.offsetHeight }
    : { top: frame.ANCHOR_BOX.bottom, bottom: FRAME.height });

  // Where the words of the captions on screen stand in the frame, and what they say, or null when none show. place:
  // the captions' place in the frame, which they have to stay in.
  const captionBox = () => {
    const line = [...captions.children].find((item) => item.style.opacity === "1");
    if (!line) return null;
    const left = captions.offsetLeft + line.offsetLeft;
    const top = captions.offsetTop + line.offsetTop;
    const words = [...line.children];
    if (!words.length) return null;
    return {
      text: line.textContent.trim(),
      place: { left: captions.offsetLeft, right: captions.offsetLeft + captions.offsetWidth, top: captions.offsetTop, bottom: captions.offsetTop + captions.offsetHeight },
      box: {
        left: left + Math.min(...words.map((word) => word.offsetLeft)),
        right: left + Math.max(...words.map((word) => word.offsetLeft + word.offsetWidth)),
        top: top + Math.min(...words.map((word) => word.offsetTop)),
        bottom: top + Math.max(...words.map((word) => word.offsetTop + word.offsetHeight)),
      },
    };
  };

  // How many words of the voice stand on screen at once: five, or as many as the style's --caption-words in look.css.
  const asked = getComputedStyle(captions).getPropertyValue("--caption-words").trim();
  const most = asked === "" ? CAPTION_WORDS : Number(asked);
  const counts = Number.isInteger(most) && most >= 1 && most <= CAPTION_WORDS;
  if (!counts) issues.push(`--caption-words in the style's look.css is ${asked}. Give how many words a line of captions holds, a whole number from 1 to ${CAPTION_WORDS}.`);
  // Where the voice is silent on purpose, the words said before it don't stay for all of it: they go when a scene
  // without words starts, and in a long pause a moment after they are said.
  const rests = new Map();
  for (const item of timing.pauses ?? []) if (!rests.get(item.word)?.wordless) rests.set(item.word, item);
  const leaves = (last, until) => {
    const rest = rests.get(last + 1);
    if (!rest) return until;
    const scene = rest.wordless ? timing.scenes.find((item) => item.id === rest.scene) : null;
    const said = timing.words[last].end + CAPTION_HOLD;
    return Math.min(scene ? scene.start : until, until - said >= CAPTION_GAP ? said : until);
  };
  // Puts the words of one caption into the page, all on one line of the captions.
  const write = (words) => {
    const line = document.createElement("div");
    line.className = "line";
    const nodes = words.map((word) => {
      const node = document.createElement("span");
      node.textContent = word.text;
      // A word such as "twenty-one" stays whole.
      node.style.whiteSpace = "nowrap";
      line.append(node, " ");
      return node;
    });
    captions.appendChild(line);
    return { line, nodes, words };
  };
  // The gap between two words, and how wide each word is with the gap after it.
  const gapOf = (line) => parseFloat(getComputedStyle(line).columnGap) || 0;
  const widthsOf = ({ line, nodes }) => {
    const gap = gapOf(line);
    return nodes.map((node) => {
      const { marginLeft, marginRight } = getComputedStyle(node);
      return node.offsetWidth + parseFloat(marginLeft) + parseFloat(marginRight) + gap;
    });
  };
  // Lays a caption on one row, or on two even ones, and says whether it fits its place. A row ends where the next word
  // has no room, so the first of two rows gets room of its own at its sides: enough for the next word to go down, with
  // half of that word's width to spare both ways, should the style make the word being said wider.
  const lay = (caption) => {
    const { line, nodes } = caption;
    const css = getComputedStyle(line);
    const room = Math.min(line.clientWidth, captions.clientWidth) - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    const last = nodes.at(-1);
    if (rowsOf(nodes).length === 1) return Math.abs(last.offsetLeft - nodes[0].offsetLeft) + last.offsetWidth <= room + CAPTION_SLACK;
    const widths = widthsOf(caption);
    const align = css.display.includes("flex") ? css.justifyContent : css.textAlign;
    const before = /center/.test(align) ? 0.5 : /end|right/.test(align) ? 1 : 0;
    const wide = (from, to) => widths.slice(from, to).reduce((sum, width) => sum + width, -gapOf(line));
    for (const cut of cuts(widths)) {
      const row = wide(0, cut);
      if (Math.max(row, wide(cut)) > room + CAPTION_SLACK) continue;
      const spare = Math.max(room - row - widths[cut] / 2, 0);
      const [first, end] = [nodes[0], nodes[cut - 1]];
      const own = [parseFloat(getComputedStyle(first).marginLeft), parseFloat(getComputedStyle(end).marginRight)];
      first.style.marginLeft = `${own[0] + spare * before}px`;
      end.style.marginRight = `${own[1] + spare * (1 - before)}px`;
      const rows = rowsOf(nodes);
      const tall = last.offsetTop + last.offsetHeight - nodes[0].offsetTop;
      if (rows.length === 2 && rows[0] === cut && tall <= captions.clientHeight + CAPTION_SLACK) return true;
      first.style.marginLeft = "";
      end.style.marginRight = "";
    }
    return false;
  };
  // A phrase that doesn't fit the captions' place is said in two captions, one after the other. A single word that
  // doesn't may break where it has a hyphen.
  const fit = (words) => {
    const caption = write(words);
    if (lay(caption)) return [caption];
    if (words.length === 1) {
      caption.nodes[0].style.whiteSpace = "";
      return [caption];
    }
    const [cut] = cuts(widthsOf(caption));
    caption.line.remove();
    return [...fit(words.slice(0, cut)), ...fit(words.slice(cut))];
  };
  // The captions of the video. They are laid by the width of their words, so the stage calls this once the fonts are in.
  let groups = [];
  function setCaptions() {
    captions.replaceChildren();
    groups = phrases(timing.words, counts ? most : CAPTION_WORDS, rests).flatMap(fit).map((caption, index, all) => {
      const next = all[index + 1];
      // The closing line stays until the video ends.
      const end = leaves(timing.words.indexOf(caption.words.at(-1)), next ? next.words[0].start : timing.duration);
      return { ...caption, start: caption.words[0].start, end };
    });
  }

  const sceneAt = (t) => timing.scenes.find((item) => t >= item.start && t < item.end) ?? timing.scenes[timing.scenes.length - 1];

  const labels = callouts.map((callout) => {
    // A step number can stand on its part alone, without the part's name: then the label has no key in labels.
    const stepped = callout.step !== undefined && callout.measures === undefined;
    const named = !stepped || callout.label !== undefined;
    const text = named ? timing.labels?.[callout.label] : undefined;
    if (named && text === undefined) issues.push(`Label "${callout.label}" has no text. Add it to "labels" in scenes.json.`);
    const path = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("r", "7");
    svg.append(path, dot);
    const tag = document.createElement("div");
    tag.className = "tag";
    const name = document.createElement("span");
    name.className = "name";
    name.textContent = named ? text ?? callout.label : `step ${callout.step}`;
    tag.appendChild(name);
    // The label of an imagined part, one that shows what would go wrong. The style sets it apart.
    if (callout.imagined) for (const node of [path, dot, tag]) node.classList.add("imagined");
    const state = callout.states ? stateOf(callout, tag) : null;
    const count = callout.counts !== undefined ? counterOf(callout) : null;
    const reading = callout.reads !== undefined ? readingOf(callout) : null;
    const measure = callout.measures !== undefined ? measureOf(callout, tag, name) : null;

    // A label starts at `at`, or `delay` seconds into its scene, and ends at `until`, after `duration`, or near the scene's end.
    const from = callout.at ?? beat(callout.scene).start + (callout.delay ?? 0.15);
    const home = callout.scene ? beat(callout.scene) : sceneAt(from);
    const to = callout.until ?? (callout.duration ? from + callout.duration : home.end - 0.1);
    const step = stepped ? stepOf(callout, callout.chain ?? callout.scene ?? sceneAt(from).id, named) : null;
    // A measure shows its number and unit, not its name: that is what has to be read. A step alone shows its number.
    const needs = labelNeeds(measure ? `0 ${measure.unitWord ?? ""}` : named ? name.textContent : String(callout.step));
    if (named) layer.appendChild(tag);
    return { callout, text: name.textContent, path, dot, tag, state, count, reading, measure, step, named, from, to, short: to - from < needs - 0.01, needs };
  });

  // Texts in their own place in the frame: a big number, a board, a scale, a title, a story line, a fact card, two
  // sides. They come after the labels, over them.
  const placedTexts = createPlaced(layer, timing, texts, { beat, frame, format, plural, slowAt: slowed.at, fade: { in: FADE_IN, out: FADE_OUT }, needs: labelNeeds, issues, clock: { beat, mark, word }, windows });

  // A step number: which step of the mechanism's work the part does, 1, 2, 3, in the order the parts act. It stands
  // in a round plate on the part's point, in place of the label's dot, and the label's leader runs from it to the
  // part's name as usual. A step without a label key stands alone, without the name: in a video with a voice, the
  // voice names the parts. Steps of one chain count 1 to n, each once, and come on in their order: the steps of one
  // scene make one chain, unless the scene names its chain in chain. The number is written in the video's language.
  function stepOf(callout, chain, named) {
    const plate = document.createElement("div");
    plate.className = "step";
    plate.textContent = typeof callout.step === "number" && Number.isFinite(callout.step) ? format(callout.step) : String(callout.step);
    if (callout.imagined) plate.classList.add("imagined");
    layer.appendChild(plate);
    return { plate, chain, named };
  }

  // A state label: under the part's name, a word that changes with the part, such as Locked and Free. The scene
  // lists the states the part can take in `states` and says which one it is in with `state(t)`, read from the
  // part's pose, never written by hand. state(t) runs on every frame, so it reads a position or an angle,
  // not gap(), which measures the meshes triangle by triangle. The words are in "labels" in scenes.json, under "<label>.<state>", so
  // they are translated with the other labels. Every word sits in the same place and only the current one shows,
  // so the label keeps its width when the state changes.
  function stateOf(callout, tag) {
    // The same label often comes back in several scenes: say each problem once.
    const once = (message) => issues.includes(message) || issues.push(message);
    tag.classList.add("stated");
    const box = document.createElement("span");
    box.className = "state";
    const words = {};
    for (const key of callout.states) {
      const word = timing.labels?.[`${callout.label}.${key}`];
      if (word === undefined) once(`State "${key}" of label "${callout.label}" has no text. Add "${callout.label}.${key}" to "labels" in scenes.json.`);
      const node = document.createElement("span");
      node.textContent = word ?? key;
      box.appendChild(node);
      words[key] = node;
    }
    tag.appendChild(box);
    if (typeof callout.state !== "function") once(`Label "${callout.label}" lists states but has no state(t) that reads which one the part is in.`);
    return { words, box, runs: null };
  }

  // A counter: a number that grows by one each time an event happens to the part, such as a press or a click.
  // It belongs to the part's label: it comes and goes with it. The scene never writes the number. It says in
  // counts what to count, read from the parts' poses like a state: counts(t), whether the part is past the point
  // that makes the event, such as a button pressed past half its travel, and the stage counts each time that turns
  // from false to true; or a list of moments and parts, each counted once; or a turning part, whose turns it
  // counts. tally() in time.js says how.
  // The counter is a plate of its own, the same plate as a label's: the number large, the unit under it. It stands
  // in a place of the frame, from frame.js: the label's plate, or the bottom right corner, just above the captions. The unit is in "labels" in scenes.json under
  // "<label>.count.<form>", one word for each plural form of the video's language: "one" and "other" in English.
  // The number is formatted for that language too, so a translation changes scenes.json only.
  function counterOf(callout) {
    const once = (message) => issues.includes(message) || issues.push(message);
    if (!tally(callout.counts)) once(`Label "${callout.label}" has a counter but its counts is none of what a counter counts: a function counts(t) that says whether the part is past the point of its event; a list of moments in seconds and functions (t) => true or false, one for each part; or { turns, zero, each } for a turning part, where turns(t) gives its angle in radians.`);
    const units = {};
    const missing = [];
    for (const form of plural.resolvedOptions().pluralCategories) {
      const word = timing.labels?.[`${callout.label}.count.${form}`];
      if (word === undefined) missing.push(`"${callout.label}.count.${form}"`);
      else units[form] = word;
    }
    if (missing.length) once(`The counter of label "${callout.label}" has no unit word for every number. Add ${missing.join(" and ")} to "labels" in scenes.json: what is counted, such as "press" and "presses".`);
    const unit = (n) => units[plural.select(n)] ?? units.other ?? "";
    // The number: two cells in one window, so it can roll from one value to the next as a state word does.
    // Number n always sits in cell n % 2, so a number keeps its own cell for as long as it shows.
    const holder = document.createElement("div");
    holder.className = "counter";
    const digits = document.createElement("span");
    digits.className = "digits";
    // The number changes when the part's events happen, not when a viewer is done reading it, as the captions
    // change with the voice. The engine's mark for captions keeps it out of its time to read a line: without it
    // each cell is a line of its own, and a count that ticks near the end is taken for the last line of the video.
    digits.setAttribute("data-track-kind", "captions");
    const cells = [document.createElement("span"), document.createElement("span")];
    digits.append(...cells);
    // Every unit word sits in the same cell and only the current one shows, so the plate keeps the width of the
    // longest one and does not jump when the word changes, as a state label does.
    const word = document.createElement("span");
    word.className = "unit";
    const forms = {};
    for (const text of new Set(Object.values(units).length ? Object.values(units) : [""])) {
      const node = document.createElement("span");
      node.textContent = text;
      word.appendChild(node);
      forms[text] = node;
    }
    holder.append(digits, word);
    if (callout.imagined) holder.classList.add("imagined");
    layer.appendChild(holder);
    return { holder, cells, forms, unit, changes: [], place: plateAt(callout, "bottom-right", "counter"), name: `${timing.labels?.[callout.label] ?? callout.label} counter` };
  }

  // A readout: a live number about a moving part, such as how fast it turns. It belongs to the part's label: it
  // comes and goes with it. The scene never writes the number. It says, with reads, what to follow and what to
  // measure: { what: "turns", point(), around: { origin, axis } } — a point of the part, read from its pose like a
  // state, and the axis it turns around — or { what: "speed", point() }, how fast the point goes along its path.
  // The stage follows that point through the label's time, before anything is drawn, and works out how fast it
  // goes round or along. Turns per minute do not depend on the size of the object. Metres per second do: the scene
  // gives its scale, metres in one unit, from the object's real size in facts.md, and a speed without it is an
  // error, never a number made up. In a scene slowed down, the number is the real one: what the picture shows,
  // times how much it is slowed there.
  // The readout is a plate of its own, as the counter's: the number large, the unit under it. It stands in a place
  // of the frame: the label's plate, or the bottom left corner, just above the captions. The unit is a word
  // in "labels" in scenes.json under "unit.<unit>", such as "unit.rpm", and the number is formatted for the
  // video's language, so a translation changes scenes.json only.
  function readingOf(callout) {
    const once = (message) => issues.includes(message) || issues.push(message);
    const { reads } = callout;
    const unitName = READ_UNITS[reads?.what];
    if (!unitName) once(`Label "${callout.label}" reads "${reads?.what}", which the stage cannot measure. It measures: ${Object.keys(READ_UNITS).join(", ")}.`);
    const turns = reads?.what === "turns";
    const followed = typeof reads?.point === "function" && (!turns || (Array.isArray(reads.around?.origin) && Array.isArray(reads.around?.axis)));
    if (unitName && !followed) {
      once(turns
        ? `The readout of label "${callout.label}" needs reads.point(), the point of the part to follow, and reads.around: { origin, axis }, the axis it turns around.`
        : `The readout of label "${callout.label}" needs reads.point(), the point of the part to follow.`);
    }
    const sized = turns || metres !== null;
    if (unitName && !sized) once(`The readout of label "${callout.label}" shows speed in metres per second, but the scene has no scale. Write the object's real size in facts.md, with its source, and give scale: how many metres one unit of the scene is, worked out from that size. Without a real size, read turns instead, or leave the speed to the voice.`);
    const works = Boolean(unitName) && followed && sized;
    const unitKey = `unit.${unitName ?? reads?.what}`;
    const unitWord = timing.labels?.[unitKey];
    if (unitName && unitWord === undefined) once(`The readout of label "${callout.label}" has no unit word. Add "${unitKey}" to "labels" in scenes.json: the word for the unit, such as "${{ rpm: "rpm", mps: "m/s" }[unitName]}".`);
    const holder = document.createElement("div");
    holder.className = "readout";
    // The number: the value shown, and under it, hidden, the widest value the readout will show, so the plate
    // keeps its width while the number changes.
    const digits = document.createElement("span");
    digits.className = "digits";
    const value = document.createElement("span");
    const widest = document.createElement("span");
    widest.className = "widest";
    digits.append(value, widest);
    const unit = document.createElement("span");
    unit.className = "unit";
    unit.textContent = unitWord ?? "";
    holder.append(digits, unit);
    if (callout.imagined) holder.classList.add("imagined");
    layer.appendChild(holder);
    // Turns per minute are whole numbers. A speed may be well under one metre per second: learnReadings() gives it
    // as many decimals as its top speed needs for two significant digits, and keeps them, so the digits keep their
    // places while the part speeds up and slows down.
    return { holder, value, widest, works, format: (number) => format(number), decimals: 0, unitWord, track: null, place: plateAt(callout, "bottom-left", "readout"), name: `${timing.labels?.[callout.label] ?? callout.label} readout` };
  }

  // The place of the frame a counter's or a readout's plate stands in: the label's plate, a name of a place in
  // frame.js, or the kind's own corner.
  function plateAt(callout, fallback, what) {
    if (callout.plate === undefined) return fallback;
    if (frame.places[callout.plate]) return callout.plate;
    const message = callout.plate === "captions"
      ? `The ${what} of label "${callout.label}" stands in the captions' place, which only a video without a voice has free: here the captions stand there. Give plate another place.`
      : `The ${what} of label "${callout.label}" has plate "${callout.plate}", which this frame does not have. Places: ${Object.keys(frame.places).join(", ")}.`;
    if (!issues.includes(message)) issues.push(message);
    return fallback;
  }

  // Puts a plate's box on its place: the place's point, and the point of the box that sits on it.
  function onPlace(holder, name) {
    const place = frame.places[name];
    const width = holder.offsetWidth;
    const height = holder.offsetHeight;
    const left = place.x - place.align[0] * width;
    const top = place.y - place.align[1] * height;
    holder.style.transform = `translate(${left}px, ${top}px)`;
    return { left, top, right: left + width, bottom: top + height };
  }

  // The angle of a point around an axis, in radians.
  function angleAround(point, { origin, axis }) {
    const length = Math.hypot(...axis);
    const n = axis.map((item) => item / length);
    const v = [point.x - origin[0], point.y - origin[1], point.z - origin[2]];
    const along = v[0] * n[0] + v[1] * n[1] + v[2] * n[2];
    const flat = v.map((item, index) => item - along * n[index]);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const u = cross(n, Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]);
    const w = cross(n, u);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    return Math.atan2(dot(flat, w), dot(flat, u));
  }

  // Follows each readout's point through its label's time and one stretch beyond, and keeps how far it has gone by
  // each moment: how many turns around the axis, or how many units of the scene along its path. Then the widest
  // value it will show sets the width of its plate.
  function learnReadings(posePicture) {
    for (const label of labels) {
      if (!label.reading?.works) continue;
      const { reads } = label.callout;
      const turning = reads.what === "turns";
      const gone = [];
      let last = null;
      let total = 0;
      for (let time = label.from; time <= label.to + READ_OVER + 1e-6; time += READ_STEP) {
        posePicture(time);
        const point = reads.point();
        if (turning) {
          const angle = angleAround(point, reads.around);
          if (last !== null) total += ((((angle - last + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
          last = angle;
          gone.push(total / (2 * Math.PI));
        } else {
          const now = [point.x, point.y, point.z];
          if (last !== null) total += Math.hypot(now[0] - last[0], now[1] - last[1], now[2] - last[2]);
          last = now;
          gone.push(total);
        }
      }
      label.reading.track = { start: label.from, gone };
      if (!turning) {
        let top = 0;
        for (let time = label.from; time < label.to; time += 1 / 30) top = Math.max(top, onScreen(label, time) * slowed.at(time) * metres);
        const decimals = top > 0 ? Math.min(Math.max(1 - Math.floor(Math.log10(top)), 0), 4) : 1;
        Object.assign(label.reading, { decimals, format: (number) => format(number, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) });
      }
      let widest = "";
      for (let time = label.from; time < label.to; time += 1 / 30) {
        const text = label.reading.format(readingAt(label, time));
        if (text.length > widest.length) widest = text;
      }
      label.reading.widest.textContent = widest;
    }
  }

  // How fast a readout's point goes on screen at time t: the mean over the READ_OVER seconds around t, never before
  // the label starts, in turns or units of the scene per second.
  function onScreen(label, t) {
    const { start, gone } = label.reading.track;
    const at = (time) => {
      const x = (time - start) / READ_STEP;
      const k = Math.min(Math.max(Math.floor(x), 0), gone.length - 2);
      return gone[k] + (gone[k + 1] - gone[k]) * Math.min(Math.max(x - k, 0), 1);
    };
    const from = Math.max(start, t - READ_OVER / 2);
    return Math.abs(at(from + READ_OVER) - at(from)) / READ_OVER;
  }

  // The number a readout shows at time t: as fast as the part goes in life. Turns per minute are whole numbers, and
  // from 100 up keep two significant digits; metres per second keep the decimals of the readout.
  function readingAt(label, t) {
    const real = onScreen(label, t) * slowed.at(t);
    if (label.callout.reads.what === "speed") return Number((real * metres).toFixed(label.reading.decimals));
    const whole = Math.round(real * 60);
    return whole >= 100 ? Number(whole.toPrecision(2)) : whole;
  }

  // Shows the readout at time t and places its plate on its place. Returns the number shown and the plate's box.
  function showReading(label, visible, t) {
    const { holder, value, track } = label.reading;
    const shown = track ? readingAt(label, t) : null;
    value.textContent = shown === null ? "" : label.reading.format(shown);
    showText(holder, visible);
    return { shown, box: onPlace(holder, label.reading.place) };
  }

  // A measure: the size, gap or distance between two points of the object, such as the outside of a bearing or how
  // far a pin has gone past a line. It is a label with a measures field: the label's anchor is one end, and
  // measures.to names the anchor of the other. The scene never writes the number. On every frame the stage takes
  // the distance between the two points in the world, so a gap that closes shows a smaller number, and turns it
  // into real units with the scene's scale, metres in one unit of the scene, from the object's real size in
  // facts.md. A measure without a scale is an error, never a number made up.
  // It is drawn as on a technical drawing: an extension line from each point out to one side, and between them,
  // off the object, the measure's line with an arrowhead at each end, the leader's line in the label's color. Its
  // number and unit sit on a label's plate in the middle of the line. A line too short for its plate has the plate
  // beside it, never over it; a line too short for its arrows has them outside, pointing in, as on a drawing, so a
  // gap of a fraction of a millimetre still reads as a measure. measures.unit: mm, cm or m; its word is in "labels" under
  // "unit.<unit>", and the number is formatted for the video's language. measures.side: which side of the points,
  // in the frame, the line stands on, up, down, left or right; measures.offset: how far off them, in pixels.
  function measureOf(callout, tag, name) {
    const once = (message) => issues.includes(message) || issues.push(message);
    const { measures } = callout;
    const factor = MEASURE_UNITS[measures?.unit];
    if (!factor) once(`The measure of label "${callout.label}" has unit "${measures?.unit}", which the stage cannot show. It shows: ${Object.keys(MEASURE_UNITS).join(", ")}.`);
    if (measures?.scale !== undefined) once(`The measure of label "${callout.label}" gives its own scale. Give scale once, for the whole scene, next to callouts: how many metres one unit of the scene is, from the object's real size in facts.md.`);
    if (metres === null) once(`The measure of label "${callout.label}" has no scale. Write the object's real size in facts.md, with its source, and give the scene scale: how many metres one unit of the scene is, worked out from that size. Without a real size, leave the measure out.`);
    const point = (key) => typeof anchors[key]?.distanceTo === "function";
    if (!point(callout.anchor) || !point(measures?.to)) once(`The measure of label "${callout.label}" needs two anchors of the scene: its own, "${callout.anchor}", and measures.to, the other end${measures?.to ? `, "${measures.to}"` : ""}.`);
    else if (measures.to === callout.anchor) once(`The measure of label "${callout.label}" starts and ends at anchor "${callout.anchor}". Give measures.to the anchor of its other end.`);
    if (measures?.side !== undefined && !SIDES[measures.side]) once(`The measure of label "${callout.label}" has side "${measures.side}". Sides: ${Object.keys(SIDES).join(", ")}.`);
    const unitKey = `unit.${measures?.unit}`;
    const unitWord = timing.labels?.[unitKey];
    if (factor && unitWord === undefined) once(`The measure of label "${callout.label}" has no unit word. Add "${unitKey}" to "labels" in scenes.json: the word for the unit, such as "mm".`);
    const group = document.createElementNS(SVG, "g");
    group.setAttribute("class", "measure");
    svg.appendChild(group);
    // The plate is the label's own tag, with the number and unit in place of the part's name.
    tag.classList.add("measured");
    if (callout.imagined) group.classList.add("imagined");
    const line = document.createElement("span");
    line.className = "reading";
    const value = document.createElement("span");
    value.className = "value";
    const unit = document.createElement("span");
    unit.className = "unit";
    unit.textContent = unitWord ?? "";
    line.append(value, "\u2009", unit);
    name.remove();
    tag.appendChild(line);
    const works = Boolean(factor) && metres !== null && point(callout.anchor) && point(measures?.to) && measures.to !== callout.anchor;
    return { group, value, unitWord, works };
  }

  // The distance between a measure's two points now, in its unit, before it is rounded.
  const measureNow = ({ callout }) => anchors[callout.anchor].distanceTo(anchors[callout.measures.to]) * metres * MEASURE_UNITS[callout.measures.unit];

  // How many decimals a measure shows: from 10 up, whole numbers; below, one decimal. One measure keeps one count
  // all the time it is on screen, so a gap that opens from 0.8 to 1 reads 1.0, not 1: learnMeasures() finds the
  // smallest value it will show. Until then, each value on its own.
  const measureDecimals = (label, value) => label.measure.decimals ?? (value >= 10 ? 0 : 1);

  // The number a measure shows: the distance between its two points now, in its unit, rounded to its decimals.
  function measureAt(label) {
    const value = measureNow(label);
    const step = 10 ** measureDecimals(label, value);
    return Math.round(value * step) / step;
  }

  // Poses the picture through each measure's time once and keeps how many decimals it shows: one, if it ever shows
  // a value below 10.
  function learnMeasures(posePicture) {
    for (const label of labels) {
      if (!label.measure?.works) continue;
      let least = Infinity;
      for (let time = label.from; time <= label.to + 1e-6; time += 1 / 30) {
        posePicture(time);
        least = Math.min(least, measureNow(label));
      }
      label.measure.decimals = least < 10 ? 1 : 0;
    }
  }

  const fixed = (x) => x.toFixed(1);
  const shape = (kind, attributes) => {
    const item = document.createElementNS(SVG, kind);
    for (const [key, value] of Object.entries(attributes)) item.setAttribute(key, value);
    return item;
  };
  const stroke = (...points) => shape("polyline", { points: points.map(([x, y]) => `${fixed(x)},${fixed(y)}`).join(" ") });

  // Draws a measure at time t and places its plate. Returns what the checks need, as for a label: the plate's box,
  // the number shown, both ends and the ends of its line in the frame.
  function drawMeasure(label, visible, project) {
    const { callout, measure, tag } = label;
    const { group, value } = measure;
    showText(group, visible);
    label.path.setAttribute("points", "");
    label.dot.setAttribute("r", "0");
    const shown = measure.works ? measureAt(label) : null;
    const decimals = shown === null ? 0 : measureDecimals(label, shown);
    value.textContent = shown === null ? "?" : format(shown, { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
    const a = project(callout.anchor);
    const b = measure.works ? project(callout.measures.to) : a;
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const u = length > 0 ? [(b.x - a.x) / length, (b.y - a.y) / length] : [1, 0];
    let n = [-u[1], u[0]];
    const want = SIDES[callout.measures.side] ?? SIDES.up;
    if (n[0] * want[0] + n[1] * want[1] < 0) n = [-n[0], -n[1]];
    const along = (point, k) => [point[0] + u[0] * k, point[1] + u[1] * k];
    const shift = callout.measures.offset ?? MEASURE_OFFSET;
    const p = [a.x + n[0] * shift, a.y + n[1] * shift];
    const q = [b.x + n[0] * shift, b.y + n[1] * shift];
    const shapes = [];
    // Extension lines: from just off each point out to the measure's line and a little past it.
    for (const end of [a, b]) shapes.push(stroke([end.x + n[0] * EXT_GAP, end.y + n[1] * EXT_GAP], [end.x + n[0] * (shift + EXT_OVER), end.y + n[1] * (shift + EXT_OVER)]));
    // A line too short for its arrows, with less than one arrow's length of line between them, has them outside,
    // pointing in, as on a drawing, and runs on past them.
    const outside = length < 3 * ARROW;
    const reach = outside ? ARROW + TAIL : 0;
    shapes.push(outside ? stroke(along(p, -reach), along(q, reach)) : stroke(p, q));
    // Each arrowhead's tip is on its end; it points away from the middle, or, outside, towards it.
    for (const [end, away] of [[p, -1], [q, 1]]) {
      const back = outside ? away : -away;
      const base = along(end, back * ARROW);
      const left = [base[0] + n[0] * ARROW_HALF, base[1] + n[1] * ARROW_HALF];
      const right = [base[0] - n[0] * ARROW_HALF, base[1] - n[1] * ARROW_HALF];
      shapes.push(shape("polygon", { points: [end, left, right].map(([x, y]) => `${fixed(x)},${fixed(y)}`).join(" ") }));
    }
    group.replaceChildren(...shapes);

    // The plate stands in the middle of the line, over it, between the arrowheads. A line too short for it has the
    // plate beside it, never over it: across the line on its far side, clear of the extension lines, or on past one
    // end of the line, the end at the label's own anchor first, where a short line's tail leads into it. The plate
    // stays inside the safe box, as a label's: of these places it takes the first that fits, or else the one the
    // safe box moves least, so a plate pushed off the edge never slides back over the line.
    const width = tag.offsetWidth;
    const height = tag.offsetHeight;
    const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    const spanAlong = Math.abs(u[0]) * width + Math.abs(u[1]) * height;
    const spanAcross = Math.abs(n[0]) * width + Math.abs(n[1]) * height;
    const inSafe = ([x, y]) => [clamp(x - width / 2, SAFE.left, SAFE.right - width), clamp(y - height / 2, SAFE.top, SAFE.bottom - height)];
    const moved = (centre) => {
      const [x, y] = inSafe(centre);
      return Math.hypot(x + width / 2 - centre[0], y + height / 2 - centre[1]);
    };
    let centre = mid;
    if (length < spanAlong + 2 * ARROW) {
      const across = EXT_OVER + PLATE_GAP / 2 + spanAcross / 2;
      const beyond = (outside ? reach : PLATE_GAP) + spanAlong / 2;
      const ways = [[mid[0] + n[0] * across, mid[1] + n[1] * across], along(p, -beyond), along(q, beyond)];
      centre = ways.find((way) => moved(way) < 0.5) ?? ways.reduce((best, way) => (moved(way) < moved(best) ? way : best));
    }
    const [left, topEdge] = inSafe(centre);
    tag.style.transform = `translate(${left}px, ${topEdge}px)`;
    const line = outside ? [along(p, -reach), along(q, reach)] : [p, q];
    return { text: label.text, anchor: callout.anchor, point: a, visible, state: null, measure: shown, ends: [a, b], line: line.map(([x, y]) => ({ x, y })), length, box: { left, top: topEdge, right: left + width, bottom: topEdge + height } };
  }

  // When each state label changes, when each counter counts, how fast each readout's part goes, and how full each
  // scale is. The engine draws frames one by one and in any
  // order, so a frame on its own cannot tell that the part changed a moment ago. learnChanges() poses the
  // picture through each such label's time once, before anything is drawn, and keeps the runs of each state
  // and the moments of each event.
  function learnChanges(posePicture) {
    for (const label of labels) {
      const stated = label.state && typeof label.callout.state === "function";
      const count = label.count ? tally(label.callout.counts) : null;
      if (!stated && !count) continue;
      const runs = [];
      const changes = [];
      for (let time = label.from; time <= label.to + 1e-6; time += 1 / 60) {
        posePicture(time);
        if (stated) {
          const now = label.callout.state(time);
          if (runs.at(-1)?.state !== now) runs.push({ state: now, from: time });
        }
        if (count) {
          const now = count(time);
          const before = changes.at(-1)?.to ?? 0;
          if (now > before) changes.push({ at: time, from: before, to: now });
        }
      }
      if (stated) label.state.runs = runs;
      // Each change rolls in ROLL seconds, or faster when the change before or after it is nearer: it ends before the
      // next one starts.
      if (count) label.count.changes = changes.map((change, index) => ({ ...change, half: Math.min(ROLL / 2, ...[changes[index - 1], changes[index + 1]].filter(Boolean).map((other) => Math.abs(other.at - change.at) / 2)) }));
      if (count) label.count.words = unitWords(label, changes);
    }
    learnReadings(posePicture);
    learnMeasures(posePicture);
    placedTexts.learn(posePicture);
  }

  // The unit word under each number the counter shows: the first one before any change, then one for each change. A
  // number the count passes in less than UNIT_HOLD takes the word of the next number it rests on, or of the last, so
  // the word never flashes for a moment and is always the right one where the count stops: "people" all the way from
  // 0 to 10, never "person" for the moment 1 shows.
  function unitWords(label, changes) {
    const { unit } = label.count;
    const runs = [{ value: 0, from: label.from }, ...changes.map((change) => ({ value: change.to, from: change.at }))];
    const words = new Array(runs.length);
    let rest = runs.length - 1;
    for (let index = runs.length - 1; index >= 0; index -= 1) {
      const until = runs[index + 1]?.from ?? label.to;
      if (index === runs.length - 1 || until - runs[index].from >= UNIT_HOLD) rest = index;
      words[index] = unit(runs[rest].value);
    }
    return words;
  }

  // Shows the word of the state the part is in at time t. Returns the state, or null for a label without states.
  // A change rolls up, like a counter drum: the old word leaves upwards and the new one comes up from below, in
  // ROLL seconds. The roll is halfway at the moment the part changes state, so the word changes with the part.
  function showState(label, t) {
    if (!label.state || typeof label.callout.state !== "function") return null;
    const now = label.callout.state(t);
    const { words, box, runs } = label.state;
    const roll = runs ? rollAt(runs.slice(1).map((run) => run.from), t) : null;
    const from = roll ? words[runs[roll.index].state] : null;
    const to = roll ? words[runs[roll.index + 1].state] : words[now];
    box.classList.toggle("rolling", Boolean(from));
    for (const node of Object.values(words)) {
      node.classList.toggle("now", node === from || node === to);
      node.style.transform = "";
    }
    if (from) rollNodes(from, to, roll.e);
    return now;
  }

  // Shows the count at time t: how many events happened up to t. Returns the number shown. After k changes the
  // number sits in cell k % 2, so a number keeps its own cell for as long as it shows.
  function showCount(label, t) {
    const { cells, forms, unit, changes, words, holder } = label.count;
    const past = changes.filter((change) => change.at <= t);
    const now = past.at(-1)?.to ?? 0;
    const index = changes.findIndex((change) => t >= change.at - change.half && t < change.at + change.half);
    const roll = index < 0 ? null : changes[index];
    holder.classList.toggle("rolling", Boolean(roll));
    for (const cell of cells) {
      cell.style.transform = "";
      cell.style.visibility = "hidden";
    }
    if (roll) {
      const [out, into] = [cells[index % 2], cells[(index + 1) % 2]];
      out.textContent = format(roll.from);
      into.textContent = format(roll.to);
      out.style.visibility = "visible";
      into.style.visibility = "visible";
      rollNodes(out, into, smooth(roll.at - roll.half, roll.at + roll.half, t), DIGIT_STEP);
    } else {
      const shown = cells[past.length % 2];
      shown.textContent = format(now);
      shown.style.visibility = "visible";
    }
    const word = words?.[past.length] ?? unit(now);
    for (const [text, node] of Object.entries(forms)) node.classList.toggle("now", text === word);
    return now;
  }

  // The counter's plate on its place. It stays there whatever the camera does.
  function placeCount(label, visible) {
    const { holder } = label.count;
    showText(holder, visible);
    return onPlace(holder, label.count.place);
  }

  function draw(t, project) {
    const top = SAFE.top;
    const picture = ACTION_TOP;

    for (const group of groups) {
      const visible = t >= group.start && t < group.end;
      group.line.style.opacity = visible ? "1" : "0";
      if (!visible) continue;
      let active = -1;
      group.words.forEach((word, index) => {
        if (t >= word.start) active = index;
      });
      group.nodes.forEach((node, index) => {
        node.className = index === active ? "on" : index < active ? "said" : "";
      });
    }

    // Texts in their own place stand where they are for all their time, so they are placed first, and labels of
    // parts make way for them, and for those about to come on.
    const own = placedTexts.draw(t);
    const taken = placedTexts.taken(t);
    const placed = [];
    for (const label of labels) {
      const show = smooth(label.from, label.from + FADE_IN, t);
      const hide = smooth(label.to - FADE_OUT, label.to, t);
      const visible = show * (1 - hide);
      label.path.style.opacity = String(visible);
      label.dot.style.opacity = String(visible);
      showText(label.tag, visible);
      if (label.count) showText(label.count.holder, visible);
      if (label.reading) showText(label.reading.holder, visible);
      if (label.measure) showText(label.measure.group, visible);
      if (label.step) showText(label.step.plate, visible);
      if (visible <= 0) continue;
      if (label.measure) {
        placed.push(drawMeasure(label, visible, project));
        continue;
      }
      const state = showState(label, t);

      const point = project(label.callout.anchor);
      // A step number stands on the part's point, in place of the dot. Alone, without the part's name, it is all
      // the label shows; with the name, the leader runs from it to the name.
      if (label.step) {
        const { plate, chain } = label.step;
        const size = [plate.offsetWidth, plate.offsetHeight];
        const box = { left: point.x - size[0] / 2, top: point.y - size[1] / 2, right: point.x + size[0] / 2, bottom: point.y + size[1] / 2 };
        plate.style.transform = `translate(${box.left}px, ${box.top}px)`;
        label.dot.setAttribute("r", "0");
        const item = { text: label.named ? `${label.text} ${plate.textContent}` : label.text, anchor: label.named ? `step:${label.callout.anchor}` : label.callout.anchor, point, visible, state: null, step: label.callout.step, stepOf: label.callout.anchor, group: `steps:${chain}`, box };
        placed.push(item);
        if (!label.named) {
          label.path.setAttribute("points", "");
          continue;
        }
      }
      const width = label.tag.offsetWidth;
      const height = label.tag.offsetHeight;
      let endX = point.x + (label.callout.dx ?? 0) * show;
      let endY = point.y + (label.callout.dy ?? 0) * show;
      const place = label.callout.place ?? "above";
      const offset = {
        above: [-width / 2, -height - GAP],
        below: [-width / 2, GAP],
        left: [-width - GAP, -height / 2],
        right: [GAP, -height / 2],
      }[place];
      // Keep the tag inside the safe box and off the texts in their own place. The leader line follows it.
      const [left, topEdge] = makeWay(clamp(endX + offset[0], SAFE.left, SAFE.right - width), clamp(endY + offset[1], top, SAFE.bottom - height), width, height, taken);
      endX += left - (endX + offset[0]);
      endY += topEdge - (endY + offset[1]);

      label.path.setAttribute("points", `${point.x},${point.y} ${endX},${endY}`);
      label.dot.setAttribute("cx", String(point.x));
      label.dot.setAttribute("cy", String(point.y));
      label.tag.style.transform = `translate(${left}px, ${topEdge}px)`;
      placed.push({ text: label.text, anchor: label.callout.anchor, point, visible, state, group: label.step ? `steps:${label.step.chain}` : undefined, box: { left, top: topEdge, right: left + width, bottom: topEdge + height } });
      // The counter's plate is checked like a label: it must not cover another label.
      if (label.count) {
        const count = showCount(label, t);
        const box = placeCount(label, visible);
        placed.push({ text: label.count.name, anchor: `count:${label.callout.anchor}`, point: { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 }, visible, state: null, count, counter: true, box });
      }
      // So is the readout's plate.
      if (label.reading) {
        const { shown, box } = showReading(label, visible, t);
        placed.push({ text: label.reading.name, anchor: `read:${label.callout.anchor}`, point: { x: (box.left + box.right) / 2, y: (box.top + box.bottom) / 2 }, visible, state: null, reading: shown, readout: true, box });
      }
    }

    // Texts in their own place are checked with the labels and the plates: what they cover, and how many at once.
    placed.push(...own);
    // The captions' box is measured only when asked: the checks ask, the render doesn't.
    return { top: picture, labels: placed, bottomText: bottomText(), get captions() { return captionBox(); } };
  }

  // Moves a label's tag off the texts in their own place: the shortest way out of each box it lands on, down, up,
  // right or left, that keeps it inside the safe box. With no way out it stays, and the checks report it.
  function makeWay(left, topEdge, width, height, boxes) {
    const meets = (x, y, box) => x < box.right + GAP && box.left - GAP < x + width && y < box.bottom + GAP && box.top - GAP < y + height;
    const inside = (x, y) => x >= SAFE.left - 0.5 && x + width <= SAFE.right + 0.5 && y >= SAFE.top - 0.5 && y + height <= SAFE.bottom + 0.5;
    for (const box of boxes) {
      if (!meets(left, topEdge, box)) continue;
      const ways = [
        [left, box.bottom + GAP],
        [left, box.top - GAP - height],
        [box.right + GAP, topEdge],
        [box.left - GAP - width, topEdge],
      ].filter(([x, y]) => inside(x, y) && !boxes.some((other) => other !== box && meets(x, y, other)));
      if (!ways.length) continue;
      [left, topEdge] = ways.reduce((best, way) => (Math.hypot(way[0] - left, way[1] - topEdge) < Math.hypot(best[0] - left, best[1] - topEdge) ? way : best));
    }
    return [left, topEdge];
  }

  // What other texts can read about the real object: metres in one unit of the scene, or null, and how much slower
  // than in life the picture runs at time t, 1 where it isn't slowed, with the scene's slowed stretches.
  // captionTimes: when each caption comes on.
  return { draw, setCaptions, captionTimes: () => groups.map((group) => group.start), learnChanges, labels, texts: placedTexts.items, issues, safe: SAFE, scale: metres, slowAt: slowed.at, slowed: slowed.stretches };
}
