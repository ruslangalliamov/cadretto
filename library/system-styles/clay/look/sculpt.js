// Sculpting: shapes described by how far a point is from their skin, joined softly, and turned into a mesh, as clay is
// pressed together. look.js gives them to every scene in kit.style; style.md lists them.
// Everything is computed, and the same numbers always give the same mesh. Sizes are in the shape's own units.

const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
};
const clamp = (value) => Math.max(0, Math.min(1, value));

// A round limb from a to b, with a radius at each end.
export function cap(a, b, ra, rb = ra) {
  const d = b.map((value, i) => value - a[i]);
  const long = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1e-9;
  return {
    f(x, y, z) {
      const h = clamp(((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / long);
      return Math.hypot(x - a[0] - d[0] * h, y - a[1] - d[1] * h, z - a[2] - d[2] * h) - (ra + (rb - ra) * h);
    },
    low: [0, 1, 2].map((i) => Math.min(a[i] - ra, b[i] - rb)),
    high: [0, 1, 2].map((i) => Math.max(a[i] + ra, b[i] + rb)),
  };
}

// An egg with three radii.
export function egg(c, r) {
  return {
    f(x, y, z) {
      const [px, py, pz] = [x - c[0], y - c[1], z - c[2]];
      const k0 = Math.hypot(px / r[0], py / r[1], pz / r[2]);
      const k1 = Math.hypot(px / r[0] ** 2, py / r[1] ** 2, pz / r[2] ** 2);
      return k1 < 1e-9 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
    },
    low: c.map((value, i) => value - r[i]),
    high: c.map((value, i) => value + r[i]),
  };
}

// A shape given by its own distance, in a box.
export const own = (f, low, high) => ({ f, low, high });
// The same shape, cut out of what comes before it.
export const hollow = (shape) => ({ ...shape, hollow: true });

// A closed outline [[x, y], ...]: how far a point is from it, below 0 inside.
const outline = (points) => (px, py) => {
  let best = Infinity;
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ax, ay] = points[j];
    const [bx, by] = points[i];
    const [ex, ey] = [bx - ax, by - ay];
    const h = clamp(((px - ax) * ex + (py - ay) * ey) / (ex * ex + ey * ey || 1e-9));
    best = Math.min(best, (px - ax - ex * h) ** 2 + (py - ay - ey * h) ** 2);
    if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
  }
  return (inside ? -1 : 1) * Math.sqrt(best);
};
const reachOf = (points, i) => [Math.min(...points.map((p) => p[i])), Math.max(...points.map((p) => p[i]))];

// An outline [[x, y], ...] with its corners drawn as one smooth line, for slab() and lathe(). A point given twice stays a
// corner. closed: false leaves the way from the last point to the first straight.
export const curve = (points, closed = true) => {
  const n = points.length;
  const at = (i) => (closed ? points[(i + n) % n] : points[Math.max(0, Math.min(n - 1, i))]);
  const out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    if (b[0] === c[0] && b[1] === c[1]) continue;
    for (let s = 0; s < 6; s++) {
      const t = s / 6;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)));
    }
  }
  if (!closed) out.push(points[n - 1]);
  return out;
};

// A block with soft edges, its middle at c.
export const block = (c, size, round = 0.15) => {
  const half = size.map((value) => value / 2);
  const r = Math.min(round, ...half);
  return own((x, y, z) => {
    const q = [Math.abs(x - c[0]) - half[0] + r, Math.abs(y - c[1]) - half[1] + r, Math.abs(z - c[2]) - half[2] + r];
    return Math.hypot(Math.max(q[0], 0), Math.max(q[1], 0), Math.max(q[2], 0)) + Math.min(Math.max(...q), 0) - r;
  }, c.map((value, i) => value - half[i]), c.map((value, i) => value + half[i]));
};

// A flat outline [[x, y], ...] as thick as depth, its middle at z = 0, its edges rounded.
export const slab = (points, depth, round = 0.08) => {
  const f = outline(points);
  const [x0, x1] = reachOf(points, 0);
  const [y0, y1] = reachOf(points, 1);
  const r = Math.min(round, depth / 2);
  return own((x, y, z) => {
    const a = f(x, y) + r;
    const b = Math.abs(z) - depth / 2 + r;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - r;
  }, [x0, y0, -depth / 2], [x1, y1, depth / 2]);
};

// A closed outline [[radius, y], ...] turned round the y axis: a pot, a bottle, a wall with a hollow inside.
export const lathe = (points, round = 0) => {
  const f = outline(points);
  const [, r] = reachOf(points, 0);
  const [y0, y1] = reachOf(points, 1);
  return own((x, y, z) => f(Math.hypot(x, z), y) - round, [-r - round, y0 - round, -r - round], [r + round, y1 + round, r + round]);
};

// A ring lying flat round the y axis: at height y, of a radius, as thick as tube to each side.
export const ring = (y, radius, tube, flat = 1) => own((x, yy, z) => Math.hypot(Math.hypot(x, z) - radius, (yy - y) / flat) - tube, [-radius - tube, y - tube * Math.max(1, flat), -radius - tube], [radius + tube, y + tube * Math.max(1, flat), radius + tube]);

// A rolled sausage through points, smooth between them. A point may carry its own radius, [x, y, z, r].
export const roll = (points, r) => {
  const at = (i) => points[Math.max(0, Math.min(points.length - 1, i))];
  const parts = points.length > 2 ? 6 : 1;
  const line = [];
  for (let i = 0; i < points.length - 1; i++) for (let s = 0; s < parts; s++) {
    const t = s / parts;
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    line.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3)).concat((b[3] ?? r) + ((c[3] ?? r) - (b[3] ?? r)) * t));
  }
  const last = points[points.length - 1];
  line.push([last[0], last[1], last[2], last[3] ?? r]);
  const pieces = line.slice(1).map((p, i) => cap(line[i].slice(0, 3), p.slice(0, 3), line[i][3], p[3]));
  return own((x, y, z) => {
    let d = Infinity;
    for (const piece of pieces) d = Math.min(d, piece.f(x, y, z));
    return d;
  }, [0, 1, 2].map((i) => Math.min(...pieces.map((p) => p.low[i]))), [0, 1, 2].map((i) => Math.max(...pieces.map((p) => p.high[i]))));
};

// A shape moved to at and turned by [x, y, z] degrees, in that order.
export const put = (shape, at = [0, 0, 0], turn = [0, 0, 0]) => {
  const [a, b, c] = turn.map((value) => (value * Math.PI) / 180);
  const spin = (p, sign) => {
    let [x, y, z] = p;
    const steps = [() => ([y, z] = [y * Math.cos(sign * a) - z * Math.sin(sign * a), y * Math.sin(sign * a) + z * Math.cos(sign * a)]), () => ([x, z] = [x * Math.cos(sign * b) + z * Math.sin(sign * b), -x * Math.sin(sign * b) + z * Math.cos(sign * b)]), () => ([x, y] = [x * Math.cos(sign * c) - y * Math.sin(sign * c), x * Math.sin(sign * c) + y * Math.cos(sign * c)])];
    for (const step of sign > 0 ? steps : steps.reverse()) step();
    return [x, y, z];
  };
  const corners = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => spin([0, 1, 2].map((k) => (i >> k & 1 ? shape.high[k] : shape.low[k])), 1));
  const still = !a && !b && !c;
  return {
    ...shape,
    f: still ? (x, y, z) => shape.f(x - at[0], y - at[1], z - at[2]) : (x, y, z) => shape.f(...spin([x - at[0], y - at[1], z - at[2]], -1)),
    low: [0, 1, 2].map((k) => Math.min(...corners.map((p) => p[k])) + at[k]),
    high: [0, 1, 2].map((k) => Math.max(...corners.map((p) => p[k])) + at[k]),
  };
};

// Noise for folds: smooth, from 0 to 1, the same for the same point.
const hash = (x, y, z) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function noise(x, y, z) {
  const [X, Y, Z] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const ease = (t) => t * t * (3 - 2 * t);
  const [u, v, w] = [ease(x - X), ease(y - Y), ease(z - Z)];
  const mix = (a, b, t) => a + (b - a) * t;
  const row = (dy, dz) => mix(hash(X, Y + dy, Z + dz), hash(X + 1, Y + dy, Z + dz), u);
  return mix(mix(row(0, 0), row(1, 0), v), mix(row(0, 1), row(1, 1), v), w);
}

// The mesh of some shapes joined. soft: how softly they join. cells: how many cells its longest side is cut into.
// folds(x, y, z): how far the skin is pushed in or out. cut(x, y, z): above 0 where the shape is cut away.
export function sculpt(THREE, shapes, { soft = 0.03, cells = 64, folds = null, cut = null } = {}) {
  const pad = 0.02 + soft;
  const low = [0, 1, 2].map((i) => Math.min(...shapes.map((shape) => shape.low[i])) - pad);
  const high = [0, 1, 2].map((i) => Math.max(...shapes.map((shape) => shape.high[i])) + pad);
  const h = Math.max(...high.map((value, i) => value - low[i])) / cells;
  const [nx, ny, nz] = high.map((value, i) => Math.ceil((value - low[i]) / h) + 1);
  const field = (x, y, z) => {
    let d = shapes[0].f(x, y, z);
    for (let i = 1; i < shapes.length; i++) {
      const e = shapes[i].f(x, y, z);
      d = shapes[i].hollow ? Math.max(d, -e) : smin(d, e, shapes[i].soft ?? soft);
    }
    if (folds && Math.abs(d) < 0.12) d += folds(x, y, z);
    return cut ? Math.max(d, cut(x, y, z)) : d;
  };
  const grid = new Float32Array(nx * ny * nz);
  const id = (x, y, z) => x + nx * (y + ny * z);
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) grid[id(x, y, z)] = field(low[0] + x * h, low[1] + y * h, low[2] + z * h);
  // One point in each cell the skin passes through, and a face across each edge it crosses.
  const point = new Int32Array(nx * ny * nz).fill(-1);
  const position = [];
  const index = [];
  const EDGES = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
  const g = new Float32Array(8);
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let mask = 0;
    for (let i = 0; i < 8; i++) {
      g[i] = grid[id(x + (i & 1), y + ((i >> 1) & 1), z + ((i >> 2) & 1))];
      if (g[i] < 0) mask |= 1 << i;
    }
    if (mask === 0 || mask === 255) continue;
    let [sx, sy, sz, n] = [0, 0, 0, 0];
    for (const [a, b] of EDGES) {
      if (g[a] < 0 === g[b] < 0) continue;
      const t = g[a] / (g[a] - g[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t;
      sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t;
      sz += ((a >> 2) & 1) + (((b >> 2) & 1) - ((a >> 2) & 1)) * t;
      n += 1;
    }
    point[id(x, y, z)] = position.length / 3;
    position.push(low[0] + (x + sx / n) * h, low[1] + (y + sy / n) * h, low[2] + (z + sz / n) * h);
  }
  const face = (a, b, c, d, turned) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (turned) index.push(a, b, c, a, c, d);
    else index.push(a, c, b, a, d, c);
  };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const inside = grid[id(x, y, z)] < 0;
    if (inside !== grid[id(x + 1, y, z)] < 0) face(point[id(x, y - 1, z - 1)], point[id(x, y, z - 1)], point[id(x, y, z)], point[id(x, y - 1, z)], inside);
    if (inside !== grid[id(x, y + 1, z)] < 0) face(point[id(x - 1, y, z - 1)], point[id(x - 1, y, z)], point[id(x, y, z)], point[id(x, y, z - 1)], inside);
    if (inside !== grid[id(x, y, z + 1)] < 0) face(point[id(x - 1, y - 1, z)], point[id(x, y - 1, z)], point[id(x, y, z)], point[id(x - 1, y, z)], inside);
  }
  const normal = [];
  const e = h * 0.6;
  for (let i = 0; i < position.length; i += 3) {
    const [x, y, z] = [position[i], position[i + 1], position[i + 2]];
    const n = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)];
    const size = Math.hypot(...n) || 1;
    normal.push(n[0] / size, n[1] / size, n[2] / size);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((position.length / 3) * 2), 2));
  geometry.setIndex(index);
  // Made by a tool of the style, with its own rounded edges: not a plain shape.
  geometry.userData.kit = true;
  return geometry;
}

// What a hand and a tool leave on the skin, for folds of sculpt(). dents: soft hollows. comb: grooves of a modelling
// tool, side by side along the way it was drawn: fur, hair, bark, straw, grass. All together: folds(a, b).
export const dents = (deep = 0.02, size = 1) => (x, y, z) => deep * 2 * (noise(x / size + 5, y / size + 2, z / size + 7) - 0.5);
export const comb = ({ along = [0, 1, 0], pitch = 0.16, deep = 0.02, wander = 0.6 } = {}) => {
  const size = Math.hypot(...along) || 1;
  const [ax, ay, az] = along.map((value) => value / size);
  return (x, y, z) => {
    const run = x * ax + y * ay + z * az;
    const [px, py, pz] = [x - run * ax, y - run * ay, z - run * az];
    // Grooves lie round a middle line, so they show from every side; each breaks off and starts again, as strokes do.
    const bend = wander * (noise(px / pitch / 5 + 3, run / pitch / 6, pz / pitch / 5 + 9) - 0.5);
    const a = Math.abs(ay) > 0.7 ? Math.atan2(px, pz) * Math.hypot(px, pz) : Math.abs(ax) > 0.7 ? Math.atan2(py, pz) * Math.hypot(py, pz) : px + 0.6 * py;
    return deep * Math.sin((a / pitch + bend) * Math.PI * 2) * (0.35 + 0.65 * noise(px / pitch / 2, run / pitch / 5, pz / pitch / 2));
  };
};
export const folds = (...list) => (x, y, z) => list.reduce((sum, one) => sum + one(x, y, z), 0);

// Where a thing is cut open with a wire, for cut of sculpt(). half: all that is past the point at, the way toward goes,
// is gone. wedge: a slice round the y axis, between two angles in degrees, 0 toward +z and 90 toward +x.
export const half = (toward = [0, 0, 1], at = [0, 0, 0]) => {
  const size = Math.hypot(...toward);
  const [a, b, c] = toward.map((value) => value / size);
  return (x, y, z) => (x - at[0]) * a + (y - at[1]) * b + (z - at[2]) * c;
};
export const wedge = (from, to) => {
  const side = (angle, sign) => {
    const a = (angle * Math.PI) / 180;
    return (x, z) => sign * (x * Math.cos(a) - z * Math.sin(a));
  };
  const [one, two] = [side(from, 1), side(to, -1)];
  return to - from <= 180 ? (x, y, z) => Math.min(one(x, z), two(x, z)) : (x, y, z) => Math.max(one(x, z), two(x, z));
};
