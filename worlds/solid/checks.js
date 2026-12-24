// The scene checks that only a solid world needs: parts passing through each other, razor-sharp edges,
// an object that floats over the surface or sinks into it, faces that flicker, and in craft.js what fades or merges on a phone, a frame that depends on
// more than its time, a part lost inside liquid, and plates whose faces reach across their holes.
import { createCraftChecks } from "./craft.js";

export function createChecks({ THREE, kit, world, timing: TIMING, frame, probe, renderer, drawSharp, pose, sample, at }) {
  const { width: WIDTH, height: HEIGHT } = frame.FRAME;
  const { ANCHOR_BOX } = frame;
  const { poseWorld, visibleInWorld, lowestPoint, part } = probe;
  // How often the check for parts passing through each other looks, in seconds.
  const OVERLAP_STEP = 0.2;

  // Parts passing through each other. Each mesh is filled with a grid of cells once, in its own space.
  // A part counts as passing through another when its cells land deep inside the other's cells,
  // at least one cell below the surface, so parts that only touch are not reported.
  // Only a closed surface has an inside. A few open edges are fine, such as the ends of a tube.
  function closedEnough(geometry, longest) {
    const position = geometry.getAttribute("position");
    const order = geometry.index ? geometry.index.array : null;
    const count = order ? order.length : position.count;
    const grain = longest * 1e-4;
    const key = (id) => `${Math.round(position.getX(id) / grain)},${Math.round(position.getY(id) / grain)},${Math.round(position.getZ(id) / grain)}`;
    const edges = new Map();
    for (let t = 0; t + 2 < count; t += 3) {
      const ids = [0, 1, 2].map((c) => key(order ? order[t + c] : t + c));
      if (ids[0] === ids[1] || ids[1] === ids[2] || ids[0] === ids[2]) continue;
      for (const [a, b] of [[ids[0], ids[1]], [ids[1], ids[2]], [ids[2], ids[0]]]) {
        const edge = a < b ? `${a}|${b}` : `${b}|${a}`;
        edges.set(edge, (edges.get(edge) ?? 0) + 1);
      }
    }
    if (!edges.size) return false;
    let open = 0;
    for (const uses of edges.values()) if (uses === 1) open += 1;
    return open <= edges.size * 0.02;
  }

  // The grid is built again when a part's shape changes, such as a spiral winding up.
  const grids = new Map();
  const closed = new Map();
  function gridFor(geometry) {
    const version = geometry.userData.version ?? 0;
    const cached = grids.get(geometry.uuid);
    if (cached && cached.version === version) return cached.grid;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const bounds = geometry.boundingBox;
    const size = bounds.getSize(new THREE.Vector3());
    const longest = Math.max(size.x, size.y, size.z);
    let grid = null;
    if (!closed.has(geometry.uuid)) closed.set(geometry.uuid, longest > 0 && closedEnough(geometry, longest));
    if (longest > 0 && Math.min(size.x, size.y, size.z) > longest * 0.01 && closed.get(geometry.uuid)) {
      const cell = longest / 24;
      const n = [size.x, size.y, size.z].map((length) => Math.min(48, Math.max(1, Math.ceil(length / cell))));
      const step = [size.x / n[0], size.y / n[1], size.z / n[2]];
      const filled = new Uint8Array(n[0] * n[1] * n[2]);
      const index = (i, j, k) => i + n[0] * (j + n[1] * k);
      const position = geometry.getAttribute("position");
      const order = geometry.index ? geometry.index.array : null;
      const count = order ? order.length : position.count;
      const vertex = (slot) => (order ? order[slot] : slot);
      // For each row of cells along x, collect where a ray along x crosses the surface.
      const hits = new Map();
      const jitter = [0.4999173, 0.5000731];
      for (let t = 0; t < count; t += 3) {
        const ids = [vertex(t), vertex(t + 1), vertex(t + 2)];
        const p = ids.map((id) => [position.getX(id), position.getY(id), position.getZ(id)]);
        const minY = Math.min(p[0][1], p[1][1], p[2][1]);
        const maxY = Math.max(p[0][1], p[1][1], p[2][1]);
        const minZ = Math.min(p[0][2], p[1][2], p[2][2]);
        const maxZ = Math.max(p[0][2], p[1][2], p[2][2]);
        const j0 = Math.max(0, Math.ceil((minY - bounds.min.y) / step[1] - jitter[0]));
        const j1 = Math.min(n[1] - 1, Math.floor((maxY - bounds.min.y) / step[1] - jitter[0]));
        const k0 = Math.max(0, Math.ceil((minZ - bounds.min.z) / step[2] - jitter[1]));
        const k1 = Math.min(n[2] - 1, Math.floor((maxZ - bounds.min.z) / step[2] - jitter[1]));
        for (let j = j0; j <= j1; j++) {
          const y = bounds.min.y + (j + jitter[0]) * step[1];
          for (let k = k0; k <= k1; k++) {
            const z = bounds.min.z + (k + jitter[1]) * step[2];
            // Point-in-triangle in the y-z plane, then the x where the ray meets the triangle.
            const d = (p[1][1] - p[0][1]) * (p[2][2] - p[0][2]) - (p[2][1] - p[0][1]) * (p[1][2] - p[0][2]);
            if (Math.abs(d) < 1e-12) continue;
            const u = ((y - p[0][1]) * (p[2][2] - p[0][2]) - (p[2][1] - p[0][1]) * (z - p[0][2])) / d;
            const v = ((p[1][1] - p[0][1]) * (z - p[0][2]) - (y - p[0][1]) * (p[1][2] - p[0][2])) / d;
            if (u < 0 || v < 0 || u + v > 1) continue;
            const x = p[0][0] + u * (p[1][0] - p[0][0]) + v * (p[2][0] - p[0][0]);
            const key = j + n[1] * k;
            if (!hits.has(key)) hits.set(key, []);
            hits.get(key).push(x);
          }
        }
      }
      for (const [key, list] of hits) {
        if (list.length % 2) continue; // An open surface: this row can't tell inside from outside.
        list.sort((a, b) => a - b);
        const j = key % n[1];
        const k = Math.floor(key / n[1]);
        for (let s = 0; s < list.length; s += 2) {
          const from = Math.max(0, Math.ceil((list[s] - bounds.min.x) / step[0] - 0.5));
          const to = Math.min(n[0] - 1, Math.floor((list[s + 1] - bounds.min.x) / step[0] - 0.5));
          for (let i = from; i <= to; i++) filled[index(i, j, k)] = 1;
        }
      }
      // Deep cells: filled, with all six neighbours filled too.
      const deep = new Uint8Array(filled.length);
      const points = [];
      for (let k = 0; k < n[2]; k++) {
        for (let j = 0; j < n[1]; j++) {
          for (let i = 0; i < n[0]; i++) {
            if (!filled[index(i, j, k)]) continue;
            points.push(
              bounds.min.x + (i + 0.5) * step[0],
              bounds.min.y + (j + 0.5) * step[1],
              bounds.min.z + (k + 0.5) * step[2],
            );
            const inside =
              i > 0 && i < n[0] - 1 && j > 0 && j < n[1] - 1 && k > 0 && k < n[2] - 1 &&
              filled[index(i - 1, j, k)] && filled[index(i + 1, j, k)] &&
              filled[index(i, j - 1, k)] && filled[index(i, j + 1, k)] &&
              filled[index(i, j, k - 1)] && filled[index(i, j, k + 1)];
            if (inside) deep[index(i, j, k)] = 1;
          }
        }
      }
      // Keep at most about 600 sample points per mesh.
      const stride = Math.max(1, Math.ceil(points.length / 3 / 600));
      const sample = [];
      for (let s = 0; s < points.length / 3; s += stride) sample.push(points[s * 3], points[s * 3 + 1], points[s * 3 + 2]);
      grid = { bounds: bounds.clone(), n, step, deep, points: new Float32Array(sample), index };
    }
    grids.set(geometry.uuid, { version, grid });
    return grid;
  }

  function partMeshes(value) {
    const list = Array.isArray(value) ? value : [value];
    const meshes = [];
    for (const object of list) {
      if (!object?.isObject3D) continue;
      object.traverse((node) => {
        if (node.isMesh && !node.isInstancedMesh && !node.userData.shell && !node.userData.liquid && gridFor(node.geometry)) meshes.push(node);
      });
    }
    return meshes;
  }

  const toOther = new THREE.Matrix4();
  const point = new THREE.Vector3();
  function deepHits(a, b) {
    const ga = gridFor(a.geometry);
    const gb = gridFor(b.geometry);
    toOther.copy(b.matrixWorld).invert().multiply(a.matrixWorld);
    let count = 0;
    for (let s = 0; s < ga.points.length; s += 3) {
      point.set(ga.points[s], ga.points[s + 1], ga.points[s + 2]).applyMatrix4(toOther);
      const i = Math.floor((point.x - gb.bounds.min.x) / gb.step[0]);
      const j = Math.floor((point.y - gb.bounds.min.y) / gb.step[1]);
      const k = Math.floor((point.z - gb.bounds.min.z) / gb.step[2]);
      if (i < 0 || j < 0 || k < 0 || i >= gb.n[0] || j >= gb.n[1] || k >= gb.n[2]) continue;
      if (gb.deep[gb.index(i, j, k)]) count += 1;
      if (count >= 3) return true;
    }
    return false;
  }

  function overlapAudit(errors, warnings) {
    const declared = world.parts;
    if (!declared || !Object.keys(declared).length) {
      warnings.push("The scene declares no parts, so nothing checks whether parts pass through each other. Return parts from createWorld, as worlds/solid/kit.md shows.");
      return;
    }
    const names = Object.keys(declared);
    const meshes = Object.fromEntries(names.map((name) => [name, partMeshes(declared[name])]));
    const blind = names.filter((name) => !meshes[name].length);
    if (blind.length) {
      warnings.push(`The check can't see inside ${blind.map((name) => `"${name}"`).join(", ")}: ${blind.length > 1 ? "these parts are" : "this part is"} built from open surfaces or flat shapes, so ${blind.length > 1 ? "they are" : "it is"} skipped. Build parts as closed shapes, as the kit's geometries are.`);
    }
    const allowed = new Set((world.contacts ?? []).map((pair) => [...pair].sort().join("|")));
    const pairs = [];
    for (let x = 0; x < names.length; x++) {
      for (let y = x + 1; y < names.length; y++) {
        if (!allowed.has([names[x], names[y]].sort().join("|"))) pairs.push([names[x], names[y]]);
      }
    }
    const everyMesh = [...new Set(names.flatMap((name) => meshes[name]))];
    const boxes = new Map(everyMesh.map((mesh) => [mesh, new THREE.Box3()]));
    const found = new Set();
    for (let time = 0; time <= TIMING.duration + 1e-6; time += OVERLAP_STEP) {
      poseWorld(time);
      for (const mesh of everyMesh) {
        const box = boxes.get(mesh);
        if (visibleInWorld(mesh)) box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
        else box.makeEmpty();
      }
      for (const [first, second] of pairs) {
        const key = `${first}|${second}`;
        if (found.has(key)) continue;
        search: for (const a of meshes[first]) {
          const boxA = boxes.get(a);
          if (boxA.isEmpty()) continue;
          for (const b of meshes[second]) {
            const boxB = boxes.get(b);
            if (boxB.isEmpty() || !boxA.intersectsBox(boxB)) continue;
            if (deepHits(a, b) || deepHits(b, a)) {
              found.add(key);
              errors.push(`Parts "${first}" and "${second}" pass through each other at ${time.toFixed(2)} s. Move them apart, or add ["${first}", "${second}"] to contacts if they really overlap there.`);
              break search;
            }
          }
        }
      }
    }
  }

  // Parts built from plain three.js boxes, extrusions, and cylinders have razor-sharp edges that catch no
  // light, and a curve built from many straight boxes looks angular in close shots.
  const PLAIN = new Set(["BoxGeometry", "ExtrudeGeometry", "CylinderGeometry"]);
  function roughAudit(warnings) {
    const sharp = [];
    const stacked = [];
    for (const [name, value] of Object.entries(world.parts ?? {})) {
      let plain = 0;
      let boxes = 0;
      for (const object of Array.isArray(value) ? value : [value]) {
        if (!object?.isObject3D) continue;
        object.traverse((node) => {
          if (!node.isMesh || node.userData.shell || node.geometry.userData.kit || !PLAIN.has(node.geometry.type)) return;
          plain += 1;
          if (node.geometry.type === "BoxGeometry") boxes += 1;
        });
      }
      if (boxes >= 12) stacked.push(`"${name}" (${boxes})`);
      else if (plain) sharp.push(name);
    }
    const names = (list) => list.map((name) => `"${name}"`).join(", ");
    if (stacked.length) {
      warnings.push(`${stacked.join(", ")} ${stacked.length > 1 ? "are" : "is"} built from many plain boxes. A curve made of straight pieces looks angular in close shots: wind a strip with spiral(). For separate pieces, such as chain links, use blockGeometry().`);
    }
    if (sharp.length) {
      warnings.push(`${names(sharp)} use${sharp.length > 1 ? "" : "s"} plain three.js boxes, extrusions, or cylinders, so the edges are razor sharp and catch no light. Build ${sharp.length > 1 ? "them" : "it"} with blockGeometry(), plateGeometry(), rodGeometry(), or turnedGeometry(), which round the edges.`);
    }
  }

  // The object stands on the surface where one shows, not above it or in it, and the camera stays level over it.
  // Whether there is a surface at all, and on the first frame, is the channel's to ask: "surface": true under
  // "checks" in its channel.json. A video without a voice may open close, where there is no floor to show.
  const SURFACE_STEP = 0.5;
  const SURFACE_GAP = 0.05;
  const SURFACE_ASKED = TIMING.checks?.surface === true;
  function surfaceAudit(warnings) {
    const surfaces = kit.surfaces;
    if (!surfaces.length) {
      if (SURFACE_ASKED) warnings.push("The scene has no surface, which the channel asks for. Stand the object on surface(), as worlds/solid/kit.md shows.");
      return;
    }
    const shows = () => surfaces.filter((item) => item.amount >= 0.5);
    poseWorld(Math.min(0.2, TIMING.duration));
    const first = shows();
    if (!first.length) {
      if (SURFACE_ASKED && TIMING.voiceless !== true) warnings.push("The first frame shows no surface, which the channel asks for. Open on the whole object standing on it, then fade it out with surface: 0 as the camera moves in.");
    } else {
      const gap = lowestPoint() - Math.max(...first.map((item) => item.y));
      if (gap > SURFACE_GAP) warnings.push(`On the first frame the object floats ${gap.toFixed(2)} units above the surface. Set the surface's y to the bottom of the object.`);
    }
    let sinks = false;
    let tilted = false;
    for (let time = 0; time <= TIMING.duration + 1e-6 && !(sinks && tilted); time += SURFACE_STEP) {
      poseWorld(time);
      const shown = shows();
      if (!shown.length) continue;
      if (!tilted && Math.abs(kit.view.roll) > 0.05) {
        tilted = true;
        warnings.push(`The camera rolls while the surface shows, at ${at(time)}, so the floor tilts against the backdrop. Keep roll at 0 over the surface: turn the object on it, or fade the surface out with surface: 0.`);
      }
      if (!sinks) {
        const depth = Math.min(...shown.map((item) => item.y)) - lowestPoint();
        if (depth > SURFACE_GAP) {
          sinks = true;
          warnings.push(`At ${at(time)} the object sinks ${depth.toFixed(2)} units into the surface. Set the surface's y to the bottom of the object, or fade it out with surface: 0.`);
        }
      }
    }
  }

  // Two solid faces in one plane flicker: the depth buffer can't tell which is in front, so each frame shows
  // patches of one or the other, and they jump as the camera moves. The check compares the flat faces of
  // solid parts that sit square to the axes, where the faces themselves lie over each other, not only their parts'
  // boxes: two round coins side by side share a corner of their boxes and nothing of their faces. Housings from
  // shell() always give way to a solid face. Two faces of one material with no picture on it show the same color
  // whichever wins, and a material shifted in depth by the look, with polygonOffset, stays in front of one that
  // isn't shifted as much: neither flickers.
  const FLICKER_STEP = 1;
  const FLICKER_GAP = 0.003; // closer than this, the depth buffer can't separate two faces in a wide shot
  const FLICKER_AREA = 0.02; // the smallest shared area that shows, in square units
  const FLICKER_GRID = 32; // points across each side of where two boxes meet, to measure how much the faces share
  const flatCache = new Map();
  // The area of the geometry's flat faces on each side of its box, [axis][0 for min, 1 for max], and their
  // triangles, as nine numbers each.
  function flatFaces(geometry) {
    const cached = flatCache.get(geometry.uuid);
    if (cached && cached.version === (geometry.userData.version ?? 0)) return cached;
    if (!geometry.boundingBox) geometry.computeBoundingBox();
    const box = geometry.boundingBox;
    const faces = [[0, 0], [0, 0], [0, 0]];
    const triangles = [[[], []], [[], []], [[], []]];
    const position = geometry.getAttribute("position");
    const order = geometry.index ? geometry.index.array : null;
    const count = order ? order.length : position?.count ?? 0;
    const p = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const ab = new THREE.Vector3();
    const ac = new THREE.Vector3();
    const tolerance = 1e-4 * Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z, 1e-6);
    for (let t = 0; t + 2 < count; t += 3) {
      for (let c = 0; c < 3; c++) p[c].fromBufferAttribute(position, order ? order[t + c] : t + c);
      ab.subVectors(p[1], p[0]);
      ac.subVectors(p[2], p[0]);
      const normal = ab.cross(ac);
      const area = normal.length() / 2;
      if (area <= 0) continue;
      normal.normalize();
      for (let axis = 0; axis < 3; axis++) {
        const n = normal.getComponent(axis);
        if (Math.abs(n) < 0.999) continue;
        const side = n > 0 ? 1 : 0;
        const plane = side ? box.max.getComponent(axis) : box.min.getComponent(axis);
        if (!p.every((point) => Math.abs(point.getComponent(axis) - plane) < tolerance)) continue;
        faces[axis][side] += area;
        triangles[axis][side].push(...p.flatMap((point) => [point.x, point.y, point.z]));
      }
    }
    const result = { version: geometry.userData.version ?? 0, faces, triangles };
    flatCache.set(geometry.uuid, result);
    return result;
  }
  // A face's triangles in the world, on the two axes u and v of its plane: six numbers each.
  const corner = new THREE.Vector3();
  function faceOnPlane(plane, u, v) {
    if (plane.flat) return plane.flat;
    const local = flatFaces(plane.object.geometry).triangles[plane.local][plane.localSide];
    plane.flat = [];
    for (let i = 0; i < local.length; i += 3) {
      corner.set(local[i], local[i + 1], local[i + 2]).applyMatrix4(plane.object.matrixWorld);
      plane.flat.push(corner.getComponent(u), corner.getComponent(v));
    }
    return plane.flat;
  }
  function inside(flat, x, y) {
    for (let i = 0; i < flat.length; i += 6) {
      const [ax, ay, bx, by, cx, cy] = flat.slice(i, i + 6);
      if (x < Math.min(ax, bx, cx) || x > Math.max(ax, bx, cx) || y < Math.min(ay, by, cy) || y > Math.max(ay, by, cy)) continue;
      const d1 = (x - bx) * (ay - by) - (ax - bx) * (y - by);
      const d2 = (x - cx) * (by - cy) - (bx - cx) * (y - cy);
      const d3 = (x - ax) * (cy - ay) - (cx - ax) * (y - ay);
      if (!((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))) return true;
    }
    return false;
  }
  // The area two faces in one plane share, in square units, measured on a grid over where their boxes meet.
  function sharedArea(a, b, u, v, du, dv) {
    const [fa, fb] = [faceOnPlane(a, u, v), faceOnPlane(b, u, v)];
    const u0 = Math.max(a.min.getComponent(u), b.min.getComponent(u));
    const v0 = Math.max(a.min.getComponent(v), b.min.getComponent(v));
    let hits = 0;
    for (let i = 0; i < FLICKER_GRID; i++) {
      for (let j = 0; j < FLICKER_GRID; j++) {
        const x = u0 + ((i + 0.5) * du) / FLICKER_GRID;
        const y = v0 + ((j + 0.5) * dv) / FLICKER_GRID;
        if (inside(fa, x, y) && inside(fb, x, y)) hits++;
      }
    }
    return (hits * du * dv) / (FLICKER_GRID * FLICKER_GRID);
  }
  const firstMaterial = (object) => (Array.isArray(object.material) ? object.material[0] : object.material);
  // Two faces that never show as patches: one plain material on both, or materials the look shifts apart in depth.
  function neverFlicker(a, b) {
    const [ma, mb] = [firstMaterial(a.object), firstMaterial(b.object)];
    if (!ma || !mb) return false;
    if (ma === mb && !ma.map && !ma.vertexColors && !Array.isArray(a.object.material) && !Array.isArray(b.object.material)) return true;
    const shift = (m) => (m.polygonOffset ? [m.polygonOffsetFactor, m.polygonOffsetUnits] : [0, 0]);
    const [sa, sb] = [shift(ma), shift(mb)];
    return sa[0] !== sb[0] || sa[1] !== sb[1];
  }
  function flickerAudit(warnings) {
    const owner = new Map();
    for (const [name, value] of Object.entries(world.parts ?? {})) {
      for (const object of Array.isArray(value) ? value : [value]) object?.traverse?.((node) => node.isMesh && owner.set(node, name));
    }
    const reported = new Set();
    const basis = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    const scale = new THREE.Vector3();
    for (let time = 0; time <= TIMING.duration + 1e-6 && reported.size < 3; time += FLICKER_STEP) {
      poseWorld(time);
      // Every flat face of every visible solid part that sits square to the axes, in world space.
      const planes = [];
      kit.scene.traverseVisible((object) => {
        if (!object.isMesh || object.userData.shell || object.userData.liquid || object.userData.surface || object.userData.mark || kit.inAir(object) || !visibleInWorld(object)) return;
        const material = Array.isArray(object.material) ? object.material[0] : object.material;
        if (material?.transparent && !material.depthWrite) return;
        object.matrixWorld.extractBasis(basis[0], basis[1], basis[2]);
        const turn = basis.map((vector) => {
          const length = vector.length();
          const axis = [0, 1, 2].find((a) => Math.abs(vector.getComponent(a)) > 0.9999 * length);
          return axis === undefined ? null : { axis, flip: vector.getComponent(axis) < 0, length };
        });
        if (turn.some((item) => !item)) return;
        const { faces } = flatFaces(object.geometry);
        const box = part.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld);
        scale.setFromMatrixScale(object.matrixWorld);
        for (let local = 0; local < 3; local++) {
          for (const side of [0, 1]) {
            const area = faces[local][side] * (scale.x * scale.y * scale.z) / Math.max(scale.getComponent(local), 1e-9);
            if (area < FLICKER_AREA) continue;
            const { axis, flip } = turn[local];
            const worldSide = flip ? 1 - side : side;
            planes.push({ object, axis, side: worldSide, local, localSide: side, value: worldSide ? box.max.getComponent(axis) : box.min.getComponent(axis), min: box.min.clone(), max: box.max.clone() });
          }
        }
      });
      planes.sort((a, b) => a.axis - b.axis || a.side - b.side || a.value - b.value);
      for (let i = 0; i < planes.length; i++) {
        for (let j = i + 1; j < planes.length; j++) {
          const a = planes[i];
          const b = planes[j];
          if (b.axis !== a.axis || b.side !== a.side || b.value - a.value > FLICKER_GAP) break;
          if (a.object === b.object) continue;
          const [u, v] = [0, 1, 2].filter((axis) => axis !== a.axis);
          const du = Math.min(a.max.getComponent(u), b.max.getComponent(u)) - Math.max(a.min.getComponent(u), b.min.getComponent(u));
          const dv = Math.min(a.max.getComponent(v), b.max.getComponent(v)) - Math.max(a.min.getComponent(v), b.min.getComponent(v));
          if (du <= 0 || dv <= 0 || du * dv < FLICKER_AREA) continue;
          if (neverFlicker(a, b) || sharedArea(a, b, u, v, du, dv) < FLICKER_AREA) continue;
          const names = [owner.get(a.object), owner.get(b.object)];
          const key = [a.object.uuid, b.object.uuid].sort().join("|");
          if (reported.has(key)) continue;
          reported.add(key);
          const axisName = "xyz"[a.axis];
          const centre = [0, 1, 2].map((axis) => (axis === a.axis ? a.value : (Math.max(a.min.getComponent(axis), b.min.getComponent(axis)) + Math.min(a.max.getComponent(axis), b.max.getComponent(axis))) / 2));
          const who = names.every(Boolean) ? `parts "${names[0]}" and "${names[1]}"` : names.some(Boolean) ? `part "${names.find(Boolean)}" and a part not listed in parts` : "two parts not listed in parts";
          warnings.push(`At ${at(time)} two solid faces lie in one plane, ${axisName} = ${a.value.toFixed(3)}, around (${centre.map((value) => value.toFixed(2)).join(", ")}): ${who}. They flicker in patches as the camera moves. Move one face at least 0.01 units off the other, such as a floor plate set a little lower than the parts standing on it.`);
        }
      }
    }
  }

  // Words printed on parts: a key without words, words that don't fit their sheet, words that are never large enough
  // to read on a phone, and words the camera never sees from the front.
  const PRINT_STEP = 0.25;
  const PRINT_LEAST = 26; // pixels of the frame for the height of a letter's line
  function printAudit(errors, warnings) {
    if (!kit.prints.length) return;
    const seen = new Map(kit.prints.map((item) => [item, { best: 0, at: 0, shown: false, front: false }]));
    const end = new THREE.Vector3();
    const normal = new THREE.Vector3();
    const toEye = new THREE.Vector3();
    const onScreen = (mesh, x, y) => {
      end.set(x, y, 0).applyMatrix4(mesh.matrixWorld).project(kit.camera);
      return { x: ((end.x + 1) / 2) * WIDTH, y: ((1 - end.y) / 2) * HEIGHT, inside: end.z < 1 && Math.abs(end.x) <= 1 && Math.abs(end.y) <= 1 };
    };
    for (let time = 0; time <= TIMING.duration + 1e-6; time += PRINT_STEP) {
      poseWorld(Math.min(time, TIMING.duration));
      for (const [item, best] of seen) {
        const { mesh, size } = item;
        if (!visibleInWorld(mesh) || !onScreen(mesh, 0, 0).inside) continue;
        best.shown = true;
        normal.set(0, 0, 1).transformDirection(mesh.matrixWorld);
        toEye.copy(kit.camera.position).sub(end.setFromMatrixPosition(mesh.matrixWorld)).normalize();
        if (normal.dot(toEye) < 0.15) continue;
        best.front = true;
        // Seen at a slant, letters shrink one way: the smaller way counts.
        const [a, b, c, d] = [onScreen(mesh, 0, -size / 2), onScreen(mesh, 0, size / 2), onScreen(mesh, -size / 2, 0), onScreen(mesh, size / 2, 0)];
        const px = Math.min(Math.hypot(a.x - b.x, a.y - b.y), Math.hypot(c.x - d.x, c.y - d.y));
        if (px > best.best) Object.assign(best, { best: px, at: time });
      }
    }
    for (const [item, best] of seen) {
      const who = `The words "${item.key}" printed on a part`;
      if (TIMING.labels?.[item.key] === undefined) errors.push(`${who} have no text. Add "${item.key}" to "labels" in scenes.json.`);
      else if (!item.fits) errors.push(`${who} don't fit: "${TIMING.labels[item.key]}" needs more room than ${item.width} units at size ${item.size} on ${item.lines} line${item.lines === 1 ? "" : "s"}. Give print() more width or lines, or shorten the words.`);
      if (best.shown && !best.front) warnings.push(`${who} are never seen from the front: the sheet of words faces +z. Turn it to the camera.`);
      else if (best.front && best.best < PRINT_LEAST) warnings.push(`${who} are at most ${best.best.toFixed(0)} px tall, at ${at(best.at)}: below ${PRINT_LEAST} px they can't be read on a phone. Print them larger or bring the camera closer, or leave them out.`);
    }
  }

  // A part that is drawn stroke by stroke is finished or taken back: one left somewhere between for long reads as a
  // defect of the picture.
  const DRAWN_STEP = 0.25;
  const DRAWN_HELD = 1.5; // seconds
  function drawnAudit(warnings) {
    if (!kit.film?.drawn) return;
    const named = new Map(Object.entries(world.parts ?? {}).flatMap(([name, value]) => [value].flat(Infinity).map((object) => [object, name])));
    const held = new Map();
    const told = new Set();
    for (let time = 0; time <= TIMING.duration + 1e-6; time += DRAWN_STEP) {
      poseWorld(Math.min(time, TIMING.duration));
      const states = [];
      kit.scene.traverseVisible((node) => node.userData.drawn && states.push([node, node.userData.drawn]));
      for (const name of ["floor", "backdrop"]) states.push([name, kit.view.drawn[name]]);
      const now = new Set();
      for (const [thing, { lines, shade, color }] of states) {
        const half = [lines, shade, color].some((value) => value > 0.02 && value < 0.98);
        const key = [lines, shade, color].map((value) => value.toFixed(2)).join();
        if (!half || told.has(thing)) continue;
        now.add(thing);
        const before = held.get(thing);
        if (before?.key !== key) held.set(thing, { key, from: time });
        else if (time - before.from >= DRAWN_HELD) {
          told.add(thing);
          const who = typeof thing === "string" ? `The ${thing}` : named.has(thing) ? `The part "${named.get(thing)}"` : "A part that isn't in parts";
          warnings.push(`${who} stays half drawn from ${at(before.from)}: lines ${lines.toFixed(2)}, shade ${shade.toFixed(2)}, color ${color.toFixed(2)}. Draw it to the end with drawn(), or take it back.`);
        }
      }
      for (const thing of [...held.keys()]) if (!now.has(thing)) held.delete(thing);
    }
  }

  // Materials of the look whose shaders are changed by the same code under other values: the engine takes them for
  // one, and all of them show the first one's.
  function shaderAudit(errors) {
    const plain = THREE.Material.prototype;
    const changes = new Map();
    for (const [name, material] of Object.entries(kit.materials)) {
      if (!material?.isMaterial || material.onBeforeCompile === plain.onBeforeCompile || material.customProgramCacheKey !== plain.customProgramCacheKey) continue;
      const key = `${material.type}|${material.onBeforeCompile.toString()}`;
      const before = changes.get(key);
      if (!before) changes.set(key, { name, change: material.onBeforeCompile });
      else if (before.change !== material.onBeforeCompile) errors.push(`The look's materials "${before.name}" and "${name}" change their shaders by the same code with values of their own, so both would show those of one. Give each change a key: patch(material, key, change), which dress() is given.`);
    }
  }

  return function run(errors, warnings) {
    shaderAudit(errors);
    printAudit(errors, warnings);
    drawnAudit(warnings);
    overlapAudit(errors, warnings);
    roughAudit(warnings);
    surfaceAudit(warnings);
    flickerAudit(warnings);
    if (renderer) createCraftChecks({ THREE, kit, world, timing: TIMING, frame, probe, renderer, drawSharp, at })(warnings);
  };
}
