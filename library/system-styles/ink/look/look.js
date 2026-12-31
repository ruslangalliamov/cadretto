// Ink: the grid, the pace, the pigments, and the pen a scene draws with. The picture is a drawing in black ink on
// warm paper, on a canvas that a custom element holds, in pixels of the frame. The style keeps no things of its own:
// every scene draws what it shows with these tools, in the manner style.md describes. A scene finds them in kit.style.
export const grid = { columns: 6, rows: 12, gutter: 20 };
// Words come in as if written, quickly, and go as quickly.
export const motion = { enter: 0.4, exit: 0.2, rise: 10, mark: 0.4, carry: 0.5 };
export const pane = { top: 104, side: 34, bottom: 34 };
// The marker is a stroke of thin red wash, not a page of it.
export const marker = { most: 0.12 };

// The inks a line is drawn in. "ink" is the pen; "thin" is the same ink with water, for what stands far or behind;
// "accent" is red ink, for the one thing the voice is about.
const INKS = { ink: "#1f1a17", thin: "#8d8174", accent: "#c2391f", paper: "#f3ead8" };
// The pigments of a wash. A picture has one spot of one of them.
const PIGMENTS = { red: "#dd4a2c", blue: "#3b78b8", ochre: "#e3a02c", green: "#7f9f4e", rose: "#dc7f86", violet: "#7f6bb0", sepia: "#ab7a4a", grey: "#8c99a6" };

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const lerp = (a, b, p) => a + (b - a) * p;
const smooth = (p) => p * p * (3 - 2 * p);
// A steady number from 0 to 1 for any two whole numbers: the same on every frame.
function hash(a, b = 0) {
  let n = (Math.imul((a | 0) + 1013, 374761393) + Math.imul((b | 0) + 7919, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// A smooth wander from -1 to 1 along s, another one for every seed: the tremor of a hand.
function wander(s, seed) {
  const i = Math.floor(s);
  return lerp(hash(i, seed), hash(i + 1, seed), smooth(s - i)) * 2 - 1;
}
// The time of a drawing that changes `rate` times a second: a thing that moves is drawn anew, not slid.
const steps = (t, rate = 12) => Math.floor(t * rate + 1e-6) / rate;

// ---- Lines and shapes. A line is a list of points, [[x, y], ...], or an SVG path in one stroke, "M10 20 C ...".
const PATHS = new Map();
function points(line) {
  if (typeof line !== "string") return line;
  let list = PATHS.get(line);
  if (!list) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", line);
    const length = path.getTotalLength();
    const n = Math.max(2, Math.ceil(length / 6));
    list = [];
    for (let i = 0; i <= n; i++) {
      const { x, y } = path.getPointAtLength((length * i) / n);
      list.push([x, y]);
    }
    if (/z\s*$/i.test(line)) list.pop();
    PATHS.set(line, list);
  }
  return list;
}
// A smooth line through points. closed: it comes back to its first point. A third number of a point, such as the
// half thickness limb() reads, is carried along smoothly.
function curve(list, closed = false, cuts = 10) {
  const n = list.length;
  const at = (i) => (closed ? list[((i % n) + n) % n] : list[clamp(i, 0, n - 1)]);
  const made = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < cuts; k++) {
      const u = k / cuts;
      made.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)));
    }
  }
  if (!closed) made.push(list[n - 1]);
  return made;
}
// A closed oval. turn: how far it leans, in degrees.
function oval(cx, cy, rx, ry = rx, turn = 0) {
  const n = Math.max(12, Math.ceil((rx + ry) / 5));
  const [c, s] = [Math.cos((turn * Math.PI) / 180), Math.sin((turn * Math.PI) / 180)];
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * 2 * Math.PI - 2.2;
    const [x, y] = [rx * Math.cos(a), ry * Math.sin(a)];
    return [cx + x * c - y * s, cy + x * s + y * c];
  });
}
// A closed block with corners r deep.
function box(x, y, w, h, r = 0) {
  if (!r) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const made = [];
  for (const [cx, cy, from] of [[x + w - r, y + r, -90], [x + w - r, y + h - r, 0], [x + r, y + h - r, 90], [x + r, y + r, 180]]) {
    for (let k = 0; k <= 6; k++) {
      const a = ((from + k * 15) * Math.PI) / 180;
      made.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  }
  return made;
}
// The closed outline of something long that bends and narrows: an arm, a leg, a branch, a hose. Every point carries
// half its thickness there: [x, y, r].
function limb(list) {
  const line = list.length > 2 ? curve(list, false, 6) : curve(list, false, 8);
  const [left, right] = [[], []];
  line.forEach(([x, y, r], i) => {
    const [ax, ay] = line[Math.max(0, i - 1)];
    const [bx, by] = line[Math.min(line.length - 1, i + 1)];
    const d = Math.hypot(bx - ax, by - ay) || 1;
    const [nx, ny] = [-(by - ay) / d, (bx - ax) / d];
    left.push([x + nx * r, y + ny * r]);
    right.push([x - nx * r, y - ny * r]);
  });
  const cap = (i, j) => {
    const [x, y, r] = line[i];
    const [px, py] = line[j];
    const a = Math.atan2(y - py, x - px);
    return [-60, -30, 0, 30, 60].map((k) => [x + r * Math.cos(a + (k * Math.PI) / 180), y + r * Math.sin(a + (k * Math.PI) / 180)]);
  };
  const last = line.length - 1;
  return [...right, ...cap(last, last - 1), ...left.reverse(), ...cap(0, 1)];
}
// Where two bones of lengths a and b meet when they reach from one point to another: a knee, an elbow. bend: 1 or
// -1, the side it bends to.
function joint([x0, y0], [x1, y1], a, b, bend = 1) {
  const d = clamp(Math.hypot(x1 - x0, y1 - y0), Math.abs(a - b) + 0.5, a + b - 0.5);
  const base = Math.atan2(y1 - y0, x1 - x0);
  const off = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return [x0 + a * Math.cos(base + bend * off), y0 + a * Math.sin(base + bend * off)];
}
// Whether a point is inside a closed shape.
function within(shape, x, y) {
  let odd = false;
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, ay] = shape[i];
    const [bx, by] = shape[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
  }
  return odd;
}
// within() for many points of one shape: it looks only at the sides near a point's own height.
function tester(shape) {
  const ROW = 16;
  const rows = new Map();
  for (let i = 0, j = shape.length - 1; i < shape.length; j = i++) {
    const [ax, ay] = shape[i];
    const [bx, by] = shape[j];
    if (ay === by) continue;
    for (let k = Math.floor(Math.min(ay, by) / ROW); k <= Math.floor(Math.max(ay, by) / ROW); k++) {
      if (!rows.has(k)) rows.set(k, []);
      rows.get(k).push([ax, ay, bx, by]);
    }
  }
  return (x, y) => {
    let odd = false;
    for (const [ax, ay, bx, by] of rows.get(Math.floor(y / ROW)) ?? []) if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd;
    return odd;
  };
}
// The same line with a point every `gap` pixels.
function even(list, gap, closed = false) {
  const line = closed ? [...list, list[0]] : list;
  const made = [line[0].slice(0, 2)];
  let next = gap;
  let gone = 0;
  for (let i = 0; i + 1 < line.length; i++) {
    const [[ax, ay], [bx, by]] = [line[i], line[i + 1]];
    const length = Math.hypot(bx - ax, by - ay);
    while (length > 0 && next <= gone + length) {
      const u = (next - gone) / length;
      made.push([ax + (bx - ax) * u, ay + (by - ay) * u]);
      next += gap;
    }
    gone += length;
  }
  const end = line[line.length - 1];
  const [lx, ly] = made[made.length - 1];
  if (Math.hypot(end[0] - lx, end[1] - ly) > gap * 0.3) made.push([end[0], end[1]]);
  return made;
}
const lengthOf = (list) => list.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - list[i - 1][0], y - list[i - 1][1]) : 0), 0);

// ---- Tones for hatch(): how dark it is at a point, from 0, bare paper, to 1.
// From bare at one point to dark at another.
const toward = (x0, y0, x1, y1, most = 1) => {
  const [dx, dy] = [x1 - x0, y1 - y0];
  return (x, y) => most * clamp(((x - x0) * dx + (y - y0) * dy) / (dx * dx + dy * dy));
};
// A round body lit from the upper left: dark at its lower right, with a thin light along the very edge.
const round = (cx, cy, rx, ry = rx, most = 1) => (x, y) => {
  const [u, v] = [(x - cx) / rx, (y - cy) / ry];
  return most * clamp(0.62 * (u * 0.62 + v * 0.78) + 0.55 * (u * u + v * v) - 0.18);
};

// A sheet: the canvas of an element, and what the pen needs to know of the frame it is on.
const SPARE = new WeakMap();
const GRAINS = new WeakMap();

export function builders(kit) {
  const FRAME = kit.frame.FRAME;
  const [W, H] = [FRAME.width, FRAME.height];

  function blank(doc, w = W, h = H) {
    const canvas = doc.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }
  // A second canvas to mix a wash on before it goes under the lines.
  function spare(doc) {
    if (!SPARE.has(doc)) SPARE.set(doc, blank(doc).getContext("2d"));
    const ctx = SPARE.get(doc);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    return ctx;
  }
  // How pigment settles: a soft cloud with a fine grain on it, made once.
  function grain(doc) {
    if (GRAINS.has(doc)) return GRAINS.get(doc);
    const size = 512;
    const canvas = blank(doc, size, size);
    const ctx = canvas.getContext("2d");
    const image = ctx.createImageData(size, size);
    const cell = (x, y, n, seed) => {
      const [u, v] = [(x / size) * n, (y / size) * n];
      const [i, j] = [Math.floor(u), Math.floor(v)];
      const [p, q] = [smooth(u - i), smooth(v - j)];
      const at = (a, b) => hash((a % n) + (b % n) * n, seed);
      return lerp(lerp(at(i, j), at(i + 1, j), p), lerp(at(i, j + 1), at(i + 1, j + 1), p), q);
    };
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const cloud = 0.55 * cell(x, y, 3, 11) + 0.45 * cell(x, y, 7, 12);
        const fine = 0.5 * cell(x, y, 171, 13) + 0.5 * hash(x, y);
        image.data[(y * size + x) * 4 + 3] = 255 * clamp((cloud - 0.3) * 1.25 + (fine - 0.5) * 0.2);
      }
    }
    ctx.putImageData(image, 0, 0);
    GRAINS.set(doc, canvas);
    return canvas;
  }

  // The sheet in a custom element's node: one canvas over the whole frame, whatever the element's place, wiped for a
  // new frame. The checks go by the element's cells, so leave out those that words stand in. t: the time now, which every pen on it goes by.
  function sheet(node, place, t) {
    let canvas = node.firstChild;
    if (!canvas) {
      canvas = blank(node.ownerDocument);
      Object.assign(canvas.style, { position: "absolute", left: `${-place.left}px`, top: `${-place.top}px`, width: `${W}px`, height: `${H}px`, maxWidth: "none" });
      node.appendChild(canvas);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    return { ctx, t, things: 0 };
  }

  // One stroke of the pen along frame points: its width lives, its line trembles. p: how much of it is drawn.
  function stroke(ctx, list, { w = 6, color = "ink", seed = 0, breath = 0, taper = 1, loose = 1, p = 1, alpha = 1 }) {
    const line = even(list, 5);
    const total = lengthOf(line);
    if (total < 1 || p <= 0) return;
    const shown = total * Math.min(p, 1);
    const [left, right] = [[], []];
    // Short strokes start and end thinner sooner than long ones.
    const lead = Math.min(46, total * 0.3);
    let s = 0;
    for (let i = 0; i < line.length; i++) {
      const [x, y] = line[i];
      if (i) s += Math.hypot(x - line[i - 1][0], y - line[i - 1][1]);
      if (s > shown + 4) break;
      const [ax, ay] = line[Math.max(0, i - 1)];
      const [bx, by] = line[Math.min(line.length - 1, i + 1)];
      const d = Math.hypot(bx - ax, by - ay) || 1;
      const [nx, ny] = [-(by - ay) / d, (bx - ax) / d];
      const off = loose * (2.3 * wander(s / 95, seed) + 0.8 * wander(s / 27, seed + 1) + 0.75 * wander(s / 50, seed + 101 + breath));
      // The nib is broad across one slant: a line that falls to the right is thicker than one that rises.
      const nib = 1 + 0.26 * ((bx - ax) * 0.6 + (by - ay) * 0.8) / d;
      const press = 0.94 + 0.42 * wander(s / 120, seed + 2) + 0.12 * wander(s / 17, seed + 3);
      const ends = 1 - taper * (0.62 * (1 - smooth(clamp(s / lead))) + 0.78 * (1 - smooth(clamp((total - s) / lead))));
      const half = Math.max(0.55, 0.5 * w * nib * press * Math.max(0.12, ends));
      const tooth = 0.3 * wander(s / 6, seed + 4);
      left.push([x + nx * (off + half + tooth), y + ny * (off + half + tooth)]);
      right.push([x + nx * (off - half + tooth), y + ny * (off - half + tooth)]);
    }
    if (left.length < 2) return;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = INKS[color] ?? color;
    ctx.beginPath();
    left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    const [[ax, ay], [bx, by]] = [left[left.length - 1], right[right.length - 1]];
    ctx.arc((ax + bx) / 2, (ay + by) / 2, Math.hypot(ax - bx, ay - by) / 2, Math.atan2(ay - by, ax - bx), Math.atan2(by - ay, bx - ax), true);
    for (let i = right.length - 1; i >= 0; i--) ctx.lineTo(...right[i]);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const trace = (ctx, list) => {
    list.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
  };

  // A spot of watercolor in a shape of frame points: uneven, darker at its rim, a little off the line it belongs to.
  function spot(ctx, shape, { pigment, seed, p, dx, dy, strength, loose }) {
    const doc = ctx.canvas.ownerDocument;
    const mix = spare(doc);
    const color = PIGMENTS[pigment] ?? pigment;
    const ring = even(shape, 9, true);
    const xs = ring.map(([x]) => x);
    const ys = ring.map(([, y]) => y);
    const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const size = Math.hypot(x1 - x0, y1 - y0);
    const swim = Math.min(13, 3 + size * 0.035) * loose;
    // The brush's own edge: a loose version of the shape, another one for each layer of paint.
    const edge = (layer, grow) => ring.map(([x, y], i) => {
      const [ax, ay] = ring[(i + ring.length - 1) % ring.length];
      const [bx, by] = ring[(i + 1) % ring.length];
      const d = Math.hypot(bx - ax, by - ay) || 1;
      const turn = (i / ring.length) * Math.max(6, Math.round(size / 60));
      // Fades to nothing where the ring closes, so its ends meet.
      const seam = smooth(clamp(Math.min(i, ring.length - i) / 6));
      const off = grow + swim * seam * (wander(turn, seed + layer) + 0.35 * wander(turn * 3.7, seed + layer + 7));
      return [x + dx - (off * (by - ay)) / d, y + dy + (off * (bx - ax)) / d];
    });
    const area = ring.reduce((sum, [x, y], i) => { const [a, b] = ring[(i + 1) % ring.length]; return sum + x * b - a * y; }, 0);
    const out = area > 0 ? -1 : 1;
    const body = edge(20, 0);
    const reach = lerp(0.16, 1.15, 1 - (1 - p) ** 2) * size;
    const [cx, cy] = [lerp(x0, x1, 0.4) + dx, lerp(y0, y1, 0.36) + dy];
    mix.save();
    if (p < 1) {
      // It spreads from where the brush touched first.
      mix.beginPath();
      trace(mix, Array.from({ length: 40 }, (_, i) => {
        const r = reach * (1 + 0.16 * wander(i / 4, seed + 31) * smooth(clamp(Math.min(i, 40 - i) / 5)));
        return [cx + r * Math.cos((i / 40) * 2 * Math.PI), cy + r * Math.sin((i / 40) * 2 * Math.PI)];
      }));
      mix.clip();
    }
    mix.fillStyle = color;
    mix.globalAlpha = 0.66;
    mix.beginPath();
    trace(mix, body);
    mix.fill();
    mix.save();
    mix.clip();
    // Paint gathers at the rim as it dries.
    mix.strokeStyle = color;
    mix.lineJoin = "round";
    for (const [width, alpha] of [[size * 0.09 + 10, 0.14], [22, 0.16], [7, 0.6]]) {
      mix.globalAlpha = alpha;
      mix.lineWidth = width;
      mix.stroke();
    }
    // A second layer, smaller, laid while the first was wet.
    mix.globalAlpha = 0.2;
    mix.beginPath();
    trace(mix, edge(50, out * -size * 0.07));
    mix.fill();
    // Clouds and grain: less paint here and there.
    mix.globalCompositeOperation = "destination-out";
    mix.globalAlpha = 0.85;
    const fine = mix.createPattern(grain(doc), "repeat");
    fine.setTransform(new DOMMatrix().translate(x0, y0));
    mix.fillStyle = fine;
    mix.fillRect(x0 - 40, y0 - 40, x1 - x0 + 80, y1 - y0 + 80);
    mix.restore();
    mix.restore();
    ctx.globalCompositeOperation = "destination-over";
    ctx.globalAlpha = strength;
    ctx.drawImage(mix.canvas, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }

  // A thing, drawn stroke after stroke by one hand: make(pen) lists its strokes in the order they are drawn.
  //   at, over    when the hand starts, and the seconds it takes. Without them the thing is there, drawn
  //   x, y, turn, scale, flip, about    where it stands: moved by x, y, turned by degrees, enlarged, and mirrored
  //               about a point. The pen's width stays the same at any scale
  //   breathe     how much the finished drawing lives: 1 by default, 0 for still
  function thing(page, { at = null, over = 1, seed, breathe = 1, ...where } = {}, make) {
    const { ctx, t } = page;
    const own = (seed ?? page.things * 97 + 5) * 131;
    page.things += 1;
    const breath = breathe ? Math.floor(t * 4 + hash(own) * 4) % 3 : 0;
    const list = [];
    let places = [where].map(matrix);
    const map = (line) => {
      const [a, b, c, d, e, f] = places[places.length - 1];
      return points(line).map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
    };
    // Several shapes given as one, [[...], [...]] of lines or paths.
    const many = (shape) => (Array.isArray(shape) && (typeof shape[0] === "string" || Array.isArray(shape[0]?.[0])) ? shape : [shape]);
    const next = () => own + list.length * 17;
    let turn = 0;
    const add = (weight, draw) => list.push({ weight, draw, turn });
    const wipe = (shape) => {
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000";
      ctx.beginPath();
      trace(ctx, shape);
      ctx.fill();
      ctx.globalCompositeOperation = "source-over";
    };
    const pen = {
      // A stroke along a line. w: how broad the pen is. part: [from, to], the share of the line that shows, for what
      // runs along it. loose: how much the hand trembles, 1 by default. alpha: less than 1 for thin ink.
      line(line, { w = 6, color, taper = 1, loose = 1, alpha = 1, part } = {}) {
        let mapped = map(line);
        if (part) {
          const fine = even(mapped, 5);
          mapped = fine.slice(Math.floor(clamp(part[0]) * (fine.length - 1)), Math.ceil(clamp(part[1]) * (fine.length - 1)) + 1);
          if (mapped.length < 3) return;
        }
        const seed = next();
        add(lengthOf(mapped), (p) => stroke(ctx, mapped, { w, color, seed, breath: breathe ? breath : 0, taper, loose: loose, alpha, p }));
      },
      // The outline of a closed shape. It covers what was drawn behind it: clear: false leaves that showing. Several
      // shapes in a list become one body, with a line around the whole and none inside.
      shape(shape, { w = 7, color, loose = 1, clear = true, taper = 0.8, alpha = 1 } = {}) {
        const bodies = many(shape).map(map);
        const runs = [];
        if (bodies.length === 1) {
          // The line runs a little past its start, as a pen does.
          const ring = even(bodies[0], 5, true);
          runs.push([...ring, ...ring.slice(1, 1 + Math.min(4, Math.floor(ring.length / 10)))]);
        } else {
          const inside = bodies.map(tester);
          bodies.forEach((body, k) => {
            const ring = even(body, 5, true);
            const outer = ring.map(([x, y]) => !inside.some((is, j) => j !== k && is(x, y)));
            const from = Math.max(0, outer.findIndex((is, i) => is && !outer[(i + ring.length - 1) % ring.length]));
            let run = [];
            for (let i = 0; i <= ring.length; i++) {
              const j = (from + i) % ring.length;
              if (i < ring.length && outer[j]) run.push(ring[j]);
              else { if (run.length > 2) runs.push(run); run = []; }
            }
          });
        }
        const lengths = runs.map(lengthOf);
        const total = lengths.reduce((a, b) => a + b, 0);
        const seed = next();
        add(total, (p) => {
          if (clear) {
            if (bodies.length === 1) { const n = Math.ceil(runs[0].length * p); if (n > 2) wipe(p < 1 ? runs[0].slice(0, n) : bodies[0]); }
            else {
              ctx.save();
              if (p < 1) {
                const all = runs.flat();
                ctx.beginPath();
                trace(ctx, all.slice(0, Math.max(3, Math.ceil(all.length * p))));
                ctx.clip();
              }
              bodies.forEach(wipe);
              ctx.restore();
            }
          }
          let left = p * total;
          runs.forEach((run, i) => {
            if (left > 0) stroke(ctx, run, { w, color, seed: seed + i * 5, breath, taper, loose, alpha, p: left / lengths[i] });
            left -= lengths[i];
          });
        });
      },
      // Bare paper in a shape: what was drawn there is gone.
      clear(shape) {
        const bodies = many(shape).map(map);
        add(1, () => bodies.forEach(wipe));
      },
      // Tone laid in strokes. tone: 0 to 1, or how dark it is at a point, (x, y) => 0 to 1, as toward() and round()
      // give. angle: the slant of the strokes in degrees; gap: between them; bend: how far they bow, to follow a
      // round body; cross: a second layer across the first where it is darker than that. not: shapes left bare.
      hatch(shape, { tone = 0.6, angle = -52, gap = 13, w = 3, bend = 0, cross, not, color, alpha = 1 } = {}) {
        const bodies = many(shape).map((body) => even(points(body), 9, true));
        const full = bodies.map(tester);
        const bare = not ? many(not).map((body) => tester(points(body))) : [];
        const dark = typeof tone === "function" ? tone : () => tone;
        const seed = next();
        const strokes = [];
        const lay = (slant, floor, salt) => {
          const [c, s] = [Math.cos((slant * Math.PI) / 180), Math.sin((slant * Math.PI) / 180)];
          let [u0, u1, v0, v1] = [1e9, -1e9, 1e9, -1e9];
          for (const body of bodies) for (const [x, y] of body) {
            const [u, v] = [x * c + y * s, -x * s + y * c];
            [u0, u1, v0, v1] = [Math.min(u0, u), Math.max(u1, u), Math.min(v0, v), Math.max(v1, v)];
          }
          for (let k = Math.floor((v0 - Math.abs(bend)) / gap); k <= Math.ceil((v1 + Math.abs(bend)) / gap); k++) {
            const mine = seed + salt + k * 7;
            const need = floor + (1 - floor) * ([0.2, 0.5, 0.32, 0.68][((k % 4) + 4) % 4] + 0.2 * (hash(k, seed + salt) - 0.5));
            const lean = (hash(k, seed + salt + 1) - 0.5) * 0.05;
            let run = [];
            const end = () => {
              if (run.length > 2) strokes.push({ run, seed: mine + strokes.length, w: w * (0.72 + 0.6 * clamp(dark(...run[run.length >> 1]))) });
              run = [];
            };
            for (let u = u0 - 7 * hash(k, seed + 3); u <= u1 + 7; u += 7) {
              const q = clamp((u - u0) / (u1 - u0 || 1)) * 2 - 1;
              const v = (k + 0.5 + 0.34 * (hash(k, seed + salt + 2) - 0.5)) * gap + lean * (u - (u0 + u1) / 2) + bend * (1 - q * q);
              const [x, y] = [u * c - v * s, u * s + v * c];
              // The end of a stroke is where the tone runs out, not one straight edge.
              if (dark(x, y) + 0.12 * wander(u / 45, mine) > need && full.some((is) => is(x, y)) && !bare.some((is) => is(x, y))) run.push([x, y]);
              else end();
            }
            end();
          }
        };
        lay(angle, 0, 0);
        if (cross !== undefined) lay(angle + 68, cross, 5000);
        const drawn = strokes.map((item) => ({ ...item, run: map(item.run), length: lengthOf(item.run) }));
        const total = drawn.reduce((sum, item) => sum + item.length, 0);
        // Hatching goes four times as fast as an outline.
        add(total / 4, (p) => {
          let left = p * total;
          for (const item of drawn) {
            if (left <= 0) break;
            stroke(ctx, item.run, { w: item.w, color, seed: item.seed, breath, taper: 0.8, loose: 0.5, alpha, p: left / item.length });
            left -= item.length;
          }
        });
      },
      // A small spot of solid ink: an eye, a nose, a button, a hole.
      dab(shape, { color = "ink" } = {}) {
        const bodies = many(shape).map(map);
        add(30, (p) => {
          ctx.fillStyle = INKS[color] ?? color;
          for (const body of bodies) {
            const [cx, cy] = body.reduce(([a, b], [x, y]) => [a + x / body.length, b + y / body.length], [0, 0]);
            ctx.beginPath();
            trace(ctx, body.map(([x, y], i) => [lerp(cx, x, p) + 0.5 * wander(i, own + breath), lerp(cy, y, p) + 0.5 * wander(i + 40, own + breath)]));
            ctx.fill();
          }
        });
      },
      // The spot of watercolor, under the lines drawn so far. x, y: how far off the line it lies. strength: 1 by
      // default, less for more water.
      wash(shape, pigment = "red", { x = 9, y = -7, strength = 1, loose = 1 } = {}) {
        const body = map(shape);
        const seed = next();
        add(700, (p) => spot(ctx, body, { pigment, seed, p, dx: x, dy: y, strength, loose }));
      },
      // When the hand gets to what parts() draws: 0 by default, what has a lower number is drawn sooner. What lies in
      // front of what stays the order of the list: so a coat can be drawn before the legs it covers.
      when(number, parts) {
        const before = turn;
        turn = number;
        parts();
        turn = before;
      },
      // Everything in parts() moves, turns, or grows together.
      place(more, parts) {
        places.push(join(places[places.length - 1], matrix(more)));
        parts();
        places.pop();
      },
    };
    make(pen);
    const total = list.reduce((sum, { weight }) => sum + weight, 0);
    let left = at === null ? Infinity : clamp((t - at) / Math.max(over, 0.01)) * total;
    for (const item of [...list].sort((a, b) => a.turn - b.turn)) {
      item.share = clamp(left / Math.max(item.weight, 0.01));
      left -= item.weight;
    }
    for (const { share, draw } of list) if (share > 0) draw(share);
  }

  return { W, H, INKS, PIGMENTS, sheet, thing, curve, oval, box, limb, joint, within, toward, round, steps, wander, hash, clamp, lerp, smooth };
}

// Where a thing stands, as one matrix.
function matrix({ x = 0, y = 0, turn = 0, scale = 1, flip = false, about = [0, 0] }) {
  const a = (turn * Math.PI) / 180;
  const [c, s] = [Math.cos(a) * scale, Math.sin(a) * scale];
  const m = flip ? [-c, -s, -s, c] : [c, s, -s, c];
  const [px, py] = about;
  return [...m, px + x - (m[0] * px + m[2] * py), py + y - (m[1] * px + m[3] * py)];
}
function join([a, b, c, d, e, f], [g, h, i, j, k, l]) {
  return [a * g + c * h, b * g + d * h, a * i + c * j, b * i + d * j, a * k + c * l + e, b * k + d * l + f];
}
