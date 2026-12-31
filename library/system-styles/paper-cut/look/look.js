// Paper Cut: the grid, the pace, the colors, and the tools a scene draws with. The picture is a stack of sheets of
// colored paper on a canvas that a custom element holds: each sheet has a slightly uneven cut, a grain, a lit edge,
// and a soft shadow on what lies under it. The style keeps no things of its own: every scene cuts what it shows with
// these tools, in the manner style.md describes. A scene finds them in kit.style.
export const grid = { columns: 6, rows: 12, gutter: 24 };
// Words come in as a slip of paper does: a short slide, then they lie still.
export const motion = { enter: 0.36, exit: 0.2, rise: 46, mark: 0.4 };
export const pane = { top: 112, side: 40, bottom: 40 };
// Other papers for the page, with the words that read on them. style.md says what each suits.
export const palettes = {
  mustard: { page: "#f0bb48", ink: "#2c2738", accent: "#a92c22", muted: "#5f431a", marker: "#fbf1de", "on-marker": "#2c2738" },
  blush: { page: "#f6c5bb", ink: "#2c2738", accent: "#b03024", muted: "#70404a" },
  night: { page: "#26405f", ink: "#fbf1de", accent: "#ffc24d", muted: "#b9cbd6", marker: "#ffc24d", "on-marker": "#2c2738" },
};

const W = 1080;
const H = 1920;

// Every paper comes in four tones: light, base, shade, deep. A thing is one or two colors, each in two or three.
const RAMPS = {
  cream: ["#fffaf0", "#f8ecd6", "#e4d0ae", "#b79a74"],
  kraft: ["#eed3a6", "#d8ae78", "#b58450", "#7b5432"],
  brown: ["#c08c63", "#93603e", "#6a4329", "#422818"],
  skin: ["#fbd6b5", "#ecb48d", "#c4835b", "#7f4c31"],
  yellow: ["#ffe08a", "#f4bb3e", "#d59322", "#92611a"],
  orange: ["#ffb27a", "#f3843f", "#cd5f24", "#8a3915"],
  red: ["#ff9b83", "#e4543c", "#b73829", "#76201d"],
  pink: ["#ffd3cc", "#f3a39f", "#d2707a", "#904051"],
  plum: ["#c9a0c6", "#94608f", "#6a3f6c", "#402546"],
  blue: ["#97c4e4", "#4584bd", "#2c5f92", "#1c3859"],
  sky: ["#d3e7e8", "#a9d2d8", "#78abb9", "#476f82"],
  teal: ["#93d3c4", "#379c8c", "#20746c", "#114a47"],
  green: ["#c1d995", "#86b45b", "#578240", "#305429"],
  grey: ["#e6e8e6", "#bdc4c7", "#8b959d", "#525a66"],
  ink: ["#625c70", "#403a4e", "#2c2738", "#1c1925"],
};
// Colors with a job of their own.
const COLORS = { accent: "#e4543c", imagined: "#c9242f" };

// A color by its name: "blue" is the base tone, "blue.0" the light one, "blue.3" the deep one; "accent"; "page", the
// paper of the page in the palette of the video; or any CSS color as it is.
function paint(color) {
  if (COLORS[color]) return COLORS[color];
  const [name, tone] = String(color).split(".");
  if (RAMPS[name]) return RAMPS[name][tone === undefined ? 1 : Math.min(3, Math.max(0, Number(tone)))];
  return color;
}
const tone = (name, k = 1) => paint(`${name}.${k}`);

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
// A steady number from 0 to 1 for any two whole numbers: the same on every frame.
function hash(a, b = 0) {
  let n = (Math.imul((a | 0) + 1013, 374761393) + Math.imul((b | 0) + 7919, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
function seedOf(text) {
  let n = 7;
  for (let i = 0; i < text.length; i++) n = (Math.imul(n, 31) + text.charCodeAt(i)) | 0;
  return n;
}

// ---- Time. Paper is moved by hand and then photographed, so it moves in steps: 10 a second, each held for three
// frames of the video.
const step = (t, rate = 10) => Math.floor(t * rate + 1e-6) / rate;
// A swing to and fro in steps: from -amount to amount once in every `period` seconds. phase: where it starts, 0 to 1.
const swing = (t, amount, period = 1, phase = 0, rate = 10) => amount * Math.sin(2 * Math.PI * (step(t, rate) / period + phase));
// How far a move is at time t, 0 to 1: it starts at once and slows down as it arrives.
const glide = (t, at, time = 0.5, rate = 15) => 1 - (1 - clamp((step(t, rate) - at) / time)) ** 3;
// A sheet that comes in at `at`: it slides from `from`, [dx, dy] away, turned by `turn`, held above the rest, and
// lies down. Give what it returns to place(). on: false before it comes.
function lay(t, at, { from = [0, 260], turn = 14, time = 0.5, rate = 15 } = {}) {
  const left = 1 - glide(t, at, time, rate);
  return { on: t >= at, x: from[0] * left, y: from[1] * left, turn: turn * left, lift: 26 * left };
}

// ---- Shapes. Each returns the points around a shape, to cut a sheet to.
// A smooth line through points. closed: it comes back to its first point.
function curve(points, closed = true, steps = 10) {
  const n = points.length;
  const at = (i) => (closed ? points[((i % n) + n) % n] : points[Math.min(n - 1, Math.max(0, i))]);
  const list = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const u = k / steps;
      list.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)));
    }
  }
  if (!closed) list.push([...points[n - 1]]);
  return list;
}
const oval = (cx, cy, rx, ry = rx) => Array.from({ length: 48 }, (_, i) => [cx + rx * Math.cos((i * Math.PI) / 24), cy + ry * Math.sin((i * Math.PI) / 24)]);
// A block with round corners: r one radius, or four, from the top left clockwise.
function block(x, y, w, h, r = 0) {
  const list = [];
  const most = Math.min(w, h) / 2;
  const corners = [[x, y, 180], [x + w, y, 270], [x + w, y + h, 0], [x, y + h, 90]];
  corners.forEach(([px, py, from], i) => {
    const c = Math.min(Array.isArray(r) ? r[i] : r, most);
    if (c < 2) return list.push([px, py]);
    const [ox, oy] = [px === x ? x + c : x + w - c, py === y ? y + c : y + h - c];
    for (let k = 0; k <= 8; k++) {
      const a = ((from + (90 * k) / 8) * Math.PI) / 180;
      list.push([ox + c * Math.cos(a), oy + c * Math.sin(a)]);
    }
  });
  return list;
}
// A round shape with a scalloped edge of so many bumps: a cloud, a puff of steam or smoke, a clump of leaves, foam.
// deep: how far the edge goes in between the bumps, as a share of the size. seed: bumps of other sizes.
function puff(cx, cy, rx, ry = rx * 0.75, { bumps = 9, deep = 0.16, seed = 1 } = {}) {
  const ends = [];
  let around = 0;
  for (let i = 0; i < bumps; i++) ends.push((around += 0.7 + 0.6 * hash(seed, i)));
  const list = [];
  for (let i = 0; i < bumps; i++) {
    const [from, to] = [(i ? ends[i - 1] : 0) / around, ends[i] / around];
    for (let k = 0; k < 8; k++) {
      const a = 2 * Math.PI * (from + ((to - from) * k) / 8);
      const r = 1 - deep + deep * 1.4 * Math.sin((Math.PI * k) / 8) ** 0.7;
      list.push([cx + rx * r * Math.cos(a), cy + ry * r * Math.sin(a)]);
    }
  }
  return list;
}
// A strip of paper along a line, r to each side, with round ends, or straight ones with flat: true. A point may
// carry its own r, [x, y, r]: the strip narrows or widens from one point to the next. A limb, a stem, a pipe, a wire.
function strip(points, r = 20, { flat = false } = {}) {
  const n = points.length;
  const sides = [[], []];
  const caps = [];
  points.forEach(([x, y, own = r], i) => {
    const [a, b] = [points[Math.max(0, i - 1)], points[Math.min(n - 1, i + 1)]];
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    sides[0].push([x + own * Math.sin(angle), y - own * Math.cos(angle)]);
    sides[1].push([x - own * Math.sin(angle), y + own * Math.cos(angle)]);
    if (i === 0 || i === n - 1) {
      const from = i === 0 ? angle + Math.PI / 2 : angle - Math.PI / 2;
      caps.push(flat ? [] : [1, 2, 3, 4, 5, 6, 7].map((k) => [x + own * Math.cos(from + (k * Math.PI) / 8), y + own * Math.sin(from + (k * Math.PI) / 8)]));
    }
  });
  return [...caps[0], ...sides[0], ...caps[1], ...sides[1].reverse()];
}
// A sheet with a wavy top edge from x0 to x1, down to `bottom`: hills, water, ground, a cloud's foot. phase moves the
// waves along by that many of their lengths.
function wave(x0, x1, y, height, length, { phase = 0, bottom = H + 40 } = {}) {
  const list = [];
  for (let x = x0; x < x1; x += length / 12) list.push([x, y - height * Math.sin(2 * Math.PI * (x / length - phase))]);
  list.push([x1, y - height * Math.sin(2 * Math.PI * (x1 / length - phase))], [x1, bottom], [x0, bottom]);
  return list;
}
// An arrow along a line of points: r is half its width, head how long its point is.
function arrow(points, r = 14, head = 60) {
  const [bx, by] = points.at(-1);
  const line = [...points];
  let gone = 0;
  while (line.length > 2 && gone < head) {
    const [a, b] = [line.at(-2), line.at(-1)];
    gone += Math.hypot(b[0] - a[0], b[1] - a[1]);
    line.pop();
  }
  const [ax, ay] = line.length > 1 && gone >= head ? line.at(-1) : line[0];
  const angle = Math.atan2(by - ay, bx - ax);
  const neck = [bx - head * Math.cos(angle), by - head * Math.sin(angle)];
  const shaft = strip([...(gone >= head ? line : line.slice(0, 1)), neck], r, { flat: true });
  const half = shaft.length / 2;
  const wing = (side) => [neck[0] + side * head * 0.62 * Math.sin(angle), neck[1] - side * head * 0.62 * Math.cos(angle)];
  return [...shaft.slice(0, half), wing(1), [bx, by], wing(-1), ...shaft.slice(half)];
}
// Points a steady step apart along a line, the first one `from` in: where a thing that runs along it is now, where its
// beads or stitches stand. Each is [x, y, angle], the angle in degrees.
function along(points, gap = 10, from = 0) {
  const list = [];
  let next = from;
  let gone = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
    const length = Math.hypot(bx - ax, by - ay);
    while (length > 0 && next <= gone + length) {
      const u = (next - gone) / length;
      list.push([ax + (bx - ax) * u, ay + (by - ay) * u, (Math.atan2(by - ay, bx - ax) * 180) / Math.PI]);
      next += gap;
    }
    gone += length;
  }
  return list;
}
// Where a knee or an elbow is, when a limb of two pieces, a and b long, goes from one point to another. side: 1 or -1,
// the way it bends.
function joint([ax, ay], [bx, by], a, b, side = 1) {
  const far = Math.min(Math.hypot(bx - ax, by - ay), a + b - 0.01);
  const angle = Math.atan2(by - ay, bx - ax) + side * Math.acos(clamp((a * a + far * far - b * b) / (2 * a * Math.max(far, 0.01)), -1, 1));
  return [ax + a * Math.cos(angle), ay + a * Math.sin(angle)];
}

// ---- The cut. Scissors go round a shape in short straight snips of uneven length, a little off the line.
function cut(points, seed, rough = 1) {
  const n = points.length;
  if (rough <= 0 || n < 3) return points;
  let around = 0;
  const lengths = points.map((p, i) => {
    const q = points[(i + 1) % n];
    const length = Math.hypot(q[0] - p[0], q[1] - p[1]);
    around += length;
    return length;
  });
  const snip = clamp(around / 26, 10, 66);
  const off = clamp(around / 620, 0.45, 2.6) * rough;
  // How sharply the line turns at each point. Sharp corners stay, and a snip starts at each of them; round a bend the
  // snips are as short as the bend is tight, so a small round corner stays round.
  const turns = points.map((p, i) => {
    const [a, b] = [points[(i - 1 + n) % n], points[(i + 1) % n]];
    const [ux, uy, vx, vy] = [p[0] - a[0], p[1] - a[1], b[0] - p[0], b[1] - p[1]];
    return Math.abs(Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy));
  });
  const corner = turns.map((turn) => turn > 0.6);
  const first = Math.max(0, corner.indexOf(true));
  const list = [];
  let k = 0;
  const put = (x, y, share = 1) => {
    list.push([x + (hash(seed, k) - 0.5) * 2 * off * share, y + (hash(seed + 91, k) - 0.5) * 2 * off * share]);
    k += 1;
  };
  const BEND = 0.36;
  let [gone, bent, next] = [0, 0, 0];
  const start = (x, y, share) => {
    put(x, y, share);
    [gone, bent, next] = [0, 0, snip * (0.55 + 0.9 * hash(seed + 17, k))];
  };
  for (let j = 0; j < n; j++) {
    const i = (first + j) % n;
    const [p, q] = [points[i], points[(i + 1) % n]];
    bent += turns[i];
    if (corner[i] || j === 0) start(...p);
    else if (bent > BEND * (0.7 + 0.6 * hash(seed + 23, k))) start(...p, clamp(gone / 24, 0.25, 1));
    let from = 0;
    while (gone + lengths[i] - from >= next) {
      from += next - gone;
      // The last snip before a corner runs up to it: no sliver is left.
      if (corner[(i + 1) % n] && lengths[i] - from < snip * 0.35) break;
      start(p[0] + ((q[0] - p[0]) * from) / lengths[i], p[1] + ((q[1] - p[1]) * from) / lengths[i], 1);
    }
    gone += lengths[i] - from;
  }
  return list;
}
// A torn edge: fine and ragged. out moves it off the line, for the white core that shows past the color.
function tear(points, seed, out = 0) {
  const n = points.length;
  const line = [...points, points[0]];
  const fine = along(line, 9);
  let area = 0;
  for (let i = 0; i < n; i++) area += points[i][0] * points[(i + 1) % n][1] - points[(i + 1) % n][0] * points[i][1];
  const way = area > 0 ? 1 : -1;
  return fine.map(([x, y, turn], k) => {
    const a = (turn * Math.PI) / 180;
    const slow = hash(seed + 5, Math.floor(k / 6)) * (1 - (k % 6) / 6) + hash(seed + 5, Math.floor(k / 6) + 1) * ((k % 6) / 6);
    const by = (hash(seed + Math.round(out), k) - 0.5) * 7 + (slow - 0.5) * 12 + (out ? out * (0.35 + 1.1 * slow) : 0);
    return [x + way * Math.sin(a) * by, y - way * Math.cos(a) * by];
  });
}

// ---- The paper itself.
// Its grain: soft clouds, specks, and a few fibers, on a tile that repeats without a seam.
const TILE = 512;
const GRAINS = new WeakMap();
function grainOf(doc) {
  if (GRAINS.has(doc)) return GRAINS.get(doc);
  const canvas = doc.createElement("canvas");
  canvas.width = canvas.height = TILE;
  const ctx = canvas.getContext("2d");
  const image = ctx.createImageData(TILE, TILE);
  // Noise on a lattice of n cells across the tile, smoothed.
  const noise = (x, y, n, seed) => {
    const [u, v] = [(x / TILE) * n, (y / TILE) * n];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [(u - i) ** 2 * (3 - 2 * (u - i)), (v - j) ** 2 * (3 - 2 * (v - j))];
    const at = (p, q) => hash(((p + n) % n) + seed * 977, (q + n) % n);
    return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
  };
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      const v = 0.1 * (noise(x, y, 12, 1) - 0.5) + 0.36 * (noise(x, y, 170, 2) - 0.5) + 0.5 * (noise(x, y, 256, 3) - 0.5);
      const k = (y * TILE + x) * 4;
      const light = v > 0;
      image.data[k] = light ? 255 : 46;
      image.data[k + 1] = light ? 250 : 26;
      image.data[k + 2] = light ? 238 : 34;
      image.data[k + 3] = Math.min(255, Math.abs(v) * (light ? 104 : 88));
    }
  }
  ctx.putImageData(image, 0, 0);
  ctx.lineCap = "round";
  for (let i = 0; i < 90; i++) {
    const [x, y, a, l] = [hash(i, 1) * TILE, hash(i, 2) * TILE, hash(i, 3) * 6.3, 10 + hash(i, 4) * 24];
    const bend = (hash(i, 5) - 0.5) * 16;
    ctx.strokeStyle = i % 3 ? "rgba(255,250,238,0.17)" : "rgba(46,26,34,0.13)";
    ctx.lineWidth = 1.5;
    for (const ox of [-TILE, 0, TILE]) {
      for (const oy of [-TILE, 0, TILE]) {
        ctx.beginPath();
        ctx.moveTo(x + ox, y + oy);
        ctx.quadraticCurveTo(x + ox + (l / 2) * Math.cos(a) + bend, y + oy + (l / 2) * Math.sin(a), x + ox + l * Math.cos(a), y + oy + l * Math.sin(a));
        ctx.stroke();
      }
    }
  }
  GRAINS.set(doc, canvas);
  return canvas;
}

export function builders(kit) {
  const FRAME = kit.frame.FRAME;
  // The lowest row the picture keeps its things above: the captions' strip, or the apps' own text without captions.
  const FLOOR = kit.frame.captions ? 1340 : 1570;
  // The pictures of the sheets cut so far, the last used at the end, and how many pixels of them to keep.
  const DRAWER = 48e6;
  const drawers = new WeakMap();
  const drawerOf = (ctx) => {
    if (!drawers.has(ctx.canvas)) drawers.set(ctx.canvas, { sheets: new Map(), size: 0 });
    return drawers.get(ctx.canvas);
  };
  // What place() has added to the height of the sheets drawn now.
  const raised = new WeakMap();

  // The table in a custom element's node: one canvas over the whole frame, whatever the element's place. Give the
  // element every cell of the grid. Returns the canvas's drawing tools, wiped for a new frame.
  function table(node, box) {
    let canvas = node.firstChild;
    if (!canvas) {
      canvas = node.ownerDocument.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      Object.assign(canvas.style, { position: "absolute", left: `${-box.left}px`, top: `${-box.top}px`, width: `${FRAME.width}px`, height: `${FRAME.height}px`, maxWidth: "none" });
      node.appendChild(canvas);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.shadowColor = "transparent";
    ctx.clearRect(0, 0, W, H);
    raised.set(ctx, 0);
    return ctx;
  }

  // way: 1 goes round one way, for a sheet, -1 the other, for a hole in it. So a wide strip on a tight bend, which lies
  // over itself, stays whole.
  const trace = (path, points, way = 1) => {
    const area = points.reduce((sum, [x, y], i) => sum + x * points[(i + 1) % points.length][1] - points[(i + 1) % points.length][0] * y, 0);
    const list = area * way < 0 ? [...points].reverse() : points;
    list.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    path.closePath();
  };

  // One sheet of paper, cut to a shape and laid on what is already there.
  //   lift    how high it lies over the rest, in pixels: 0 no shadow, 8 as usual, 20 and more for a sheet held up
  //   holes   shapes cut out of it: what lies under shows there, in the sheet's shadow
  //   rough   how uneven the cut is: 1 by hand, 0 a ruler's line, 2 a clumsy one
  //   torn    true: the edge is torn, not cut, and the white core of the paper shows along it
  //   clear   0 to 1: tracing paper, how much of what lies under shows through it
  //   seed    another cut and grain of the same shape
  //   grain   how strong the grain is, 1 as usual
  function sheet(ctx, color, shape, { lift = 8, holes = [], rough = 1, torn = false, clear = 0, seed, grain = 1 } = {}) {
    const own = seed ?? seedOf(`${color}/${shape.length}/${holes.length}`);
    const height = lift + (raised.get(ctx) ?? 0);
    const flat = paint(color === "page" ? pageOf(ctx) : color);
    const m = ctx.getTransform();
    // Where the sheet and its shadow land on the frame.
    const reach = Math.ceil(height * 3.2 + (torn ? 26 : 8));
    let [left, top, right, bottom] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const [x, y] of shape) {
      const [u, v] = [m.a * x + m.c * y, m.b * x + m.d * y];
      if (u < left) left = u;
      if (u > right) right = u;
      if (v < top) top = v;
      if (v > bottom) bottom = v;
    }
    const [ox, oy] = [Math.round(m.e), Math.round(m.f)];
    // A sheet that hasn't changed since an earlier frame is not cut again: its picture is kept and laid anew. One that
    // reaches past the frame keeps only what the frame shows, so it is kept by its place too.
    const far = right - left > W * 1.2 || bottom - top > H * 0.8;
    const [x0, y0] = [Math.floor(far ? Math.max(left, -ox) : left) - reach, Math.floor(far ? Math.max(top, -oy) : top) - reach];
    const [x1, y1] = [Math.ceil(far ? Math.min(right, W - ox) : right) + reach, Math.ceil(far ? Math.min(bottom, H - oy) : bottom) + reach];
    if (x1 <= x0 || y1 <= y0 || ox + x1 < 0 || oy + y1 < 0 || ox + x0 > W || oy + y0 > H) return;
    const near = (v) => Math.round(v * 50);
    let key = `${flat} ${height.toFixed(1)} ${rough} ${torn} ${clear.toFixed(3)} ${own} ${grain} ${m.a.toFixed(4)} ${m.b.toFixed(4)} ${m.c.toFixed(4)} ${m.d.toFixed(4)} ${x0} ${y0} ${x1} ${y1}`;
    for (const points of [shape, ...holes]) {
      let [n, k] = [17, 5];
      for (const [x, y] of points) {
        n = (Math.imul(n, 31) + near(x)) | 0;
        n = (Math.imul(n, 31) + near(y)) | 0;
        k = (Math.imul(k, 1000003) ^ near(x + 3 * y)) | 0;
      }
      key += ` ${n} ${k} ${points.length}`;
    }
    const drawer = drawerOf(ctx);
    let kept = drawer.sheets.get(key);
    if (kept) {
      drawer.sheets.delete(key);
      drawer.sheets.set(key, kept);
    } else {
      kept = ctx.canvas.ownerDocument.createElement("canvas");
      kept.width = x1 - x0;
      kept.height = y1 - y0;
      const own2d = kept.getContext("2d");
      own2d.setTransform(m.a, m.b, m.c, m.d, -x0, -y0);
      make(own2d, flat, shape, { height, holes, rough, torn, clear, own, grain });
      drawer.sheets.set(key, kept);
      drawer.size += kept.width * kept.height;
      for (const [old, picture] of drawer.sheets) {
        if (drawer.size <= DRAWER) break;
        drawer.size -= picture.width * picture.height;
        picture.width = 0;
        drawer.sheets.delete(old);
      }
    }
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(kept, ox + x0, oy + y0);
    ctx.restore();
  }
  // Cuts one sheet and lays its shadow, on a canvas of its own.
  function make(ctx, flat, shape, { height, holes, rough, torn, clear, own, grain }) {
    const outline = (out = 0) => {
      const path = new Path2D();
      trace(path, torn ? tear(shape, own, out) : cut(shape, own, rough));
      holes.forEach((hole, i) => trace(path, torn ? tear(hole, own + i + 1, -out) : cut(hole, own + 31 * (i + 1), rough), -1));
      return path;
    };
    const path = outline();
    const body = torn ? outline(9) : path;
    ctx.globalAlpha = 1 - clear;
    // The shadow, in two parts: a tight one where the sheets touch, and a wide soft one that grows with the height.
    ctx.fillStyle = torn ? paint("cream.0") : flat;
    if (height > 0) {
      ctx.shadowColor = `rgba(36, 20, 32, ${0.4 - clamp(height / 160, 0, 0.16)})`;
      ctx.shadowBlur = 5 + height * 1.7;
      ctx.shadowOffsetX = height * 0.45;
      ctx.shadowOffsetY = height * 0.95;
    }
    ctx.fill(body);
    if (height > 0 && !clear) {
      ctx.shadowColor = "rgba(36, 20, 32, 0.3)";
      ctx.shadowBlur = 4;
      ctx.shadowOffsetX = 1;
      ctx.shadowOffsetY = 2;
      ctx.fill(body);
    }
    ctx.shadowColor = "transparent";
    if (torn) {
      ctx.fillStyle = flat;
      ctx.fill(path);
    }
    ctx.clip(body);
    // The grain lies in the sheet, so it moves and turns with it.
    if (grain > 0) {
      const pattern = ctx.createPattern(grainOf(ctx.canvas.ownerDocument), "repeat");
      const turn = (own % 4) * 90 + 7;
      pattern.setTransform(new DOMMatrix().translate(hash(own, 1) * TILE, hash(own, 2) * TILE).rotate(turn));
      ctx.fillStyle = pattern;
      ctx.globalAlpha *= Math.min(1, grain);
      ctx.fill(body);
    }
    // The thickness of the paper: light on the edges up and to the left, dark on those down and to the right.
    if (height > 0 && !torn) {
      const back = ctx.getTransform().inverse();
      const big = new Path2D();
      trace(big, [[-9000, -9000], [9000, -9000], [9000, 9000], [-9000, 9000]], -1);
      for (const [dx, dy, shade] of [[1.8, 2.2, "rgba(255, 252, 240, 0.42)"], [-1.4, -1.8, "rgba(40, 18, 30, 0.2)"]]) {
        const side = new Path2D(big);
        side.addPath(path, new DOMMatrix([1, 0, 0, 1, back.a * dx + back.c * dy, back.b * dx + back.d * dy]));
        ctx.fillStyle = shade;
        ctx.fill(side);
      }
    }
  }
  function pageOf(ctx) {
    const root = ctx.canvas.ownerDocument.documentElement;
    return ctx.canvas.ownerDocument.defaultView.getComputedStyle(root).getPropertyValue("--page").trim() || "#cfe5e6";
  }

  // Moves, turns, or enlarges everything draw() cuts, as one thing. turn: degrees clockwise about the point `about`,
  // where the thing is pinned; flip: true mirrors it left to right there; lift: how much higher all of it is held.
  function place(ctx, { x = 0, y = 0, turn = 0, scale = 1, flip = false, about = [0, 0], lift = 0, on = true } = {}, draw) {
    if (!on) return;
    const before = raised.get(ctx) ?? 0;
    ctx.save();
    ctx.translate(about[0] + x, about[1] + y);
    if (turn) ctx.rotate((turn * Math.PI) / 180);
    if (scale !== 1 || flip) ctx.scale(flip ? -scale : scale, scale);
    ctx.translate(-about[0], -about[1]);
    raised.set(ctx, before + lift);
    draw();
    raised.set(ctx, before);
    ctx.restore();
  }

  // Whatever draw() lays shows only inside the shape: what is seen through a window, what is glued on a thing and
  // trimmed to its edge.
  function within(ctx, shape, draw) {
    ctx.save();
    const path = new Path2D();
    trace(path, shape);
    ctx.clip(path);
    draw();
    ctx.restore();
  }

  // The page: a plain sheet over the whole frame. Without a color it is the paper of the video's palette. On the frame
  // a cover is cut from it is flat and always the palette's, the cover's own, so only the thing shows there.
  function ground(ctx, color = "page") {
    if (kit.timing?.cover) {
      ctx.fillStyle = pageOf(ctx);
      ctx.fillRect(-W, -H, 3 * W, 3 * H);
      return;
    }
    sheet(ctx, color, block(-60, -60, W + 120, H + 120), { lift: 0, rough: 0 });
  }
  // A new page laid over the one that is there: it slides in from `from`, [dx, dy] away, from `at` on, and what draw()
  // lays is on it. Nothing of it reaches past the page.
  function spread(ctx, t, at, { color = "page", from = [W + 60, 0], time = 0.5 } = {}, draw) {
    if (t < at) return;
    const left = 1 - glide(t, at, time, 30);
    place(ctx, { x: from[0] * left, y: from[1] * left }, () => {
      const page = block(-14, -14, W + 28, H + 28);
      if (left > 0) sheet(ctx, color, page, { lift: 22, rough: 1, seed: 5 });
      else ground(ctx, color);
      within(ctx, block(-12, -12, W + 24, H + 24), draw);
    });
  }

  return { W, H, FLOOR, COLORS, RAMPS, tone, table, sheet, place, within, ground, spread, oval, puff, block, curve, strip, wave, arrow, along, joint, step, swing, glide, lay, hash, clamp };
}
