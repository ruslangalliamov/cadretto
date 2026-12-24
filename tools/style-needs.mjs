// What a world expects from a style's look, and how to tell whether a style gives it. tools/styles.mjs reads this to
// check a style. "What a world expects from a style" in ARCHITECTURE.md says the same in words: change both together.
//
// Each need is { id, what, how, fallback }:
//   what      what the viewer sees, in plain words
//   how       how to tell the style gives it: css, class names that look.css must style;
//             material, a material the look's dress() returns; returns, a field of what dress() returns, such as
//             "glass" or "surface.cast";
//             exports, a name look.js exports
//   fallback  what the world draws when the style doesn't give it. A need with a fallback is never missing.
//   worlds    for a text of the stage, the worlds it works in, when not all: it follows a moving part, which only
//             the solid world has. In another world it is not asked of the style at all.

import { readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

// The text the stage draws over the picture. Its place is the stage's; its font and colors are the style's, in
// look.css. Without them a text has no look of its own. A counter, a readout, a measure, and a scale read a moving
// part of a solid picture, its turns, its speed, or its size in metres: a flat picture has none, so they are asked
// of solid styles only.
export const STAGE = [
  { id: "captions", what: "Captions: the words of the voice, word by word", how: { css: [".line", ".line .on"] } },
  { id: "label", what: "Label: a part's name on a leader line", how: { css: [".tag", ".leaders"] } },
  { id: "state", what: "State word: a second line under a label", how: { css: [".state"] } },
  { id: "counter", what: "Counter: how many times a part's event happened", how: { css: [".counter"] }, worlds: ["solid"] },
  { id: "readout", what: "Readout: how fast a part turns or goes", how: { css: [".readout"] }, worlds: ["solid"] },
  { id: "measure", what: "Measure: a dimension line between two points", how: { css: [".measured"] }, worlds: ["solid"] },
  { id: "step", what: "Step number: a part's place in the order of the work", how: { css: [".step"] } },
  { id: "big-number", what: "Big number: one number with its unit and a note", how: { css: [".placed.number"] } },
  { id: "board", what: "Board: short lines that hold for the whole shot", how: { css: [".placed.board"] } },
  { id: "scale", what: "Scale: how full, as a share and a bar", how: { css: [".placed.scale"] }, worlds: ["solid"] },
  { id: "title", what: "Title: large words at the top of the frame", how: { css: [".placed.title"] } },
  { id: "story", what: "Story line: a short phrase across the frame, without a plate", how: { css: [".placed.story"] } },
  { id: "fact", what: "Fact card: a thing's name and short lines about it", how: { css: [".placed.fact"] } },
  { id: "sides", what: "Two sides: the names of two things compared, and how each ends", how: { css: [".placed.side"] } },
];

// What each world expects from the look of a style that stands on it.
export const WORLDS = {
  // The solid world calls the look's dress(THREE, scene, { frame, cover, patch, metre, sun }), which lights the scene
  // and returns what the world builds parts from. A style gives as many materials of its own as it likes.
  // The world itself asks for only a few of them by name.
  solid: [
    { id: "dress", what: "Light, backdrop, and floor: dress() in look.js", how: { exports: ["dress"], returns: ["materials", "surface"] } },
    { id: "steel", what: "Steel: the material the world falls back on", how: { material: "steel" } },
    { id: "accent", what: "Accent: the part the voice is talking about", how: { material: "accent" } },
    { id: "glass", what: "Clear housing: glass edges and body, and the closed skin", how: { returns: ["glass"] } },
    { id: "webbing", what: "Webbing: cloth with its weave, for straps", how: { returns: ["webbing"], material: "soft" } },
    { id: "liquid", what: "Liquid in a vessel or a pipe", how: { material: "liquid" }, fallback: "drawn in steel" },
    { id: "flow", what: "Force marks: chevrons that show a pull or a push", how: { material: "flow" } },
    { id: "current", what: "Running dashes that show liquid flowing", how: { material: "current" }, fallback: "drawn in the force marks' material" },
    { id: "figure", what: "Figures: a person and a robot, in the style's own materials", how: { returns: ["figure"] }, fallback: "dressed in steel, cloth, and the accent" },
    { id: "print", what: "Words printed on parts", how: { css: [".print"] }, fallback: "in the font and color of the look's text" },
    { id: "floor", what: "Floor that takes the parts' own shadows", how: { returns: ["surface.cast"] }, fallback: "a soft contact shadow under the parts" },
    { id: "people", what: "People in shapes of the style's own", how: { returns: ["figure.parts"] }, fallback: "the world's own toy people" },
    { id: "drawn", what: "Drawing: parts drawn stroke by stroke", how: { returns: ["film.drawn"] }, fallback: "a part is in the picture whole as soon as any of it is drawn" },
    { id: "film", what: "Film: a lens, an open shutter, soft shadows, and a finish of the frame", how: { returns: ["film"] }, fallback: "one sharp pass" },
    { id: "screen", what: "Screens and window cards: a live window on a part's screen, or on a card over the picture", how: { exports: ["screen"], css: [".screen", ".screen .window", ".screen .bubble"] } },
  ],
  // The flat world draws its elements as the page: look.js cuts the frame into a grid and sets the pace, and
  // look.css gives each element its font, sizes, and colors. The world lays an element out by itself, but without
  // the style's rules it has no look.
  flat: [
    { id: "grid", what: "Grid and pace: look.js exports grid and motion", how: { exports: ["grid", "motion"] } },
    { id: "text", what: "Text in four sizes: display, title, body, note", how: { css: [".text", ".size-display", ".size-title", ".size-body", ".size-note"] } },
    { id: "faces", what: "Three faces: headline, plain words, program text", how: { css: [".face-body", ".face-code"] }, fallback: "one font for all three" },
    { id: "marker", what: "Marked words on a bar, and strong words", how: { css: [".hl"] }, fallback: "the world's plain bar in the accent color" },
    { id: "tones", what: "Tones: ink, accent, muted, and text on a solid block", how: { css: [".tone-ink", ".tone-accent", ".tone-muted", ".fill-accent", ".fill-ink"] } },
    { id: "number", what: "Number that counts, with its caption", how: { css: [".number", ".caption"] } },
    { id: "bars", what: "Bar chart", how: { css: [".chart-bars", ".bar"] } },
    { id: "line", what: "Line chart", how: { css: [".chart-line"] } },
    { id: "units", what: "Field of units: a share of a whole as squares", how: { css: [".chart-units"] } },
    { id: "icon", what: "Icons", how: { css: [".icon"] } },
    { id: "window", what: "Program window: a file or a terminal", how: { css: [".window"] } },
    { id: "chat", what: "Chat window: messages of two sides, and the field they are written in", how: { css: [".chat", ".bubble", ".draft"] }, fallback: "plain frames in the window's own color" },
    { id: "cursor", what: "Cursor: an arrow with a name that rides the words it works on", how: { css: [".cursor"] }, fallback: "a plain arrow in the tone" },
    { id: "source", what: "Source card", how: { css: [".kind-source"] } },
    { id: "divider", what: "Divider: a rule with a word on it", how: { css: [".kind-divider"] } },
    { id: "slug", what: "Slug: the story's short name across the top", how: { css: [".slug"] } },
  ],
};

// What a style on this world is asked for, and the texts of the stage that don't work in this world.
export function needsOf(world) {
  const applies = (need) => !need.worlds || need.worlds.includes(world);
  return { needs: [...WORLDS[world], ...STAGE.filter(applies)], unused: STAGE.filter((need) => !applies(need)) };
}

// Whether look.css styles a selector: every class of the selector stands in one rule's selector, in that order.
function styles(css, selector) {
  const classes = selector.match(/\.[\w-]+/g) ?? [];
  const pattern = new RegExp(classes.map((name) => `\\${name.replace(/-/g, "\\-")}(?![\\w-])`).join("[^{}]*?"));
  const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/[^{}]+\{/g) ?? [];
  return rules.some((rule) => pattern.test(rule));
}

// Which needs a style gives. look: { css, exports, dressed }: the text of look.css, the names look.js exports, and
// what dress() returned for a solid look. Returns { gives: Set of ids, missing: [need], falls: [need], lacks }.
// lacks says, for each need not given, which of its parts the style doesn't have.
export function inspect(needs, look) {
  const gives = new Set();
  const lacks = {};
  for (const need of needs) {
    const absent = [];
    for (const selector of need.how.css ?? []) if (!styles(look.css, selector)) absent.push(selector);
    for (const name of need.how.exports ?? []) if (!look.exports.includes(name)) absent.push(`${name} in look.js`);
    for (const field of need.how.returns ?? []) if (field.split(".").reduce((value, name) => value?.[name], look.dressed) === undefined) absent.push(`${field} from dress()`);
    if (need.how.material && !look.dressed?.materials?.[need.how.material]) absent.push(`material "${need.how.material}"`);
    if (absent.length) lacks[need.id] = absent;
    else gives.add(need.id);
  }
  const missing = needs.filter((need) => !gives.has(need.id) && !need.fallback);
  const falls = needs.filter((need) => !gives.has(need.id) && need.fallback);
  return { gives, missing, falls, lacks };
}

// What the style's look gives, read from its files in a copy of the picture's parts (composition/assets of a
// video, or of a picture made for the check): the text of look.css, the names look.js exports, and, for a solid look, what dress() returns.
export async function readLook(assets, world) {
  const url = (path) => pathToFileURL(join(assets, path)).href;
  const css = readFileSync(join(assets, "look", "look.css"), "utf8");
  const look = await import(url("look/look.js"));
  const found = { css, exports: Object.keys(look), dressed: null };
  if (world === "solid" && typeof look.dress === "function") {
    const THREE = await import(url("world/vendor/three-path-tracer.min.js"));
    const { areas } = await import(url("stage/frame.js"));
    const { patch } = await import(url("world/world.js"));
    // Given all the world gives, as before a scene is built: no size of a metre yet, and the sun where the style puts it.
    found.dressed = look.dress(THREE, new THREE.Scene(), { frame: areas({}), cover: true, patch, metre: () => null, sun: () => null });
  }
  return found;
}
