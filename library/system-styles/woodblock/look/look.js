// Woodblock: the sheet, the blocks, the key line, and the tools a scene draws with. A picture is printed from two
// plates: the color plate, flat colors laid by blocks, and the key plate, the dark lines cut over them. When a frame
// is drawn, both are pressed on paper with the grain of the wood and of the sheet, which stand still while things
// move. The style keeps no things of its own: every scene draws what it shows with these tools, in the manner
// style.md describes. A scene finds them in kit.style. Sizes are in pixels of the frame, 1080 by 1920.
export const grid = { columns: 6, rows: 12, gutter: 20 };
// Words come as a block is laid: slowly, rising a little.
export const motion = { enter: 0.4, exit: 0.25, rise: 14, mark: 0.45, carry: 0.55 };
export const pane = { top: 86, side: 18, bottom: 18 };
// Ochre is for the one phrase that matters: at most a tenth of the frame at once.
export const marker = { most: 0.1 };

const W = 1080;
const H = 1920;
// The bare edge of the sheet around the picture, and the row the captions start at: what matters stands above it.
const MARGIN = 26;
const GROUND = 1370;

// Every color is a pigment in four tones: light, base, shade, deep. The order is the order the blocks are pressed in.
const RAMPS = {
  paper: ["#fbf6e8", "#f1e8d2", "#dccfb2", "#b5a583"],
  skin: ["#f8e4cf", "#efcfb1", "#d8a886", "#a67154"],
  mist: ["#e2e7e2", "#c2cfd1", "#97a9b1", "#657889"],
  ochre: ["#f0d79d", "#d9a650", "#b37e33", "#785223"],
  rose: ["#f0cfc0", "#dba594", "#b8796b", "#7e4b46"],
  stone: ["#d9d1bf", "#aaa08e", "#7d7466", "#524b43"],
  leaf: ["#c5cea3", "#90a470", "#657d53", "#41553c"],
  sea: ["#b7d0cc", "#6fa0a3", "#437680", "#28505c"],
  red: ["#e3957c", "#c04c35", "#953325", "#61201a"],
  pine: ["#90a68b", "#587759", "#3b5744", "#26392f"],
  umber: ["#c29d77", "#8f6442", "#66442b", "#402a1a"],
  plum: ["#c5abb9", "#88647b", "#5e4159", "#3a2839"],
  indigo: ["#9fb3c5", "#476791", "#2b4468", "#1a2b46"],
  ink: ["#6d645b", "#3c3530", "#24201d", "#161311"],
};
// Colors with a job of their own.
const COLORS = { key: "#24201d", ink: "#24201d", accent: "#b83b28", muted: "#7a6f60", imagined: "#b83b28", line: "#24201d" };
const ORDER = Object.keys(RAMPS);

// A color by its name: "sea" is the base tone, "sea.0" the light one, "sea.3" the deep one; a job, such as "accent";
// or any CSS color as it is.
function paint(color) {
  if (COLORS[color]) return COLORS[color];
  const [name, tone] = String(color).split(".");
  if (RAMPS[name]) return RAMPS[name][tone === undefined ? 1 : Math.min(3, Math.max(0, Number(tone)))];
  return color;
}
const tone = (name, k = 1) => paint(`${name}.${k}`);

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const ease = (p) => p * p * (3 - 2 * p);
// A steady number from 0 to 1 for any two whole numbers: the same on every frame.
function hash(a, b = 0) {
  let n = (Math.imul(a + 1013, 374761393) + Math.imul(b + 7919, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// The same number between whole ones: it goes smoothly from 0 to 1 and back, with no beat.
function noise(x, y = 0) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(x - i), ease(y - j)];
  const top = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
  const low = hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u;
  return top + (low - top) * v;
}
// A slow sway to both sides of nothing: `size` pixels or degrees, once there and back in `seconds`.
const sway = (t, size = 1, seconds = 3, phase = 0) => size * Math.sin(TAU * (t / seconds + phase));
// How far a printing has come, from 0 to 1, when it starts at `at` and takes `seconds`: the `pull` of a print or a layer.
const pulled = (t, at = 0, seconds = 0.8) => clamp((t - at) / seconds);

// ---- Shapes: lists of points, [[x, y], ...], in order around the shape or along the line.

// A smooth line through points. A point with a 0 after it, [x, y, 0], is a corner. closed: it comes back to its
// first point and holds an area.
function curve(points, closed = true, steps = 9) {
  const n = points.length;
  const at = (i) => (closed ? points[((i % n) + n) % n] : points[clamp(i, 0, n - 1)]);
  const list = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [b, c] = [at(i), at(i + 1)];
    const a = b[2] === 0 ? b : at(i - 1);
    const d = c[2] === 0 ? c : at(i + 2);
    for (let k = 0; k < steps; k++) {
      const u = k / steps;
      list.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)));
    }
  }
  if (!closed) list.push(points[n - 1].slice(0, 2));
  return list;
}
// A circle or an oval; from and to, in turns clockwise from the right, give an arc of it, a line to cut.
function oval(cx, cy, rx, ry = rx, from = 0, to = 1) {
  const n = Math.max(12, Math.ceil((Math.abs(to - from) * TAU * Math.max(rx, ry)) / 9));
  const whole = Math.abs(to - from) >= 1;
  return Array.from({ length: whole ? n : n + 1 }, (_, i) => {
    const a = TAU * (from + ((to - from) * i) / n);
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
}
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
// A block with round corners.
function rounded(x, y, w, h, r) {
  const q = Math.min(r, w / 2, h / 2);
  return [[x + w - q, y + q, 0.75], [x + w - q, y + h - q, 0], [x + q, y + h - q, 0.25], [x + q, y + q, 0.5]].flatMap(([cx, cy, from]) => oval(cx, cy, q, q, from, from + 0.25));
}
// Points a steady step apart along a line, the first one `from` pixels in, each with the way it goes there:
// [x, y, angle in degrees]. Where a thing that runs along the line is now, where its beads or leaves stand.
function along(points, gap = 10, from = 0) {
  const list = [];
  let next = from;
  let gone = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
    const length = Math.hypot(bx - ax, by - ay);
    while (length > 0 && next <= gone + length) {
      const u = (next - gone) / length;
      list.push([ax + (bx - ax) * u, ay + (by - ay) * u, (Math.atan2(by - ay, bx - ax) * 360) / TAU]);
      next += gap;
    }
    gone += length;
  }
  return list;
}
// A line made thick: the shape around it, r pixels to each side, with round ends. A point may carry its own r,
// [x, y, r], and the shape narrows or widens to it: a limb, a branch, a pipe, a wisp of smoke.
function limb(points, r = 10) {
  const mid = points.length > 2 ? curveWide(points, r) : points.map(([x, y, own = r]) => [x, y, own]);
  const [left, right] = [[], []];
  mid.forEach(([x, y, own], i) => {
    const [a, b] = [mid[Math.max(0, i - 1)], mid[Math.min(mid.length - 1, i + 1)]];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [nx, ny] = [-(b[1] - a[1]) / length, (b[0] - a[0]) / length];
    left.push([x + nx * own, y + ny * own]);
    right.push([x - nx * own, y - ny * own]);
  });
  const cap = ([x, y, own], [fx, fy]) => {
    const start = Math.atan2(fy - y, fx - x);
    const n = Math.max(5, Math.ceil(own / 3));
    return own < 2 ? [] : Array.from({ length: n - 1 }, (_, k) => [x + own * Math.cos(start - ((k + 1) * Math.PI) / n), y + own * Math.sin(start - ((k + 1) * Math.PI) / n)]);
  };
  return [...left, ...cap(mid.at(-1), left.at(-1)), ...right.reverse(), ...cap(mid[0], right.at(-1))];
}
function curveWide(points, r) {
  const line = curve(points.map(([x, y]) => [x, y]), false, 8);
  return line.map(([x, y], i) => {
    const at = Math.min(i / 8, points.length - 1);
    const k = Math.min(Math.floor(at), points.length - 2);
    const [a, b] = [points[k][2] ?? r, points[k + 1][2] ?? r];
    return [x, y, a + (b - a) * ease(at - k)];
  });
}

function trace(ctx, shape) {
  ctx.moveTo(shape[0][0], shape[0][1]);
  for (let i = 1; i < shape.length; i++) ctx.lineTo(shape[i][0], shape[i][1]);
}

// What a page keeps from frame to frame: the plates, the paper, the wood, and the tones half pressed.
const KEPT = new WeakMap();

export function builders(kit) {
  const FRAME = kit.frame.FRAME;

  function kept(doc) {
    if (!KEPT.has(doc)) KEPT.set(doc, { free: [], tiles: new Map(), patches: patchesOf(), ...sheetOf(doc) });
    return KEPT.get(doc);
  }
  const blank = (doc, w = W, h = H) => Object.assign(doc.createElement("canvas"), { width: w, height: h });
  function plate(doc, at) {
    const store = kept(doc);
    while (store.free.length <= at) store.free.push(blank(doc).getContext("2d"));
    const ctx = store.free[at];
    // reset() drops the clips and the turns of the last frame along with its picture.
    ctx.reset();
    return ctx;
  }

  // Prints a picture into a custom element's node, over the whole frame, whatever the element's place: give the
  // element every cell of the grid. draw(sheet) lays the blocks and cuts the lines; then both plates are pressed on
  // the paper. pull: how much of it is printed, 0 to 1: at 0 there are only the key lines, and up to 1 the blocks
  // come one color after another, light ones first.
  function print(node, place, draw, { pull = 1, margin = true } = {}) {
    const doc = node.ownerDocument;
    let canvas = node.firstChild;
    if (!canvas) {
      canvas = blank(doc);
      Object.assign(canvas.style, { position: "absolute", left: `${-place.left}px`, top: `${-place.top}px`, width: `${FRAME.width}px`, height: `${FRAME.height}px`, maxWidth: "none" });
      node.appendChild(canvas);
    }
    const run = { doc, used: 0 };
    const sheet = layerOf(run, pull);
    draw(sheet);
    press(canvas.getContext("2d"), sheet, margin && !kit.timing?.cover);
  }
  function layerOf(run, pull) {
    return { run, pull, color: plate(run.doc, run.used++), key: plate(run.doc, run.used++) };
  }
  // A clear pair of plates of their own, for a thing with a hole cut through it: draw on it, carve it, then stamp it.
  const layer = (sheet) => layerOf(sheet.run, sheet.pull);

  // Puts a layer on the sheet, or on another layer. It covers what is under it, lines too.
  function stamp(to, from) {
    for (const [name, mode, source] of [["key", "destination-out", from.color], ["color", "source-over", from.color], ["key", "source-over", from.key]]) {
      const ctx = to[name];
      ctx.save();
      ctx.globalCompositeOperation = mode;
      ctx.drawImage(source.canvas, 0, 0);
      ctx.restore();
    }
  }

  // Draws a thing moved by x, y, turned by `turn` degrees, `scale` times as large, or mirrored left to right with
  // `flip`, all about the point `about`: everything draw() lays and cuts goes along. pull: how far this thing is
  // printed, when it isn't as far as the rest. The usual way to move, swing, or enlarge a thing.
  function moved(l, { x = 0, y = 0, turn = 0, scale = 1, flip = false, about = [W / 2, H / 2], pull = l.pull } = {}, draw) {
    const before = l.pull;
    l.pull = pull;
    for (const ctx of [l.color, l.key]) {
      ctx.save();
      ctx.translate(about[0] + x, about[1] + y);
      ctx.rotate((turn * TAU) / 360);
      ctx.scale(flip ? -scale : scale, scale);
      ctx.translate(-about[0], -about[1]);
    }
    draw();
    l.color.restore();
    l.key.restore();
    l.pull = before;
  }

  // How far the block of a color is pressed when the print is pulled so far.
  function laid(color, pull) {
    if (pull >= 1) return 1;
    const at = ORDER.indexOf(String(color).split(".")[0]);
    const turn = (at < 0 ? ORDER.length / 2 : at) / ORDER.length;
    return clamp((pull - turn * 0.68) / 0.32);
  }
  // A color half pressed: the paper takes it in patches, as under the rubbing of the pad.
  const PATCH = 540;
  function patchy(l, color, share) {
    const { tiles, patches } = kept(l.run.doc);
    const level = Math.round(share * 12);
    const name = `${paint(color)}|${level}`;
    if (!tiles.has(name)) {
      const tile = blank(l.run.doc, PATCH, PATCH);
      const ctx = tile.getContext("2d");
      const image = ctx.createImageData(PATCH, PATCH);
      const [r, g, b] = rgb(paint(color));
      for (let i = 0; i < PATCH * PATCH; i++) {
        image.data[i * 4] = r;
        image.data[i * 4 + 1] = g;
        image.data[i * 4 + 2] = b;
        image.data[i * 4 + 3] = 255 * clamp(((level / 12) * 1.25 - patches[i]) / 0.22);
      }
      ctx.putImageData(image, 0, 0);
      const pattern = l.color.createPattern(tile, "repeat");
      pattern.setTransform({ a: 2, d: 2 });
      tiles.set(name, pattern);
    }
    return tiles.get(name);
  }
  // How late each place of the paper takes the color, from 0 to 1, in a tile that repeats without a seam.
  function patchesOf() {
    const loop = (x, y, cells) => {
      const [u, v] = [(x / PATCH) * cells, (y / PATCH) * cells];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const at = (a, b) => hash((a % cells) + cells * 31, b % cells);
      const [fu, fv] = [ease(u - i), ease(v - j)];
      const top = at(i, j) + (at(i + 1, j) - at(i, j)) * fu;
      const low = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * fu;
      return top + (low - top) * fv;
    };
    return Float32Array.from({ length: PATCH * PATCH }, (_, i) => {
      const [x, y] = [i % PATCH, Math.floor(i / PATCH)];
      return 0.55 * loop(x, y, 7) + 0.3 * loop(x, y, 19) + 0.15 * hash(x, y);
    });
  }

  // Lays a block of flat color, and cuts the key line around it. It covers what was drawn under it, lines too.
  // key: how thick the line is, 5 for a thing, 3 for a part of it, 0 for none; line: its color.
  function area(l, color, shape, { key = 5, line = "key", seed = 0 } = {}) {
    l.key.save();
    l.key.globalCompositeOperation = "destination-out";
    fill(l.key, "#000", shape);
    l.key.restore();
    const share = laid(color, l.pull);
    if (share < 1) fill(l.color, paint("paper.0"), shape);
    if (share > 0) fill(l.color, share < 1 ? patchy(l, color, share) : paint(color), shape);
    if (key) groove(l, shape, { key, line, seed, closed: true });
  }
  function fill(ctx, style, shape) {
    ctx.fillStyle = style;
    ctx.beginPath();
    trace(ctx, shape);
    ctx.closePath();
    ctx.fill();
  }
  // Many shapes as one: a line only around all of them together, as around a cloud, a crown of leaves, foam, fur.
  function cluster(l, color, shapes, { key = 5, line = "key" } = {}) {
    if (key) shapes.forEach((shape, i) => groove(l, shape, { key: key * 1.9, line, seed: i, closed: true }));
    for (const shape of shapes) area(l, color, shape, { key: 0 });
  }

  // Cuts one line: it starts thin, swells, and thins out, as a knife leaves it. ends: how thin its two ends are,
  // from 0 for a point to 1 for no thinning.
  const cut = (l, points, { key = 4, line = "key", ends = [0.15, 0.15], seed = 0 } = {}) => groove(l, points, { key, line, ends, seed, closed: false });

  // The line itself. Around a shape it is heavier below and to the right; everywhere it is a little uneven.
  function groove(l, points, { key, line, ends = [1, 1], seed, closed }) {
    const path = closed ? [...points, points[0]] : points;
    let whole = 0;
    let turnTo = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      whole += Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]);
      turnTo += path[i][0] * path[i + 1][1] - path[i + 1][0] * path[i][1];
    }
    // The key lines are there from the start; a line of another color comes with the block of that color.
    const share = line === "key" ? 1 : laid(line, l.pull);
    if (whole < 1 || share <= 0) return;
    const ctx = l.key;
    const side = turnTo > 0 ? 1 : -1;
    const taper = Math.min(whole * 0.35, 160);
    const step = 7;
    const strokes = new Map();
    let gone = 0;
    for (let i = 0; i + 1 < path.length; i++) {
      const [[ax, ay], [bx, by]] = [path[i], path[i + 1]];
      const length = Math.hypot(bx - ax, by - ay);
      if (!length) continue;
      const parts = Math.ceil(length / step);
      // Which way the shape's outside is here: the light comes from the upper left.
      const out = closed ? (side * ((by - ay) * 0.45 - (bx - ax) * 0.9)) / length : 0;
      for (let k = 0; k < parts; k++) {
        const s = gone + ((k + 0.5) / parts) * length;
        let width = key * (0.74 + 0.42 * noise(s / 46, seed + 3));
        if (closed) width *= 1 + 0.3 * out;
        else width *= Math.min(ends[0] + (1 - ends[0]) * Math.sin(clamp(s / taper) * 1.57), ends[1] + (1 - ends[1]) * Math.sin(clamp((whole - s) / taper) * 1.57));
        const size = Math.max(1, Math.round(width * 2));
        if (!strokes.has(size)) strokes.set(size, []);
        strokes.get(size).push([ax + ((bx - ax) * k) / parts, ay + ((by - ay) * k) / parts, ax + ((bx - ax) * (k + 1)) / parts, ay + ((by - ay) * (k + 1)) / parts]);
      }
      gone += length;
    }
    ctx.save();
    ctx.strokeStyle = paint(line);
    ctx.globalAlpha = share;
    ctx.lineCap = "round";
    for (const [size, list] of strokes) {
      ctx.lineWidth = size / 2;
      ctx.beginPath();
      for (const [ax, ay, bx, by] of list) {
        ctx.moveTo(ax, ay);
        ctx.lineTo(bx, by);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // What draw() lays lands only inside the shape: the inside of a cut thing, a pattern on cloth, a shade. The shape's
  // own line is cut again after it when key is given.
  function inside(l, shape, draw, { key = 0, line = "key", seed = 0 } = {}) {
    for (const ctx of [l.color, l.key]) {
      ctx.save();
      ctx.beginPath();
      trace(ctx, shape);
      ctx.closePath();
      ctx.clip();
    }
    draw();
    l.color.restore();
    l.key.restore();
    if (key) groove(l, shape, { key, line, seed, closed: true });
  }
  // Cuts a shape out of a layer: what is under the layer shows there. key: the line around the hole.
  function carve(l, shape, { key = 0, line = "key" } = {}) {
    for (const ctx of [l.color, l.key]) {
      ctx.save();
      ctx.globalCompositeOperation = "destination-out";
      fill(ctx, "#000", shape);
      ctx.restore();
    }
    if (key) groove(l, shape, { key, line, seed: 0, closed: true });
  }

  // Lets a color down to nothing across a shape, as ink wiped on the block: full at the point `from`, gone at `to`.
  // For a sky, water, a glow, the turn of a round thing. hold: the share of the way it stays full.
  function fade(l, color, shape, from, to, { hold = 0, most = 1 } = {}) {
    const share = laid(color, l.pull) * most;
    if (share <= 0) return;
    const blend = l.color.createLinearGradient(from[0], from[1], to[0], to[1]);
    const [r, g, b] = rgb(paint(color));
    for (let i = 0; i <= 8; i++) blend.addColorStop(hold + ((1 - hold) * i) / 8, `rgba(${r}, ${g}, ${b}, ${(share * (1 - ease(i / 8))).toFixed(3)})`);
    fill(l.color, blend, shape);
  }
  // The same from a point to all sides: the light around a lamp, a fire, the sun.
  function glow(l, color, cx, cy, r, { hold = 0, most = 1 } = {}) {
    const share = laid(color, l.pull) * most;
    if (share <= 0) return;
    const blend = l.color.createRadialGradient(cx, cy, 0, cx, cy, r);
    const [red, g, b] = rgb(paint(color));
    for (let i = 0; i <= 8; i++) blend.addColorStop(hold + ((1 - hold) * i) / 8, `rgba(${red}, ${g}, ${b}, ${(share * (1 - ease(i / 8))).toFixed(3)})`);
    fill(l.color, blend, oval(cx, cy, r));
  }
  // A second flat tone along one side of a shape: what the shape itself, moved by dx, dy, leaves bare. -20, -14 is a
  // shade low on the right, 14, 10 a light high on the left.
  function shade(l, color, shape, dx, dy) {
    const share = laid(color, l.pull);
    if (share <= 0) return;
    const ctx = l.color;
    ctx.save();
    ctx.beginPath();
    trace(ctx, shape);
    ctx.closePath();
    ctx.clip();
    ctx.beginPath();
    ctx.rect(-W, -H, 3 * W, 3 * H);
    trace(ctx, shape.map(([x, y]) => [x + dx, y + dy]));
    ctx.closePath();
    ctx.fillStyle = paint(color);
    ctx.globalAlpha = share;
    ctx.fill("evenodd");
    ctx.restore();
  }
  // Rows of short cut lines inside a shape: ripples, rain, the grain of a board, grass, the weave of cloth, a tone.
  // turn: the way they run, in degrees; gap: between rows; length: of a line; run: how far they have moved along.
  function hatch(l, shape, { turn = 0, gap = 26, length = 120, bare = 0.8, key = 3, line = "key", run = 0, bend = 0, seed = 0 } = {}) {
    const a = (turn * TAU) / 360;
    const [ux, uy] = [Math.cos(a), Math.sin(a)];
    const us = shape.map(([x, y]) => x * ux + y * uy);
    const vs = shape.map(([x, y]) => y * ux - x * uy);
    const [u0, u1, v0, v1] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
    const pitch = length * (1 + bare);
    inside(l, shape, () => {
      for (let j = Math.floor(v0 / gap); j * gap <= v1; j++) {
        const from = run + hash(j, seed) * pitch;
        for (let i = Math.floor((u0 - from) / pitch) - 1; from + i * pitch <= u1; i++) {
          const size = length * (0.45 + 0.75 * hash(i * 7 + seed, j));
          const u = from + i * pitch + hash(i, j * 5 + seed) * pitch * 0.3;
          const v = j * gap + (hash(i + seed, j * 3) - 0.5) * gap * 0.7;
          const row = [0, 0.25, 0.5, 0.75, 1].map((k) => [u + size * k, v + bend * Math.sin(k * Math.PI)]);
          cut(l, row.map(([p, q]) => [p * ux - q * uy, p * uy + q * ux]), { key, line, seed: i });
        }
      }
    });
  }

  // The style's empty ground: bare paper with a band of a color let down from the top of the sheet. On the frame a
  // cover is cut from it is bare paper, the cover's own ground.
  function ground(l, { color = "indigo", hold = 120, to = 620 } = {}) {
    if (kit.timing?.cover) return;
    fade(l, color, box(0, 0, W, to), [0, 0], [0, to], { hold: hold / to });
  }

  // Presses the two plates on the paper. Specks of paper show through the color, the wood's grain lies in it, and
  // the colors sit a hair off the lines, as two blocks never meet quite the same.
  function press(ctx, sheet, margin) {
    const { paper, specks, wood } = kept(sheet.run.doc);
    const { color, key } = sheet;
    if (margin) {
      const edge = edgeOf();
      for (const plate of [color, key]) {
        plate.save();
        plate.globalCompositeOperation = "destination-in";
        fill(plate, "#000", edge);
        plate.restore();
      }
      groove(sheet, edge, { key: 5, line: "key", seed: 9, closed: true });
    }
    color.save();
    color.globalCompositeOperation = "source-atop";
    color.drawImage(wood, 0, 0, W, H);
    color.globalCompositeOperation = "destination-out";
    color.drawImage(specks, 0, 0);
    color.restore();
    ctx.reset();
    ctx.drawImage(paper, 0, 0);
    ctx.drawImage(color.canvas, 1.5, 1.5);
    ctx.drawImage(key.canvas, 0, 0);
  }
  const edgeOf = () => {
    const wobble = (s, k) => (noise(s / 90, k) - 0.5) * 3;
    const list = [];
    for (let x = MARGIN; x < W - MARGIN; x += 30) list.push([x, MARGIN + wobble(x, 1)]);
    for (let y = MARGIN; y < H - MARGIN; y += 30) list.push([W - MARGIN + wobble(y, 2), y]);
    for (let x = W - MARGIN; x > MARGIN; x -= 30) list.push([x, H - MARGIN + wobble(x, 3)]);
    for (let y = H - MARGIN; y > MARGIN; y -= 30) list.push([MARGIN + wobble(y, 4), y]);
    return list;
  };

  // The sheet and the wood, made once for a page: the paper with its fibers, the specks where it shows through the
  // color, and the long grain of the board the blocks were cut from.
  function sheetOf(doc) {
    const paper = blank(doc);
    const on = paper.getContext("2d");
    on.fillStyle = paint("paper");
    on.fillRect(0, 0, W, H);
    for (let i = 0; i < 520; i++) {
      const [x, y, a] = [hash(i, 1) * W, hash(i, 2) * H, hash(i, 3) * TAU];
      const size = 14 + 46 * hash(i, 4);
      on.strokeStyle = hash(i, 5) < 0.5 ? "rgba(255, 252, 242, 0.42)" : "rgba(122, 98, 62, 0.07)";
      on.lineWidth = 0.8 + hash(i, 6) * 1.4;
      on.beginPath();
      on.moveTo(x, y);
      on.quadraticCurveTo(x + Math.cos(a) * size, y + Math.sin(a) * size, x + Math.cos(a + 0.35) * size * 2, y + Math.sin(a + 0.35) * size * 2);
      on.stroke();
    }
    const specks = blank(doc);
    const dots = specks.getContext("2d");
    const image = dots.createImageData(W, H);
    for (let i = 0; i < W * H; i++) {
      const [x, y] = [i % W, Math.floor(i / W)];
      const n = hash(x >> 1, y >> 1);
      if (n > 0.8) image.data[i * 4 + 3] = Math.round(230 * (n - 0.8) * (0.4 + 0.9 * noise(x / 110, y / 60)));
    }
    dots.putImageData(image, 0, 0);
    const wood = blank(doc, W / 2, H / 2);
    const rings = wood.getContext("2d");
    const grain = rings.createImageData(W / 2, H / 2);
    for (let i = 0; i < (W * H) / 4; i++) {
      const [x, y] = [i % (W / 2), Math.floor(i / (W / 2))];
      const v = y * 0.1 + 6 * noise(x / 420, y / 190) + 1.1 * noise(x / 110 + 40, y / 40);
      const ring = v - Math.floor(v);
      // Rings of uneven weight, broken along their way, and fine fibers between them.
      const weight = 0.25 + 0.75 * hash(Math.floor(v), 5);
      const line = Math.max(0, 1 - Math.abs(ring - 0.5) * 6) * weight * (0.35 + 0.8 * noise(x / 90, y / 30)) + 0.6 * noise(x / 70, y / 1.3) - 0.36;
      const light = line < 0;
      grain.data.set(light ? [255, 246, 224, Math.round(-52 * line)] : [44, 30, 22, Math.round(30 * line)], i * 4);
    }
    rings.putImageData(grain, 0, 0);
    return { paper, specks, wood };
  }

  return { W, H, GROUND, COLORS, RAMPS, tone, print, moved, layer, stamp, area, cluster, cut, inside, carve, fade, glow, shade, hatch, ground, curve, oval, box, rounded, limb, along, sway, pulled, hash, noise, clamp };
}

function rgb(color) {
  const hex = String(color).startsWith("#") ? color.slice(1) : "24201d";
  const n = parseInt(hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex, 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
