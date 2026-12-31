// The cubes of Voxel: drawing a thing on a grid of cubes, and the shapes three.js draws it from. A drawing is a set of
// filled cells, each with the name of a color. Everything here is computed from numbers alone, so every frame can be
// drawn on its own.

// The size of a cube, in units of the scene. One size for everything in every video.
export const CUBE = 0.125;

export const hash = (x, y = 0, z = 0) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
const clamp01 = (value) => Math.min(Math.max(value, 0), 1);
const keyOf = (x, y, z) => (x + 1024) * 4194304 + (y + 1024) * 2048 + (z + 1024);
const cellOf = (key) => [Math.floor(key / 4194304) - 1024, (Math.floor(key / 2048) % 2048) - 1024, (key % 2048) - 1024];

// ---- Drawing

// Fills cells. Every shape takes a color first: a name, or a function (x, y, z) that gives one. Places and sizes are in
// cubes. A cell's middle stands at its x and z, and y counts up from the floor: cell y = 0 is the lowest row.
// mode: "add" fills cells, "carve" empties them, "paint" gives a new color to those already filled.
function shapes(cells, mode, self) {
  const put = (color, x, y, z) => {
    const key = keyOf(x, y, z);
    if (mode === "carve") cells.delete(key);
    else if (mode === "add" || cells.has(key)) {
      const name = typeof color === "function" ? color(x, y, z, cells.get(key)) : color;
      if (name) cells.set(key, name);
    }
  };
  const each = (color, [x0, y0, z0], [x1, y1, z1], test) => {
    for (let x = Math.ceil(x0); x <= Math.floor(x1); x++)
      for (let y = Math.ceil(y0); y <= Math.floor(y1); y++)
        for (let z = Math.ceil(z0); z <= Math.floor(z1); z++) if (!test || test(x, y, z)) put(color, x, y, z);
    return self;
  };
  const about = ([x, y, z], [rx, ry, rz]) => [[x - rx, y - ry - 1, z - rz], [x + rx, y + ry, z + rz]];
  const tools = {
    // A block from one cell to another, both filled. round: how many cubes its corners are cut back by.
    box: (color, from, to, { round = 0 } = {}) => {
      const low = from.map((v, i) => Math.min(v, to[i]));
      const high = from.map((v, i) => Math.max(v, to[i]));
      return each(color, low, high, round > 0 && ((x, y, z) => {
        const out = [x, y, z].map((v, i) => Math.max(low[i] + round - v, v - high[i] + round, 0));
        return Math.hypot(...out) <= round + 0.35;
      }));
    },
    // A ball, or an egg when r is [rx, ry, rz]. centre may stand between cells.
    ball: (color, centre, r) => {
      const radii = Array.isArray(r) ? r : [r, r, r];
      return each(color, ...about(centre, radii), (x, y, z) => ((x - centre[0]) / radii[0]) ** 2 + ((y + 0.5 - centre[1]) / radii[1]) ** 2 + ((z - centre[2]) / radii[2]) ** 2 <= 1);
    },
    // A turned thing, as a pot or a wheel: its radius up its axis, [[radius, height], ...]. at: the foot of its axis.
    // axis: "y", or "x" or "z" for one that lies on its side. squash: how deep it is against its width.
    turned: (color, at, profile, { axis = "y", squash = 1 } = {}) => {
      const top = profile[profile.length - 1][1];
      const low = profile[0][1];
      const wide = Math.max(...profile.map(([r]) => r));
      const radius = (h) => {
        const above = profile.findIndex(([, y]) => y >= h);
        const i = above < 0 ? profile.length - 1 : Math.max(1, above);
        const [r0, y0] = profile[i - 1];
        const [r1, y1] = profile[i];
        return y1 === y0 ? r1 : r0 + ((r1 - r0) * (h - y0)) / (y1 - y0);
      };
      const n = "xyz".indexOf(axis);
      const from = at.map((v, i) => (i === n ? v + low - 1 : v - wide - 1));
      const to = at.map((v, i) => (i === n ? v + top : v + wide));
      return each(color, from, to, (x, y, z) => {
        const p = [x - at[0], y + 0.5 - at[1], z - at[2]];
        if (p[n] < low || p[n] > top) return false;
        const [a, b] = p.filter((_, i) => i !== n);
        return Math.hypot(a, b / squash) <= radius(p[n]) + 0.2;
      });
    },
    // A round line through points: a pipe, a branch, a limb. A point may carry its own radius, [x, y, z, r].
    tube: (color, points, r = 1) => {
      const reach = Math.max(r, ...points.map((p) => p[3] ?? 0));
      const low = [0, 1, 2].map((i) => Math.min(...points.map((p) => p[i])) - reach - 1);
      const high = [0, 1, 2].map((i) => Math.max(...points.map((p) => p[i])) + reach);
      const parts = points.slice(1).map((b, i) => [points[i], b]);
      return each(color, low, high, (x, y, z) => parts.some(([a, b]) => {
        const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const p = [x - a[0], y + 0.5 - a[1], z - a[2]];
        const k = clamp01((p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2 || 1));
        const radius = (a[3] ?? r) + ((b[3] ?? r) - (a[3] ?? r)) * k;
        return Math.hypot(p[0] - d[0] * k, p[1] - d[1] * k, p[2] - d[2] * k) <= radius;
      }));
    },
    // A flat shape with a drawn edge, as a leaf, a gear, a wing: its outline [[x, y], ...], from depth z0 to z1.
    // axis: what the thickness runs along; the outline's two numbers are the other two axes, in the order x, y, z.
    plate: (color, outline, z0, z1 = z0, { axis = "z" } = {}) => {
      const n = "xyz".indexOf(axis);
      const spread = (a, b, depth) => (n === 0 ? [depth, a, b] : n === 1 ? [a, depth, b] : [a, b, depth]);
      const xs = outline.map(([x]) => x);
      const ys = outline.map(([, y]) => y);
      const inside = (px, py) => {
        let odd = false;
        for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
          const [ax, ay] = outline[i];
          const [bx, by] = outline[j];
          if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) odd = !odd;
        }
        return odd;
      };
      return each(color, spread(Math.min(...xs), Math.min(...ys) - 1, z0), spread(Math.max(...xs), Math.max(...ys), z1), (x, y, z) => {
        const [a, b] = [x, y + (n === 1 ? 0 : 0.5), z].filter((_, i) => i !== n);
        return inside(a + 1e-4, b + 1e-4);
      });
    },
    // A shape of the kit, such as turnedGeometry() or plateGeometry(), cut into cubes. It must be closed. matrix: where
    // it stands, in units, if not where it was made.
    shape: (color, geometry, matrix = null) => {
      const at = geometry.attributes.position;
      const order = geometry.index;
      const count = order ? order.count : at.count;
      const point = (i) => {
        const k = order ? order.getX(i) : i;
        const p = [at.getX(k), at.getY(k), at.getZ(k)];
        if (matrix) {
          const e = matrix.elements;
          return [0, 1, 2].map((r) => (e[r] * p[0] + e[r + 4] * p[1] + e[r + 8] * p[2] + e[r + 12]) / CUBE);
        }
        return p.map((v) => v / CUBE);
      };
      // Every line of cells along x, and where it goes in and out of the shape.
      const lines = new Map();
      const hair = [0.00137, 0.00211];
      for (let i = 0; i < count; i += 3) {
        const [a, b, c] = [point(i), point(i + 1), point(i + 2)];
        const [y0, y1] = [Math.min(a[1], b[1], c[1]), Math.max(a[1], b[1], c[1])];
        const [z0, z1] = [Math.min(a[2], b[2], c[2]), Math.max(a[2], b[2], c[2])];
        const area = (b[1] - a[1]) * (c[2] - a[2]) - (c[1] - a[1]) * (b[2] - a[2]);
        if (Math.abs(area) < 1e-9) continue;
        for (let y = Math.ceil(y0 - 0.51); y + 0.5 <= y1 + 0.01; y++) {
          for (let z = Math.ceil(z0 - 0.01); z <= z1 + 0.01; z++) {
            const [py, pz] = [y + 0.5 + hair[0] - a[1], z + hair[1] - a[2]];
            const u = (py * (c[2] - a[2]) - (c[1] - a[1]) * pz) / area;
            const v = ((b[1] - a[1]) * pz - py * (b[2] - a[2])) / area;
            if (u < 0 || v < 0 || u + v > 1) continue;
            const key = `${y},${z}`;
            if (!lines.has(key)) lines.set(key, { y, z, cuts: [] });
            lines.get(key).cuts.push(a[0] + u * (b[0] - a[0]) + v * (c[0] - a[0]));
          }
        }
      }
      for (const { y, z, cuts } of lines.values()) {
        cuts.sort((p, q) => p - q);
        for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = Math.ceil(cuts[i]); x <= cuts[i + 1]; x++) put(color, x, y, z);
      }
      return self;
    },
    // A picture given as rows of letters, the top row first; key says which color each letter is, and a letter it
    // doesn't name is empty. at: the cell of its bottom left corner. deep: how many cubes thick, toward the back.
    // axis: "z" for a picture that faces the front, "x" for one that faces the side, "y" for one laid on the floor.
    rows: (rows, key, at = [0, 0, 0], { deep = 1, axis = "z" } = {}) => {
      rows.forEach((row, r) => [...row].forEach((letter, c) => {
        if (!key[letter]) return;
        const up = rows.length - 1 - r;
        for (let d = 0; d < deep; d++) {
          const [x, y, z] = axis === "z" ? [c, up, -d] : axis === "x" ? [-d, up, -c] : [c, -d, -up];
          put(key[letter], at[0] + x, at[1] + y, at[2] + z);
        }
      }));
      return self;
    },
    // Every cell of a block for which test(x, y, z) is true.
    fill: (color, from, to, test) => each(color, from, to, test),
    // Every cell already filled for which test(x, y, z, name) is true.
    where: (color, test) => {
      for (const [key, name] of [...cells]) {
        const cell = cellOf(key);
        if (test(...cell, name)) put(color, ...cell);
      }
      return self;
    },
  };
  return tools;
}

// A new drawing. Its shapes fill cells; carve.* empties them, without a color; paint.* gives a new color to what is
// already filled. Each returns the drawing, so they chain.
export function createDrawing() {
  const cells = new Map();
  const self = { cells };
  const carve = shapes(cells, "carve", self);
  Object.assign(self, shapes(cells, "add", self), {
    paint: shapes(cells, "paint", self),
    carve: Object.fromEntries(Object.entries(carve).map(([name, make]) => [name, (...given) => (name === "rows" ? make(...given) : make(null, ...given))])),
    get: (x, y, z) => cells.get(keyOf(x, y, z)) ?? null,
    // Another drawing put into this one. turn: quarter turns about the vertical, counterclockwise from above.
    add(other, [dx, dy, dz] = [0, 0, 0], { turn = 0 } = {}) {
      for (const [key, name] of other.cells) {
        let [x, y, z] = cellOf(key);
        for (let i = 0; i < ((turn % 4) + 4) % 4; i++) [x, z] = [z, -x];
        cells.set(keyOf(x + dx, y + dy, z + dz), name);
      }
      return self;
    },
    // What stands on one side copied to the other, across x = 0, or z = 0 with "z".
    mirror(axis = "x") {
      for (const [key, name] of [...cells]) {
        const [x, y, z] = cellOf(key);
        cells.set(axis === "x" ? keyOf(-x, y, z) : keyOf(x, y, -z), name);
      }
      return self;
    },
  });
  return self;
}

// ---- From cells to shapes

// The six ways a face looks, each with the two ways along it: across u then up v goes round it counterclockwise.
const FACES = [
  { d: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { d: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { d: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { d: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { d: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { d: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const CORNERS = [[-1, -1], [1, -1], [1, 1], [-1, 1]];

// The drawing as a solid block of numbers, with an empty row round it: 0 for nothing, else the color's number in names.
export function packed(cells) {
  const list = [...cells].map(([key, name]) => [...cellOf(key), name]);
  const low = [0, 1, 2].map((i) => list.reduce((least, cell) => Math.min(least, cell[i]), Infinity) - 1);
  const high = [0, 1, 2].map((i) => list.reduce((most, cell) => Math.max(most, cell[i]), -Infinity) + 1);
  if (!list.length) return { low: [0, 0, 0], size: [1, 1, 1], names: [null], grid: new Uint16Array(1), filled: [], at: () => 0 };
  const size = low.map((v, i) => high[i] - v + 1);
  const names = [null];
  const numbers = new Map();
  const grid = new Uint16Array(size[0] * size[1] * size[2]);
  const at = (x, y, z) => (x - low[0]) * size[1] * size[2] + (y - low[1]) * size[2] + (z - low[2]);
  const filled = list.map(([x, y, z, name]) => {
    if (!numbers.has(name)) numbers.set(name, names.push(name) - 1);
    const i = at(x, y, z);
    grid[i] = numbers.get(name);
    return { x, y, z, i, name };
  });
  return { low, size, names, numbers, grid, filled, at };
}

// The faces of a grid that can be seen, as lists of numbers for three.js, one list for each layer.
// layerOf(name): which list a color's cubes go to; look(name) its { clear, rgb, glow }. A cube hides its neighbor's face
// unless it is clear and the neighbor is solid or of another clear color.
// Each face carries what its shade needs: where the point is on the face, what stands beside each of its four edges
// (1 nothing, 0 a cube level with it, -1 a cube rising over it), and how closed in each corner is.
export function faced({ size, names, filled, low }, grid, { layerOf, look, half = [0, 0, 0], ground = false }) {
  const [sy, sz] = [size[1] * size[2], size[2]];
  const step = ([x, y, z]) => x * sy + y * sz + z;
  const looks = names.map((name) => (name ? look(name) : null));
  const layers = names.map((name) => (name ? layerOf(name) : null));
  const ways = FACES.map(({ d, u, v }) => ({ d, u, v, dn: step(d), un: step(u), vn: step(v) }));
  const lists = new Map();
  const listOf = (layer) => {
    if (!lists.has(layer)) lists.set(layer, { position: [], normal: [], cubeFace: [], cubeEdge: [], cubeCorner: [], cubeTint: [], index: [], count: 0 });
    return lists.get(layer);
  };
  const solid = (i, y) => (grid[i] ? (looks[grid[i]].clear ? 0 : 1) : ground && y < 0 ? 1 : 0);
  for (const cell of filled) {
    const { x, y, z, i } = cell;
    const own = grid[i];
    if (!own) continue;
    const { clear, rgb, glow = 0, even } = looks[own];
    const tone = even ? 1 : 1 + (hash(x, y, z) - 0.5) * 0.075;
    for (const { d, u, v, dn, un, vn } of ways) {
      const next = grid[i + dn];
      if (next && !(looks[next].clear && (!clear || next !== own))) continue;
      if (clear && next && !looks[next].clear) continue;
      const out = listOf(layers[own]);
      const same = clear ? (j) => (grid[j] === own ? 1 : 0) : solid;
      const up = y + d[1];
      const [ul, ur, vl, vr] = [solid(i + dn - un, up - u[1]), solid(i + dn + un, up + u[1]), solid(i + dn - vn, up - v[1]), solid(i + dn + vn, up + v[1])];
      const edge = [
        ul ? -1 : same(i - un, y - u[1]) ? 0 : 1, ur ? -1 : same(i + un, y + u[1]) ? 0 : 1,
        vl ? -1 : same(i - vn, y - v[1]) ? 0 : 1, vr ? -1 : same(i + vn, y + v[1]) ? 0 : 1,
      ];
      const closed = (a, b, k, dy) => (a && b ? 1 : (a + b + solid(i + dn + k, up + dy)) / 3);
      const corner = [closed(ul, vl, -un - vn, -u[1] - v[1]), closed(ur, vl, un - vn, u[1] - v[1]), closed(ur, vr, un + vn, u[1] + v[1]), closed(ul, vr, -un + vn, v[1] - u[1])];
      for (const [a, b] of CORNERS) {
        out.position.push(
          (x + half[0] + 0.5 * (d[0] + a * u[0] + b * v[0])) * CUBE,
          (y + 0.5 + half[1] + 0.5 * (d[1] + a * u[1] + b * v[1])) * CUBE,
          (z + half[2] + 0.5 * (d[2] + a * u[2] + b * v[2])) * CUBE,
        );
        out.normal.push(...d);
        out.cubeFace.push(a, b, 1);
        out.cubeEdge.push(...edge);
        out.cubeCorner.push(...corner);
        out.cubeTint.push(rgb[0] * tone, rgb[1] * tone, rgb[2] * tone, glow);
      }
      const n = out.count;
      out.index.push(n, n + 1, n + 2, n, n + 2, n + 3);
      out.count += 4;
    }
  }
  return lists;
}

const SIZES = { position: 3, normal: 3, cubeFace: 3, cubeEdge: 4, cubeCorner: 4, cubeTint: 4 };

// Puts a list of faces into a geometry, which keeps its room and grows when it needs more.
export function pour(THREE, geometry, list) {
  const count = list?.count ?? 0;
  const room = geometry.attributes.position?.count ?? 0;
  if (count > room || !geometry.index) {
    const most = Math.max(4, Math.ceil(count * (room ? 1.4 : 1)));
    for (const [name, size] of Object.entries(SIZES)) geometry.setAttribute(name, new THREE.BufferAttribute(new Float32Array(most * size), size));
    geometry.setIndex(new THREE.BufferAttribute(new Uint32Array((most / 4) * 6 + 6), 1));
  }
  if (count) {
    for (const name of Object.keys(SIZES)) {
      const attribute = geometry.attributes[name];
      attribute.array.set(list[name]);
      // What is left over from a fuller frame folds into the first point, so nothing measures it.
      if (name === "position") for (let i = count * 3; i < attribute.array.length; i++) attribute.array[i] = list.position[i % 3];
      attribute.needsUpdate = true;
    }
    geometry.index.array.fill(0);
    geometry.index.array.set(list.index);
    geometry.index.needsUpdate = true;
  }
  geometry.setDrawRange(0, list?.index.length ?? 0);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  geometry.userData.kit = true;
  geometry.userData.version = (geometry.userData.version ?? 0) + 1;
  return geometry;
}

// One cube on its own, for those on their way.
export function looseCube(THREE) {
  const drawing = createDrawing();
  drawing.box("one", [0, 0, 0], [0, 0, 0]);
  const list = faced(packed(drawing.cells), packed(drawing.cells).grid, { layerOf: () => "one", look: () => ({ rgb: [1, 1, 1], even: true }), half: [0, -0.5, 0] }).get("one");
  const geometry = pour(THREE, new THREE.BufferGeometry(), list);
  geometry.deleteAttribute("cubeTint");
  return geometry;
}

// The cells of a heap of n cubes on the floor, round its middle: the outermost and highest last.
export function heapCells(n) {
  const cells = [];
  const wide = Math.ceil(Math.cbrt(n * 2.2)) + 3;
  for (let y = 0; y < wide; y++) for (let x = -wide; x <= wide; x++) for (let z = -wide; z <= wide; z++) cells.push([x, y, z, Math.hypot(x, z) + 1.7 * y + 1.6 * hash(x, y, z)]);
  return cells.sort((a, b) => a[3] - b[3]).slice(0, n);
}
