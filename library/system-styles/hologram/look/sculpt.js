// Sculpting: shapes described by how far a point is from their skin, joined softly, and turned into a mesh, as clay is pressed together.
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
