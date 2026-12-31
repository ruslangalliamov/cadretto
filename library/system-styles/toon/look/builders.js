// The tools of Toon: soft shapes that flow into one another, things cut open, liquid in what is cut, steam, and a
// springy move. They hold no ready things. A scene finds them in kit.style. What each takes is told over it, and
// style.md says when to use which.
import { GROUNDS, LIQUIDS, grounds } from "./look.js";
import { blobGeometry, tubeGeometry } from "./soft.js";

export function builders(kit) {
  const { THREE, scene, materials, timing, plateGeometry } = kit;
  const white = new THREE.Color("#fffaf0");

  // ---- Colors.
  // The cut face of a material: flat, far paler than the part, the same from every side.
  const pale = new Map();
  function paler(material, share, make) {
    const key = `${material.uuid} ${share}`;
    if (!pale.has(key)) pale.set(key, make((material.color ?? white).clone().lerp(white, share)));
    return pale.get(key);
  }
  const section = (material) => paler(material, 0.62, (color) => new THREE.MeshBasicMaterial({ color }));
  // The inside of a hollow thing behind the cut: paler than its outside, in the same steps of light.
  // Part of it shines by itself, so a deep hollow stays a clean light color and never turns to mud.
  const lining = (material) => paler(material, 0.42, (color) => new THREE.MeshToonMaterial({ color: color.clone().multiplyScalar(0.4), emissive: color.clone().multiplyScalar(0.6), gradientMap: materials.steel.gradientMap }));

  // The ground of the frame: "sky" by default, "cream", "mint", "blush", or "lilac". A scene that changes it on the
  // way calls it in update() on every frame.
  const fields = new Map();
  let floor;
  function ground(name) {
    const found = GROUNDS[name];
    if (!found) throw new Error(`Toon has no ground "${name}". Its grounds: ${Object.keys(GROUNDS).join(", ")}.`);
    if (timing.cover) return;
    if (!fields.has(name)) fields.set(name, grounds.field(THREE, found));
    scene.background = fields.get(name);
    if (floor === undefined) scene.traverse((node) => {
      if (floor === undefined && node.isMesh && node.userData.surface && node.receiveShadow) floor = node.material;
    });
    floor?.color.set(found.floor);
  }

  const mesh = (geometry, material, parent) => {
    const made = new THREE.Mesh(geometry, material);
    parent?.add(made);
    return made;
  };
  // Several meshes that are one thing to the eye: no line is drawn where one ends and the next begins. Bodies of things
  // cut open have one cut face too; between a cut face and the body's own sides the line stays.
  function one(...meshes) {
    const [first, ...rest] = meshes.flat();
    for (const next of rest) {
      next.userData.partOf = first;
      if (first.userData.face && next.userData.face) next.userData.face.userData.partOf = first.userData.face;
    }
    return first;
  }

  // ---- Soft shapes. See soft.js.
  // blob(parts, options): one round body out of balls, bones, and curves that flow into one another.
  const blob = (parts, options) => blobGeometry(THREE, parts, options);
  // tube(points, options): a round rod along a smooth curve through points, with round ends. A point may carry its
  // own radius, [x, y, z, r]: a tail, a branch, a limb.
  const tube = (points, options) => tubeGeometry(THREE, points, options);

  // ---- Things cut open. Every cut stands in the plane z = 0 of the thing's own space and faces +z, the viewer; the
  // thing itself is behind it, z <= 0.

  // Each corner of a closed outline rounded by about `round`; points on the axis stay.
  function soften(loop, round) {
    if (!(round > 0)) return loop;
    const out = [];
    for (let i = 0; i < loop.length; i++) {
      const p = loop[i];
      const toA = loop[(i - 1 + loop.length) % loop.length].clone().sub(p);
      const toB = loop[(i + 1) % loop.length].clone().sub(p);
      const r = Math.min(round, 0.46 * toA.length(), 0.46 * toB.length());
      const cos = toA.clone().normalize().dot(toB.clone().normalize());
      if (p.x < 1e-6 || r < 1e-4 || cos < -0.995) { out.push(p.clone()); continue; }
      const from = p.clone().addScaledVector(toA.normalize(), r);
      const to = p.clone().addScaledVector(toB.normalize(), r);
      for (let k = 0; k <= 6; k++) {
        const u = k / 6;
        out.push(new THREE.Vector2((1 - u) ** 2 * from.x + 2 * u * (1 - u) * p.x + u * u * to.x, (1 - u) ** 2 * from.y + 2 * u * (1 - u) * p.y + u * u * to.y));
      }
    }
    return out;
  }
  // What is left of an outline above y (side 1) or below it (side -1).
  const clip = (loop, y, side) => {
    const out = [];
    for (let i = 0; i < loop.length; i++) {
      const [a, b] = [loop[i], loop[(i + 1) % loop.length]];
      const [ia, ib] = [(a.y - y) * side >= 0, (b.y - y) * side >= 0];
      if (ia) out.push(a.clone());
      if (ia !== ib) out.push(a.clone().lerp(b, (y - a.y) / (b.y - a.y)));
    }
    return out;
  };
  const turnToViewer = (geometry) => {
    const index = geometry.index.array;
    const p = geometry.getAttribute("position");
    for (let i = 0; i < index.length; i += 3) {
      const [a, b, c] = [index[i], index[i + 1], index[i + 2]];
      if ((p.getX(b) - p.getX(a)) * (p.getY(c) - p.getY(a)) - (p.getY(b) - p.getY(a)) * (p.getX(c) - p.getX(a)) < 0) [index[i + 1], index[i + 2]] = [c, b];
    }
    return geometry;
  };
  const join = (THREE_, pieces) => {
    const merged = new THREE_.BufferGeometry();
    for (const [name, size] of [["position", 3], ["normal", 3]]) {
      const out = new Float32Array(pieces.reduce((total, piece) => total + piece.getAttribute(name).array.length, 0));
      let at = 0;
      for (const piece of pieces) {
        out.set(piece.getAttribute(name).array, at);
        at += piece.getAttribute(name).array.length;
      }
      merged.setAttribute(name, new THREE_.BufferAttribute(out, size));
    }
    merged.computeBoundingBox();
    merged.computeBoundingSphere();
    return merged;
  };

  // A turned thing, a pot, a pipe, a bulb, a tank, cut in half along its axis, y. profile: the outline of its wall on
  // one side as a loop of [radius, y], closed by itself: a pipe's is [[0.8, 0], [1, 0], [1, 5], [0.8, 5]]; a cup's goes
  // from the axis under the bottom, up the outside, down the inside, and back to the axis.
  //   material          the outside's; cut and inside: the cut face's and the inside's, both paler by themselves
  //   round             how far each corner is rounded, 0.06 by default
  //   mouths            [{ side: -1 or 1, from, to }]: where the wall is open on the left or the right of the cut, from one height to another,
  //                     such as where a spout leaves it
  //   whole: true       the thing uncut
  function opened(profile, { material = materials.steel, cut = section(material), inside = lining(material), round = 0.06, mouths = [], whole = false, segments = 72 } = {}) {
    let loop = profile.map(([r, y]) => new THREE.Vector2(r, y));
    let area = 0;
    loop.forEach((p, i) => { const q = loop[(i + 1) % loop.length]; area += p.x * q.y - q.x * p.y; });
    if (area < 0) loop.reverse();
    loop = soften(loop, round);
    // The wall in runs, parted at sharp corners and where the outside turns into the inside.
    const runs = [];
    for (let i = 0; i < loop.length; i++) {
      const [p, q] = [loop[i], loop[(i + 1) % loop.length]];
      if (p.distanceTo(q) < 1e-6 || (p.x < 1e-6 && q.x < 1e-6)) continue;
      const way = q.clone().sub(p).normalize();
      // The inside is what faces the axis, or faces up out of a hollow under a wall that stands over it.
      const inner = way.y < -0.2 || (way.x < -0.2 && loop.some((r) => r.y > p.y + 0.3 && r.x > Math.min(p.x, q.x)));
      const last = runs.at(-1);
      if (last && last.end === i && last.inner === inner && last.way.dot(way) > 0.8) Object.assign(last, { end: i + 1, way }) && last.points.push(q);
      else runs.push({ points: [p, q], end: i + 1, way, inner });
    }
    const lathe = (run) => new THREE.LatheGeometry(run.points, whole ? segments : segments / 2, whole ? 0 : Math.PI / 2, whole ? 2 * Math.PI : Math.PI).toNonIndexed();
    const group = new THREE.Group();
    const outer = runs.filter((run) => whole || !run.inner).map(lathe);
    const body = mesh(join(THREE, outer), material, group);
    group.userData.body = body;
    if (whole) return group;
    const inner = runs.filter((run) => run.inner).map(lathe);
    if (inner.length) one(body, mesh(join(THREE, inner), inside, group));
    const faces = [];
    for (const side of [1, -1]) {
      let pieces = [loop];
      for (const mouth of mouths.filter((item) => item.side === side)) pieces = pieces.flatMap((piece) => [clip(piece, mouth.from, -1), clip(piece, mouth.to, 1)]).filter((piece) => piece.length > 2);
      for (const piece of pieces) faces.push(mesh(turnToViewer(new THREE.ShapeGeometry(new THREE.Shape(piece.map((p) => new THREE.Vector2(side * p.x, p.y))))), cut, group));
    }
    body.userData.face = one(faces);
    return group;
  }

  // Any flat outline, cut on its front, holes and all: a tooth, a bone, a wall of a house, a casing, a layer of earth.
  // shape: a THREE.Shape, or its corners as [[x, y], ...]; round rounds corners given so. depth: how far it goes back.
  // Set one a few hundredths in front of another for layers.
  function sliced(shape, { depth = 1, material = materials.steel, cut = section(material), round = 0, bevel } = {}) {
    if (Array.isArray(shape)) shape = new THREE.Shape(soften(shape.map(([x, y]) => new THREE.Vector2(x + 1e3, y)), round).map((p) => p.set(p.x - 1e3, p.y)));
    const group = new THREE.Group();
    const geometry = plateGeometry(shape, depth, { curveSegments: 32, ...(bevel === undefined ? {} : { bevel }) });
    geometry.translate(0, 0, -depth / 2 - 0.01);
    const body = mesh(geometry, material, group);
    body.userData.face = mesh(new THREE.ShapeGeometry(shape, 32), cut, group);
    group.userData.body = body;
    return group;
  }

  // Earth, or a wall, in layers, cut on its front. x: [left, right], z: [back, front]. layers, from the top down:
  // [{ depth, material, cut, wave }]; wave: how far the line under the layer goes up and down. top: the height it
  // starts at. holes: [{ x, radius }]: a shaft down through all of it, open at the front, for an opened() pipe or a
  // well. Returns a group; userData.layers holds each layer.
  function slab({ x: [x0, x1], z: [z0, z1], top = 0, layers, holes = [] }) {
    const group = new THREE.Group();
    group.position.z = z1;
    group.userData.layers = [];
    const spans = [];
    let from = x0;
    for (const hole of [...holes].sort((a, b) => a.x - b.x)) {
      spans.push([from, hole.x - hole.radius]);
      from = hole.x + hole.radius;
    }
    spans.push([from, x1]);
    let high = () => top;
    let level = top;
    layers.forEach(({ depth, material, cut = section(material), wave = 0 }, n) => {
      const layer = new THREE.Group();
      group.add(layer);
      group.userData.layers.push(layer);
      level -= depth;
      const base = level;
      const low = n === layers.length - 1 ? () => base : (x) => base + wave * (0.6 * Math.sin(1.7 * x + 2.1 * n) + 0.4 * Math.sin(3.9 * x + n));
      const upper = high;
      const outline = (a, b) => {
        const count = Math.max(2, Math.ceil((b - a) / 0.12));
        const xs = Array.from({ length: count + 1 }, (_, i) => a + ((b - a) * i) / count);
        return new THREE.Shape([...xs.map((x) => new THREE.Vector2(x, low(x))), ...xs.reverse().map((x) => new THREE.Vector2(x, upper(x)))]);
      };
      const bodies = spans.filter(([a, b]) => b - a > 1e-3).map(([a, b]) => {
        const piece = sliced(outline(a, b), { depth: z1 - z0, material, cut, bevel: 0 });
        layer.add(piece);
        return piece.userData.body;
      });
      for (const { x, radius } of holes) {
        const piece = sliced(outline(x - radius, x + radius), { depth: z1 - z0 - radius, material, cut: material, bevel: 0 });
        piece.position.z = -radius;
        layer.add(piece);
        bodies.push(piece.userData.body);
      }
      one(bodies);
      high = low;
    });
    return group;
  }

  // A bent pipe, cable, root, or vein cut in half along its length. points: its middle line, in the plane z = 0.
  // inner and outer: its radii; without inner it is solid. taper: its thickness at the end, as a share of the start's.
  // fill(share) fills it with liquid from the start, 0 to 1.
  function bent(points, { inner = 0, outer = 0.2, taper = 1, material = materials.steel, cut = section(material), inside = lining(material), liquid = "water", segments = 80 } = {}) {
    const curve = points.isCurve ? points : new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0)));
    const rows = Array.from({ length: segments + 1 }, (_, i) => {
      const along = curve.getTangentAt(i / segments);
      return { at: curve.getPointAt(i / segments), across: new THREE.Vector3(-along.y, along.x, 0).normalize(), k: 1 - ((1 - taper) * i) / segments };
    });
    const AROUND = 20;
    const surfaceOf = (width, point, normal) => {
      const [positions, normals, index] = [[], [], []];
      rows.forEach((row, i) => {
        for (let j = 0; j <= width; j++) {
          positions.push(...point(row, j).toArray());
          normals.push(...normal(row, j).toArray());
          if (i < segments && j < width) {
            const a = i * (width + 1) + j;
            index.push(a, a + width + 1, a + 1, a + 1, a + width + 1, a + width + 2);
          }
        }
      });
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
      geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
      // Each triangle goes round its own normal.
      const [p, q, r, n] = [0, 0, 0, 0].map(() => new THREE.Vector3());
      const position = geometry.getAttribute("position");
      for (let i = 0; i < index.length; i += 3) {
        p.fromBufferAttribute(position, index[i]);
        q.fromBufferAttribute(position, index[i + 1]).sub(p);
        r.fromBufferAttribute(position, index[i + 2]).sub(p);
        if (q.cross(r).dot(n.fromBufferAttribute(geometry.getAttribute("normal"), index[i])) < 0) [index[i + 1], index[i + 2]] = [index[i + 2], index[i + 1]];
      }
      geometry.setIndex(index);
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      return geometry;
    };
    const out = ({ across }, j) => across.clone().multiplyScalar(Math.cos((j / AROUND) * Math.PI)).setZ(-Math.sin((j / AROUND) * Math.PI));
    const half = (radius, way) => surfaceOf(AROUND, (row, j) => row.at.clone().addScaledVector(out(row, j), radius * row.k), (row, j) => out(row, j).multiplyScalar(way));
    const FRONT = new THREE.Vector3(0, 0, 1);
    const strip = (a, b, z = 0.004) => surfaceOf(1, (row, j) => row.at.clone().addScaledVector(row.across, (j ? b : a) * row.k).setZ(z), () => FRONT);
    const group = new THREE.Group();
    const body = mesh(half(outer, 1), material, group);
    group.userData.body = body;
    if (!inner) {
      body.userData.face = mesh(strip(-outer, outer), cut, group);
      return group;
    }
    one(body, mesh(half(inner, -1), inside, group));
    body.userData.face = one(mesh(strip(inner, outer), cut, group), mesh(strip(-outer, -inner), cut, group));
    const water = mesh(strip(-inner, inner, 0), flatLiquid(liquid), group);
    water.userData.liquid = true;
    group.fill = (share) => {
      const count = Math.round(Math.min(Math.max(share, 0), 1) * segments);
      water.visible = count > 0;
      water.geometry.setDrawRange(0, count * 6);
    };
    group.fill(0);
    return group;
  }

  // ---- Liquid in a thing cut open: its flat face at the cut, a line of light along its top, and its surface behind.
  const liquidOf = (name) => {
    if (!LIQUIDS[name]) throw new Error(`Toon has no liquid "${name}". Its liquids: ${Object.keys(LIQUIDS).join(", ")}.`);
    return LIQUIDS[name];
  };
  const flatLiquid = (name) => new THREE.MeshBasicMaterial({ color: liquidOf(name).color, transparent: liquidOf(name).opacity < 1, opacity: liquidOf(name).opacity, depthWrite: false });
  // inside: the vessel's inner wall as [[radius, y], ...] from the bottom up; or width and depth, for a square one.
  // fill(height, { wave, at }) sets the level over the first point; wave: how high its surface runs up and down, with
  // the time in at, for liquid that boils, shakes, or is poured in. No part of the scene's parts.
  function cutLiquid({ inside, width, depth, liquid = "water" }) {
    const spec = liquidOf(liquid);
    const wall = inside ?? [[width / 2, 0], [width / 2, 1e3]];
    const radiusAt = (y) => {
      const i = Math.max(1, wall.findIndex(([, wy]) => wy >= y));
      const [[r0, y0], [r1, y1]] = [wall[i - 1], wall[i]];
      return r0 + ((r1 - r0) * Math.min(Math.max(y - y0, 0), y1 - y0)) / (y1 - y0 || 1) - 0.012;
    };
    const bottom = wall[0][1];
    const [COLS, ROWS] = [64, 14];
    const grid = (rows) => new THREE.PlaneGeometry(1, 1, COLS, rows);
    const group = new THREE.Group();
    group.userData.liquid = true;
    const paint = (color, order) => ({ material: new THREE.MeshBasicMaterial({ color, transparent: true, opacity: spec.opacity, depthWrite: false, side: THREE.DoubleSide }), order });
    const sheets = [[grid(12), paint(spec.top, 1)], [grid(ROWS), paint(spec.color, 2)], [grid(1), paint(spec.top, 3)]].map(([geometry, { material, order }]) => {
      const sheet = mesh(geometry, material, group);
      sheet.userData.liquid = true;
      sheet.renderOrder = order;
      sheet.frustumCulled = false;
      return sheet;
    });
    const [surfaceSheet, face, light] = sheets;
    light.material.opacity = 1;
    // Sets each point of a sheet: across, -1 to 1, and up, 0 at the bottom row to 1 at the top one.
    const lay = (sheet, rows, point) => {
      const position = sheet.geometry.getAttribute("position");
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= COLS; i++) position.setXYZ(j * (COLS + 1) + i, ...point((2 * i) / COLS - 1, 1 - j / rows));
      position.needsUpdate = true;
    };
    group.fill = (height, { wave = 0, at = 0 } = {}) => {
      group.visible = height > 1e-3;
      if (!group.visible) return;
      const level = bottom + height;
      const r = radiusAt(level);
      const top = (x) => level + wave * (0.5 * Math.sin(5.3 * x + 9 * at) + 0.32 * Math.sin(9.7 * x - 13 * at) + 0.18 * Math.sin(17 * x + 21 * at)) * Math.min(1, 6 * (1 - Math.abs(x) * 0.98));
      const thick = Math.min(0.09, height / 3);
      lay(face, ROWS, (x, up) => {
        const y = bottom + height * up;
        return [x * radiusAt(y), y + (up * up) * (top(x) - level), 0.004];
      });
      lay(light, 1, (x, up) => [x * r, top(x) - thick * (1 - up), 0.006]);
      lay(surfaceSheet, 12, (x, up) => {
        const back = depth ?? r * Math.sqrt(Math.max(0, 1 - x * x));
        return [x * r, top(x) + (level - top(x)) * up - 0.004, -back * up];
      });
    };
    group.fill(0);
    return group;
  }

  // ---- Steam, smoke, dust, foam, bubbles: round puffs that go along a curve, grow, and shrink away at its end.
  // path: [[x, y, z], ...]. size: [at the start, at the largest]. spread: how far off the path they go. count: how many
  // are on the way at once. run(travel): how many times a puff has gone the whole way so far; give it from the time.
  // on: the share of them shown, 0 to 1. Not for the scene's parts.
  function puffs({ path, count = 9, size = [0.12, 0.45], spread = 0.15, material = materials.steam, seed = 1 }) {
    const curve = new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(p[0], p[1], p[2] ?? 0)));
    const random = seeded(seed);
    const group = new THREE.Group();
    const round = new THREE.IcosahedronGeometry(1, 5);
    const list = Array.from({ length: count }, (_, i) => {
      const puff = mesh(round, material, group);
      puff.userData.shadow = false;
      return { puff, start: (i + 0.5 * random()) / count, side: [random() - 0.5, random() - 0.5, random() - 0.5], big: 0.75 + 0.5 * random() };
    });
    one(list.map(({ puff }) => puff));
    group.run = (travel, on = 1) => {
      list.forEach(({ puff, start, side, big }, i) => {
        const age = (((travel + start) % 1) + 1) % 1;
        const grown = size[0] + (size[1] - size[0]) * (1 - (1 - Math.min(1, age / 0.7)) ** 2);
        const r = big * grown * Math.min(1, age / 0.08) * (age > 0.72 ? Math.cos(((age - 0.72) / 0.28) * (Math.PI / 2)) : 1);
        puff.visible = r > 0.004 && i < on * count;
        if (!puff.visible) return;
        curve.getPoint(age, puff.position);
        puff.position.x += 2 * spread * side[0] * Math.min(1, 2 * age);
        puff.position.y += 2 * spread * side[1] * Math.min(1, 2 * age);
        puff.position.z += 2 * spread * side[2] * Math.min(1, 2 * age);
        puff.scale.setScalar(r);
      });
    };
    group.run(0);
    return group;
  }

  // ---- Movement.
  // How far a move from `from` to `to`, in seconds, has come at t: quick, a little past the end, and back to rest.
  // over: how far past, as a share of the way, 0.1 by default.
  function settle(from, to, t, over = 0.1) {
    const p = Math.min(Math.max((t - from) / (to - from), 0), 1);
    if (p <= 0 || p >= 1) return p <= 0 ? 0 : 1;
    const c = 17 * over;
    return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2;
  }
  // Stretches a thing along its y by k, 1 for none, and thins it as much, so it keeps its volume: a landing, a jump.
  function squash(object, k) {
    object.scale.set(1 / Math.sqrt(k), k, 1 / Math.sqrt(k));
  }

  // Random numbers of its own, 0 to 1, the same every time it starts at n.
  function seeded(n) {
    let state = (n * 2654435761) >>> 0 || 1;
    return () => {
      state ^= state << 13;
      state ^= state >>> 17;
      state ^= state << 5;
      return (state >>> 0) / 4294967296;
    };
  }

  return { ground, section, lining, one, blob, tube, opened, sliced, slab, bent, cutLiquid, puffs, settle, squash, seeded };
}
