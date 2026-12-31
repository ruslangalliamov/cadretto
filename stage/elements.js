// The ready elements: text, number, chart, icon, window, cursor, and slug. The flat world draws them as its whole
// picture; the solid world draws them on a screen of a part, and the stage on a card in a place of the frame, both
// through windows.js. scene.js describes each one as data; this file works out where and when each element is, what
// it shows at any moment, and draws it into the page. Everything is computed from time, so every frame can be drawn
// on its own.
//
// Every element has:
//   type     "text", "number", "chart", "icon", "window", "cursor", "slug", "video", or "custom"
//   id       a name for checks and anchors; "<type>-<n>" when left out
//   place    where it sits on the grid: { row, rows, col, cols }. Rows and columns count from 0 at the top
//            left of the grid; rows and cols say how many it spans. cols defaults to the rest of the row.
//   at       when it comes in, in seconds: a number, or kit.mark(), kit.word(), kit.beat() from the scene.
//            Or scene: a scene id, and it comes in at the scene's start plus delay (0 by default).
//   until    when it is gone, in seconds. Or duration. By default it leaves at the end of its scene.
//   enter    how it comes in: "rise", "fade", "wipe", "pop", "draw" (icons and lines), or "none".
//   exit     how it goes: "fade", "rise" (it lifts away as it fades), or "none". An element that stays to the end
//            of the video doesn't leave.
//   rise     how far it rises in, or lifts away, in pixels: the look's distance by default.
//   tone     "ink", "accent", "muted", or "paper": a color of the style's look.
//   fill     "accent" or "ink": the element stands on a solid block of that color, its words in paper.
//   align    "left", "center", or "right"; valign "top", "middle", or "bottom".
//   tilt     how far it leans, in degrees, clockwise, about its middle: 0 by default, 6 at most.
//   over     the id of an element it lies on, or a list of them: it may cover their plain parts, never their words.
//            Only a thing with a plate of its own lies on another: a window, a text on a solid block, a source card.
//            List it after the ones it lies on.
//   on       the id of a window it stands in, listed before it: it leans, comes, and goes with the window. Its place
//            is on the window's own grid, of 6 columns and 6 rows, or the window's grid: { columns, rows }.
// Words never live in scene.js: text comes from "labels" in scenes.json, named by key, so a video can be
// translated without touching its scene.
//
// What each type adds:
//   text     label; size; face: "head", "body", or "code", the style's font for headlines, plain words, or a
//            program's text; kind: "plain", "source" (a source card: a small tag word, from the label key in tag,
//            over the source), or "divider" (a rule across the place with words on it; where along it they stand is the look's).
//            A label can mark words: ==words== stand on a marker bar, drawn left to right at its moment in marks,
//            a list with one time per marked phrase in order (null: drawn when the text comes in). **words** stand
//            out in the strong tone. A line break in the label starts a new line, an empty line a new paragraph:
//            break lines by meaning, since a text with breaks never wraps on its own, and a marked phrase never
//            breaks across lines.
//   number   see planNumber below.
//   chart    kind "bars", "line", or "units": see planChart below.
//   icon     name: one of icons.js.
//   window   a program's window: title, a label key for the file name in its top bar; icon, one of icons.js, in the
//            bar; and kind: "lines", the default, a file or a terminal, with lines, see planWindow; "chat", messages
//            from two sides, see planChat; "pane", an empty window that holds other elements, see "on" above.
//   cursor   a pointer that goes from thing to thing and rides what happens there, see planCursor. It has no place
//            of its own.
//   slug     the story's slug across the top of the grid: label, the story's short name, and parts: [{ at, label }],
//            the part of the story it is in, retyped at each at.
//   video    a finished video file shown in a window of the frame, such as a clip in another style made by the
//            system beforehand. src: the file's path inside the project's composition/ folder, such as
//            "clips/pixel.mp4". start: the second of the clip on screen when the element comes in, 0 by default.
//            shape: the window's width over its height, such as 3 / 4: the largest window of that shape stands in
//            the middle of the element's place. Left out, the window is the whole place. The clip covers the
//            window: focus { x, y }, each from 0 to 1, is the point of the clip that stays in view when the window
//            cuts it, the middle by default; zoom, 1 or more, draws the clip that much larger around that point.
//            round: the window's corner radius in pixels; left out, the look's --video-round, or square.
//            place: "frame" gives it the whole frame, 1080 by 1920, past the grid and under the apps' buttons, as any
//            video's own picture is: a clip of the frame's shape then fills it uncut, without corners. Everything
//            else lies over it and is checked as usual; another video of the whole frame that comes in later lies
//            over it too. Only a video takes the whole frame, and it doesn't lean or stand in a window.
//            The clip plays at its own pace, one of its frames for each frame of the video, and holds its last
//            frame when it runs out: hold: true says that is meant, and the tools don't name it then. Its sound
//            never plays. The checks see a picture, not words: words inside the clip are part of its picture, and
//            what lies over the window may cover them.
//   custom   draw(node, t, box): a drawing of the scene's own, the whole picture in a style that draws, or what
//            the others can't make. The checks see a picture, not words: its words are only the nodes of the
//            drawing marked data-words, and nothing may cover those. What lies over it may cover the rest, and a
//            cursor's name may rest on it.
import { ICONS } from "./icons.js";

const TYPES = ["text", "number", "chart", "icon", "window", "cursor", "slug", "video", "custom"];
// The frames a second of a video's clips: the rate the system renders at. A clip at this rate goes frame for frame.
const VIDEO_FPS = 30;
// How far inside a window's edges the things it holds stand, in pixels, and how long elements take to come and go,
// when the look says nothing else. See look.js of a flat style: pane and motion.
export const PANE = { top: 100, side: 34, bottom: 34 };
export const MOTION = { enter: 0.45, exit: 0.25, rise: 60, mark: 0.5, carry: 0.54 };
const ENTERS = ["rise", "fade", "wipe", "pop", "draw", "none"];
const EXITS = ["fade", "rise", "none"];
const SIZES = ["display", "title", "body", "note"];
const TEXT_KINDS = ["plain", "source", "divider"];
const FACES = ["head", "body", "code"];
const WINDOWS = ["lines", "chat", "pane"];
// The kinds of line in a window, and the mark in the gutter before each.
const GUTTERS = { command: "$", output: "", added: "+", removed: "−", plain: "", gap: "", button: "" };
// The kinds of cursor: a pointer that travels on a bow, and a text caret that jumps from line to line.
const CURSORS = ["arrow", "caret"];
// Seconds a button takes to give under a press and come back.
const PRESS = 0.3;
// Seconds the slug takes to wipe out the old part of the story, and to type the new one.
const RETYPE = { erase: 0.15, type: 0.35 };
// Seconds a strike takes to run across a removed line, and a line's tag to come in.
const STRIKE = 0.16;
const TAG_IN = 0.15;
// Seconds a message of a chat takes to come in, and the times a second its three waiting dots run.
const MESSAGE_IN = 0.25;
const DOTS = 1.4;
// Seconds a click of a cursor takes: the press, and the ring that spreads from it.
const CLICK = 0.4;
// Where a cursor points on a line of words: this far down it, so the words stay in view above the tip.
const TIP = 0.8;
// How far a cursor's way bows off the straight one, as a share of its length, and at most, in pixels.
const BOW = 0.12;
const BOW_MOST = 70;
// Times a second a waiting cursor blinks on.
const BLINK = 2.4;
// The blank bars of a line whose words the source doesn't give, in characters.
const STUB = [5, 10, 4];

// The most an element may lean, in degrees: past this a line of words is slow to read.
const TILT_MOST = 6;

const clamp01 = (value) => Math.min(Math.max(value, 0), 1);
const lerp = (a, b, p) => a + (b - a) * p;
const progress = (from, to, t) => clamp01((t - from) / (to - from || 1e-6));
const easeOut = (p) => 1 - (1 - p) ** 3;
const easeInOut = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
const backOut = (p) => 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
// Seconds a caption, or the amount of a bar, takes to come in once its number has landed.
const CAPTION_IN = 0.25;

// The grid of the frame: the stage's safe box, the area clear of the captions and of what the apps lay over
// the video, cut into columns and rows. Every element stands in cells of it, never at raw pixels.
export function createGrid(frame, settings = {}) {
  return { ...cutGrid(frame.SAFE, settings), frameHeight: frame.FRAME.height };
}

// Cuts a box of the frame into columns and rows.
function cutGrid(SAFE, settings = {}) {
  const columns = settings.columns ?? 6;
  const rows = settings.rows ?? 12;
  const gutter = settings.gutter ?? 24;
  const width = SAFE.right - SAFE.left;
  const height = SAFE.bottom - SAFE.top;
  const column = (width - gutter * (columns - 1)) / columns;
  const row = (height - gutter * (rows - 1)) / rows;
  const whole = (value) => Number.isInteger(value);

  // The box of a place on the grid, in pixels of the frame.
  function cell(place, name = "An element") {
    if (!place || typeof place !== "object") throw new Error(`${name} needs "place": { row, rows, col, cols } on the ${columns} by ${rows} grid.`);
    const { row: top = 0, col: left = 0 } = place;
    const span = place.rows ?? 1;
    const across = place.cols ?? columns - left;
    const fits = [top, left, span, across].every(whole) && top >= 0 && left >= 0 && span >= 1 && across >= 1 && top + span <= rows && left + across <= columns;
    if (!fits) {
      throw new Error(`${name} is placed off the grid: row ${top}, rows ${span}, col ${left}, cols ${across}. The grid has ${columns} columns (col 0 to ${columns - 1}) and ${rows} rows (row 0 to ${rows - 1}).`);
    }
    const x = SAFE.left + left * (column + gutter);
    const y = SAFE.top + top * (row + gutter);
    const w = across * column + (across - 1) * gutter;
    const h = span * row + (span - 1) * gutter;
    return { left: x, top: y, width: w, height: h, right: x + w, bottom: y + h };
  }

  return { columns, rows, gutter, column, row, box: { ...SAFE }, cell };
}

// Formats a number for the screen: grouped digits, fixed decimals, and a prefix or suffix such as "$" or "%".
export function formatNumber(value, { decimals = 0, prefix = "", suffix = "", locale = "en-US" } = {}) {
  const shown = new Intl.NumberFormat(locale, { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(value);
  return `${prefix}${shown}${suffix}`;
}

// Reads the scene's elements and works out each one's place, time, words, and movement. Pure: it runs
// outside the page too. Problems a scene can still render with, such as a missing label, go to issues.
export function planElements(world, kit) {
  const { timing, beat, grid, motion, frame } = kit;
  const issues = [];
  const list = world.elements ?? [];
  if (!Array.isArray(list)) throw new Error('"elements" in the world from scene.js must be a list.');
  const sceneAt = (t) => timing.scenes.find((item) => t >= item.start && t < item.end) ?? timing.scenes[timing.scenes.length - 1];
  const words = (key, id, field = "label") => {
    if (typeof key !== "string") {
      issues.push(`Element "${id}" needs "${field}": a key of "labels" in scenes.json. Words stay out of scene.js so a video can be translated.`);
      return "";
    }
    const text = timing.labels?.[key];
    if (text === undefined) {
      issues.push(`Label "${key}" of element "${id}" has no text. Add it to "labels" in scenes.json.`);
      return key;
    }
    return text;
  };
  const ids = new Set();
  // The grid of each window that can hold other elements: the part of the window under its bar.
  const panes = new Map();
  const paneOf = (item, id) => {
    if (!panes.has(item.on)) throw new Error(`Element "${id}" stands in "${item.on}", and no window listed before it has that id.`);
    return panes.get(item.on);
  };

  const planned = list.map((item, index) => {
    const type = item.type;
    const id = item.id ?? `${type}-${index + 1}`;
    if (!TYPES.includes(type)) throw new Error(`Element "${id}" has type "${type}". Types: ${TYPES.join(", ")}.`);
    if (ids.has(id)) throw new Error(`Two elements are named "${id}". Give each its own id.`);
    ids.add(id);

    let from = item.at;
    if (from === undefined && item.scene) from = beat(item.scene).start + (item.delay ?? 0);
    if (typeof from !== "number" || !Number.isFinite(from)) throw new Error(`Element "${id}" needs "at", a time in seconds, or "scene", a scene id.`);
    const home = item.scene ? beat(item.scene) : sceneAt(from);
    let until = item.until ?? (item.duration ? from + item.duration : home.end);
    until = Math.min(until, timing.duration);
    if (!(until > from)) throw new Error(`Element "${id}" leaves at ${until.toFixed(2)} s, before it comes in at ${from.toFixed(2)} s.`);

    const defaults = { text: "rise", number: "rise", chart: "fade", icon: "pop", window: "rise", cursor: "fade", slug: "fade", video: "fade", custom: "fade" };
    const enter = item.enter ?? defaults[type];
    if (!ENTERS.includes(enter)) throw new Error(`Element "${id}" enters with "${enter}". Ways in: ${ENTERS.join(", ")}.`);
    const toEnd = until >= timing.duration - 1e-3;
    const exit = toEnd ? "none" : item.exit ?? "fade";
    if (!EXITS.includes(exit)) throw new Error(`Element "${id}" goes with "${exit}". Ways out: ${EXITS.join(", ")}.`);
    const size = item.size ?? { text: "title", number: "display" }[type];
    if (size && !SIZES.includes(size)) throw new Error(`Element "${id}" has size "${size}". Sizes: ${SIZES.join(", ")}.`);

    // A video can take the whole frame, past the grid: see "video" above.
    const whole = item.place === "frame";
    if (whole && type !== "video") throw new Error(`Element "${id}" has place "frame". Only a video takes the whole frame: give it a place on the grid, { row, rows, col, cols }.`);
    if (whole && (item.on || item.tilt)) throw new Error(`Video "${id}" takes the whole frame, so it can't lean or stand in a window.`);
    const base = {
      id, type, from, until, enter, exit, size,
      tone: item.tone ?? "ink",
      fill: item.fill ?? null,
      align: item.align ?? "left",
      valign: item.valign ?? "top",
      box: type === "cursor" ? { ...grid.box, width: grid.box.right - grid.box.left, height: grid.box.bottom - grid.box.top } : whole ? wholeFrame(frame) : (item.on ? paneOf(item, id) : grid).cell(item.place, `Element "${id}"`),
      whole,
      tilt: item.tilt ?? 0,
      over: item.over === undefined ? [] : [].concat(item.over),
      on: item.on ?? null,
      source: item,
    };
    if (!Number.isFinite(base.tilt) || Math.abs(base.tilt) > TILT_MOST) throw new Error(`Element "${id}" leans ${JSON.stringify(item.tilt)} degrees. Give tilt a number from ${-TILT_MOST} to ${TILT_MOST}.`);
    if (item.rise !== undefined) base.rise = item.rise;
    // How far in and out it is at a time: 0 before it comes in, 1 when it is fully in.
    base.inAt = (t) => (enter === "none" ? (t >= from ? 1 : 0) : progress(from, from + motion.enter, t));
    base.outAt = (t) => (exit === "none" ? 0 : progress(until - motion.exit, until, t));
    base.shownAt = (t) => t >= from && t < until;
    // The moments it changes on its own: coming in, going out, and what each kind adds.
    base.windows = [[from, from + (enter === "none" ? 0 : motion.enter)], ...(exit === "none" ? [] : [[until - motion.exit, until]])];

    if (type === "window" && !item.on) {
      const { box } = base;
      const { top, side, bottom } = kit.pane;
      panes.set(id, cutGrid({ left: box.left + side, right: box.right - side, top: box.top + top, bottom: box.bottom - bottom }, { columns: 6, rows: 6, gutter: grid.gutter, ...item.grid }));
    }
    if (type === "text") planText(base, item, words, motion, id, issues);
    if (type === "number") planNumber(base, item, words, motion, issues);
    if (type === "chart") planChart(base, item, words, motion, id);
    if (type === "window") planWindow(base, item, words, motion, id, issues);
    if (type === "cursor") planCursor(base, item, words, id, issues);
    if (type === "slug") planSlug(base, item, words, id);
    if (type === "icon") {
      if (!ICONS[item.name]) issues.push(`Element "${id}" asks for icon "${item.name}". Icons: ${Object.keys(ICONS).join(", ")}.`);
      base.name = item.name;
    }
    if (type === "custom") {
      if (typeof item.draw !== "function") throw new Error(`Custom element "${id}" needs draw(node, t, box): it draws into node at time t.`);
      base.draw = item.draw;
      base.windows.push([from, until]);
    }
    if (type === "video") planVideo(base, item, id);
    return base;
  });
  linkElements(planned, motion, issues);
  return { elements: planned, issues };
}

// Whether an element has a plate of its own, so it can lie on another without its words mixing with what is under.
const plated = (element) => element.type === "window" || Boolean(element.fill) || (element.type === "text" && element.kind === "source");

// What lies on what: an element lies over the ones it names and over what stands in them, what stands in a window
// lies on the window, and it goes wherever its window lies.
export function liesOn(top, bottom, byId) {
  // A video of the whole frame is the picture under everything; of two, the one that comes in later lies on top.
  if (bottom.whole) return !top.whole || top.from >= bottom.from;
  const holder = top.on ? byId.get(top.on) : null;
  if (holder === bottom) return true;
  if (holder && !bottom.on) return liesOn(holder, bottom, byId);
  if (holder && bottom.on !== top.on) return liesOn(holder, bottom, byId);
  return top.over.includes(bottom.id) || (bottom.on !== null && top.over.includes(bottom.on));
}

// Turns a point of the picture as an element leans: about the middle of its own box, then of the window it is in.
export function leaned(element, point, byId) {
  const turn = ({ box, tilt }, { x, y }) => {
    if (!tilt) return { x, y };
    const [cx, cy] = [box.left + box.width / 2, box.top + box.height / 2];
    const [cos, sin] = [Math.cos((tilt * Math.PI) / 180), Math.sin((tilt * Math.PI) / 180)];
    return { x: cx + (x - cx) * cos - (y - cy) * sin, y: cy + (x - cx) * sin + (y - cy) * cos };
  };
  const own = turn(element, point);
  const holder = element.on ? byId.get(element.on) : null;
  return holder ? turn(holder, own) : own;
}

// What one element takes from another, once all are planned: a field of units counts with its number, and a
// line marked by a marker carried from a text takes that text's marked phrase.
function linkElements(planned, motion, issues) {
  const byId = new Map(planned.map((element) => [element.id, element]));
  planned.forEach((element, index) => {
    for (const id of element.over) {
      const under = planned.findIndex((other) => other.id === id);
      if (under < 0) issues.push(`Element "${element.id}" lies over "${id}", and no element has that id.`);
      else if (under > index) issues.push(`Element "${element.id}" lies over "${id}", which is listed after it. List what lies on top later.`);
    }
    if (element.over.length && !plated(element)) issues.push(`Element "${element.id}" lies over another and has no plate of its own: only a window, a text on a solid block, and a source card can lie on something.`);
    if (element.on !== null) {
      const holder = byId.get(element.on);
      if (element.over.length) issues.push(`Element "${element.id}" stands in window "${element.on}", so it lies over nothing else.`);
      if (element.from < holder.from - 1e-6 || element.until > holder.until + 1e-6) issues.push(`Element "${element.id}" is on screen from ${element.from.toFixed(2)} to ${element.until.toFixed(2)} s, and the window it stands in, "${holder.id}", from ${holder.from.toFixed(2)} to ${holder.until.toFixed(2)} s.`);
    }
  });
  for (const element of planned) {
    if (element.kind === "units" && element.follows) {
      const leader = byId.get(element.follows);
      if (!leader || leader.type !== "number") {
        issues.push(`The field of units "${element.id}" follows "${element.follows}", and no number has that id.`);
        continue;
      }
      // The field counts as the number counts: the same value at every moment, and it rests when the number rests.
      element.valueAt = leader.valueAt;
      element.restingAt = leader.restingAt;
      element.windows.push(...leader.windows.filter(([a, b]) => b > a && b > element.from));
    }
    if (element.type === "cursor") linkCursor(element, byId, issues);
    if (element.type !== "window") continue;
    element.lines.forEach((line, index) => {
      if (!line.mark?.from) return;
      const source = byId.get(line.mark.from);
      const spans = source?.rich?.spans ?? 0;
      if (!source || source.type !== "text" || !spans) {
        issues.push(`Line ${index + 1} of window "${element.id}" takes its marker from "${line.mark.from}", which is not a text with ==marked words==.`);
        line.mark.from = null;
        return;
      }
      const span = line.mark.span ?? spans - 1;
      if (!Number.isInteger(span) || span < 0 || span >= spans) {
        issues.push(`Line ${index + 1} of window "${element.id}" takes marked phrase ${span} of "${source.id}", which has ${spans} (0 to ${spans - 1}).`);
        line.mark.from = null;
        return;
      }
      const leaves = line.mark.at - motion.carry;
      if (leaves < source.from || leaves > source.until) {
        issues.push(`The marker carried from "${source.id}" to line ${index + 1} of window "${element.id}" leaves at ${leaves.toFixed(2)} s, when "${source.id}" isn't on screen. It flies for ${motion.carry} s and lands at the line's mark.`);
      }
      line.mark.span = span;
      line.mark.source = source;
      // From the moment the bar lifts off, the phrase it marked stands without it.
      source.carried.set(span, leaves);
    });
  }
}

// Splits a label with marked words into lines and parts. ==words== are marked, **words** strong; each marked
// phrase gets its number, in the order it comes. A text with none of these, and no line break, stays plain.
export const isRich = (text) => /==|\*\*|\n/.test(text);

function parseRich(text, id, issues) {
  let spans = 0;
  const lines = text.split("\n").map((line, number) => {
    if (!line.trim()) return { gap: true, parts: [], marked: false };
    const parts = [];
    let strong = false;
    let mark = false;
    let last = 0;
    const push = (words) => {
      if (words) parts.push({ text: words, strong, mark: mark ? spans : null });
    };
    for (const found of line.matchAll(/==|\*\*/g)) {
      push(line.slice(last, found.index));
      if (found[0] === "**") strong = !strong;
      else {
        if (mark) spans += 1;
        mark = !mark;
      }
      last = found.index + 2;
    }
    push(line.slice(last));
    if (mark) {
      issues.push(`Text "${id}": the marked phrase on line ${number + 1} doesn't close on that line. Close it with ==, and mark each line's words apart if they run over two lines.`);
      spans += 1;
    }
    return { gap: false, parts, marked: parts.some((part) => part.mark !== null) };
  });
  return { lines, spans, broken: text.includes("\n") };
}

// A text: its words, how it is set, and its marked phrases and when each is drawn.
function planText(base, item, words, motion, id, issues) {
  base.text = words(item.label, id);
  base.kind = item.kind ?? "plain";
  if (!TEXT_KINDS.includes(base.kind)) throw new Error(`Text "${id}" has kind "${base.kind}". Kinds: ${TEXT_KINDS.join(", ")}.`);
  base.face = item.face ?? null;
  if (base.face && !FACES.includes(base.face)) throw new Error(`Text "${id}" has face "${base.face}". Faces: ${FACES.join(", ")}.`);
  if (base.kind === "source") base.tag = item.tag ? words(item.tag, id, "tag") : "";
  base.rich = isRich(base.text) ? parseRich(base.text, id, issues) : null;
  // When each marked phrase is drawn. A phrase with no time is drawn when the text comes in.
  const marks = Array.isArray(item.marks) ? item.marks : item.marks === undefined ? [] : [item.marks];
  const spans = base.rich?.spans ?? 0;
  if (marks.length > spans) issues.push(`Text "${id}" gives ${marks.length} times in marks, and its label marks ${spans} phrases with ==words==.`);
  base.markTimes = Array.from({ length: spans }, (_, i) => (typeof marks[i] === "number" ? marks[i] : null));
  for (const at of base.markTimes) if (at !== null) base.windows.push([at, at + motion.mark]);
  // Marked phrases whose bar has been carried away to another element, and from when.
  base.carried = new Map();
  base.carriedAt = (i, t) => t >= (base.carried.get(i) ?? Infinity);
  base.markAt = (i, t) => {
    if (t >= (base.carried.get(i) ?? Infinity)) return 0;
    const at = base.markTimes[i];
    if (at === null) return t >= base.from ? 1 : 0;
    return easeOut(progress(at, at + motion.mark, t));
  };
}

// A finished video file in a window: where the window stands, and which frame of the clip it shows at a time.
function planVideo(base, item, id) {
  if (typeof item.src !== "string" || !item.src || /^[a-z]+:|^\/|\.\./i.test(item.src)) {
    throw new Error(`Video "${id}" needs "src": the path of its file inside the project's composition/ folder, such as "clips/pixel.mp4".`);
  }
  const start = item.start ?? 0;
  if (!Number.isFinite(start) || start < 0) throw new Error(`Video "${id}" starts its clip at ${JSON.stringify(item.start)}. Give start, in seconds of the clip, 0 or more.`);
  if (item.shape !== undefined && !(Number.isFinite(item.shape) && item.shape > 0)) throw new Error(`Video "${id}" has shape ${JSON.stringify(item.shape)}. Give its width over its height, such as 3 / 4.`);
  const focus = { x: item.focus?.x ?? 0.5, y: item.focus?.y ?? 0.5 };
  if (![focus.x, focus.y].every((value) => Number.isFinite(value) && value >= 0 && value <= 1)) throw new Error(`Video "${id}" has focus ${JSON.stringify(item.focus)}. Give x and y from 0 to 1.`);
  const zoom = item.zoom ?? 1;
  if (!Number.isFinite(zoom) || zoom < 1) throw new Error(`Video "${id}" has zoom ${JSON.stringify(item.zoom)}. Give 1 or more.`);
  if (item.round !== undefined && !(Number.isFinite(item.round) && item.round >= 0)) throw new Error(`Video "${id}" has round ${JSON.stringify(item.round)}. Give the corner radius in pixels.`);
  // A video of the whole frame has square corners unless the scene gives it some.
  Object.assign(base, { src: item.src, start, focus, zoom, round: item.round ?? (base.whole ? 0 : null), window: videoWindow(base.box, item.shape) });
  // The frame of the clip on screen at a time, counted from its first: one for each frame of the video.
  base.frameAt = (t) => Math.floor((start + Math.max(0, t - base.from)) * VIDEO_FPS + 1e-4);
  // A playing clip changes all the time it is on screen.
  base.windows.push([base.from, base.until]);
}

// The whole frame as an element's place, in pixels: { FRAME } of the frame's areas.
function wholeFrame({ FRAME }) {
  return { left: 0, top: 0, right: FRAME.width, bottom: FRAME.height, width: FRAME.width, height: FRAME.height };
}

// The window of a video in its place: the largest box of the shape, width over height, in the middle of the place,
// or the whole place. In pixels of the frame.
export function videoWindow(box, shape) {
  if (!shape) return { left: box.left, top: box.top, width: box.width, height: box.height };
  const width = Math.min(box.width, box.height * shape);
  const height = width / shape;
  return { left: Math.round(box.left + (box.width - width) / 2), top: Math.round(box.top + (box.height - height) / 2), width: Math.round(width), height: Math.round(height) };
}

// The part of a clip a window shows: the clip covers the window, zoom times larger, and the focus stays in view.
// In pixels of the clip: { x, y, width, height }.
export function videoCrop(window, clip, focus = { x: 0.5, y: 0.5 }, zoom = 1) {
  const scale = Math.max(window.width / clip.width, window.height / clip.height) * zoom;
  const width = window.width / scale;
  const height = window.height / scale;
  const x = Math.min(Math.max(focus.x * clip.width - width / 2, 0), clip.width - width);
  const y = Math.min(Math.max(focus.y * clip.height - height / 2, 0), clip.height - height);
  return { x, y, width, height };
}

// The videos on screen at the last pose: each draws its frame once the clip has got there. The stage waits for
// them before a frame is taken.
const VIDEOS = new Set();
export function videosReady() {
  return Promise.all([...VIDEOS].map((video) => video.ready()));
}

// The slug: the story's short name and the part of the story it is in. A new part wipes out the old one letter by
// letter, then types itself in.
function planSlug(base, item, words, id) {
  base.name = words(item.label, id);
  const parts = (item.parts ?? []).map((part, i) => ({ at: part.at ?? base.from, text: words(part.label, id, `parts[${i}].label`) }));
  parts.sort((a, b) => a.at - b.at);
  base.parts = parts;
  parts.forEach((part, i) => {
    if (i > 0 || part.at > base.from + 1e-6) base.windows.push([part.at, part.at + RETYPE.erase + RETYPE.type]);
  });
  base.partAt = (t) => {
    let i = -1;
    parts.forEach((part, k) => {
      if (t >= part.at) i = k;
    });
    if (i < 0) return "";
    const part = parts[i];
    if (i === 0 && part.at <= base.from + 1e-6) return part.text;
    const before = i > 0 ? parts[i - 1].text : "";
    if (before && t < part.at + RETYPE.erase) return before.slice(0, Math.round(before.length * (1 - progress(part.at, part.at + RETYPE.erase, t))));
    const start = before ? part.at + RETYPE.erase : part.at;
    return part.text.slice(0, Math.round(part.text.length * progress(start, start + RETYPE.type, t)));
  };
}

// A program's window: a top bar with the file's name, and lines, each with its kind, words, and moment.
//   kind     "command" ($ in the gutter), "output", "added" (+), "removed" (−), "plain", or "gap" (an empty half line)
//   label    the line's words, a key of labels. Show only what the source shows.
//   stub     in place of label, for a line the source doesn't give: blank bars, their widths in characters, or
//            true for three bars. Never invent the words of a line.
//   at       when the line shows; by default when the window comes in. Lines keep their rows from the start.
//   type     [start, end]: the words are typed letter by letter, with a cursor, from start to end.
//   strike   when a line is struck through, as a removed line is.
//   mark     when the whole line is marked: a time, and the marker is drawn across it; or { at, from, span }, and
//            the marker of phrase span (by default the last) of text from flies to the line, landing at at.
//   tag      a short word at the right end of the line, a label key, coming in at tagAt.
//   tone     "muted" for a line that matters less.
//   cursor   true: after its words the line keeps a blinking cursor until the window goes.
//   changes  [{ at, label, stub, tag, tone, type }], in order of time: the line becomes something else at at. label
//            or stub are its new words; tag its new tag, or "" for none, popping in as a tag does; tone its new
//            tone; type: [start, end] types the new words letter by letter, from start. What a change leaves out
//            stays as it was.
//   press    for a line of kind "button": when it is pressed. A cursor that clicks on the button presses it too.
// A window that has more lines than room scrolls: when a line comes in below the last row there is room for, the
// lines move up, and the top ones leave the window. Lines that have left are not on screen.
function planWindow(base, item, words, motion, id, issues) {
  base.holds = item.kind ?? "lines";
  if (!WINDOWS.includes(base.holds)) throw new Error(`Window "${id}" has kind "${base.holds}". Kinds: ${WINDOWS.join(", ")}.`);
  if (base.holds === "lines" && (!Array.isArray(item.lines) || !item.lines.length)) throw new Error(`Window "${id}" needs "lines": [{ kind, label, at }].`);
  base.title = item.title ? words(item.title, id, "title") : "";
  base.icon = item.icon ?? null;
  if (base.icon && !ICONS[base.icon]) issues.push(`Window "${id}" asks for icon "${base.icon}". Icons: ${Object.keys(ICONS).join(", ")}.`);
  base.lines = [];
  if (base.holds === "chat") planChat(base, item, words, motion, id, issues);
  if (base.holds !== "lines") return;
  base.lines = item.lines.map((line, index) => {
    const name = `Line ${index + 1} of window "${id}"`;
    const kind = line.kind ?? "plain";
    if (!(kind in GUTTERS)) throw new Error(`${name} has kind "${kind}". Kinds: ${Object.keys(GUTTERS).join(", ")}.`);
    const at = line.at ?? base.from;
    if (line.label !== undefined && line.stub) throw new Error(`${name} has both words and blank bars. A line shows its words when the source gives them, and blank bars when it doesn't.`);
    const text = line.label !== undefined ? words(line.label, id) : "";
    const stub = line.stub === true ? STUB : Array.isArray(line.stub) ? line.stub : null;
    const typed = line.type ?? null;
    if (typed && !(Array.isArray(typed) && typed.length === 2 && typed[1] > typed[0])) throw new Error(`${name} has type ${JSON.stringify(typed)}: give [start, end], two times in seconds.`);
    let mark = null;
    if (typeof line.mark === "number") mark = { at: line.mark, from: null };
    else if (line.mark && typeof line.mark === "object") mark = { at: line.mark.at, from: line.mark.from ?? null, span: line.mark.span ?? null };
    if (mark && typeof mark.at !== "number") throw new Error(`${name} has a mark with no time: give mark a time, or { at, from }.`);
    const tag = line.tag ? words(line.tag, id, "tag") : "";
    const tagAt = line.tagAt ?? at;
    const strike = line.strike ?? null;
    if (at >= base.until) issues.push(`${name} shows at ${at.toFixed(2)} s, after the window has gone at ${base.until.toFixed(2)} s.`);
    // A line typed to the last moment can't be read: it must be whole half a second before the window goes.
    if (typed && typed[1] > base.until - 0.5) issues.push(`${name} is still being typed until ${typed[1].toFixed(2)} s, and the window goes at ${base.until.toFixed(2)} s. Type it sooner, or keep the window longer, so the line can be read.`);
    if (kind !== "gap") base.windows.push(typed ? [typed[0], typed[1]] : [at, at + 0.05]);
    if (strike !== null) base.windows.push([strike, strike + STRIKE]);
    if (mark) base.windows.push(mark.from ? [mark.at - motion.carry, mark.at] : [mark.at, mark.at + motion.mark]);
    if (tag) base.windows.push([tagAt, tagAt + TAG_IN]);
    // What the line is from each moment: as it comes in, then after each change.
    const states = [{ at, text, stub, typed, tag, tagAt, tone: line.tone ?? null }];
    if (line.changes !== undefined && !Array.isArray(line.changes)) throw new Error(`${name} has changes ${JSON.stringify(line.changes)}: give a list, [{ at, label, tag }].`);
    for (const [n, change] of (line.changes ?? []).entries()) {
      const what = `Change ${n + 1} of line ${index + 1} of window "${id}"`;
      const before = states[states.length - 1];
      if (typeof change.at !== "number" || !Number.isFinite(change.at)) throw new Error(`${what} needs "at", a time in seconds.`);
      if (change.at <= before.at) issues.push(`${what} comes at ${change.at.toFixed(2)} s, not after ${n ? `change ${n}` : "the line shows"}, at ${before.at.toFixed(2)} s. Changes come in order of time.`);
      if (change.at >= base.until) issues.push(`${what} comes at ${change.at.toFixed(2)} s, after the window has gone at ${base.until.toFixed(2)} s.`);
      if (change.label !== undefined && change.stub) throw new Error(`${what} has both words and blank bars.`);
      const retyped = change.type ?? null;
      if (retyped && !(Array.isArray(retyped) && retyped.length === 2 && retyped[1] > retyped[0] && retyped[0] >= change.at)) throw new Error(`${what} has type ${JSON.stringify(retyped)}: give [start, end], two times in seconds, from its at on.`);
      if (retyped && change.label === undefined) throw new Error(`${what} types its words, and has no label: give it the words to type.`);
      if (retyped && retyped[1] > base.until - 0.5) issues.push(`${what} is still being typed until ${retyped[1].toFixed(2)} s, and the window goes at ${base.until.toFixed(2)} s. Type it sooner, or keep the window longer, so the line can be read.`);
      const state = { ...before, at: change.at, typed: retyped };
      if (change.label !== undefined) Object.assign(state, { text: words(change.label, id), stub: null });
      if (change.stub) Object.assign(state, { text: "", stub: change.stub === true ? STUB : change.stub });
      if (change.label === undefined && !change.stub) state.typed = null;
      if (change.tag !== undefined) Object.assign(state, { tag: change.tag ? words(change.tag, id, "tag") : "", tagAt: change.at });
      if (change.tone !== undefined) state.tone = change.tone;
      states.push(state);
      base.windows.push(retyped ?? [change.at, change.at + TAG_IN]);
    }
    const press = line.press ?? null;
    if (press !== null && kind !== "button") issues.push(`${name} is pressed, and only a line of kind "button" can be.`);
    if (press !== null && typeof press !== "number") throw new Error(`${name} has press ${JSON.stringify(press)}: give a time in seconds.`);
    const shown = (t) => kind !== "gap" && t >= at;
    const stateAt = (t) => {
      let found = states[0];
      for (const state of states) if (t >= state.at) found = state;
      return found;
    };
    const planned = {
      kind, at, text, stub, typed, mark, tag, tagAt, strike, tone: line.tone ?? null, cursor: line.cursor === true,
      states, press,
      shown,
      stateAt,
      // The words on the line at a time: all of them, or as many as have been typed.
      textAt: (t) => {
        if (!shown(t)) return "";
        const now = stateAt(t);
        return now.typed ? now.text.slice(0, Math.round(now.text.length * progress(now.typed[0], now.typed[1], t))) : now.text;
      },
      // Whether the cursor stands at the end of the line: while it is typed, and blinking after, on a waiting line.
      caretAt: (t) => {
        if (!shown(t)) return false;
        const now = stateAt(t);
        if (now.typed && t >= now.typed[0] && t < now.typed[1] + 0.05) return true;
        if (!line.cursor) return false;
        const from = now.typed ? now.typed[1] : now.at;
        return t >= from && Math.floor((t - from) * BLINK) % 2 === 0;
      },
      strikeAt: (t) => (strike === null ? 0 : easeOut(progress(strike, strike + STRIKE, t))),
      // How far the marker is across the line: a carried marker lands whole.
      markAt: (t) => (!mark ? 0 : mark.from ? (t >= mark.at ? 1 : 0) : easeOut(progress(mark.at, mark.at + motion.mark, t))),
      tagShownAt: (t) => {
        const now = stateAt(t);
        return now.tag ? progress(now.tagAt, now.tagAt + TAG_IN, t) : 0;
      },
      // How far a button is pressed in, from 0 to 1 and back, and whether it has been pressed.
      pressAt: (t) => (planned.press === null || t < planned.press ? 0 : Math.sin(Math.PI * progress(planned.press, planned.press + PRESS, t))),
      pressedAt: (t) => planned.press !== null && t >= planned.press,
    };
    if (press !== null) base.windows.push([press, press + PRESS]);
    return planned;
  });
}

// A chat: messages of two sides, one under the other from the top, each keeping its room from the start, so
// nothing jumps as they come in; and, at the bottom, the field a message is written in.
//   messages [{ side, at, ... }], in order:
//     side    "left" or "right", the side it stands on. The sides are two speakers: the look tells them apart.
//     name    who says it, a label key, over the message.
//     label   its words, a label key. They may mark words, with marks, as a text's.
//     icon    one of icons.js: a thing sent, with label as its name, if it has one.
//     stub    in place of label, words the source doesn't give: blank bars, their widths in characters, one a line.
//     at      when it comes in.
//     wait    when three dots start to run in its place, until it comes in: the other side is writing.
//     type    [start, end]: its words come in letter by letter; it starts at start, so leave out at.
//   draft    [{ label, type: [start, end], sent }], or one of them: words typed in the field, and gone from it when
//            sent, the moment the message they become comes in. draft: [] shows the field empty.
function planChat(base, item, words, motion, id, issues) {
  if (!Array.isArray(item.messages) || !item.messages.length) throw new Error(`Chat window "${id}" needs "messages": [{ side, label, at }].`);
  const span = (typed, name) => {
    if (typed && !(Array.isArray(typed) && typed.length === 2 && typed[1] > typed[0])) throw new Error(`${name} has type ${JSON.stringify(typed)}: give [start, end], two times in seconds.`);
    return typed ?? null;
  };
  base.messages = item.messages.map((message, index) => {
    const name = `Message ${index + 1} of window "${id}"`;
    const side = message.side ?? "left";
    if (side !== "left" && side !== "right") throw new Error(`${name} has side "${side}". Sides: left, right.`);
    const typed = span(message.type, name);
    const at = message.at ?? typed?.[0] ?? base.from;
    const stub = Array.isArray(message.stub) ? message.stub : message.stub ? [STUB[1], STUB[2]] : null;
    if (message.label !== undefined && stub) throw new Error(`${name} has both words and blank bars. A message shows its words when the source gives them, and blank bars when it doesn't.`);
    if (message.label === undefined && !stub && !message.icon) throw new Error(`${name} shows nothing: give it a label, a stub, or an icon.`);
    if (message.icon && !ICONS[message.icon]) issues.push(`${name} asks for icon "${message.icon}". Icons: ${Object.keys(ICONS).join(", ")}.`);
    const said = { from: at, windows: base.windows, text: "", rich: null };
    if (message.label !== undefined) planText(said, { label: message.label, marks: message.marks }, words, motion, id, issues);
    const wait = typeof message.wait === "number" ? message.wait : null;
    if (wait !== null && wait >= at) issues.push(`${name} starts its dots at ${wait.toFixed(2)} s, and comes in at ${at.toFixed(2)} s. The dots run before it.`);
    if (at >= base.until) issues.push(`${name} comes in at ${at.toFixed(2)} s, after the window has gone at ${base.until.toFixed(2)} s.`);
    if (typed && typed[1] > base.until - 0.5) issues.push(`${name} is still being typed until ${typed[1].toFixed(2)} s, and the window goes at ${base.until.toFixed(2)} s. Type it sooner, or keep the window longer, so it can be read.`);
    base.windows.push([wait ?? at, at + MESSAGE_IN], ...(typed ? [typed] : []));
    return {
      side, at, wait, typed, stub, said, icon: message.icon ?? null, text: said.text,
      name: message.name ? words(message.name, id, "name") : "",
      inAt: (t) => progress(at, at + MESSAGE_IN, t),
      waitsAt: (t) => wait !== null && t >= wait && t < at,
      // How many of its letters are in, as a share.
      typedAt: (t) => (typed ? progress(typed[0], typed[1], t) : 1),
    };
  });
  base.drafts = item.draft === undefined ? null : [].concat(item.draft).map((draft, index) => {
    const name = `Draft ${index + 1} of window "${id}"`;
    const typed = span(draft.type, name);
    if (!typed) throw new Error(`${name} needs type: [start, end], when it is typed.`);
    const sent = draft.sent ?? base.until;
    if (sent < typed[1]) issues.push(`${name} is sent at ${sent.toFixed(2)} s, while it is typed until ${typed[1].toFixed(2)} s.`);
    const text = words(draft.label, id);
    base.windows.push(typed, [sent, sent + 0.05]);
    return {
      text, typed, sent,
      on: (t) => t >= typed[0] && t < sent,
      textAt: (t) => text.slice(0, Math.round(text.length * progress(typed[0], typed[1], t))),
    };
  });
}

// A cursor: an arrow that goes from thing to thing of the picture, and rides the words it works on as they come in.
//   label   its name, a label key, on a tag beside it. Without it the cursor has no tag.
//   side    the side of the arrow the tag stands on, "right" or "left": right by default.
//   stops   [{ at, over, to, ... }], in order of time: it reaches a stop at at, having left the one before over
//           seconds earlier, 0.5 by default, and stays with it, wherever it leans or goes, until it leaves.
//     to      the id of an element; line, the index of a window's line or of a chat's message; draft: true, the
//             field of a chat; send: true, its button; span, the number of a text's ==marked phrase==.
//     edge    where on those words: "end", the default, and the end of the words as they are typed; "start"; "mark",
//             the front of the marker as it is drawn; "strike", the front of the strike.
//     x, y    in place of words, a point of the element's place, from 0 to 1 across it and down: its middle.
//     click   true: it clicks as it arrives; or the time it clicks. A click on a line of kind "button" presses it.
//   kind    "arrow", the default; or "caret": a text cursor, as tall as the words it stands at, after their end. It
//           doesn't travel: at each stop's at it is at the new place at once, a jump from line to line, and over is
//           not used. Resting, it blinks; riding words as they are typed, it holds.
function planCursor(base, item, words, id, issues) {
  if (!Array.isArray(item.stops) || !item.stops.length) throw new Error(`Cursor "${id}" needs "stops": [{ at, to }].`);
  base.name = item.label ? words(item.label, id) : "";
  base.side = item.side ?? "right";
  if (base.side !== "left" && base.side !== "right") throw new Error(`Cursor "${id}" has side "${base.side}". Sides: left, right.`);
  const kind = item.kind ?? "arrow";
  if (!CURSORS.includes(kind)) throw new Error(`Cursor "${id}" has kind "${kind}". Kinds: ${CURSORS.join(", ")}.`);
  // Kept apart from kind, which names a chart's kind on the page.
  base.caret = kind === "caret";
  const jumps = base.caret;
  base.stops = item.stops.map((stop, index) => {
    const name = `Stop ${index + 1} of cursor "${id}"`;
    if (typeof stop.at !== "number" || typeof stop.to !== "string") throw new Error(`${name} needs "at", a time in seconds, and "to", the id of an element.`);
    const edge = stop.edge ?? "end";
    if (!["start", "end", "mark", "strike"].includes(edge)) throw new Error(`${name} has edge "${edge}". Edges: start, end, mark, strike.`);
    const click = stop.click === true ? stop.at : typeof stop.click === "number" ? stop.click : null;
    return { ...stop, edge, edgeGiven: stop.edge !== undefined, click, over: jumps ? 0 : stop.over ?? 0.5 };
  }).sort((a, b) => a.at - b.at);
  base.stops.forEach((stop, i) => {
    stop.leaves = base.stops[i + 1] ? base.stops[i + 1].at - base.stops[i + 1].over : base.until;
    const sets = i === 0 ? base.from : base.stops[i - 1].at;
    if (stop.at - stop.over < sets - 1e-6 && !(i === 0 && stop.at <= base.from)) issues.push(`Cursor "${id}" sets off for stop ${i + 1} at ${(stop.at - stop.over).toFixed(2)} s, before ${i ? `it has reached stop ${i}, at ${sets.toFixed(2)} s` : `it comes in, at ${sets.toFixed(2)} s`}. Give it more time, or a shorter "over".`);
    if (stop.at > base.from) base.windows.push([Math.max(base.from, stop.at - stop.over), stop.at]);
    if (stop.click !== null) base.windows.push([stop.click, stop.click + CLICK]);
  });
  // Where it is on its way at a time: at stop i, or p of the way from the stop before. Stop -1 is where it comes in.
  // A caret is at the last stop it has reached, or at its first before it reaches any.
  base.wayAt = (t) => {
    const next = base.stops.findIndex((stop) => t < stop.at);
    if (next < 0) return { to: base.stops.length - 1, p: 1 };
    if (jumps) return { to: Math.max(0, next - 1), p: 1 };
    const stop = base.stops[next];
    return { to: next, p: easeInOut(progress(stop.at - stop.over, stop.at, t)) };
  };
  base.clickAt = (t) => {
    const click = base.stops.find((stop) => stop.click !== null && t >= stop.click && t < stop.click + CLICK);
    return click ? progress(click.click, click.click + CLICK, t) : null;
  };
}

// A cursor points only at what is on screen, and at words that are there.
function linkCursor(cursor, byId, issues) {
  cursor.stops.forEach((stop, i) => {
    const name = `Stop ${i + 1} of cursor "${cursor.id}"`;
    const target = byId.get(stop.to);
    if (!target || target.type === "cursor") {
      issues.push(`${name} goes to "${stop.to}", and no element has that id.`);
      stop.lost = true;
      return;
    }
    if (stop.at < target.from - 1e-6 || stop.leaves > target.until + 1e-6) issues.push(`${name} stays with "${stop.to}" from ${stop.at.toFixed(2)} to ${stop.leaves.toFixed(2)} s, and "${stop.to}" is on screen from ${target.from.toFixed(2)} to ${target.until.toFixed(2)} s.`);
    const rows = target.type === "window" ? target.messages ?? target.lines : [];
    if (stop.line !== undefined && !rows[stop.line]) issues.push(`${name} goes to line ${stop.line} of "${stop.to}", which has ${rows.length}.`);
    else if (stop.line !== undefined && rows[stop.line].at > stop.at + 1e-6) issues.push(`${name} reaches line ${stop.line} of "${stop.to}" at ${stop.at.toFixed(2)} s, before it shows, at ${rows[stop.line].at.toFixed(2)} s.`);
    if (stop.span !== undefined && !((target.rich?.spans ?? rows[stop.line]?.said?.rich?.spans ?? 0) > stop.span)) issues.push(`${name} goes to marked phrase ${stop.span} of "${stop.to}", which doesn't have it.`);
    if ((stop.draft || stop.send) && !target.drafts) issues.push(`${name} goes to the field of "${stop.to}", which is no chat with a draft.`);
    // A click on a button presses it, unless the button is pressed at a time of its own: then the two agree.
    const button = stop.line !== undefined && rows[stop.line]?.kind === "button" ? rows[stop.line] : null;
    if (button && stop.click !== null) {
      if (button.press === null) {
        button.press = stop.click;
        target.windows.push([stop.click, stop.click + PRESS]);
      } else if (Math.abs(button.press - stop.click) > 0.05) issues.push(`${name} clicks button ${stop.line} of "${stop.to}" at ${stop.click.toFixed(2)} s, and the button is pressed at ${button.press.toFixed(2)} s. Leave out the button's press, or click at it.`);
    }
  });
}

// A number, and how it counts. from and to with count: [start, end] count once; values: [{ at, value, over }]
// steps through several values, each easing from the one before over `over` seconds, 1 by default.
// A caption says what a value is, so it shows only while the number rests on the value it describes: the
// element's caption under the last value, and a step's own caption, { caption } in values, under that step's
// value. While the number counts, it stands alone: a value in motion is not a fact. A caption marks words as a
// text's label does, ==words== and **words**; its marked phrases are drawn by the time it comes in.
function planNumber(base, item, words, motion, issues = []) {
  let keys;
  if (Array.isArray(item.values) && item.values.length) {
    keys = item.values.map((key) => ({ at: key.at ?? base.from, value: key.value, over: key.over ?? 1, caption: key.caption }));
  } else {
    const to = item.to ?? item.value ?? item.from ?? 0;
    const start = item.from ?? to;
    const [t0, t1] = item.count ?? [base.from + motion.enter * 0.5, base.from + motion.enter * 0.5 + 1.2];
    keys = start === to ? [{ at: base.from, value: to, over: 0 }] : [{ at: base.from, value: start, over: 0 }, { at: t0, value: to, over: t1 - t0 }];
  }
  if (keys.some((key) => typeof key.value !== "number")) throw new Error(`Number "${base.id}" needs numbers for its values.`);
  keys.sort((a, b) => a.at - b.at);
  base.format = { decimals: item.decimals ?? 0, prefix: item.prefix ?? "", suffix: item.suffix ?? "", locale: item.locale ?? "en-US" };
  base.valueAt = (t) => {
    let value = keys[0].value;
    for (const key of keys.slice(1)) value = lerp(value, key.value, easeInOut(progress(key.at, key.at + key.over, t)));
    return value;
  };
  base.textAt = (t) => formatNumber(base.valueAt(t), base.format);
  // The step the number rests on at a time, or null while it counts. The first key is where it starts.
  const last = keys.length - 1;
  base.restingAt = (t) => {
    for (let i = last; i >= 0; i--) {
      const key = keys[i];
      if (t < key.at) continue;
      // A few milliseconds early still counts: times are sampled to the millisecond.
      return i === 0 || t >= key.at + key.over - 0.005 ? i : null;
    }
    return 0;
  };
  const captions = keys.map((key, i) => (key.caption ? words(key.caption, base.id, "caption") : i === last && item.caption ? words(item.caption, base.id, "caption") : null));
  base.caption = item.caption ? captions[last] : null;
  base.captions = captions;
  // A caption with only line breaks stays plain words that keep its breaks and wrap in its place, as before.
  base.captionRich = captions.map((text) => (text && /==|\*\*/.test(text) ? parseRich(text, base.id, issues) : null));
  // The caption shown at a time, and how far it has come in: it fades in over CAPTION_IN once the number rests.
  base.captionAt = (t) => {
    const i = base.restingAt(t);
    if (i === null || !captions[i]) return { text: null, shown: 0 };
    const since = i === 0 ? base.from : keys[i].at + keys[i].over;
    return { text: captions[i], shown: i === 0 ? 1 : easeOut(progress(since, since + CAPTION_IN, t)) };
  };
  base.windows.push(...keys.slice(1).map((key) => [key.at, key.at + key.over + (captions.some(Boolean) ? CAPTION_IN : 0)]));
}

// A chart. kind "bars": bars: [{ label, value, at }], each a label key and a value, growing in turn from
// grow[0], or from its own at. accent: the indexes of the bars in the accent color. kind "line": values, a list
// of numbers drawn from left to right over grow: [start, end], with start and end, label keys, under the axis.
// max sets the top of the scale; prefix, suffix, and decimals format the values shown.
function planChart(base, item, words, motion, id) {
  const kind = item.kind ?? "bars";
  base.kind = kind;
  base.format = { decimals: item.decimals ?? 0, prefix: item.prefix ?? "", suffix: item.suffix ?? "", locale: item.locale ?? "en-US" };
  const [g0, g1] = item.grow ?? [base.from + 0.1, base.from + 1.1];
  const length = Math.max(g1 - g0, 0.05);
  if (kind === "bars") {
    if (!Array.isArray(item.bars) || !item.bars.length) throw new Error(`Bar chart "${id}" needs "bars": [{ label, value }].`);
    const max = item.max ?? Math.max(...item.bars.map((bar) => bar.value));
    const accent = new Set(item.accent ?? []);
    const stagger = item.stagger ?? 0.15;
    base.bars = item.bars.map((bar, index) => {
      const start = bar.at ?? g0 + index * stagger;
      base.windows.push([start, start + length + CAPTION_IN]);
      // The amount over a bar is the bar's value. It comes in once the bar has grown, never as a running count.
      const amountAt = (t) => easeOut(progress(start + length, start + length + CAPTION_IN, t));
      return { name: words(bar.label, id), value: bar.value, share: bar.value / max, accent: accent.has(index), start, grownAt: (t) => easeOut(progress(start, start + length, t)), amountAt };
    });
  } else if (kind === "line") {
    if (!Array.isArray(item.values) || item.values.length < 2) throw new Error(`Line chart "${id}" needs "values": at least two numbers.`);
    const values = item.values;
    const max = item.max ?? Math.max(...values);
    base.values = values;
    base.max = max;
    base.grownAt = (t) => easeInOut(progress(g0, g0 + length, t));
    // The value under the head of the line when it has drawn this share of the way.
    base.valueAt = (p) => {
      const at = p * (values.length - 1);
      const i = Math.min(Math.floor(at), values.length - 2);
      return lerp(values[i], values[i + 1], at - i);
    };
    base.start = item.start ? words(item.start, id, "start") : "";
    base.end = item.end ? words(item.end, id, "end") : "";
    base.windows.push([g0, g0 + length]);
  } else if (kind === "units") planUnits(base, item, words, motion, id);
  else throw new Error(`Chart "${id}" has kind "${kind}". Kinds: bars, line, units.`);
}

// A field of units: total squares in rows of across, one square a unit, the first value of them filled, row by
// row from the top left. "79 runs out of 100" is 79 filled squares of 100. It counts as a number does: from, to,
// and count, or values; or follows: the id of a number on screen, and it fills square by square as that number
// counts, landing with it. Each square is a whole unit: the field fills the units the value has reached.
function planUnits(base, item, words, motion, id) {
  base.total = item.total ?? 100;
  base.across = item.across ?? Math.round(Math.sqrt(base.total));
  if (!(Number.isInteger(base.total) && base.total > 0 && Number.isInteger(base.across) && base.across > 0)) {
    throw new Error(`Field of units "${id}" needs whole numbers for total and across.`);
  }
  base.follows = item.follows ?? null;
  // Its own count, as a number's; a field that follows a number takes the number's once all are planned.
  planNumber(base, { ...item, caption: undefined, values: base.follows ? undefined : item.values, from: item.from, to: item.to ?? item.value ?? 0 }, words, motion);
  base.filledAt = (t) => Math.min(base.total, Math.max(0, Math.round(base.valueAt(t))));
}

// What an element looks like at a time: how visible it is, how it is moved in, and what it shows.
export function poseOf(element, t, motion) {
  if (!element.shownAt(t)) return { visible: 0 };
  const p = element.inAt(t);
  const out = element.outAt(t);
  const e = easeOut(p);
  const state = { visible: 1 - out, opacity: 1 - out, transform: "", clip: "", draw: 1 };
  const rise = element.rise ?? motion.rise;
  if (element.enter === "rise") Object.assign(state, { opacity: e * (1 - out), transform: `translateY(${((1 - e) * rise).toFixed(2)}px)` });
  if (element.enter === "fade") state.opacity = e * (1 - out);
  if (element.enter === "pop") Object.assign(state, { opacity: Math.min(1, p * 3) * (1 - out), transform: `scale(${lerp(0.55, 1, backOut(p)).toFixed(4)})` });
  if (element.enter === "wipe" || (element.enter === "draw" && element.type !== "icon")) state.clip = `inset(0 ${((1 - e) * 100).toFixed(2)}% 0 0)`;
  if (element.enter === "draw" && element.type === "icon") state.draw = e;
  // Lifting away: it rises out of the frame as it fades, slowly at first.
  if (element.exit === "rise" && out > 0) {
    state.transform = `${state.transform} translateY(${(-(out ** 3) * rise).toFixed(2)}px)`.trim();
    // It fades fast at first, as it starts to lift, so it is mostly gone before it moves far.
    state.opacity = out >= 1 ? 0 : (state.opacity * (1 - easeOut(out))) / (1 - out);
    state.visible = Math.min(state.visible, state.opacity);
  }
  if (element.tilt) state.transform = `${state.transform} rotate(${element.tilt}deg)`.trim();
  state.visible = Math.min(state.visible, element.enter === "wipe" || element.enter === "draw" ? Math.max(e, 0.001) : state.opacity);
  return state;
}

// What an element shows a viewer at a time, worked out from the plan alone, so claims can test it.
//   visible   true when it is on screen and fully readable: in, and not leaving
//   text      the words or the number as they read on screen; a chart's are its bar amounts, or its head value
//   value     a number's value, or the value at the head of a line; null for text and icons
//   settled   for a number: true when it rests on a value, false while it counts
//   caption   a number's caption on screen, or null
//   bars      for a bar chart: [{ label, value, grown }], grown true once the bar and its amount are in
export function readOf(element, t, motion) {
  const state = poseOf(element, t, motion);
  const visible = state.visible >= 0.6 && element.outAt(t) === 0;
  const read = { id: element.id, type: element.type, visible, text: "", value: null };
  if (!visible) return read;
  if (element.type === "text") read.text = element.text;
  if (element.type === "number") {
    read.value = element.valueAt(t);
    read.text = element.textAt(t);
    read.settled = element.restingAt(t) !== null;
    const caption = element.captionAt(t);
    read.caption = caption.shown >= 0.6 ? caption.text : null;
  }
  if (element.type === "chart" && element.kind === "bars") {
    read.bars = element.bars.map((bar) => ({ label: bar.name, value: bar.value, grown: bar.amountAt(t) >= 0.6 }));
    read.text = read.bars.filter((bar) => bar.grown).map((bar) => `${bar.label} ${formatNumber(bar.value, element.format)}`).join(", ");
  }
  if (element.type === "chart" && element.kind === "line") {
    read.value = element.valueAt(element.grownAt(t));
    read.text = formatNumber(read.value, element.format);
  }
  // A field of units reads as the squares filled: a whole number of them, settled once its count rests.
  if (element.type === "chart" && element.kind === "units") {
    read.value = element.filledAt(t);
    read.text = `${formatNumber(read.value, element.format)}/${formatNumber(element.total, element.format)}`;
    read.settled = element.restingAt(t) !== null;
  }
  if (element.type === "icon") read.text = element.name;
  // A window reads as the lines it shows, as far as they are typed; a slug as its name and the part it shows.
  if (element.type === "window") {
    const { messages } = element;
    // A line that has scrolled out of its window is not on screen. The page tells which have: see the window's drawing.
    const out = element.scrolledOut ?? (() => false);
    read.lines = messages ? messages.filter((message) => t >= message.at).map(({ text, typed, typedAt }) => (typed ? text.slice(0, Math.round(text.length * typedAt(t))) : text)) : element.lines.filter((line, i) => line.shown(t) && !out(i, t)).map((line) => line.textAt(t));
    read.text = read.lines.join("\n");
  }
  if (element.type === "cursor") read.text = element.name;
  if (element.type === "slug") read.text = `${element.name} · ${element.partAt(t)}`;
  return read;
}

// Whether an element changes on its own at a time: comes in, goes out, counts, or grows.
export const changing = (element, t) => element.shownAt(t) && element.windows.some(([a, b]) => b > a && t >= a && t <= b);

// ---- Drawing in the page. Only the display calls these.

const SVG = "http://www.w3.org/2000/svg";

function node(doc, tag, className, parent) {
  const made = doc.createElement(tag);
  if (className) made.className = className;
  parent?.appendChild(made);
  return made;
}

function svgNode(doc, tag, attrs, parent) {
  const made = doc.createElementNS(SVG, tag);
  for (const [key, value] of Object.entries(attrs)) made.setAttribute(key, String(value));
  parent?.appendChild(made);
  return made;
}

// How the parts of the newer elements are laid out, whatever the style: a marker bar sits behind its words, a
// window's lines keep to one row each, a slug spreads across its place. Every rule has no weight of its own
// (:where), so the style's look.css sets colors, fonts, and sizes over it.
const BASE_CSS = `
:where(.flat) .held { position: absolute; left: 0; top: 0; right: 0; bottom: 0; pointer-events: none; }
:where(.flat) .hl { position: relative; white-space: nowrap; }
:where(.flat) .hl-ink { position: absolute; left: 0; top: 0; right: 0; bottom: 0; padding: inherit; line-height: normal; white-space: nowrap; background: var(--marker, var(--accent)); color: var(--on-marker, var(--paper)); }
:where(.flat) .lined > .ln { display: block; white-space: nowrap; }
:where(.flat) .number .caption { white-space: pre-line; }
:where(.flat) .ln.gap { display: block; height: 0.3em; }
:where(.flat) .card { display: flex; flex-wrap: wrap; align-items: baseline; column-gap: 0.6em; align-self: flex-start; max-width: 100%; }
:where(.flat) .kind-divider { justify-content: center; }
:where(.flat) .kind-divider .body { position: relative; align-self: center; width: auto; }
:where(.flat) .divider-rule { position: absolute; left: 0; right: 0; top: 50%; height: 2px; background: currentColor; opacity: 0.3; }
:where(.flat) .window { overflow: hidden; }
:where(.flat) .video-frame { position: absolute; overflow: hidden; border-radius: var(--video-round, 0px); }
:where(.flat) .video-frame canvas { display: block; width: 100%; height: 100%; }
:where(.flat) .window .bar { display: flex; align-items: center; flex: none; white-space: nowrap; }
:where(.flat) .window .title { margin-left: auto; }
:where(.flat) .window .lines { flex: none; }
:where(.flat) .window .row { position: relative; display: flex; align-items: center; white-space: pre; }
:where(.flat) .window .row > * { position: relative; }
:where(.flat) .window .row > .mark-bar { position: absolute; left: 0; top: 0; right: 0; bottom: 0; background: var(--marker, var(--accent)); }
:where(.flat) .window .gutter { flex: none; min-width: 2ch; }
:where(.flat) .window .words { display: inline-flex; align-items: center; }
:where(.flat) .window .stub { display: flex; align-items: center; gap: 0.45em; }
:where(.flat) .window .stub i { display: block; height: 0.55em; background: currentColor; opacity: 0.5; }
:where(.flat) .window .strike { position: absolute; left: -0.2em; top: 50%; height: 3px; background: currentColor; }
:where(.flat) .window .caret { display: inline-block; width: 0.55em; height: 1em; background: var(--marker, var(--accent)); }
:where(.flat) .window .line-tag { margin-left: auto; }
:where(.flat) .window .row.kind-button .words { padding: 0.15em 0.8em; border: 3px solid currentColor; border-radius: 0.5em; transform-origin: 50% 50%; }
:where(.flat) .window .row.kind-button.pressed .words { background: var(--ink); border-color: var(--ink); color: var(--paper); }
:where(.flat) .window .sign { flex: none; width: 1.1em; height: 1.1em; stroke: currentColor; stroke-width: 4; }
:where(.flat) .window .chat { flex: none; display: flex; flex-direction: column; gap: 22px; padding: 28px 30px; font-size: 40px; line-height: 1.22; }
:where(.flat) .window .spot { position: relative; }
:where(.flat) .window .message { align-self: flex-start; max-width: 86%; }
:where(.flat) .window .message.side-right { align-self: flex-end; }
:where(.flat) .window .author { display: block; font-size: 32px; margin-bottom: 4px; opacity: 0.7; }
:where(.flat) .window .side-right .author { text-align: right; }
:where(.flat) .window .bubble { width: fit-content; padding: 0.4em 0.6em; border: 2px solid currentColor; white-space: pre-line; transform-origin: 0 100%; }
:where(.flat) .window .side-right .bubble { margin-left: auto; transform-origin: 100% 100%; background: var(--ink); border-color: var(--ink); color: var(--paper); }
:where(.flat) .window .bubble.dots { position: absolute; left: 0; top: 0; display: flex; gap: 0.3em; }
:where(.flat) .window .side-right .bubble.dots { left: auto; right: 0; }
:where(.flat) .window .bubble.dots i { display: block; width: 0.34em; height: 0.34em; border-radius: 50%; background: currentColor; }
:where(.flat) .window .bubble .stub { display: block; }
:where(.flat) .window .bubble .stub i { display: block; height: 0.5em; margin: 0.36em 0; background: currentColor; opacity: 0.4; }
:where(.flat) .window .bubble .thing { display: block; width: 4em; height: 3.2em; stroke: currentColor; stroke-width: 2; }
:where(.flat) .window .bubble .caret { position: absolute; width: 0.1em; }
:where(.flat) .window .strong { font-weight: 700; }
:where(.flat) .window .draft { flex: none; margin: auto 30px 28px; display: flex; align-items: center; gap: 18px; padding: 0.3em 0.5em; border: 2px solid currentColor; font-size: 40px; line-height: 1.22; }
:where(.flat) .window .draft .field { flex: 1; min-width: 0; display: grid; }
:where(.flat) .window .draft .field > * { grid-area: 1 / 1; }
:where(.flat) .window .draft .room { visibility: hidden; }
:where(.flat) .window .draft .caret { position: absolute; width: 0.1em; }
:where(.flat) .window .draft .send { flex: none; width: 1.3em; height: 1.3em; stroke: currentColor; stroke-width: 4; }
:where(.flat) .cursor { pointer-events: none; }
:where(.flat) .cursor .arrow { position: absolute; left: -4px; top: -4px; width: 64px; height: 76px; overflow: visible; fill: var(--tone); stroke: var(--paper); stroke-width: 2.4; transform-origin: 4px 4px; }
:where(.flat) .cursor .ring { position: absolute; left: -70px; top: -70px; width: 140px; height: 140px; border: 6px solid var(--tone); border-radius: 50%; }
:where(.flat) .cursor .name { position: absolute; left: 44px; top: 60px; padding: 0.1em 0.5em; background: var(--tone); color: var(--paper); font-size: 32px; line-height: 1.3; white-space: nowrap; }
:where(.flat) .cursor .name.side-left { left: auto; right: -6px; top: 84px; }
:where(.flat) .cursor .caret { position: absolute; left: 0; top: 0; width: 6px; height: 1em; background: var(--tone); }
:where(.flat) .cursor.kind-caret .name { left: 28px; top: 0; }
:where(.flat) .cursor.kind-caret .name.side-left { left: auto; right: 8px; top: 0; }
:where(.flat) .slug-bar { display: flex; justify-content: space-between; align-items: flex-start; white-space: nowrap; }
:where(.flat) .chart-units svg { display: block; overflow: visible; }
:where(.flat) .chart-units .cell { fill: none; stroke: currentColor; stroke-width: 2; opacity: 0.35; }
:where(.flat) .chart-units .cell.on { fill: var(--tone, currentColor); stroke: none; opacity: 1; }
`;

function baseStyle(doc) {
  if (doc.querySelector("style[data-flat-world]")) return;
  const style = doc.createElement("style");
  style.dataset.flatWorld = "";
  style.textContent = BASE_CSS;
  doc.head.prepend(style);
}

// Builds the page nodes of every element once. Each returns pose(t), which sets everything it shows from t.
export function mountElements(planned, host, doc, motion) {
  baseStyle(doc);
  const byId = new Map(planned.map((element) => [element.id, element]));
  // What each window holds stands in a layer of its own right above it, so whatever lies over the window lies over
  // what it holds too. The layer comes, goes, and leans as the window does.
  const layers = new Map();
  const layerOf = (holder) => {
    if (!layers.has(holder)) {
      const layer = node(doc, "div", "held", null);
      layer.style.transformOrigin = `${holder.box.left + holder.box.width / 2}px ${holder.box.top + holder.box.height / 2}px`;
      layers.set(holder, layer);
    }
    return layers.get(holder);
  };
  // Cursors are drawn last, over everything, and posed last: they go by what the others show at that moment.
  // Videos of the whole frame are drawn first, under everything, in the order the scene lists them.
  const order = [...planned.filter((element) => element.whole), ...planned.filter((element) => !element.whole && element.type !== "cursor"), ...planned.filter((element) => element.type === "cursor")];
  const items = order.map((element) => {
    const { box } = element;
    const holder = element.on !== null && byId.get(element.on)?.type === "window" ? byId.get(element.on) : null;
    const el = node(doc, "div", `el ${element.type} tone-${element.tone} align-${element.align} valign-${element.valign}`, holder ? layerOf(holder) : host);
    if (element.size) el.classList.add(`size-${element.size}`);
    if (element.kind) el.classList.add(`chart-${element.kind}`);
    if (element.fill) el.classList.add(`fill-${element.fill}`);
    el.dataset.element = element.id;
    Object.assign(el.style, { left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`, height: `${box.height}px` });
    if (element.tilt) el.style.transformOrigin = "50% 50%";
    const draw = DRAW[element.type](element, el, doc, motion);
    // The part of the element that holds its content, measured by the checks to see it fits its place.
    const content = draw.content ?? el;
    // Where the element puts ink on the page at the moment it was last posed, as boxes in pixels of the frame:
    // the words, digits, bars, and lines themselves, not the empty part of its place. A solid block is all ink.
    const ink = () => {
      if (el.style.display === "none") return [];
      const nodes = element.fill ? [el] : draw.ink ? draw.ink() : [content];
      return nodes.map((item) => item.getBoundingClientRect()).filter((box) => box.width > 0 && box.height > 0);
    };
    function pose(t) {
      const state = poseOf(element, t, motion);
      const layer = layers.get(element);
      if (layer) {
        layer.style.display = state.visible > 0 ? "" : "none";
        layer.style.opacity = state.visible > 0 ? state.opacity.toFixed(4) : "0";
        layer.style.transform = state.transform ?? "";
      }
      el.style.display = state.visible > 0 ? "" : "none";
      if (state.visible <= 0) return state;
      el.style.opacity = state.opacity.toFixed(4);
      el.style.transform = state.transform;
      el.style.clipPath = state.clip;
      draw.pose(t, state);
      return state;
    }
    // Where the element lays the style's marker color as a solid, at the moment it was last posed: a solid block
    // of accent, marker bars behind words, marked lines, filled squares in the accent tone. Each is { box, share },
    // a box in pixels of the page and how much of it is covered, or { area }, in pixels of the frame.
    const marker = () => {
      if (el.style.display === "none") return [];
      if (element.fill === "accent") return [{ box: el.getBoundingClientRect(), share: 1 }];
      return draw.marker ? draw.marker() : [];
    };
    // The words and shapes of the element that nothing may cover, at the moment it was last posed, as boxes in
    // pixels of the picture before it leans. Whole nodes; the lines of the words in them when they hold words only.
    // With plates false, the words alone, without the card or bubble they stand on.
    const words = ({ plates = true } = {}) => (el.style.display === "none" ? [] : atRest(item, () => (draw.words ? draw.words() : draw.ink ? draw.ink() : [content]).flatMap((part) => lineBoxes(part, host, plates))));
    const item = { element, el, holder: holder ? layerOf(holder) : null, content, pose, ink, marker, words, parts: draw };
    return item;
  });
  for (const [holder, layer] of layers) {
    const { el } = items.find((item) => item.element === holder);
    el.style.transformOrigin = "50% 50%";
    el.after(layer);
  }
  for (const item of items) item.parts.link?.(items, host);
  return items;
}

// The boxes of a node in pixels of the picture: of each line of its words, or of the node when it holds no words.
// A card or a bubble is one box, unless plates is false: then only the lines of its words.
function lineBoxes(part, host, plates = true) {
  const frame = host.getBoundingClientRect();
  const scale = frame.width / (host.offsetWidth || frame.width || 1) || 1;
  const range = part.ownerDocument.createRange();
  // A plate, a drawing, or a row of blank bars is one box; words are the lines they stand in, however wide their node.
  const rects = [];
  if (!(plates && part.matches(".bubble, .card")) && part.textContent.trim() && !part.querySelector("svg")) {
    const walker = part.ownerDocument.createTreeWalker(part, 4);
    while (walker.nextNode()) {
      if (!walker.currentNode.data.trim()) continue;
      range.selectNodeContents(walker.currentNode);
      rects.push(...range.getClientRects());
    }
  } else rects.push(part.getBoundingClientRect());
  return rects
    .filter((rect) => rect.width > 0 && rect.height > 0)
    .map((rect) => ({ left: (rect.left - frame.left) / scale, top: (rect.top - frame.top) / scale, right: (rect.right - frame.left) / scale, bottom: (rect.bottom - frame.top) / scale }));
}

// Measures an element where it stands at rest, before it leans: shown for the measure if it is off screen, unseen,
// and put back as it was.
export function atRest(item, measure) {
  const nodes = [item.el, item.holder].filter(Boolean);
  const kept = nodes.map(({ style }) => [style.transform, style.display, style.visibility]);
  for (const { style } of nodes) {
    style.transform = "none";
    if (style.display === "none") Object.assign(style, { display: "", visibility: "hidden" });
  }
  const found = measure();
  nodes.forEach(({ style }, i) => {
    [style.transform, style.display, style.visibility] = kept[i];
  });
  return found;
}

// The page position of a node inside the picture, as laid out, before any element is moved in or out: offsets add
// up to the picture's node, and transforms don't count.
export function restingBox(item, host) {
  let left = 0;
  let top = 0;
  for (let at = item; at && at !== host; at = at.offsetParent) {
    left += at.offsetLeft;
    top += at.offsetTop;
  }
  return { left, top, width: item.offsetWidth, height: item.offsetHeight };
}

const DRAW = {
  text(element, el, doc) {
    if (element.kind !== "plain") el.classList.add(`kind-${element.kind}`);
    if (element.face) el.classList.add(`face-${element.face}`);
    if (element.kind === "divider") node(doc, "div", "divider-rule", el);
    // A source card: a small tag word, then the source, in a box that fits its words.
    const card = element.kind === "source" ? node(doc, "div", "card", el) : null;
    if (card) node(doc, "span", "source-tag", card).textContent = element.tag;
    const body = node(doc, card ? "span" : "div", card ? "what" : "body", card ?? el);
    if (!element.rich) {
      body.textContent = element.text;
      return { content: card ?? body, pose() {} };
    }
    return drawRich(element, body, card, doc);
  },

  number(element, el, doc) {
    const value = node(doc, "div", "value", el);
    // The caption keeps its room while it is hidden, so the number doesn't jump when it comes in. Each caption
    // has a node of its own, put in the same place when it shows, so the engine reads two captions as two lines.
    // A caption with marked words is set as a text with them: each marked phrase on its bar, already drawn.
    const nodes = new Map();
    const make = (text) => {
      const made = node(doc, "div", "caption", null);
      const rich = element.captionRich[element.captions.indexOf(text)];
      const parts = rich ? drawRich({ rich, markAt: () => 1, carriedAt: () => false }, made, null, doc) : null;
      if (parts) parts.pose(0);
      else made.textContent = text;
      nodes.set(text, { node: made, parts });
      return made;
    };
    const first = element.captions.find(Boolean);
    let caption = first ? el.appendChild(make(first)) : null;
    let shownText = first ?? null;
    return {
      content: value,
      ink: () => (caption && Number(caption.style.opacity) > 0.5 ? [value, caption] : [value]),
      marker: () => (caption && Number(caption.style.opacity) > 0 ? (nodes.get(shownText).parts?.marker() ?? []) : []),
      pose(t) {
        value.textContent = element.textAt(t);
        if (!caption) return;
        const shown = element.captionAt(t);
        if (shown.text && shown.text !== shownText) {
          const next = nodes.get(shown.text)?.node ?? make(shown.text);
          caption.replaceWith(next);
          caption = next;
          shownText = shown.text;
        }
        caption.style.opacity = shown.shown.toFixed(3);
      },
    };
  },

  icon(element, el, doc) {
    const side = { left: "xMin", center: "xMid", right: "xMax" }[element.align] ?? "xMin";
    const svg = svgNode(doc, "svg", { viewBox: "0 0 48 48", fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", preserveAspectRatio: `${side}YMid meet` }, el);
    svg.innerHTML = ICONS[element.name] ?? ICONS.cross;
    const shapes = [...svg.children];
    for (const shape of shapes) shape.setAttribute("pathLength", "1");
    return {
      ink: () => shapes,
      pose(t, state) {
        for (const shape of shapes) {
          shape.style.strokeDasharray = state.draw < 1 ? "1 1" : "";
          shape.style.strokeDashoffset = state.draw < 1 ? (1 - state.draw).toFixed(4) : "";
        }
      },
    };
  },

  chart(element, el, doc) {
    if (element.kind === "units") return drawUnits(element, el, doc);
    return element.kind === "line" ? drawLine(element, el, doc) : drawBars(element, el, doc);
  },

  window(element, el, doc, motion) {
    const bar = node(doc, "div", "bar", el);
    el.classList.add(`holds-${element.holds}`);
    if (element.icon) shape(doc, element.icon, "sign", bar);
    for (let i = 0; i < 3; i++) node(doc, "i", "light", bar);
    node(doc, "span", "title", bar).textContent = element.title;
    if (element.holds === "chat") return drawChat(element, el, bar, doc);
    if (element.holds === "pane") return { content: bar, ink: () => [el], words: () => [bar.querySelector(".title")], rows: [], pose() {} };
    const body = node(doc, "div", "lines", el);
    const rows = element.lines.map((line) => {
      const row = node(doc, "div", `row kind-${line.kind}${line.tone ? ` tone-${line.tone}` : ""}`, body);
      if (line.kind === "gap") return { line, row };
      const markBar = line.mark ? node(doc, "div", "mark-bar", row) : null;
      // The marker lies under the words of its row, the tag's too. Where a tag leans, the engine looks at the corners
      // of its box, finds the marker there, and would count it as covering the tag.
      if (markBar) markBar.setAttribute("data-layout-allow-occlusion", "");
      const gutter = node(doc, "span", "gutter", row);
      gutter.textContent = GUTTERS[line.kind];
      const words = node(doc, "span", "words", row);
      // A line that changes may show blank bars at one time and words at another: each has its node.
      const changes = line.states.length > 1;
      let stubs = null;
      let tx = null;
      for (const state of line.states) {
        if (state.stub && !stubs) {
          // A line the source doesn't give: blank bars, never invented words.
          stubs = new Map();
        }
        if (state.stub && !stubs.has(state.stub)) {
          const stub = node(doc, "span", "stub", words);
          for (const width of state.stub) node(doc, "i", "", stub).style.width = `${width}ch`;
          stubs.set(state.stub, stub);
        }
        if (!state.stub && !tx) tx = node(doc, "span", "tx", words);
      }
      const strike = line.strike !== null ? node(doc, "span", "strike", words) : null;
      // A strike runs over its own words on purpose: the engine's check must not count it as covering them.
      if (strike) strike.setAttribute("data-layout-allow-occlusion", "");
      const caret = node(doc, "span", "caret", row);
      const tag = line.states.some((state) => state.tag) ? node(doc, "span", "line-tag", row) : null;
      if (tag) tag.textContent = line.tag;
      return { line, row, markBar, gutter, words, tx, stubs, strike, caret, tag, changes };
    });
    // Scrolling: how far the lines have moved up at a time, in pixels, from where each row stands in the layout. A
    // line that comes in below the room of the window moves them up as much as it needs, over the time the look takes
    // to bring an element in. Measured on the layout, which keeps every row in place from the start; until the fonts
    // are in, on every pose.
    const lines = rows.filter(({ line }) => line.kind !== "gap");
    let laid = null;
    const layout = () => {
      if (laid) return laid;
      const style = getComputedStyle(el);
      const room = el.clientHeight - parseFloat(style.paddingBottom);
      const top = body.offsetTop;
      const spans = rows.map(({ row }) => ({ top: row.offsetTop, bottom: row.offsetTop + row.offsetHeight }));
      // Each moment a line comes in, how far the lines must have moved by then. Within the slack the fit check allows,
      // nothing moves.
      let most = 0;
      const steps = rows
        .map(({ line }, i) => ({ at: line.at, need: line.kind === "gap" ? 0 : spans[i].bottom - room }))
        .sort((a, b) => a.at - b.at)
        .map((step) => {
          // The lines move up by whole rows: the first row left in view stands at the top of the room.
          if (step.need > 2) most = Math.max(most, Math.min(...spans.map((span) => span.top - top).filter((off) => off >= step.need - 2)));
          return { at: step.at, to: most };
        });
      const found = { room, top, spans, steps, scrolls: most > 0, height: body.offsetHeight };
      if (doc.fonts?.status === "loaded") laid = found;
      return found;
    };
    const offsetAt = (t) => {
      let off = 0;
      for (const step of layout().steps) {
        if (t < step.at) break;
        off = lerp(off, step.to, easeOut(progress(step.at, step.at + motion.enter, t)));
      }
      return off;
    };
    // Whether row i is out of the window's room at a time, wholly or in part: scrolled away above, not under anything.
    const outAt = (i, t) => {
      const { scrolls, spans, top } = layout();
      if (!scrolls) return false;
      return spans[i].top - offsetAt(t) < top - 1;
    };
    element.scrolledOut = (i, t) => outAt(i, t);
    let shown = [];
    return {
      content: body,
      ink: () => [el],
      // The name in the bar, and the words and tags of the lines shown and in view.
      words: () => [bar.querySelector(".title"), ...rows.flatMap(({ words, tx, tag, row }, i) => (!words || words.style.opacity === "0" || row.dataset.out ? [] : [tx && tx.style.display !== "none" ? tx : words, ...(tag && tag.style.opacity !== "0.000" ? [tag] : [])]))],
      rows,
      marker: () => shown,
      // Whether the window has more lines than room, so they scroll.
      scrolls: () => layout().scrolls,
      // When line i starts to leave the window, as it scrolls away, or null if it doesn't.
      leavesAt: (i) => {
        const { scrolls, spans, top, steps } = layout();
        if (!scrolls) return null;
        const step = steps.find((s) => spans[i].top - s.to < top - 1);
        return step ? step.at : null;
      },
      pose(t) {
        shown = [];
        const { scrolls, room, top, height } = layout();
        if (scrolls) {
          const off = offsetAt(t);
          body.style.transform = off ? `translateY(${(-off).toFixed(2)}px)` : "";
          // The lines show only in the window's room: what moves above it, past the bar, is cut off.
          const below = Math.max(0, height - (room - top) - off);
          body.style.clipPath = `inset(${off.toFixed(2)}px -80px ${below.toFixed(2)}px -80px)`;
        }
        rows.forEach(({ line, row, markBar, gutter, words, tx, stubs, strike, caret, tag, changes }, i) => {
          if (line.kind === "gap") return;
          const on = line.shown(t);
          const marked = line.markAt(t);
          const out = scrolls && outAt(i, t);
          row.dataset.out = out ? "1" : "";
          gutter.style.opacity = on ? "1" : "0";
          words.style.opacity = on ? "1" : "0";
          // A line keeps its row from the start, and until it shows, the row looks as a plain line's: the look of
          // its kind, such as the tint of an added line, comes in with its words. What every row has, such as the
          // rules of a page, stays from the start.
          const plain = { backgroundColor: "", backgroundImage: "", borderColor: "", boxShadow: "", outlineColor: "" };
          Object.assign(row.style, plain);
          if (!on && line.kind !== "plain") {
            const kind = `kind-${line.kind}`;
            row.classList.replace(kind, "kind-plain");
            const look = doc.defaultView.getComputedStyle(row);
            for (const key of Object.keys(plain)) plain[key] = look[key];
            row.classList.replace("kind-plain", kind);
          }
          Object.assign(row.style, plain);
          const now = changes ? line.stateAt(t) : null;
          if (now) {
            // A changed line: its words or its blank bars, its tone, and its tag as it is now.
            if (tx) tx.style.display = now.stub ? "none" : "";
            if (stubs) for (const [widths, stub] of stubs) stub.style.display = now.stub === widths ? "" : "none";
            row.className = row.className.replace(/ tone-\S+/g, "") + (now.tone ? ` tone-${now.tone}` : "");
            if (tag && tag.textContent !== now.tag) tag.textContent = now.tag;
          }
          if (tx) tx.textContent = line.textAt(t);
          caret.style.visibility = line.caretAt(t) ? "visible" : "hidden";
          // The strike overhangs its words by 0.2em at each end once drawn, and has no width before it starts.
          if (strike) strike.style.width = `calc((100% + 0.4em) * ${line.strikeAt(t).toFixed(4)})`;
          row.classList.toggle("struck", line.strikeAt(t) >= 1);
          if (markBar) {
            markBar.style.clipPath = `inset(0 ${(100 - marked * 100).toFixed(2)}% 0 0)`;
            markBar.style.visibility = marked > 0 ? "visible" : "hidden";
            if (marked > 0 && !out) shown.push({ box: row.getBoundingClientRect(), share: marked });
          }
          row.classList.toggle("on", marked >= 0.5);
          if (tag) {
            tag.style.opacity = line.tagShownAt(t).toFixed(3);
            // The tag stands at the row's far end, where the bar comes last: it keeps its colors from before the
            // row turned until the bar lies under all of it, or it would show its marked look on the bare window.
            const early = markBar && marked >= 0.5 && marked * row.offsetWidth < tag.offsetLeft + tag.offsetWidth;
            const kept = { color: "", backgroundColor: "", borderColor: "" };
            if (early) {
              row.classList.remove("on");
              const before = doc.defaultView.getComputedStyle(tag);
              for (const key of Object.keys(kept)) kept[key] = before[key];
              row.classList.add("on");
            }
            Object.assign(tag.style, kept);
          }
          if (line.kind === "button") {
            // A button gives under the press, and stays pressed: the look shows how.
            const pressed = line.pressAt(t);
            words.style.transform = pressed ? `scale(${(1 - 0.08 * pressed).toFixed(4)})` : "";
            row.classList.toggle("pressed", line.pressedAt(t));
          }
        });
      },
    };
  },

  cursor(element, el, doc) {
    Object.assign(el.style, { left: "0px", top: "0px", width: "0px", height: "0px" });
    if (element.caret) el.classList.add("kind-caret");
    const ring = node(doc, "i", "ring", el);
    // An arrow, or a caret: a bar as tall as the words it stands at.
    const arrow = element.caret ? null : svgNode(doc, "svg", { viewBox: "0 0 24 28", class: "arrow", "stroke-linejoin": "round" }, el);
    if (arrow) svgNode(doc, "path", { d: "M2 2 L2 23 L7.6 18.4 L11.4 26.4 L15.6 24.4 L11.9 16.6 L19 16 Z" }, arrow);
    const caret = element.caret ? node(doc, "i", "caret", el) : null;
    const tag = element.name ? node(doc, "span", `name side-${element.side}`, el) : null;
    if (tag) {
      tag.textContent = element.name;
      // On its way the name passes over words: the world's own check sees that it rests clear of them.
      tag.setAttribute("data-layout-ignore", "");
    }
    let items = [];
    let host = null;
    const byId = new Map();
    const pointOf = (stop) => {
      const item = items.find((other) => other.element.id === stop.to);
      if (!item) return { x: 0, y: 0 };
      const found = atRest(item, () => pointOn(item, stop, host, element.caret));
      return { ...leaned(item.element, found, byId), height: found.height };
    };
    // Whether the caret stands on a line that is being typed now: then it holds still and doesn't blink.
    const typing = (stop) => {
      const item = items.find((other) => other.element.id === stop.to);
      const row = stop.line !== undefined ? item?.parts.rows?.[stop.line] : null;
      return row?.caret?.style.visibility === "visible";
    };
    return {
      content: el,
      tag,
      ink: () => [arrow ?? caret],
      words: () => (tag ? [tag] : []),
      link(all, picture) {
        items = all;
        host = picture;
        for (const item of all) byId.set(item.element.id, item.element);
      },
      pose(t, state) {
        const { to, p } = element.wayAt(t);
        const end = pointOf(element.stops[to]);
        let at = end;
        if (p < 1) {
          // It comes in from below and beside its first stop, on the side away from the edge of the grid.
          const start = to > 0 ? pointOf(element.stops[to - 1]) : { x: end.x + (end.x > element.box.left + element.box.width / 2 ? -150 : 150), y: Math.min(end.y + 200, element.box.bottom - 160) };
          const [dx, dy] = [end.x - start.x, end.y - start.y];
          const length = Math.hypot(dx, dy) || 1;
          const bow = Math.min(length * BOW, BOW_MOST) * Math.sin(Math.PI * p);
          at = { x: start.x + dx * p + (dy / length) * bow, y: start.y + dy * p - (dx / length) * bow };
        }
        el.style.transform = `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px) ${state.transform}`.trim();
        const click = element.clickAt(t);
        if (arrow) arrow.style.transform = click === null ? "" : `scale(${(1 - 0.16 * Math.sin(Math.PI * Math.min(1, click * 2.2))).toFixed(3)})`;
        if (caret) {
          caret.style.height = end.height ? `${end.height.toFixed(1)}px` : "";
          // Resting, the caret blinks after half a second where it landed.
          const rest = t - Math.max(element.from, element.stops[to].at);
          const on = rest < 0.5 || typing(element.stops[to]) || Math.floor((rest - 0.5) * BLINK) % 2 === 0;
          caret.style.visibility = on ? "visible" : "hidden";
        }
        ring.style.opacity = click === null ? "0" : (1 - click).toFixed(3);
        ring.style.transform = `scale(${click === null ? 0 : lerp(0.2, 1, easeOut(click)).toFixed(3)})`;
        if (tag) tag.dataset.rests = p >= 1 && t >= element.stops[to].at ? "1" : "";
      },
    };
  },

  slug(element, el, doc) {
    const bar = node(doc, "div", "slug-bar", el);
    node(doc, "span", "name", bar).textContent = element.name;
    const part = node(doc, "span", "part", bar);
    return {
      content: bar,
      ink: () => [bar],
      pose(t) {
        part.textContent = element.partAt(t);
      },
    };
  },

  // A finished video file in a window. The engine plays the <video> tags it finds in the page by its own timing, so
  // the clip's video stays out of the page: each frame, the clip is sought to its frame for that moment and drawn on
  // a canvas in the window. Every frame of the video so shows one frame of the clip, the same on every render.
  video(element, el, doc) {
    const { window: win, box } = element;
    const frame = node(doc, "div", "video-frame", el);
    Object.assign(frame.style, { left: `${win.left - box.left}px`, top: `${win.top - box.top}px`, width: `${win.width}px`, height: `${win.height}px` });
    if (element.round !== null) frame.style.borderRadius = `${element.round}px`;
    const canvas = node(doc, "canvas", "", frame);
    const scale = doc.defaultView?.devicePixelRatio || 1;
    canvas.width = Math.round(win.width * scale);
    canvas.height = Math.round(win.height * scale);
    const tag = "video";
    const video = doc.createElement(tag);
    video.muted = true;
    video.preload = "auto";
    video.playsInline = true;
    const loaded = new Promise((resolve, reject) => {
      video.addEventListener("loadeddata", resolve, { once: true });
      video.addEventListener("error", () => reject(new Error(`Video "${element.id}" can't play "${element.src}": ${video.error?.message || "no such file, or a format the browser can't read"}. Put the file in the project's composition/ folder, as H.264 or VP9.`)), { once: true });
    });
    loaded.catch(() => {});
    video.src = element.src;
    video.load();
    let wanted = null;
    let drawn = null;
    const shown = {
      async ready() {
        if (wanted === null || el.style.display === "none") return;
        await loaded;
        const last = Math.max(0, Math.round(video.duration * VIDEO_FPS) - 1);
        const at = Math.min(wanted, last);
        if (at === drawn) return;
        // The middle of the frame, so the clip lands on it and not on the edge of the one before.
        const target = (at + 0.5) / VIDEO_FPS;
        if (video.currentTime !== target) {
          await new Promise((resolve) => {
            video.addEventListener("seeked", resolve, { once: true });
            video.currentTime = target;
          });
        }
        const crop = videoCrop(win, { width: video.videoWidth, height: video.videoHeight }, element.focus, element.zoom);
        canvas.getContext("2d").drawImage(video, crop.x, crop.y, crop.width, crop.height, 0, 0, canvas.width, canvas.height);
        drawn = at;
      },
    };
    VIDEOS.add(shown);
    return {
      content: frame,
      ink: () => [frame],
      // Words inside the clip are its picture: the checks see the window as a drawing.
      words: () => [],
      pose(t) {
        wanted = element.frameAt(t);
      },
    };
  },

  // The way out: a scene that needs a picture the ready elements can't make draws it itself, into this node.
  custom(element, el) {
    return {
      ink: () => [el],
      words: () => [...el.querySelectorAll("[data-words]")],
      pose(t) {
        element.draw(el, t, element.box);
      },
    };
  },
};

// A small drawn sign: one of the icons, in a node of its own.
function shape(doc, name, className, parent) {
  const svg = svgNode(doc, "svg", { viewBox: "0 0 48 48", fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round", class: className }, parent);
  svg.innerHTML = ICONS[name] ?? ICONS.cross;
  return svg;
}

// Words that come in letter by letter and keep the room of all of them from the start: every run of words in a node
// is cut in two, what is in and what is still to come. Returns how to show a share of them, and where they end now.
function drawTyped(doc, root) {
  const runs = [];
  const walker = doc.createTreeWalker(root, 4);
  while (walker.nextNode()) if (!walker.currentNode.parentElement.closest(".hl-ink")) runs.push(walker.currentNode);
  const parts = runs.map((text) => {
    const holder = doc.createElement("span");
    const shown = node(doc, "span", "", holder);
    const caret = node(doc, "i", "caret", holder);
    const rest = node(doc, "span", "", holder);
    rest.style.visibility = "hidden";
    const full = text.data;
    text.replaceWith(holder);
    return { full, shown, caret, rest };
  });
  const total = parts.reduce((sum, part) => sum + part.full.length, 0);
  return {
    show(share, typing) {
      let left = Math.round(total * share);
      let last = null;
      for (const part of parts) {
        const n = Math.max(0, Math.min(part.full.length, left));
        left -= part.full.length;
        part.shown.textContent = part.full.slice(0, n);
        part.rest.textContent = part.full.slice(n);
        if (n > 0 || !last) last = part;
      }
      for (const part of parts) part.caret.style.visibility = typing && part === last ? "visible" : "hidden";
    },
  };
}

// The last line of words in a node that can be seen, as a box on the page, or the node's own box.
function lastLine(part) {
  const range = part.ownerDocument.createRange();
  const walker = part.ownerDocument.createTreeWalker(part, 4);
  let box = null;
  while (walker.nextNode()) {
    const text = walker.currentNode;
    if (!text.data || getComputedStyle(text.parentElement).visibility === "hidden" || text.parentElement.closest(".hl-ink")) continue;
    range.selectNodeContents(text);
    const rects = [...range.getClientRects()].filter((rect) => rect.width > 0);
    if (rects.length) box = rects.at(-1);
  }
  return box;
}

// The point a cursor points at on an element, in pixels of the picture before the element leans. For a caret, the
// top of the place it stands at, and the height of the words there: after them, as a line's own caret stands.
function pointOn(item, stop, host, caret = false) {
  const { element, el, parts } = item;
  const frame = host.getBoundingClientRect();
  const scale = frame.width / (host.offsetWidth || frame.width || 1) || 1;
  const toPicture = (x, y) => ({ x: (x - frame.left) / scale, y: (y - frame.top) / scale });
  const tip = caret ? 0 : TIP;
  const atEdge = (rect, side) => ({ ...toPicture(side === "start" ? rect.left : rect.right, rect.top + rect.height * tip), height: rect.height / scale });
  const onBar = (rect, share) => ({ ...toPicture(rect.left + rect.width * share, rect.top + rect.height * tip), height: rect.height / scale });
  if (stop.x !== undefined || stop.y !== undefined) return { x: element.box.left + (stop.x ?? 0.5) * element.box.width, y: element.box.top + (stop.y ?? 0.5) * element.box.height };
  if (stop.send && parts.send) {
    const rect = parts.send.getBoundingClientRect();
    return toPicture(rect.left + rect.width * 0.5, rect.top + rect.height * 0.6);
  }
  if (stop.draft && parts.field) {
    const rect = lastLine(parts.field) ?? parts.field.getBoundingClientRect();
    return atEdge(rect, lastLine(parts.field) ? stop.edge : "start");
  }
  const row = stop.line !== undefined ? parts.rows?.[stop.line] : null;
  const holder = row ? row.parts ?? row : parts;
  if (stop.span !== undefined && holder.marks?.[stop.span]) {
    const { hl, ink } = holder.marks[stop.span];
    const drawn = stop.edge === "mark" ? 1 - Number(/inset\(0(?:px)? ([\d.]+)%/.exec(ink.style.clipPath)?.[1] ?? 0) / 100 : null;
    return drawn === null ? atEdge(hl.getBoundingClientRect(), stop.edge) : onBar(hl.getBoundingClientRect(), drawn);
  }
  if (row) {
    if (stop.edge === "mark" && row.markBar) {
      const share = row.markBar.style.visibility === "hidden" ? 0 : 1 - Number(/inset\(0(?:px)? ([\d.]+)%/.exec(row.markBar.style.clipPath)?.[1] ?? 0) / 100;
      return onBar(row.row.getBoundingClientRect(), share);
    }
    if (stop.edge === "strike" && row.strike) return atEdge(row.strike.getBoundingClientRect(), "end");
    // A button: its middle, unless the stop names an edge.
    if (row.line?.kind === "button" && !stop.edgeGiven) {
      const rect = row.words.getBoundingClientRect();
      return { ...toPicture(rect.left + rect.width / 2, rect.top + rect.height * (caret ? 0 : 0.6)), height: rect.height / scale };
    }
    // A caret after the words of a line stands where the line's own caret does, as tall.
    if (caret && row.caret && stop.edge === "end") {
      const rect = row.caret.getBoundingClientRect();
      return { ...toPicture(rect.left, rect.top), height: rect.height / scale };
    }
    const box = row.node;
    const rect = (row.tx && row.tx.textContent ? row.tx.getBoundingClientRect() : null) ?? (box ? lastLine(box) : null) ?? (row.words ?? box ?? row.row).getBoundingClientRect();
    return atEdge(rect, stop.edge);
  }
  // A text with no line named: the end of its last line of words. Any other element: its middle.
  const line = element.type === "text" ? lastLine(el) : null;
  return line ? atEdge(line, stop.edge) : { x: element.box.left + element.box.width / 2, y: element.box.top + element.box.height / 2 };
}

// A chat: the messages in their rows, the dots that run before one comes in, and the field below them.
function drawChat(element, el, bar, doc) {
  const body = node(doc, "div", "chat", el);
  const rows = element.messages.map((message) => {
    const row = node(doc, "div", `message side-${message.side}`, body);
    const author = message.name ? node(doc, "span", "author", row) : null;
    if (author) author.textContent = message.name;
    const spot = node(doc, "div", "spot", row);
    const bubble = node(doc, "div", `bubble${message.icon ? " sent" : ""}`, spot);
    if (message.icon) shape(doc, message.icon, "thing", bubble);
    let parts = null;
    let typed = null;
    let said = null;
    if (message.stub) {
      const stub = node(doc, "div", "stub", bubble);
      for (const width of message.stub) node(doc, "i", "", stub).style.width = `${width}ch`;
    } else if (message.text) {
      said = node(doc, "div", "said", bubble);
      if (message.said.rich) parts = drawRich(message.said, said, null, doc);
      else said.textContent = message.text;
      if (message.typed) typed = drawTyped(doc, said);
    }
    let dots = null;
    if (message.wait !== null) {
      dots = node(doc, "div", "bubble dots", spot);
      for (let i = 0; i < 3; i++) node(doc, "i", "", dots);
    }
    return { message, row, author, bubble, parts, typed, dots, node: said ?? bubble };
  });
  let field = null;
  let send = null;
  let typedDrafts = [];
  if (element.drafts) {
    const draft = node(doc, "div", "draft", el);
    field = node(doc, "div", "field", draft);
    // The field keeps the room of the longest words typed in it, or of one line.
    const room = node(doc, "span", "room", field);
    room.textContent = "\u00a0";
    typedDrafts = element.drafts.map((entry) => {
      const line = node(doc, "span", "", field);
      line.textContent = entry.text;
      return { entry, line, typed: drawTyped(doc, line) };
    });
    send = shape(doc, "arrow-up", "send", draft);
  }
  return {
    content: body,
    ink: () => [el],
    words: () => [
      bar.querySelector(".title"),
      ...rows.filter(({ bubble }) => bubble.style.visibility !== "hidden").flatMap(({ author, bubble }) => [...(author ? [author] : []), bubble]),
      ...typedDrafts.filter(({ line }) => line.style.visibility !== "hidden").map(({ line }) => line),
      ...(send ? [send] : []),
    ],
    marker: () => rows.flatMap(({ parts, bubble }) => (parts && bubble.style.visibility !== "hidden" ? parts.marker() : [])),
    rows,
    field,
    send,
    pose(t, state) {
      for (const { message, author, bubble, parts, typed, dots } of rows) {
        const p = message.inAt(t);
        bubble.style.visibility = p > 0 ? "" : "hidden";
        bubble.style.opacity = Math.min(1, p * 2.5).toFixed(3);
        bubble.style.transform = p > 0 && p < 1 ? `scale(${lerp(0.82, 1, backOut(p)).toFixed(4)})` : "";
        if (author) author.style.opacity = p > 0 || message.waitsAt(t) ? "" : "0";
        parts?.pose(t, state);
        typed?.show(message.typedAt(t), message.typed && t >= message.typed[0] && t < message.typed[1]);
        if (!dots) continue;
        dots.style.display = message.waitsAt(t) ? "" : "none";
        [...dots.children].forEach((dot, i) => {
          dot.style.opacity = (0.35 + 0.65 * Math.max(0, Math.sin(2 * Math.PI * (DOTS * (t - message.wait) - i / 5)))).toFixed(3);
        });
      }
      for (const { entry, line, typed } of typedDrafts) {
        line.style.visibility = entry.on(t) ? "" : "hidden";
        typed.show(entry.on(t) ? progress(entry.typed[0], entry.typed[1], t) : 0, entry.on(t) && (t < entry.typed[1] || Math.floor((t - entry.typed[1]) * BLINK) % 2 === 0));
      }
    },
  };
}

function drawBars(element, el, doc) {
  const rows = element.bars.map((bar) => {
    const row = node(doc, "div", `bar${bar.accent ? " accent" : ""}`, el);
    const head = node(doc, "div", "head", row);
    node(doc, "span", "name", head).textContent = bar.name;
    const amount = node(doc, "b", "amount", head);
    const track = node(doc, "div", "track", row);
    const fill = node(doc, "i", "fill", track);
    return { bar, row, amount, fill };
  });
  return {
    ink: () => rows.filter(({ row }) => Number(row.style.opacity) > 0.5).map(({ row }) => row),
    pose(t) {
      for (const { bar, row, amount, fill } of rows) {
        const grown = bar.grownAt(t);
        row.style.opacity = t >= bar.start ? Math.min(1, grown * 4).toFixed(3) : "0";
        // A bar never shrinks to nothing: the smallest one still shows as a sliver.
        fill.style.width = `${(Math.max(bar.share * grown, grown > 0 ? 0.008 : 0) * 100).toFixed(3)}%`;
        amount.textContent = formatNumber(bar.value, element.format);
        amount.style.opacity = bar.amountAt(t).toFixed(3);
      }
    },
  };
}

// Room above the line for the value at its head, and below it for the axis words.
const LINE_TOP = 120;
const LINE_BOTTOM = 70;

function drawLine(element, el, doc) {
  const { width, height } = element.box;
  const svg = svgNode(doc, "svg", { viewBox: `0 0 ${width} ${height}`, width, height, class: "plot" }, el);
  const plot = { left: 0, right: width - 14, top: LINE_TOP, bottom: height - LINE_BOTTOM };
  const x = (i) => lerp(plot.left, plot.right, i / (element.values.length - 1));
  const y = (value) => lerp(plot.bottom, plot.top, value / element.max);
  svgNode(doc, "line", { x1: 0, x2: width, y1: plot.bottom, y2: plot.bottom, class: "base" }, svg);
  const area = svgNode(doc, "polygon", { class: "area" }, svg);
  const trace = svgNode(doc, "polyline", { class: "trace", fill: "none" }, svg);
  const head = svgNode(doc, "circle", { r: 13, class: "dot" }, svg);
  const amount = node(doc, "div", "amount", el);
  const axis = node(doc, "div", "axis", el);
  node(doc, "span", "start", axis).textContent = element.start;
  node(doc, "span", "end", axis).textContent = element.end;
  return {
    content: amount,
    ink: () => [trace, head, amount, axis],
    pose(t) {
      const p = element.grownAt(t);
      const reach = p * (element.values.length - 1);
      const points = [];
      for (let i = 0; i <= Math.floor(reach); i++) points.push([x(i), y(element.values[i])]);
      if (reach % 1 > 1e-6) points.push([lerp(plot.left, plot.right, p), y(element.valueAt(p))]);
      if (points.length < 2) points.push([...points[0]]);
      const line = points.map(([px, py]) => `${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
      trace.setAttribute("points", line);
      const last = points.at(-1);
      area.setAttribute("points", `${line} ${last[0].toFixed(1)},${plot.bottom} ${plot.left},${plot.bottom}`);
      head.setAttribute("cx", last[0].toFixed(1));
      head.setAttribute("cy", last[1].toFixed(1));
      amount.textContent = formatNumber(element.valueAt(p), element.format);
      // The value stands over the head of the line and stays inside the element's place.
      const across = amount.offsetWidth;
      const left = Math.min(Math.max(last[0] - across + 20, 0), width - across);
      amount.style.transform = `translate(${left.toFixed(1)}px, ${Math.max(last[1] - LINE_TOP + 6, 0).toFixed(1)}px)`;
    },
  };
}

// A text with marked or strong words, or set line by line. Each marked phrase stands on a marker bar: a copy of its
// words on the bar takes the words' place, uncovered from left to right as the marker is drawn.
function drawRich(element, body, card, doc) {
  const { rich } = element;
  if (rich.broken) body.classList.add("lined");
  const marks = [];
  // On a line with a marker, the plain words stand in spans of their own: the engine's contrast check reads a
  // node's own words against everything behind the node's box, and the line's box holds the marker bar too.
  const put = (parent, part, own) => {
    if (part.strong) node(doc, "b", "strong", parent).textContent = part.text;
    else if (own) node(doc, "span", "pt", parent).textContent = part.text;
    else parent.append(doc.createTextNode(part.text));
  };
  for (const line of rich.lines) {
    const ln = node(doc, "span", line.gap ? "ln gap" : line.marked ? "ln marked" : "ln", body);
    let before = null;
    for (const part of line.parts) {
      const after = before;
      before = part.mark;
      if (part.mark === null) {
        // Punctuation right after a marked phrase, with no space between, hugs the phrase's words until the bar
        // is drawn: the room the bar takes past its words would read as a space before the bar is there.
        if (after !== null && /^[^\s]/.test(part.text)) marks[after].tight = true;
        put(ln, part, line.marked);
        continue;
      }
      if (!marks[part.mark]) {
        const hl = node(doc, "span", "hl", ln);
        const words = node(doc, "span", "hl-text", hl);
        // The engine's layout checks read the phrase on its bar, the copy that stays: the plain copy only stands in
        // until the marker reaches it, and counting both would see one phrase come and go.
        words.setAttribute("data-layout-ignore", "");
        const ink = node(doc, "span", "hl-ink", hl);
        // The bar may overhang the words beside its phrase by the room it takes: the engine must not count it as
        // covering them, as it doesn't count a window's marker as covering its row.
        ink.setAttribute("data-layout-allow-occlusion", "");
        marks[part.mark] = { hl, words, ink };
      }
      put(marks[part.mark].words, part);
      put(marks[part.mark].ink, part);
    }
  }
  let drawn = marks.map(() => 0);
  return {
    content: card ?? body,
    marks,
    marker: () => marks.map(({ hl }, i) => ({ box: hl.getBoundingClientRect(), share: drawn[i] })).filter((entry) => entry.share > 0),
    pose(t) {
      drawn = marks.map((_, i) => element.markAt(i, t));
      // The words stand twice: plain, where the marker hasn't reached yet, and on the bar, where it has. Each copy
      // shows only its own part, so no words ever lie under the bar.
      marks.forEach(({ words, ink }, i) => {
        const cut = (drawn[i] * 100).toFixed(2);
        ink.style.clipPath = `inset(0 ${(100 - drawn[i] * 100).toFixed(2)}% 0 0)`;
        ink.style.visibility = drawn[i] > 0 ? "visible" : "hidden";
        words.style.clipPath = drawn[i] > 0 ? `inset(0 0 0 ${cut}%)` : "";
        // A phrase whose marker has flown away leaves with it: the text it stood in is leaving too.
        words.style.visibility = drawn[i] >= 1 || element.carriedAt(i, t) ? "hidden" : "visible";
      });
      // The bar pushes the punctuation that hugs its phrase: it moves out only as far as the bar's edge has come
      // past the words, and stands where it stood before once the bar is drawn.
      marks.forEach((mark, i) => {
        if (!mark.tight) return;
        const style = doc.defaultView.getComputedStyle(mark.hl);
        if (mark.margin === undefined) mark.margin = parseFloat(style.marginRight) || 0;
        const room = parseFloat(style.paddingRight) || 0;
        const width = mark.hl.offsetWidth;
        const share = element.carriedAt(i, t) ? 1 : drawn[i];
        const push = room > 0 ? Math.min(Math.max(1 - ((1 - share) * width) / room, 0), 1) : 1;
        mark.hl.style.marginRight = push >= 1 ? "" : `${(mark.margin - room * (1 - push)).toFixed(2)}px`;
      });
    },
  };
}

// A field of units: squares in rows, the filled ones in the element's tone, the rest drawn as thin outlines. The
// field is as large as its place allows, every square the same, and sits in its place by align and valign.
function drawUnits(element, el, doc) {
  const { width, height } = element.box;
  const across = element.across;
  const down = Math.ceil(element.total / across);
  const step = Math.min(width / across, height / down);
  const left = element.align === "right" ? width - step * across : element.align === "center" ? (width - step * across) / 2 : 0;
  const top = element.valign === "bottom" ? height - step * down : element.valign === "middle" ? (height - step * down) / 2 : 0;
  // A square fills nine tenths of its step: the gap between squares stays even at every size.
  const side = step * 0.9;
  const svg = svgNode(doc, "svg", { viewBox: `0 0 ${width} ${height}`, width, height }, el);
  const field = svgNode(doc, "g", { class: "field" }, svg);
  const filled = [];
  for (let i = 0; i < element.total; i++) {
    const x = left + (i % across) * step;
    const y = top + Math.floor(i / across) * step;
    svgNode(doc, "rect", { x: x + 1, y: y + 1, width: side - 2, height: side - 2, class: "cell" }, field);
    filled.push(svgNode(doc, "rect", { x, y, width: side, height: side, class: "cell on" }, field));
  }
  let count = 0;
  return {
    ink: () => [field],
    marker: () => (element.tone === "accent" && count ? [{ area: count * side * side }] : []),
    pose(t) {
      count = element.filledAt(t);
      filled.forEach((cell, i) => {
        cell.style.display = i < count ? "" : "none";
      });
    },
  };
}
