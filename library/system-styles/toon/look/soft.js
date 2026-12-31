// Soft shapes: a body made of balls, bones, and curves that flow into one another, and a round rod along a curve. An
// animal, a cloud, the crown of a tree, an organ, a hand, a head of hair is one such body, so no seam and no line shows
// where one of its shapes meets the next. Built once, when the scene is made, and the same every time.

const clamp = (value, a, b) => Math.min(b, Math.max(a, value));

// A point list as a smooth curve of [x, y, z, r], `steps` pieces for each stretch.
function curveOf(THREE, points, r, steps) {
  const at = new THREE.CatmullRomCurve3(points.map(([x, y, z = 0]) => new THREE.Vector3(x, y, z)), false, "centripetal");
  const radius = points.map((p) => p[3] ?? r);
  const count = (points.length - 1) * steps;
  return Array.from({ length: count + 1 }, (_, i) => {
    const u = (i / count) * (points.length - 1);
    const k = Math.min(Math.floor(u), points.length - 2);
    const p = u - k;
    const s = p * p * (3 - 2 * p);
    return { at: at.getPoint(i / count), r: radius[k] + (radius[k + 1] - radius[k]) * s };
  });
}

// parts: a list of
//   { at: [x, y, z], r }                 a ball; r may be [rx, ry, rz], and turn: [x, y, z] turns it, in degrees
//   { from: [x, y, z], to: [x, y, z], r } a bone, round at both ends; r may be [at the start, at the end]
//   { along: [[x, y, z, r], ...] }       a smooth curve, thick as each point says
// and in any of them: blend, how softly it flows into the rest, in units; cut: true, it is taken away instead.
// options: blend, for all of them, 0.12 by default; detail, how many cells its longest side is cut into, 56 by default.
export function blobGeometry(THREE, parts, { blend = 0.12, detail = 56 } = {}) {
  const box = new THREE.Box3();
  const grow = (p, r) => box.expandByPoint(new THREE.Vector3(p.x - r, p.y - r, p.z - r)).expandByPoint(new THREE.Vector3(p.x + r, p.y + r, p.z + r));
  // A bone as numbers: its distance is that of a line with a thickness that changes evenly.
  const bone = (a, b, ra, rb) => {
    const [dx, dy, dz] = [b.x - a.x, b.y - a.y, b.z - a.z];
    const length = dx * dx + dy * dy + dz * dz || 1e-9;
    return (x, y, z) => {
      const [px, py, pz] = [x - a.x, y - a.y, z - a.z];
      const t = clamp((px * dx + py * dy + pz * dz) / length, 0, 1);
      return Math.hypot(px - t * dx, py - t * dy, pz - t * dz) - (ra + (rb - ra) * t);
    };
  };
  const shapes = parts.map((part) => {
    const soft = part.blend ?? blend;
    const own = (distance) => ({ distance, soft: Math.max(soft, 1e-4), cut: Boolean(part.cut) });
    if (part.along) {
      // Short pieces: a tone's hard edge would show the bends between long ones.
      const line = curveOf(THREE, part.along, 0.2, 16);
      if (!part.cut) line.forEach(({ at, r }) => grow(at, r));
      const bones = line.slice(1).map((next, i) => bone(line[i].at, next.at, line[i].r, next.r));
      return own((x, y, z) => { let least = Infinity; for (const one of bones) least = Math.min(least, one(x, y, z)); return least; });
    }
    if (part.from) {
      const [a, b] = [new THREE.Vector3(...part.from), new THREE.Vector3(...part.to)];
      const [ra, rb] = Array.isArray(part.r) ? part.r : [part.r, part.r];
      if (!part.cut) { grow(a, ra); grow(b, rb); }
      return own(bone(a, b, ra, rb));
    }
    const at = new THREE.Vector3(...part.at);
    const size = Array.isArray(part.r) ? part.r : [part.r, part.r, part.r];
    if (!part.cut) grow(at, Math.max(...size));
    const back = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...(part.turn ?? [0, 0, 0]).map((value) => (value * Math.PI) / 180))).transpose().elements;
    return own((x, y, z) => {
      const [px, py, pz] = [x - at.x, y - at.y, z - at.z];
      const qx = (back[0] * px + back[4] * py + back[8] * pz) / size[0];
      const qy = (back[1] * px + back[5] * py + back[9] * pz) / size[1];
      const qz = (back[2] * px + back[6] * py + back[10] * pz) / size[2];
      const k = Math.hypot(qx, qy, qz);
      return k < 1e-6 ? -Math.min(...size) : (k * (k - 1)) / Math.hypot(qx / size[0], qy / size[1], qz / size[2]);
    });
  });
  const field = (x, y, z) => {
    let d = Infinity;
    for (const { distance, soft, cut } of shapes) {
      const own = distance(x, y, z);
      if (d === Infinity) { d = cut ? d : own; continue; }
      const [a, b] = cut ? [-d, own] : [d, own];
      const h = Math.max(soft - Math.abs(a - b), 0) / soft;
      const least = Math.min(a, b) - (h * h * soft) / 4;
      d = cut ? -least : least;
    }
    return d;
  };

  // The surface as a net: one point in each cell it goes through, and four of them round each edge it crosses.
  const size = box.getSize(new THREE.Vector3());
  const cell = Math.max(size.x, size.y, size.z) / detail;
  const low = box.min.clone().subScalar(2 * cell);
  const n = [size.x, size.y, size.z].map((length) => Math.ceil(length / cell) + 5);
  const values = new Float32Array(n[0] * n[1] * n[2]);
  const index = (i, j, k) => i + n[0] * (j + n[1] * k);
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) values[index(i, j, k)] = field(low.x + i * cell, low.y + j * cell, low.z + k * cell);
  const points = new Int32Array(values.length).fill(-1);
  const positions = [];
  const EDGES = [];
  for (let a = 0; a < 8; a++) for (const bit of [1, 2, 4]) if (!(a & bit)) EDGES.push([a, a | bit]);
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    const corner = (c) => values[index(i + (c & 1), j + ((c >> 1) & 1), k + (c >> 2))];
    const sum = [0, 0, 0];
    let count = 0;
    for (const [a, b] of EDGES) {
      const [va, vb] = [corner(a), corner(b)];
      if (va < 0 === vb < 0) continue;
      const t = va / (va - vb);
      for (let axis = 0; axis < 3; axis++) sum[axis] += ((a >> axis) & 1) + t * (((b >> axis) & 1) - ((a >> axis) & 1));
      count += 1;
    }
    if (!count) continue;
    points[index(i, j, k)] = positions.length / 3;
    positions.push(low.x + (i + sum[0] / count) * cell, low.y + (j + sum[1] / count) * cell, low.z + (k + sum[2] / count) * cell);
  }
  const faces = [];
  const STEP = [1, n[0], n[0] * n[1]];
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
    const here = index(i, j, k);
    for (let axis = 0; axis < 3; axis++) {
      const [va, vb] = [values[here], values[here + STEP[axis]]];
      if (va < 0 === vb < 0) continue;
      const [u, v] = [STEP[(axis + 1) % 3], STEP[(axis + 2) % 3]];
      const quad = [points[here], points[here - u], points[here - u - v], points[here - v]];
      if (va >= 0) quad.reverse();
      faces.push(quad[0], quad[1], quad[2], quad[0], quad[2], quad[3]);
    }
  }
  // Each point is drawn to the true surface, and its normal is the way out of it.
  const normals = new Float32Array(positions.length);
  const e = cell * 0.7;
  for (let p = 0; p < positions.length; p += 3) {
    for (let turn = 0; turn < 2; turn++) {
      const [x, y, z] = [positions[p], positions[p + 1], positions[p + 2]];
      const g = [field(x + e, y, z) - field(x - e, y, z), field(x, y + e, z) - field(x, y - e, z), field(x, y, z + e) - field(x, y, z - e)];
      const length = Math.hypot(...g) || 1;
      const off = turn ? 0 : clamp(field(x, y, z), -cell, cell);
      for (let axis = 0; axis < 3; axis++) {
        normals[p + axis] = g[axis] / length;
        positions[p + axis] -= (off * g[axis]) / length;
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geometry.setIndex(faces);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

// points: [[x, y, z, r], ...]; r: the radius of points that carry none. Round at both ends.
export function tubeGeometry(THREE, points, { r = 0.1, around = 24, steps = 14 } = {}) {
  const line = curveOf(THREE, points, r, steps);
  const ways = line.map(({ at }, i) => (line[i + 1]?.at ?? at).clone().sub(line[i - 1]?.at ?? at).normalize());
  // The ends as half balls: rows of shrinking rings past them.
  const cap = (item, way, sign) => Array.from({ length: 7 }, (_, i) => {
    const a = ((i + 1) / 7) * (Math.PI / 2);
    return { at: item.at.clone().addScaledVector(way, sign * item.r * Math.sin(a)), r: Math.max(item.r * Math.cos(a), 1e-4), way, out: sign * Math.sin(a) };
  });
  const rows = [
    ...cap(line[0], ways[0], -1).reverse(),
    ...line.map((item, i) => ({ ...item, way: ways[i], out: 0 })),
    ...cap(line.at(-1), ways.at(-1), 1),
  ];
  const positions = [];
  const normals = [];
  const index = [];
  const side = new THREE.Vector3(Math.abs(rows[0].way.z) < 0.9 ? 0 : 1, 0, Math.abs(rows[0].way.z) < 0.9 ? 1 : 0);
  const up = new THREE.Vector3();
  const normal = new THREE.Vector3();
  rows.forEach(({ at, r: radius, way, out }, i) => {
    side.addScaledVector(way, -side.dot(way)).normalize();
    up.crossVectors(way, side);
    for (let j = 0; j <= around; j++) {
      const a = (j / around) * 2 * Math.PI;
      normal.copy(side).multiplyScalar(Math.cos(a)).addScaledVector(up, Math.sin(a));
      positions.push(at.x + radius * normal.x, at.y + radius * normal.y, at.z + radius * normal.z);
      normal.multiplyScalar(Math.sqrt(1 - out * out)).addScaledVector(way, out);
      normals.push(normal.x, normal.y, normal.z);
      if (i < rows.length - 1 && j < around) {
        const p = i * (around + 1) + j;
        index.push(p, p + 1, p + around + 1, p + 1, p + around + 2, p + around + 1);
      }
    }
  });
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geometry.setIndex(index);
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}
