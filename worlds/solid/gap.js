// Measures how parts sit against each other, on the meshes as they are posed now: how far apart two
// parts are, and whether a moving part has something in its way. Hidden meshes are left out.
// Scenes use the gap in claims, and the scene checks use both.
export function createMeasure(THREE) {
  // Sample points sit at most this far apart along a triangle's edges, so two parts that meet between
  // their corners, such as two crossed rods, still measure as touching.
  const SPACING = 0.05;
  // Parts farther apart than this are measured by their boxes only: they are plainly apart.
  const REACH = 0.5;
  // How far the first look for the closest points goes, in units.
  const FIRST_REACH = 0.02;
  // The cells of the search, as a share of its reach.
  const CELL = 0.5;

  const shown = (object) => {
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    return true;
  };

  // Meshes in world space: each mesh's corners, nine numbers to a triangle's three, with the box around all of
  // them. value: an object, a list of objects, or a list of meshes. place: a Matrix4 that moves the meshes from
  // where they are, in world space.
  const point = new THREE.Vector3();
  function placed(value, place) {
    const meshes = [];
    const box = new THREE.Box3();
    const seen = new Set();
    for (const object of Array.isArray(value) ? value : [value]) {
      if (!object?.isObject3D) continue;
      object.updateWorldMatrix(true, true);
      object.traverse((node) => {
        const position = node.isMesh && !node.isInstancedMesh && !seen.has(node) && shown(node) ? node.geometry.getAttribute("position") : null;
        if (!position) return;
        seen.add(node);
        const world = new Float32Array(position.count * 3);
        for (let i = 0; i < position.count; i++) {
          point.fromBufferAttribute(position, i).applyMatrix4(node.matrixWorld);
          if (place) point.applyMatrix4(place);
          world[i * 3] = point.x;
          world[i * 3 + 1] = point.y;
          world[i * 3 + 2] = point.z;
          box.expandByPoint(point);
        }
        meshes.push({ mesh: node, world, order: node.geometry.index ? node.geometry.index.array : null, count: position.count });
      });
    }
    return { meshes, box };
  }

  // The triangles of placed meshes, with the box around all of them and where each mesh's triangles start.
  // near: a box, if given; a triangle wholly outside it is left out, as it can't come that close.
  function solidOf({ meshes, box }, near) {
    let size = 0;
    for (const { order, count } of meshes) size += (order ? order.length : count) - ((order ? order.length : count) % 3);
    const triangles = new Float32Array(size * 3);
    const starts = [];
    let filled = 0;
    for (const { mesh, world, order, count } of meshes) {
      starts.push({ mesh, at: filled });
      const total = order ? order.length : count;
      for (let t = 0; t + 2 < total; t += 3) {
        const a = (order ? order[t] : t) * 3;
        const b = (order ? order[t + 1] : t + 1) * 3;
        const c = (order ? order[t + 2] : t + 2) * 3;
        if (near && (
          Math.max(world[a], world[b], world[c]) < near.min.x || Math.min(world[a], world[b], world[c]) > near.max.x ||
          Math.max(world[a + 1], world[b + 1], world[c + 1]) < near.min.y || Math.min(world[a + 1], world[b + 1], world[c + 1]) > near.max.y ||
          Math.max(world[a + 2], world[b + 2], world[c + 2]) < near.min.z || Math.min(world[a + 2], world[b + 2], world[c + 2]) > near.max.z
        )) continue;
        triangles[filled] = world[a]; triangles[filled + 1] = world[a + 1]; triangles[filled + 2] = world[a + 2];
        triangles[filled + 3] = world[b]; triangles[filled + 4] = world[b + 1]; triangles[filled + 5] = world[b + 2];
        triangles[filled + 6] = world[c]; triangles[filled + 7] = world[c + 1]; triangles[filled + 8] = world[c + 2];
        filled += 9;
      }
    }
    const meshAt = (t) => {
      let found = null;
      for (const item of starts) if (item.at <= t) found = item.mesh;
      return found;
    };
    return { triangles: filled === triangles.length ? triangles : triangles.slice(0, filled), box, meshAt };
  }
  const solid = (value, place) => solidOf(placed(value, place));
  const corners = ({ meshes }) => meshes.reduce((sum, { order, count }) => sum + Math.floor((order ? order.length : count) / 3), 0);

  const apart = (a, b, axis) => Math.max(a.min.getComponent(axis) - b.max.getComponent(axis), b.min.getComponent(axis) - a.max.getComponent(axis), 0);
  const boxGap = (a, b) => Math.hypot(apart(a, b, 0), apart(a, b, 1), apart(a, b, 2));

  // A grid over a box that finds the triangles near a point, each one once.
  // least: the smallest cell, in units.
  function gridOf(tri, region, least = 0.08) {
    const size = region.getSize(new THREE.Vector3());
    const cell = Math.max(Math.max(size.x, size.y, size.z) / 24, least);
    const n = [size.x, size.y, size.z].map((length) => Math.max(1, Math.ceil(length / cell)));
    const low = [region.min.x, region.min.y, region.min.z];
    const high = [region.max.x, region.max.y, region.max.z];
    const cellOf = (value, axis) => Math.min(n[axis] - 1, Math.max(0, Math.floor((value - low[axis]) / cell)));
    const cells = new Map();
    for (let t = 0; t < tri.length; t += 9) {
      const from = [0, 0, 0];
      const to = [0, 0, 0];
      let outside = false;
      for (let axis = 0; axis < 3; axis++) {
        const lo = Math.min(tri[t + axis], tri[t + 3 + axis], tri[t + 6 + axis]);
        const hi = Math.max(tri[t + axis], tri[t + 3 + axis], tri[t + 6 + axis]);
        if (hi < low[axis] || lo > high[axis]) outside = true;
        from[axis] = cellOf(lo, axis);
        to[axis] = cellOf(hi, axis);
      }
      if (outside) continue;
      for (let i = from[0]; i <= to[0]; i++) {
        for (let j = from[1]; j <= to[1]; j++) {
          for (let k = from[2]; k <= to[2]; k++) {
            const key = i + n[0] * (j + n[1] * k);
            if (!cells.has(key)) cells.set(key, []);
            cells.get(key).push(t);
          }
        }
      }
    }
    if (!cells.size) return null;
    const seen = new Map();
    let stamp = 0;
    // Calls visit(t) for each triangle that may be within r of the point. r is read again after each
    // visit, so a search that tightens as it goes looks at less.
    return function near(x, y, z, radius, visit) {
      let r = radius();
      if (x < low[0] - r || x > high[0] + r || y < low[1] - r || y > high[1] + r || z < low[2] - r || z > high[2] + r) return;
      stamp += 1;
      for (let i = cellOf(x - r, 0); i <= cellOf(x + r, 0); i++) {
        for (let j = cellOf(y - r, 1); j <= cellOf(y + r, 1); j++) {
          for (let k = cellOf(z - r, 2); k <= cellOf(z + r, 2); k++) {
            const list = cells.get(i + n[0] * (j + n[1] * k));
            if (!list) continue;
            for (const t of list) {
              if (seen.get(t) === stamp) continue;
              seen.set(t, stamp);
              visit(t);
            }
          }
        }
      }
    };
  }

  // The points a surface is measured at: every corner first, then points along the edges. Only the points inside
  // the box, widened by margin(), are measured; margin() may shrink as the search goes on.
  // visit(x, y, z, t): a point and the triangle it lies on.
  function eachPoint(tri, box, margin, visit) {
    const inside = (x, y, z) => {
      const m = margin();
      return x >= box.min.x - m && x <= box.max.x + m && y >= box.min.y - m && y <= box.max.y + m && z >= box.min.z - m && z <= box.max.z + m;
    };
    for (let t = 0; t < tri.length; t += 3) if (inside(tri[t], tri[t + 1], tri[t + 2])) visit(tri[t], tri[t + 1], tri[t + 2], t - (t % 9));
    for (let t = 0; t < tri.length; t += 9) {
      // A triangle wholly outside has no point inside.
      const m = margin();
      if (Math.max(tri[t], tri[t + 3], tri[t + 6]) < box.min.x - m || Math.min(tri[t], tri[t + 3], tri[t + 6]) > box.max.x + m ||
        Math.max(tri[t + 1], tri[t + 4], tri[t + 7]) < box.min.y - m || Math.min(tri[t + 1], tri[t + 4], tri[t + 7]) > box.max.y + m ||
        Math.max(tri[t + 2], tri[t + 5], tri[t + 8]) < box.min.z - m || Math.min(tri[t + 2], tri[t + 5], tri[t + 8]) > box.max.z + m) continue;
      for (let e = 0; e < 3; e++) {
        const a = t + e * 3;
        const b = t + ((e + 1) % 3) * 3;
        const length = Math.hypot(tri[b] - tri[a], tri[b + 1] - tri[a + 1], tri[b + 2] - tri[a + 2]);
        const steps = Math.floor(length / SPACING);
        for (let s = 1; s <= steps; s++) {
          const f = s / (steps + 1);
          const x = tri[a] + (tri[b] - tri[a]) * f;
          const y = tri[a + 1] + (tri[b + 1] - tri[a + 1]) * f;
          const z = tri[a + 2] + (tri[b + 2] - tri[a + 2]) * f;
          if (inside(x, y, z)) visit(x, y, z, t);
        }
      }
    }
  }

  // The point of a triangle closest to p, written into out. Returns the squared distance.
  function closest(px, py, pz, tri, at, out) {
    const ax = tri[at], ay = tri[at + 1], az = tri[at + 2];
    const abx = tri[at + 3] - ax, aby = tri[at + 4] - ay, abz = tri[at + 5] - az;
    const acx = tri[at + 6] - ax, acy = tri[at + 7] - ay, acz = tri[at + 8] - az;
    const apx = px - ax, apy = py - ay, apz = pz - az;
    const d1 = abx * apx + aby * apy + abz * apz;
    const d2 = acx * apx + acy * apy + acz * apz;
    let v = 0;
    let w = 0;
    if (!(d1 <= 0 && d2 <= 0)) {
      const bpx = apx - abx, bpy = apy - aby, bpz = apz - abz;
      const d3 = abx * bpx + aby * bpy + abz * bpz;
      const d4 = acx * bpx + acy * bpy + acz * bpz;
      const cpx = apx - acx, cpy = apy - acy, cpz = apz - acz;
      const d5 = abx * cpx + aby * cpy + abz * cpz;
      const d6 = acx * cpx + acy * cpy + acz * cpz;
      const vc = d1 * d4 - d3 * d2;
      const vb = d5 * d2 - d1 * d6;
      const va = d3 * d6 - d5 * d4;
      if (d3 >= 0 && d4 <= d3) v = 1;
      else if (vc <= 0 && d1 >= 0 && d3 <= 0) v = d1 / (d1 - d3 || 1e-30);
      else if (d6 >= 0 && d5 <= d6) w = 1;
      else if (vb <= 0 && d2 >= 0 && d6 <= 0) w = d2 / (d2 - d6 || 1e-30);
      else if (va <= 0 && d4 - d3 >= 0 && d5 - d6 >= 0) {
        w = (d4 - d3) / (d4 - d3 + (d5 - d6) || 1e-30);
        v = 1 - w;
      } else {
        const sum = va + vb + vc || 1e-30;
        v = vb / sum;
        w = vc / sum;
      }
    }
    out[0] = ax + abx * v + acx * w;
    out[1] = ay + aby * v + acy * w;
    out[2] = az + abz * v + acz * w;
    return (px - out[0]) ** 2 + (py - out[1]) ** 2 + (pz - out[2]) ** 2;
  }

  // How far along a ray from p in direction d, a unit vector, the ray meets a triangle. Infinity if it doesn't.
  function along(px, py, pz, dx, dy, dz, tri, at) {
    const ax = tri[at], ay = tri[at + 1], az = tri[at + 2];
    const e1x = tri[at + 3] - ax, e1y = tri[at + 4] - ay, e1z = tri[at + 5] - az;
    const e2x = tri[at + 6] - ax, e2y = tri[at + 7] - ay, e2z = tri[at + 8] - az;
    const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x;
    const det = e1x * hx + e1y * hy + e1z * hz;
    if (Math.abs(det) < 1e-12) return Infinity;
    const sx = px - ax, sy = py - ay, sz = pz - az;
    const u = (sx * hx + sy * hy + sz * hz) / det;
    if (u < -1e-6 || u > 1 + 1e-6) return Infinity;
    const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
    const v = (dx * qx + dy * qy + dz * qz) / det;
    if (v < -1e-6 || u + v > 1 + 1e-6) return Infinity;
    const s = (e2x * qx + e2y * qy + e2z * qz) / det;
    return s >= 0 ? s : Infinity;
  }

  // The closest approach of P's points to Q's triangles, no farther than best.distance.
  const hit = [0, 0, 0];
  function oneWay(P, Q, best) {
    // Only the neighborhood where the two parts could be within reach of each other matters.
    const region = P.box.clone().expandByScalar(best.distance).intersect(Q.box.clone().expandByScalar(best.distance));
    if (region.isEmpty()) return;
    // Cells about as large as the reach, so a point looks into a few cells, not thousands of empty ones.
    const near = gridOf(Q.triangles, region, CELL * best.distance);
    if (!near) return;
    const reach = () => best.distance;
    eachPoint(P.triangles, region, reach, (x, y, z) => {
      near(x, y, z, reach, (t) => {
        const squared = closest(x, y, z, Q.triangles, t, hit);
        if (squared < best.distance * best.distance) {
          best.distance = Math.sqrt(squared);
          best.from = [x, y, z];
          best.to = [hit[0], hit[1], hit[2]];
        }
      });
    });
  }

  // The gap between two parts: { distance, from, to }, with the two closest points, one on each part.
  // When the parts are more than REACH apart there are no points, and the distance is the gap between
  // their boxes. When one of them has nothing showing, the distance is Infinity.
  function gap(a, b) {
    const placedA = placed(a);
    const placedB = placed(b);
    if (!corners(placedA) || !corners(placedB)) return { distance: Infinity, from: null, to: null };
    const rough = boxGap(placedA.box, placedB.box);
    if (rough > REACH) return { distance: rough, from: null, to: null };
    // Only the triangles within reach of the other part's box can come within reach of the part itself, so a
    // small part beside a large one measures against the near side of it alone.
    const A = solidOf(placedA, placedB.box.clone().expandByScalar(REACH));
    const B = solidOf(placedB, placedA.box.clone().expandByScalar(REACH));
    if (!A.triangles.length || !B.triangles.length) return { distance: Math.max(rough, REACH), from: null, to: null };
    // The search looks close first and farther only when nothing is that close: what it finds within a reach is
    // the same as a search to the full reach finds, and a narrow search looks at far fewer faces.
    for (let reach = Math.min(REACH, Math.max(2 * rough, FIRST_REACH)); ; reach = Math.min(REACH, 4 * reach)) {
      const best = { distance: reach, from: null, to: null };
      oneWay(A, B, best);
      const back = { distance: best.distance, from: null, to: null };
      oneWay(B, A, back);
      if (back.from) return { distance: back.distance, from: back.to, to: back.from };
      if (best.from) return best;
      if (reach >= REACH) return { distance: Math.max(rough, REACH), from: null, to: null };
    }
  }

  // Whether moving meshes have something in their way. movers: [{ mesh, step, place }], where step is a
  // Matrix4, the small move the mesh was making, in world space, and place, if given, is how far it has
  // already gone on from where it is. still: the meshes that may stand in the way.
  // Every point of a mover goes on along its own path for up to `travel` units. The points near the axis
  // of a turning mesh hardly move, so they are left out: they would reach something only after a long turn.
  // Returns { travel, mover, obstacle }: the shortest way a point has to go before the two surfaces meet,
  // and the two meshes. Returns null when nothing is met.
  const moved = new THREE.Vector3();
  function ahead(movers, still, travel) {
    const obstacles = solid(still);
    if (!obstacles.triangles.length) return null;
    const best = { travel, mover: null, obstacle: null };
    const reach = () => best.travel;
    for (const { mesh, step, place } of movers) {
      const body = solid([mesh], place);
      if (!body.triangles.length) continue;
      const e = step.elements;
      // How far a point goes in one step, as a vector.
      const flow = (x, y, z) => moved.set(e[0] * x + e[4] * y + e[8] * z + e[12] - x, e[1] * x + e[5] * y + e[9] * z + e[13] - y, e[2] * x + e[6] * y + e[10] * z + e[14] - z);
      let top = 0;
      for (let t = 0; t < body.triangles.length; t += 3) top = Math.max(top, flow(body.triangles[t], body.triangles[t + 1], body.triangles[t + 2]).length());
      if (!(top > 0)) continue;
      const region = body.box.clone().expandByScalar(reach()).intersect(obstacles.box.clone().expandByScalar(reach()));
      if (region.isEmpty()) continue;
      const nearStill = gridOf(obstacles.triangles, region);
      const nearOwn = gridOf(body.triangles, region);
      if (!nearStill || !nearOwn) continue;
      // Rays from one surface along the move, or against it, to the other surface.
      const cast = (points, near, targets, sign, found) => {
        eachPoint(points, region, reach, (x, y, z, owner) => {
          const v = flow(x, y, z);
          const rate = v.length();
          if (rate < top * 0.2) return;
          const dx = (sign * v.x) / rate;
          const dy = (sign * v.y) / rate;
          const dz = (sign * v.z) / rate;
          near(x, y, z, reach, (t) => {
            const gone = along(x, y, z, dx, dy, dz, targets, t);
            if (gone < best.travel) {
              best.travel = gone;
              found(owner, t);
            }
          });
        });
      };
      cast(body.triangles, nearStill, obstacles.triangles, 1, (owner, t) => Object.assign(best, { mover: mesh, obstacle: obstacles.meshAt(t) }));
      cast(obstacles.triangles, nearOwn, body.triangles, -1, (owner) => Object.assign(best, { mover: mesh, obstacle: obstacles.meshAt(owner) }));
    }
    return best.mover ? best : null;
  }

  return { gap, ahead };
}
