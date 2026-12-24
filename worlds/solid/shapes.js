// The shapes of the solid world: machined parts with softly rounded edges, springs, and wound strips.
// materials: the style's materials. A wound strip is steel unless the scene names another.

// The round on a part's edges by default: about a sixth of its thinnest size, and never more than 0.05.
const defaultBevel = (...sizes) => Math.min(0.05, 0.15 * Math.min(...sizes));

export function createShapes(THREE, materials) {
  // Real machined parts are never razor sharp. A small rounded edge catches a thin line of the studio's
  // light, which is much of what makes metal read as metal. So every shape below rounds its edges a little
  // by default. bevel is the radius of that round. Pass bevel: 0 to keep an edge sharp.

  const finish = (geometry) => {
    geometry.userData.kit = true;
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    return geometry;
  };

  // A coil spring, standing on y=0 at its working height. Squeeze it with scale.y.
  // Its end coils are closed, as on a real spring: they lie close together, so the spring stands flat.
  function springGeometry({ radius = 0.3, coils = 8, wire = 0.04, height = 2, closedEnds = true } = {}) {
    const end = closedEnds ? Math.min(0.75, coils / 4) : 0;
    const endPitch = end ? Math.min(2.2 * wire, height / coils) : height / coils;
    const pitch = end ? endPitch + (height - endPitch * coils) / (coils - end) : endPitch;
    // How much of the extra pitch has built up after m turns from an end: it eases in over the end coils.
    const rise = (m) => {
      if (!end) return m;
      const x = Math.min(m / end, 1);
      return end * (x ** 3 - x ** 4 / 2) + Math.max(m - end, 0);
    };
    const lift = (turns) => {
      const extra = turns <= coils / 2 ? rise(turns) : coils - end - rise(coils - turns);
      return endPitch * turns + (pitch - endPitch) * extra;
    };
    class Coil extends THREE.Curve {
      getPoint(p, target = new THREE.Vector3()) {
        const angle = p * coils * Math.PI * 2;
        return target.set(Math.sin(angle) * radius, lift(p * coils), Math.cos(angle) * radius);
      }
    }
    const geometry = finish(new THREE.TubeGeometry(new Coil(), Math.ceil(coils * 48), wire, 12, false));
    geometry.userData.thickness = 2 * wire;
    return geometry;
  }

  // Replaces each corner sharper than smoothAngle with a small round, as a machinist breaks an edge.
  // Points on the axis stay where they are.
  function roundCorners(points, radius, smoothAngle) {
    if (!(radius > 0)) return points;
    const out = [points[0]];
    for (let i = 1; i < points.length - 1; i++) {
      const p = points[i];
      const toA = points[i - 1].clone().sub(p);
      const toC = points[i + 1].clone().sub(p);
      const la = toA.length();
      const lc = toC.length();
      if (p.x < 1e-6 || la < 1e-9 || lc < 1e-9) {
        out.push(p);
        continue;
      }
      toA.divideScalar(la);
      toC.divideScalar(lc);
      const inner = Math.acos(Math.min(1, Math.max(-1, toA.dot(toC))));
      const turn = 180 - (inner * 180) / Math.PI;
      if (turn <= smoothAngle) {
        out.push(p);
        continue;
      }
      const reach = Math.min(radius / Math.tan(inner / 2), 0.3 * la, 0.3 * lc);
      const start = p.clone().addScaledVector(toA, reach);
      const end = p.clone().addScaledVector(toC, reach);
      // A support point on each side keeps the faces next to the round flat.
      if (0.45 * la > reach * 1.2) out.push(p.clone().addScaledVector(toA, Math.min(reach * 1.6, 0.45 * la)));
      const steps = Math.max(4, Math.ceil(turn / 15));
      for (let s = 0; s <= steps; s++) {
        const q = s / steps;
        const u = (1 - q) * (1 - q);
        const v = 2 * (1 - q) * q;
        const w = q * q;
        out.push(new THREE.Vector2(u * start.x + v * p.x + w * end.x, u * start.y + v * p.y + w * end.y));
      }
      if (0.45 * lc > reach * 1.2) out.push(p.clone().addScaledVector(toC, Math.min(reach * 1.6, 0.45 * lc)));
    }
    out.push(points[points.length - 1]);
    return out;
  }

  // A turned part, as a lathe makes it: a profile of [radius, y] points spun around the y axis.
  // List the points from the axis at the bottom, outward and up, and back to the axis at the top.
  // Corners sharper than smoothAngle degrees get a small round, so steps, shoulders, and notches keep
  // clean edges that catch the light. bevel: 0 keeps them sharp.
  function turnedGeometry(profile, { segments = 96, smoothAngle = 30, bevel } = {}) {
    const box = new THREE.Box2().setFromPoints(profile.map(([radius, y]) => new THREE.Vector2(radius, y)));
    const radius = bevel ?? defaultBevel(2 * box.max.x, box.max.y - box.min.y);
    const points = roundCorners(profile.map(([r, y]) => new THREE.Vector2(r, y)), radius, smoothAngle);
    const runs = [[points[0]]];
    for (let i = 1; i < points.length; i++) {
      runs[runs.length - 1].push(points[i]);
      const next = points[i + 1];
      if (!next) break;
      const before = points[i].clone().sub(points[i - 1]).normalize();
      const after = next.clone().sub(points[i]).normalize();
      const turn = (Math.acos(Math.min(1, Math.max(-1, before.dot(after)))) * 180) / Math.PI;
      if (turn > smoothAngle) runs.push([points[i]]);
    }
    const parts = runs.filter((run) => run.length > 1).map((run) => new THREE.LatheGeometry(run, segments).toNonIndexed());
    const merged = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) {
      const size = parts[0].getAttribute(name).itemSize;
      const out = new Float32Array(parts.reduce((total, part) => total + part.getAttribute(name).array.length, 0));
      let offset = 0;
      for (const part of parts) {
        out.set(part.getAttribute(name).array, offset);
        offset += part.getAttribute(name).array.length;
      }
      merged.setAttribute(name, new THREE.BufferAttribute(out, size));
    }
    parts.forEach((part) => part.dispose());
    return finish(merged);
  }

  // A round rod, pin, or axle along the y axis, centered on y=0, with softly rounded ends.
  function rodGeometry(radius, length, { bevel, segments = 64 } = {}) {
    const half = length / 2;
    const geometry = turnedGeometry([[0, -half], [radius, -half], [radius, half], [0, half]], { segments, bevel: bevel ?? defaultBevel(2 * radius, length) });
    // How thick the part is across, for the scene checks on thin parts.
    geometry.userData.thickness = 2 * radius;
    return geometry;
  }

  // A block with softly rounded edges, the same size and place as THREE.BoxGeometry(width, height, depth).
  function blockGeometry(width, height, depth, { bevel } = {}) {
    const radius = Math.max(0, Math.min(bevel ?? defaultBevel(width, height, depth), width / 2, height / 2, depth / 2));
    if (!radius) return finish(new THREE.BoxGeometry(width, height, depth));
    // A box of 7 rows a side: the middle row of each face stretches into its flat part, and the rows on
    // either side bend around the rounded edges.
    const steps = 7;
    const geometry = new THREE.BoxGeometry(1, 1, 1, steps, steps, steps);
    const inner = [width / 2 - radius, height / 2 - radius, depth / 2 - radius];
    const position = geometry.getAttribute("position");
    const normal = geometry.getAttribute("normal");
    const shift = 0.5 / steps;
    const n = new THREE.Vector3();
    for (let i = 0; i < position.count; i++) {
      const s = [Math.sign(position.getX(i)), Math.sign(position.getY(i)), Math.sign(position.getZ(i))];
      n.set(position.getX(i) - s[0] * shift, position.getY(i) - s[1] * shift, position.getZ(i) - s[2] * shift).normalize();
      position.setXYZ(i, s[0] * inner[0] + n.x * radius, s[1] * inner[1] + n.y * radius, s[2] * inner[2] + n.z * radius);
      normal.setXYZ(i, n.x, n.y, n.z);
    }
    return finish(geometry);
  }

  // Normals that are smooth across shallow angles, such as the facets of a curved side or of a rounded
  // edge, and crisp across sharp corners. Without this, an extruded curve shows every facet.
  // The faces, the rounds, and the sides of an extrusion are smoothed each on their own: a flat face
  // stays flat, and a side stays straight from front to back.
  function creaseNormals(geometry, angle = 40) {
    const flat = geometry.index ? geometry.toNonIndexed() : geometry;
    const position = flat.getAttribute("position");
    const count = position.count;
    flat.computeBoundingBox();
    const grain = flat.boundingBox.getSize(new THREE.Vector3()).length() * 1e-6 || 1e-9;
    const key = (i) => `${Math.round(position.getX(i) / grain)},${Math.round(position.getY(i) / grain)},${Math.round(position.getZ(i) / grain)}`;
    // The unit normal of each triangle, stored at its first corner, and its angle at each corner.
    const face = new Float32Array(count);
    const weight = new Float32Array(count);
    const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const e1 = new THREE.Vector3();
    const e2 = new THREE.Vector3();
    for (let t = 0; t + 2 < count; t += 3) {
      for (let c = 0; c < 3; c++) p[c].fromBufferAttribute(position, t + c);
      e1.subVectors(p[1], p[0]);
      e2.subVectors(p[2], p[0]);
      const n = e1.clone().cross(e2);
      const length = n.length();
      if (length) n.divideScalar(length);
      face[t] = n.x;
      face[t + 1] = n.y;
      face[t + 2] = n.z;
      for (let c = 0; c < 3; c++) {
        e1.subVectors(p[(c + 1) % 3], p[c]);
        e2.subVectors(p[(c + 2) % 3], p[c]);
        weight[t + c] = length ? e1.angleTo(e2) : 0;
      }
    }
    const corners = new Map();
    for (let i = 0; i < count; i++) {
      const k = key(i);
      if (!corners.has(k)) corners.set(k, []);
      corners.get(k).push(i);
    }
    const limit = Math.cos((angle * Math.PI) / 180);
    const kind = (t) => (Math.abs(face[t + 2]) > 0.999 ? 0 : Math.abs(face[t + 2]) < 0.001 ? 1 : 2);
    const normals = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const t = i - (i % 3);
      let x = 0;
      let y = 0;
      let z = 0;
      for (const j of corners.get(key(i))) {
        const s = j - (j % 3);
        if (kind(s) !== kind(t)) continue;
        if (face[t] * face[s] + face[t + 1] * face[s + 1] + face[t + 2] * face[s + 2] < limit) continue;
        x += face[s] * weight[j];
        y += face[s + 1] * weight[j];
        z += face[s + 2] * weight[j];
      }
      const length = Math.hypot(x, y, z);
      if (length) {
        normals[i * 3] = x / length;
        normals[i * 3 + 1] = y / length;
        normals[i * 3 + 2] = z / length;
      } else {
        normals[i * 3] = face[t];
        normals[i * 3 + 1] = face[t + 1];
        normals[i * 3 + 2] = face[t + 2];
      }
    }
    flat.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
    return flat;
  }

  // The thinnest wall of a flat shape: for each edge, how far the material reaches straight inward.
  // It keeps the round on the faces from eating through a thin tooth or rim.
  function thinnestWall(shape, curveSegments) {
    const { shape: outline, holes } = shape.extractPoints(curveSegments);
    // Every loop runs with the material on its left: the outline counterclockwise, holes clockwise.
    const loops = [
      THREE.ShapeUtils.isClockWise(outline) ? [...outline].reverse() : outline,
      ...holes.map((hole) => (THREE.ShapeUtils.isClockWise(hole) ? hole : [...hole].reverse())),
    ];
    const edges = [];
    for (const loop of loops) {
      const clean = loop.filter((point, i) => !point.equals(loop[(i + 1) % loop.length]));
      for (let i = 0; i < clean.length; i++) edges.push([clean[i], clean[(i + 1) % clean.length]]);
    }
    let wall = Infinity;
    for (const [a, b] of edges) {
      const length = a.distanceTo(b);
      if (!length) continue;
      const nx = -(b.y - a.y) / length;
      const ny = (b.x - a.x) / length;
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      for (const [c, d] of edges) {
        if (c === a) continue;
        const ex = d.x - c.x;
        const ey = d.y - c.y;
        const det = ny * ex - nx * ey;
        if (Math.abs(det) < 1e-12) continue;
        const rx = c.x - mx;
        const ry = c.y - my;
        const s = (ex * ry - ey * rx) / det;
        const u = (nx * ry - ny * rx) / det;
        if (s > 1e-9 && u >= 0 && u <= 1) wall = Math.min(wall, s);
      }
    }
    return wall;
  }

  // A flat part cut from a THREE.Shape, such as a plate, a gear, a pawl, a cam, or a lever, extruded to
  // depth along z and centered on z=0. The edges of its two faces are softly rounded, and curved sides are
  // smooth, while sharp corners of the shape stay crisp. The round never takes more than a third of the
  // thinnest wall of the shape.
  function plateGeometry(shape, depth, { bevel, curveSegments = 24 } = {}) {
    const radius = Math.max(0, Math.min(bevel ?? defaultBevel(depth), 0.3 * thinnestWall(shape, curveSegments), 0.45 * depth));
    const length = depth - 2 * radius;
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: length,
      curveSegments,
      bevelEnabled: radius > 0,
      bevelThickness: radius,
      bevelSize: radius,
      bevelOffset: -radius,
      bevelSegments: 3,
    });
    geometry.translate(0, 0, -length / 2);
    // Whether a face reaches across a hole, as three.js sometimes lays long thin wedges over an opening when the
    // shape has more holes beside it. Worked out here, in the shape's own plane, before the scene moves the
    // geometry, so the scene checks can warn about it.
    geometry.userData.wedges = facesAcrossHoles(geometry, shape, curveSegments);
    return finish(creaseNormals(geometry));
  }

  function facesAcrossHoles(geometry, shape, curveSegments) {
    const holes = (shape.holes ?? []).map((hole) => hole.getPoints(curveSegments));
    const lids = geometry.groups.find((group) => group.materialIndex === 0);
    if (!holes.length || !lids) return false;
    const inside = (x, y, points) => {
      let found = false;
      for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
        const [a, b] = [points[i], points[j]];
        if (a.y > y !== b.y > y && x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x) found = !found;
      }
      return found;
    };
    const position = geometry.attributes.position;
    const order = geometry.index?.array;
    const vertex = (i) => (order ? order[i] : i);
    for (let i = lids.start; i + 2 < lids.start + lids.count; i += 3) {
      const [a, b, c] = [vertex(i), vertex(i + 1), vertex(i + 2)];
      const x = (position.getX(a) + position.getX(b) + position.getX(c)) / 3;
      const y = (position.getY(a) + position.getY(b) + position.getY(c)) / 3;
      if (holes.some((hole) => inside(x, y, hole))) return true;
    }
    return false;
  }

  // A flat strip wound into a spiral around the z axis, such as a tape measure's blade on its reel or a
  // clock spring. Build it once in createWorld, then set how it is wound in update(t) with wind():
  //   const coil = spiral({ width: 1.9, thickness: 0.05 }, materials.nickel);
  //   coil.wind([1.3, start], [2.1, start - 8 * 2 * Math.PI]);
  // Each end is [radius, angle] at the middle of the strip's thickness. Angles are in radians,
  // counterclockwise seen from +z. Between the two ends the radius changes evenly with the angle,
  // as it does in a wound strip. The strip's width runs along z, centered on z=0.
  function spiral({ width = 1, thickness = 0.04, segments = 600 } = {}, material = materials.steel) {
    const rings = segments + 1;
    const count = rings * 8 + 8;
    const position = new Float32Array(count * 3);
    const normal = new Float32Array(count * 3);
    // Each ring has 8 corners: 2 on the left face, 2 on the right face, 2 on the front face (+z),
    // and 2 on the back face (-z). Left is seen looking along the strip from its first end.
    const at = (ring, k) => ring * 8 + k;
    const index = [];
    for (let i = 0; i < segments; i++) {
      const j = i + 1;
      index.push(at(i, 0), at(j, 0), at(i, 1), at(i, 1), at(j, 0), at(j, 1));
      index.push(at(i, 2), at(i, 3), at(j, 2), at(i, 3), at(j, 3), at(j, 2));
      index.push(at(i, 4), at(i, 5), at(j, 4), at(i, 5), at(j, 5), at(j, 4));
      index.push(at(i, 6), at(j, 6), at(i, 7), at(i, 7), at(j, 6), at(j, 7));
    }
    // The two ends: left front, left back, right back, right front.
    const cap = rings * 8;
    index.push(cap, cap + 1, cap + 2, cap, cap + 2, cap + 3);
    index.push(cap + 4, cap + 6, cap + 5, cap + 4, cap + 7, cap + 6);
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
    geometry.setIndex(index);
    geometry.userData.kit = true;
    geometry.userData.version = 0;
    const mesh = new THREE.Mesh(geometry, material);
    const h = thickness / 2;
    const w = width / 2;
    const put = (slot, x, y, z, nx, ny, nz) => {
      position.set([x, y, z], slot * 3);
      normal.set([nx, ny, nz], slot * 3);
    };
    let last = "";
    mesh.wind = (from, to) => {
      const [r0, a0] = from;
      const [r1, a1] = to;
      const state = `${r0},${a0},${r1},${a1}`;
      if (state === last) return mesh;
      last = state;
      const dr = r1 - r0;
      const da = a1 - a0;
      const corners = [];
      for (let i = 0; i < rings; i++) {
        const p = i / segments;
        const r = r0 + dr * p;
        const a = a0 + da * p;
        const cos = Math.cos(a);
        const sin = Math.sin(a);
        let tx = dr * cos - r * da * sin;
        let ty = dr * sin + r * da * cos;
        const length = Math.hypot(tx, ty);
        if (length > 1e-12) {
          tx /= length;
          ty /= length;
        } else {
          tx = -sin;
          ty = cos;
        }
        const lx = -ty;
        const ly = tx;
        const cx = r * cos;
        const cy = r * sin;
        const left = [cx + lx * h, cy + ly * h];
        const right = [cx - lx * h, cy - ly * h];
        put(at(i, 0), left[0], left[1], w, lx, ly, 0);
        put(at(i, 1), left[0], left[1], -w, lx, ly, 0);
        put(at(i, 2), right[0], right[1], w, -lx, -ly, 0);
        put(at(i, 3), right[0], right[1], -w, -lx, -ly, 0);
        put(at(i, 4), left[0], left[1], w, 0, 0, 1);
        put(at(i, 5), right[0], right[1], w, 0, 0, 1);
        put(at(i, 6), left[0], left[1], -w, 0, 0, -1);
        put(at(i, 7), right[0], right[1], -w, 0, 0, -1);
        if (i === 0 || i === segments) corners.push({ left, right, tx, ty });
      }
      corners.forEach(({ left, right, tx, ty }, end) => {
        const sign = end ? 1 : -1;
        const base = cap + end * 4;
        put(base, left[0], left[1], w, sign * tx, sign * ty, 0);
        put(base + 1, left[0], left[1], -w, sign * tx, sign * ty, 0);
        put(base + 2, right[0], right[1], -w, sign * tx, sign * ty, 0);
        put(base + 3, right[0], right[1], w, sign * tx, sign * ty, 0);
      });
      geometry.attributes.position.needsUpdate = true;
      geometry.attributes.normal.needsUpdate = true;
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      // The scene checks rebuild their picture of a part whose shape has changed.
      geometry.userData.version += 1;
      return mesh;
    };
    mesh.wind([width, 0], [width * 1.5, Math.PI * 4]);
    return mesh;
  }

  // A housing's edges are rounded like polished glass, so they catch a line of the studio's light from any
  // angle, even where the faces themselves are too faint to see. A plain three.js box or flat extrusion is
  // rebuilt from the kit's rounded shapes, in the same size and place. Anything else is left as it is.
  const housingBevel = (...sizes) => Math.min(0.1, 0.2 * Math.min(...sizes));
  function polished(geometry) {
    if (geometry.userData.kit) return geometry;
    const params = geometry.parameters ?? {};
    let rounded = null;
    if (geometry.type === "BoxGeometry") {
      const { width, height, depth } = params;
      rounded = blockGeometry(width, height, depth, { bevel: housingBevel(width, height, depth) });
    } else if (geometry.type === "ExtrudeGeometry") {
      const options = params.options ?? {};
      const shapes = [params.shapes].flat();
      if (shapes.length === 1 && options.bevelEnabled === false && !options.extrudePath) {
        const depth = options.depth ?? 1;
        rounded = plateGeometry(shapes[0], depth, { bevel: housingBevel(depth), curveSegments: options.curveSegments ?? 12 });
      }
    }
    if (!rounded) return geometry;
    // Same size and place: the scene may have moved the original after building it, but not turned it.
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    rounded.computeBoundingBox();
    const was = geometry.boundingBox.getSize(new THREE.Vector3());
    const now = rounded.boundingBox.getSize(new THREE.Vector3());
    if (was.distanceTo(now) > 1e-3 * Math.max(was.x, was.y, was.z, 1e-6)) return geometry;
    const shift = geometry.boundingBox.getCenter(new THREE.Vector3()).sub(rounded.boundingBox.getCenter(new THREE.Vector3()));
    rounded.translate(shift.x, shift.y, shift.z);
    return finish(rounded);
  }

  return { springGeometry, turnedGeometry, rodGeometry, blockGeometry, plateGeometry, spiral, polished };
}
