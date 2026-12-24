// Windows: the ready elements of elements.js anywhere but the flat world's own page. The solid world shows them on a
// screen of a part, and the stage on a card that stands in a place of the frame. A scene describes them as data with
// the same fields as in the flat world, on a page of its own, and they keep the voice's time. How they look is the
// style's: a style that can show them gives `screen` in its look.js and the look of `.screen` in its look.css.
//
// This file plans a window's elements, puts them in a node of the page, measures how large its words are, and holds
// what the voice says about them: shows() and claimShows(), as in the flat world. Planning is pure: it runs outside
// the page too. Only mountWindow() and capOf() use the page.
import { MOTION, PANE, createGrid, formatNumber, mountElements, planElements, readOf } from "./elements.js";

// The least height of a capital letter, in pixels of the frame, that a phone shows readably. Smaller words on a
// screen or a card the voice relies on don't count as shown.
export const READABLE = 20;

// The grid of a window's page when the style's look says nothing else: six columns and six rows, edge to edge.
const GRID = { columns: 6, rows: 6, gutter: 0 };

// Plans the elements of one window on a page of [width, height] pixels. look: what the style's look.js gives as
// screen, or nothing, and then the style can't show windows. grid: the scene's own grid for this window, over the
// look's. clock: { beat, mark, word } of the video. name: how messages call this window.
export function planWindow({ elements, page, look, grid, timing, clock, name }) {
  if (!look) {
    throw new Error(`${name} needs the style's look for screens, and this style has none: its look.js gives no screen. Only a style whose style.md says it shows screens can show a window on a screen or a card.`);
  }
  const [width, height] = page;
  if (!(width >= 100 && height >= 100)) throw new Error(`${name} has a page of ${width} by ${height} pixels. Give it at least 100 by 100.`);
  const frame = { SAFE: { left: 0, top: 0, right: width, bottom: height }, FRAME: { width, height } };
  const motion = { ...MOTION, ...(look.motion ?? {}) };
  const pane = { ...PANE, ...(look.pane ?? {}) };
  const kit = { timing, ...clock, grid: createGrid(frame, { ...GRID, ...(look.grid ?? {}), ...(grid ?? {}) }), motion, pane };
  const list = typeof elements === "function" ? elements(kit) : elements;
  if (!Array.isArray(list) || !list.length) throw new Error(`${name} needs elements: a list of the ready elements of the flat world, placed on the window's grid.`);
  // A video draws its clip on a canvas of the page, which a screen of a part or a card doesn't carry.
  const video = list.find((item) => item?.type === "video");
  if (video) throw new Error(`${name} holds video "${video.id ?? "video"}". A video in a window plays only in the flat world's own picture, not on a screen of a part or on a card: put it in the scene of a flat style.`);
  const { elements: planned, issues } = planElements({ elements: list }, kit);
  return { planned, issues: issues.map((issue) => `${name}: ${issue}`), kit, motion, page: [width, height] };
}

// Puts a planned window's elements in host, a node of the page, and returns pose(t), which sets what it shows then.
export function mountWindow(plan, host) {
  const items = mountElements(plan.planned, host, document, plan.motion);
  return {
    items,
    pose(t) {
      for (const item of items) item.pose(t);
    },
  };
}

// How tall a capital letter of the window's words is, in pixels of its page, as the window is posed now: the size
// most of its shown words are set in. null when it shows no words.
const capCache = new Map();
let measurer = null;
export function capOf(host) {
  const count = new Map();
  const walker = host.ownerDocument.createTreeWalker(host, 4);
  while (walker.nextNode()) {
    const text = walker.currentNode;
    const letters = text.data.replace(/\s+/g, "").length;
    if (!letters || !text.parentElement.getClientRects().length) continue;
    const look = getComputedStyle(text.parentElement);
    if (look.visibility === "hidden") continue;
    const font = `${look.fontStyle} ${look.fontWeight} ${look.fontSize} ${look.fontFamily}`;
    count.set(font, (count.get(font) ?? 0) + letters);
  }
  if (!count.size) return null;
  const [font] = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
  if (!capCache.has(font)) {
    measurer ??= host.ownerDocument.createElement("canvas").getContext("2d");
    measurer.font = font;
    capCache.set(font, measurer.measureText("H").actualBoundingBoxAscent);
  }
  return capCache.get(font);
}

// shows() and claimShows() over windows. find(id) gives { element, motion, legible(t) } for an element's id, or
// throws. legible(t), if given, says whether the window can be read at t, as { ok, why }: a claim about a window
// that can't be read is false, as a number off screen is.
//   shows(id, t)    what element id shows a viewer at time t: { visible, text, value, settled, caption, bars, lines }.
//   claimShows(id, expected, at, { until, within, says })
//                   a claim that element id shows expected at a time, or all the time from at to until: a number
//                   for a number or a line (its value, to within `within`, by default half its last shown digit),
//                   or the key or text of a label for a text, or for a window one of its lines or messages, whole.
//                   A number must have landed: a count still running doesn't show its value yet.
export function windowClaims({ find, timing }) {
  const claimed = new Set();
  const shows = (id, t) => {
    const { element, motion } = find(id);
    return readOf(element, t, motion);
  };
  function claimShows(id, expected, at, options = {}) {
    if (typeof expected !== "number" && typeof expected !== "string") throw new Error(`claimShows("${id}") needs a number or a label key to expect.`);
    claimed.add(id);
    let seen = null;
    const wanted = () => {
      if (typeof expected === "string") return `"${timing.labels?.[expected] ?? expected}"`;
      const format = find(id).element.format;
      return format ? formatNumber(expected, format) : String(expected);
    };
    return {
      at,
      until: options.until,
      holds(t) {
        const read = shows(id, t);
        seen = !read.visible ? "it isn't on screen yet, or is leaving" : read.settled === false ? `it is still counting, at ${read.text}` : `it shows ${read.text || "nothing"}`;
        if (!read.visible || read.settled === false) return false;
        let ok;
        if (typeof expected === "string") {
          const words = timing.labels?.[expected] ?? expected;
          ok = read.text === words || Boolean(read.lines?.includes(words));
        } else if (read.value === null) ok = false;
        else {
          const decimals = find(id).element.format?.decimals ?? 0;
          const within = options.within ?? 0.5 * 10 ** -decimals;
          ok = Math.abs(read.value - expected) <= within + 1e-9;
        }
        if (!ok) return false;
        const legible = find(id).legible?.(t);
        if (legible && !legible.ok) {
          seen = `it can't be read then: ${legible.why}`;
          return false;
        }
        return true;
      },
      // The message names what the screen showed when the claim failed.
      get says() {
        const what = options.says ?? `"${id}" shows ${wanted()}`;
        return seen ? `${what}, but ${seen}` : what;
      },
    };
  }
  return { shows, claimShows, claimed };
}
