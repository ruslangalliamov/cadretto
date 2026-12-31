// Where the 30 square meters of a small flat go: a piece of an ordinary video, with its captions. The plan is whole
// from the first frame. The view goes to the bathroom and the hall, comes back for the furniture, and what is left of
// the floor lights up under a walk through the flat. Each part that is taken stays hatched, so the rest is seen.
import { AREAS, BATH, HALL, LONG, PIECES, ROOM, WALL, WIDE } from "./flat.js";

const n = Math.round;
export const seconds = 14;
export const captions = [
  { at: 0, text: `${n(AREAS.whole)} square meters on paper` },
  { at: 2.7, text: `The bathroom takes ${n(AREAS.bath)}` },
  { at: 5.3, text: `The hall takes ${n(AREAS.hall)}` },
  { at: 7.9, text: `Furniture takes ${n(AREAS.things)}` },
  { at: 10.6, text: `That leaves ${n(AREAS.free)}` },
];

// Pixels in a metre when the whole flat is in view, and where the middle of the view stands in the frame.
const M = 147;
const MIDDLE = [560, 690];
// The border of the sheet: the drawing never runs over it.
const EDGE = [28.5, 28.5, 1023, 1863];
// The views: what stands in the middle, in metres, and how much larger it is than in the whole plan.
const WHOLE = { x: WIDE / 2, y: LONG / 2, zoom: 1 };
const VIEWS = [
  [0, 0.1, WHOLE],
  [2.3, 1.1, { x: 0.93, y: 5, zoom: 2.15 }],
  [4.95, 0.95, { x: 2.7, y: 5, zoom: 2.15 }],
  [7.45, 1.15, WHOLE],
];
// When everything goes back to the plain plan the clip starts on.
const BACK = 13.1;

export function createWorld(kit) {
  const S = kit.style;
  const { pen, lerp, clamp } = S;
  const px = (v) => v * M;
  const pts = (list) => list.map(([x, y]) => [px(x), px(y)]);
  const box = ([x, y, w, h], r = 0) => S.block(px(x), px(y), px(w), px(h), px(r));

  function view(t) {
    let now = VIEWS[0][2];
    for (const [at, over, next] of VIEWS.slice(1)) {
      const p = pen(t, at, over);
      now = { x: lerp(now.x, next.x, p), y: lerp(now.y, next.y, p), zoom: now.zoom * (next.zoom / now.zoom) ** p };
    }
    return now;
  }

  // A part of the floor: warm while the words are about it, then plainly hatched, as taken.
  function taken(ctx, shape, t, at, until) {
    const warm = pen(t, at, 0.7);
    const cold = pen(t, until, 0.5);
    const gone = 1 - pen(t, BACK, 0.7);
    if (warm > 0 && cold < 1) {
      ctx.save();
      ctx.globalAlpha *= 1 - cold;
      S.wash(ctx, shape, { color: "accent", share: 0.26 * warm });
      S.hatch(ctx, shape, { color: "accent", gap: 17, weight: "fine", p: warm });
      ctx.restore();
    }
    if (cold > 0) S.hatch(ctx, shape, { gap: 15, alpha: 0.55 * cold * gone });
  }

  function walls(ctx) {
    const o = -WALL;
    const [r, b] = [WIDE + WALL, LONG + WALL];
    S.section(ctx, pts([[1.55, o], [o, o], [o, b], [2.25, b], [2.25, LONG], [0, LONG], [0, 0], [1.55, 0]]), { weight: "main", gap: 11 });
    S.section(ctx, pts([[3.85, o], [r, o], [r, b], [3.15, b], [3.15, LONG], [WIDE, LONG], [WIDE, 0], [3.85, 0]]), { weight: "main", gap: 11 });
    for (const wall of [[[0, 3.8], [2, 3.8], [2, 4.5], [1.9, 4.5], [1.9, 3.9], [0, 3.9]], [[1.9, 5.2], [2, 5.2], [2, 6], [1.9, 6]], [[3.4, 3.9], [3.5, 3.9], [3.5, 6], [3.4, 6]]]) S.section(ctx, pts(wall), { gap: 9, turn: -45 });
    // The window: its two faces and the glass.
    for (const [y, weight] of [[o, "part"], [o / 2, "fine"], [0, "part"]]) S.line(ctx, pts([[1.55, y], [3.85, y]]), { weight });
  }

  // A door: its leaf, turned open by `open` from 0 to 1, and the way it swings.
  function door(ctx, [x, y], long, from, turn, open) {
    const end = (share) => {
      const a = ((from + turn * share) * Math.PI) / 180;
      return [x + long * Math.sin(a), y - long * Math.cos(a)];
    };
    S.line(ctx, pts(Array.from({ length: 25 }, (_, i) => end(i / 24))), { weight: "hair" });
    S.solid(ctx, S.limb(pts([[x, y], end(open)]), 4), { weight: "part" });
  }

  function bathroom(ctx, t, T) {
    // The bath with its water, the basin, and the toilet.
    S.solid(ctx, box([0.03, 4.28, 0.7, 1.7], 0.05));
    const tub = box([0.11, 4.38, 0.54, 1.5], 0.24);
    S.solid(ctx, tub, { weight: "fine" });
    S.liquid(ctx, tub, { drift: 46 * Math.sin(T * 2) });
    S.solid(ctx, S.oval(px(0.38), px(5.7), px(0.035)), { weight: "fine" });
    S.solid(ctx, box([0.98, 3.93, 0.62, 0.44], 0.05));
    S.solid(ctx, S.oval(px(1.29), px(4.17), px(0.21), px(0.14)), { weight: "fine" });
    S.solid(ctx, S.limb(pts([[1.29, 3.98], [1.29, 4.1]]), px(0.022)), { weight: "fine" });
    S.solid(ctx, box([1.12, 5.79, 0.42, 0.18], 0.03));
    S.solid(ctx, S.oval(px(1.33), px(5.53), px(0.19), px(0.27)));
    S.line(ctx, S.oval(px(1.33), px(5.52), px(0.12), px(0.18)), { weight: "fine", closed: true });
  }

  // The things of the room. Each is drawn plain; warm: how much of it is ruled again in the warm color.
  const DETAILS = {
    desk(ctx) {
      S.solid(ctx, box([2.45, 0.12, 0.5, 0.32], 0.02), { weight: "fine" });
      S.line(ctx, pts([[2.45, 0.35], [2.95, 0.35]]), { weight: "hair" });
    },
    seat: (ctx) => S.line(ctx, S.arc(px(2.675), px(0.84), px(0.16), 100, 260), { weight: "fine" }),
    bed(ctx) {
      for (const y of [0.85, 1.6]) S.solid(ctx, box([0.1, y, 0.42, 0.65], 0.1), { weight: "fine" });
      S.line(ctx, S.curve(pts([[0.72, 0.75], [0.76, 1.2], [0.7, 1.7], [0.74, 2.35]])), { weight: "fine" });
      S.line(ctx, S.curve(pts([[0.95, 0.75], [1, 1.2], [0.94, 1.7], [0.98, 2.35]])), { weight: "hair" });
    },
    night: (ctx) => S.line(ctx, S.oval(px(0.2), px(2.62), px(0.11)), { weight: "fine", closed: true }),
    wardrobe(ctx) {
      S.line(ctx, pts([[0.06, 3.5], [1.54, 3.5]]), { weight: "hair" });
      for (let i = 0; i < 9; i++) S.line(ctx, pts([[0.16 + i * 0.16, 3.32], [0.13 + i * 0.16 + 0.05 * S.hash(i), 3.68]]), { weight: "hair" });
    },
    sofa(ctx) {
      S.line(ctx, pts([[4.78, 0.62], [4.78, 1.98]]), { weight: "fine" });
      for (const y of [0.62, 1.3, 1.98]) S.line(ctx, pts([[4.18, y], [4.78, y]]), { weight: "fine" });
    },
    table: (ctx) => S.line(ctx, S.oval(px(4.62), px(2.9), px(0.15)), { weight: "fine", closed: true }),
    chair: (ctx) => S.line(ctx, pts([[3.87, 2.72], [3.87, 3.07]]), { weight: "fine" }),
    kitchen(ctx) {
      for (const y of [4.45, 5.4]) S.line(ctx, pts([[4.4, y], [5, y]]), { weight: "fine" });
      S.line(ctx, box([4.5, 3.78, 0.36, 0.5], 0.05), { weight: "fine", closed: true });
      for (const [x, y] of [[4.56, 4.7], [4.82, 4.7], [4.56, 5.1], [4.82, 5.1]]) S.line(ctx, S.oval(px(x), px(y), px(0.09)), { weight: "fine", closed: true });
      S.line(ctx, pts([[4.4, 5.4], [5, 6]]), { weight: "hair" });
      S.line(ctx, pts([[5, 5.4], [4.4, 6]]), { weight: "hair" });
    },
  };
  const ROUND = { bed: 0.05, sofa: 0.12, seat: 0.12, chair: 0.05, night: 0.03 };
  const ORDER = ["bed", "night", "wardrobe", "desk", "seat", "sofa", "table", "chair", "kitchen"];

  function furniture(ctx, t) {
    for (const [i, name] of ORDER.entries()) {
      const shape = box(PIECES[name], ROUND[name]);
      const warm = pen(t, 8.15 + i * 0.17, 0.5);
      const cold = pen(t, 10.45, 0.5);
      const gone = 1 - pen(t, BACK, 0.7);
      S.solid(ctx, shape);
      if (warm > 0 && cold < 1) {
        S.wash(ctx, shape, { color: "accent", share: 0.3 * warm * (1 - cold) });
        S.hatch(ctx, shape, { color: "accent", gap: 17, weight: "fine", p: warm, alpha: 0.9 * (1 - cold) });
      }
      if (cold > 0) S.hatch(ctx, shape, { gap: 15, alpha: 0.55 * cold * gone });
      DETAILS[name](ctx);
      if (warm > 0 && cold < 1) S.line(ctx, shape, { weight: "main", color: "accent", closed: true, p: warm, alpha: 1 - cold });
    }
  }

  // Steps on the free floor: from the hall to the window, and round to the kitchen.
  const WALK = S.curve(pts([[2.6, 3.7], [2.5, 3.1], [2.35, 2.4], [2.4, 1.75], [2.8, 1.35], [3.35, 1.3], [3.7, 1.7], [3.62, 2.3], [3.45, 2.85], [3.55, 3.4], [3.88, 3.95], [3.95, 4.7], [3.95, 5.6]]));
  function steps(ctx, t) {
    const gone = 1 - pen(t, BACK - 0.15, 0.6);
    S.along(WALK, px(0.36), px(0.1)).forEach(([x, y, angle], i) => {
      const p = pen(t, 10.95 + i * 0.08, 0.2) * gone;
      if (p <= 0) return;
      const side = i % 2 ? 1 : -1;
      S.place(ctx, { x, y, turn: angle + 90 }, () => {
        const sole = S.curve([[side * 11 - 7, -10], [side * 11, -19], [side * 11 + 8, -10], [side * 11 + 5, 3], [side * 11 + 5, 14], [side * 11, 19], [side * 11 - 5, 14], [side * 11 - 5, 3]], true);
        S.solid(ctx, sole, { weight: "fine", wash: 1, tint: "ink", alpha: p });
      });
    });
  }

  function draw(ctx, t) {
    const T = (t / seconds) * Math.PI * 2;
    const { x, y, zoom } = view(t);
    const m = M * zoom;
    S.inside(ctx, S.block(...EDGE), () => S.place(ctx, { x: MIDDLE[0] - x * m, y: MIDDLE[1] - y * m, scale: zoom }, () => {
      const free = pen(t, 10.6, 0.8) * (1 - pen(t, BACK, 0.7));
      if (free > 0) {
        S.wash(ctx, pts(ROOM), { color: "accent", share: 0.28 * free });
        S.hatch(ctx, pts(ROOM), { color: "accent", gap: 17, weight: "fine", p: pen(t, 10.6, 0.8), alpha: 0.9 * (1 - pen(t, BACK, 0.7)) });
      }
      taken(ctx, box(BATH), t, 2.95, 5);
      taken(ctx, box(HALL), t, 5.45, 7.7);
      bathroom(ctx, t, T);
      S.solid(ctx, box([3.1, 3.95, 0.28, 0.95], 0.02));
      S.line(ctx, pts([[3.1, 4.42], [3.38, 4.42]]), { weight: "fine" });
      furniture(ctx, t);
      steps(ctx, t);
      walls(ctx);
      door(ctx, [2, 4.5], 0.7, 180, -90, 0.12);
      door(ctx, [3.15, 6], 0.9, 270, 90, pen(t, 5.7, 0.9) - pen(t, 7.3, 0.8));
      // A curtain at the window: it never stops moving.
      const folds = (from, to) => Array.from({ length: 41 }, (_, i) => [lerp(from, to, i / 40), 0.1 + 0.035 * Math.sin(i * 0.95 + T * 5) * (0.6 + 0.4 * Math.sin(i * 0.3 - T * 3))]);
      for (const [from, to] of [[1.55, 2.1], [3.3, 3.85]]) S.line(ctx, pts(folds(from, to)), { weight: "part", color: "muted" });

      // Sizes, only of what the words are about.
      const shown = (at, until) => pen(t, at, 0.8) * (1 - pen(t, until, 0.35));
      const o = WALL;
      S.dim(ctx, ...pts([[WIDE, LONG + o], [0, LONG + o]]), { off: 46, text: "5 m", p: shown(0.25, 2.1) });
      S.dim(ctx, ...pts([[-o, LONG], [-o, 0]]), { off: 46, text: "6 m", p: shown(0.45, 2.1) });
      S.dim(ctx, ...pts([[1.9, LONG + o], [0, LONG + o]]), { off: 46, text: "1.9 m", p: shown(3.3, 4.75) });
      S.dim(ctx, ...pts([[-o, LONG], [-o, 3.9]]), { off: 46, text: "2.1 m", p: shown(3.5, 4.75) });
      S.dim(ctx, ...pts([[3.4, LONG + o], [2, LONG + o]]), { off: 46, text: "1.4 m", p: shown(5.8, 7.3) });
    }));
  }

  return {
    elements: [{ id: "flat", type: "custom", place: { row: 0, rows: 12, col: 0, cols: 6 }, at: 0, until: kit.timing.duration, enter: "none", exit: "none", draw: (node, t, cell) => draw(S.sheet(node, cell), clamp(t, 0, seconds)) }],
    claims: [],
    sounds: [],
  };
}
