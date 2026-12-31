// The starter scene of Clay, in three parts: a thing cut open at work, a kettle that boils; a place with someone in it, a
// walk with a dog past a tree; and a gadget with a number, a phone, its charge, and a chart. It shows the style's tools at
// work. All of it is modelled here, for this scene: a video models its own things.
// The words of the last part, for a project whose scenes.json has none yet. A video keeps its words in scenes.json.
export const labels = { charge: "charged by noon", "charge.unit": "%", mon: "Mon", tue: "Tue", wed: "Wed" };

export function createWorld(kit) {
  const { scene, timing, shots, surface } = kit;
  const { duration } = timing;
  timing.labels = { ...labels, ...timing.labels };
  const part = duration / 3;
  const sets = [kettle(kit), walk(kit, part), phone(kit, part * 2)];
  for (const set of sets) scene.add(set.group);
  surface({ y: 0, radius: 9 });
  const aim = shots([
    { at: 0, azimuth: 0.2, elevation: 0.2, distance: 23, target: [0.1, 3.0, 0], focus: [0, 2, 0] },
    { at: part, cut: true, azimuth: 0.05, elevation: 0.13, distance: 22, target: [0, 3.38, 0], focus: [0, 2.1, 1] },
    { at: part * 2, cut: true, azimuth: -0.24, elevation: 0.12, distance: 22, target: [0, 3.35, 0], focus: [0, 2.4, 0.6] },
  ], { drift: 0.5 });
  return {
    update(t) {
      const now = Math.min(2, Math.floor(t / part + 1e-6));
      sets.forEach((set, i) => {
        set.group.visible = i === now;
      });
      aim(t);
      sets[now].update(t - part * now);
    },
    anchors: {},
    callouts: [],
    texts: [{ kind: "number", text: "charge", value: 73, place: "top", from: part * 2, to: duration + 1 }],
    claims: [],
    parts: Object.assign({}, ...sets.map((set) => set.parts)),
    contacts: sets.flatMap((set) => set.contacts ?? []),
    sounds: [],
  };
}

const steady = (i, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

// A kettle on its stand, its front half cut away with a wire: the heater under the floor, the water over it, steam.
function kettle({ THREE, materials, style }) {
  const { clay, ball, roll, ring, lathe, curve, hollow, half, puff, step, squash, knead } = style;
  const group = new THREE.Group();
  const cut = half([0, 0, 1]);

  const stand = clay("ink", lathe([[0, 0.06], [1.8, 0.06], [1.66, 0.3], [0, 0.34]], 0.06), { cells: 64 });
  const cord = clay("rubber", roll([[-1.5, 0.12, -0.5], [-2.3, 0.12, -1.1], [-2.5, 0.12, -2.2], [-3.6, 0.12, -3]], 0.1), { cells: 80, dent: 0.01 });
  const pot = new THREE.Group();
  pot.position.y = 0.42;
  // The hollow over the floor, up to a height: its wall runs a hand's breadth inside the kettle's own.
  const wall = curve([[1.3, 0.78], [1.46, 0.95], [1.5, 1.4], [1.36, 2.3], [1.04, 3.05], [0.76, 3.5]], false);
  const cavity = (top, by = 0) => [[0, 0.78 + by], ...wall.filter(([, y]) => y < top).map(([x, y], i) => [x - by, i ? y : y + by]), [wall.find(([, y]) => y >= top - 0.02)[0] - by, top], [0, top]];
  const spout = [[1.2, 2.1, 0, 0.5], [1.75, 2.75, 0, 0.36], [2.25, 3.35, 0, 0.27]];
  const body = clay("red", [
    lathe(curve([[0, 0.06], [0, 0.06], [1.42, 0.06], [1.42, 0.06], [1.68, 0.5], [1.74, 1.3], [1.6, 2.3], [1.28, 3.1], [1.0, 3.44], [1.0, 3.44], [0, 3.44], [0, 3.44]]), 0.06),
    roll(spout),
    hollow(lathe(cavity(3.5))),
    hollow(roll(spout.map(([x, y, z, r], i) => [x + (i - 1) * 0.14, y + (i - 1) * 0.16, z, r - 0.14]))),
    hollow(lathe([[0, 0.2], [1.36, 0.2], [1.42, 0.5], [1.36, 0.62], [0, 0.62]])),
  ], { cells: 118, soft: 0.16, cut, dent: 0.02 });
  const handle = clay("ink", roll([[-1.0, 3.1, -0.1, 0.2], [-1.9, 3.35, -0.1, 0.22], [-2.35, 2.6, -0.1, 0.22], [-2.2, 1.5, -0.1, 0.22], [-1.5, 0.95, -0.1, 0.2]]), { cells: 70 });
  const lid = clay("cream", [lathe([[0, 3.5], [1.0, 3.5], [0.86, 3.7], [0, 3.78]], 0.05), ball([0, 4.0, 0], [0.26, 0.24, 0.26])], { cells: 60, cut });
  const heat = materials.hot.clone();
  const coil = clay(heat, [0.3, 0.68, 1.06].map((r) => ring(0.4, r, 0.12)), { cells: 90, soft: 0.02, dent: 0.01, cut: half([0, 0, 1], [0, 0, 0.02]) });
  const level = 2.5;
  const water = clay("liquid", lathe(cavity(level, 0.02)), { cells: 72, dent: 0, cut: half([0, 0, 1], [0, 0, -0.05]) });
  pot.add(body, handle, lid, coil, water);

  // Bubbles start on the hot floor and rise along the cut; at the top they dome up and are gone.
  const bead = clay("white", ball([0, 0, 0], [1, 1, 1]), { cells: 26, dent: 0.02 }).geometry;
  const bubbles = Array.from({ length: 24 }, () => new THREE.Mesh(bead, materials.ice));
  const domes = Array.from({ length: 8 }, () => new THREE.Mesh(bead, materials.ice));
  const puffs = Array.from({ length: 9 }, (_, i) => clay("white", puff(i % 3, { balls: 6 }), { cells: 44, dent: 0.04, soft: 0.9 }));
  pot.add(...bubbles, ...domes);
  group.add(stand, cord, pot, ...puffs);
  const cold = new THREE.Color("#7a4a38");
  const hot = materials.hot.color.clone();
  return {
    group,
    update(time) {
      const t = step(time);
      const on = Math.min(1, 0.45 + t * 0.6);
      heat.color.lerpColors(cold, hot, on);
      heat.emissiveIntensity = on * (0.5 + 0.08 * Math.sin(t * 9));
      squash(lid, 0);
      lid.position.y = 0.05 * Math.max(0, Math.sin(t * 19)) * Math.min(1, t);
      lid.rotation.z = 0.02 * Math.sin(t * 23) * Math.min(1, t);
      squash(pot, knead(t, -1, 0.1, 0.05));
      bubbles.forEach((bubble, i) => {
        const p = (t * (0.5 + 0.35 * steady(i)) + steady(i, 2)) % 1;
        const r = (0.05 + 0.12 * steady(i, 3)) * (0.5 + 0.7 * p);
        const x = (steady(i, 4) * 2 - 1) * 1.22;
        bubble.position.set(x + 0.06 * Math.sin(p * 14 + i), 0.86 + p * (level - 0.95), -0.05);
        bubble.scale.set(r, r * (1 + 0.2 * Math.sin(t * 30 + i)), r * 0.7);
      });
      domes.forEach((dome, i) => {
        const p = (t * 1.6 + steady(i, 6)) % 1;
        const r = 0.1 + 0.16 * Math.sin(Math.PI * p);
        dome.position.set((steady(i, 7) * 2 - 1) * 1.0, level - 0.02, -0.1 - 0.7 * steady(i, 8));
        dome.scale.set(r, r * 0.7, r);
      });
      puffs.forEach((one, i) => {
        const p = (t * 0.45 + i / puffs.length) % 1;
        const r = 0.05 + 0.4 * Math.sin(Math.PI * Math.min(1, p * 0.94 + 0.06)) ** 0.8 * (0.75 + 0.4 * steady(i, 9));
        one.scale.set(r, r * 0.92, r);
        one.position.set(2.42 - 0.5 * p + 0.28 * Math.sin(p * 7 + i), 4.0 + 3.2 * p, 0.2 * Math.sin(i * 2.4));
        one.rotation.set(0, i + Math.floor(t * 5) * 0.15, 0.1 * i);
      });
    },
    parts: { stand, pot: [body, handle], lid, coil },
    contacts: [["pot", "coil"], ["pot", "lid"], ["stand", "pot"]],
  };
}

// Someone walks a dog along a path past a tree.
function walk({ THREE, materials, style, figure, easeInOut }, length) {
  const { clay, ball, limb, roll, block, slab, lathe, put, half, puff, comb, step, wedge } = style;
  const group = new THREE.Group();
  group.position.y = 0.53;

  // The place: a sheet of grass, a path pressed into it, a tree, a bush, a cloud. It goes by along the path; the walkers
  // stay in the frame, and their feet stand on it. aside: how far the path turns toward the camera, in radians.
  const aside = 0.44;
  const place = new THREE.Group();
  place.rotation.y = -aside;
  const grass = clay("leaf", put(block([0, 0, 0], [22, 0.44, 9], 0.2), [3, -0.28, -0.1]), { cells: 90, dent: 0.05 });
  const path = clay("sand", put(block([0, 0, 0], [21, 0.3, 2.7], 0.12), [3, -0.14, 1.3]), { cells: 120, dent: 0.03 });
  const trunk = clay("brown", [roll([[0, -0.2, 0, 0.62], [0.05, 1.4, 0, 0.42], [-0.1, 3.4, 0, 0.36]]), roll([[0, 2.4, 0, 0.26], [0.7, 3.5, 0.2, 0.2]]), ...[0.4, 2.4, 4.2].map((a) => limb([0, 0.25, 0], [1.0 * Math.cos(a), -0.05, 1.0 * Math.sin(a)], 0.36, 0.16))], { cells: 84, folds: comb({ pitch: 0.24, deep: 0.035 }), cut: (x, y) => -0.3 - y });
  const crown = clay("moss", [...puff(1, { r: 1.9, balls: 13, at: [0, 4.9, 0] }), ...puff(2, { r: 1.25, balls: 9, at: [1.3, 4.3, 0.3] }), ...puff(3, { r: 1.2, balls: 9, at: [-1.4, 4.2, 0.2] })], { cells: 96, dent: 0.14, soft: 0.2 });
  const tree = new THREE.Group();
  tree.add(trunk, crown);
  tree.position.set(0.7, 0, -2.4);
  const bush = clay("teal", puff(5, { r: 0.8, flat: 0.8, at: [0, 0.4, 0] }), { cells: 56, dent: 0.1 });
  bush.position.set(-3.1, 0, -1.9);
  const cloud = clay("white", [...puff(4, { r: 0.75, flat: 0.75, balls: 7 }), ...puff(6, { r: 0.55, flat: 0.75, balls: 7, at: [0.95, -0.12, 0] })], { cells: 60, dent: 0.08, soft: 0.2 });
  cloud.position.set(-2.0, 6.6, -2.6);
  const tuft = clay("moss", [-1, 0, 1].map((s) => roll([[s * 0.08, -0.05, 0, 0.07], [s * 0.2, 0.3, 0, 0.03]])), { cells: 30, dent: 0 }).geometry;
  const tufts = Array.from({ length: 16 }, (_, i) => {
    const one = new THREE.Mesh(tuft, materials.moss);
    const front = i % 2;
    one.position.set(-5 + i * 0.85, -0.05, front ? 3.0 + 0.7 * steady(i) : -0.7 - 0.8 * steady(i));
    one.rotation.y = steady(i, 2) * 3;
    return one;
  });
  place.add(grass, path, tree, bush, cloud, ...tufts);

  const person = figure({ kind: "person", height: 3.9, skin: 1, top: 0, hair: 0, wear: 0, cut: "short" });
  const heading = Math.PI / 2 - aside;
  person.rotation.y = heading;

  // The dog: built along +z, standing on the ground, each leg on its own joint.
  const dog = new THREE.Group();
  const trunkOf = clay("sand", [limb([0, 0.86, -0.5], [0, 0.92, 0.42], 0.3, 0.36), limb([0, 1.0, 0.5], [0, 1.36, 0.78], 0.25, 0.2)], { cells: 60, dent: 0.02 });
  const patch = clay("brown", ball([0.05, 1.02, -0.2], [0.33, 0.24, 0.36]), { cells: 36, dent: 0.02 });
  const collar = clay("blue", put(ring_(style, 0.23, 0.065), [0, 1.2, 0.66], [40, 0, 0]), { cells: 36, dent: 0 });
  const head = new THREE.Group();
  head.position.set(0, 1.45, 0.86);
  head.add(
    clay("sand", [ball([0, 0.05, 0], [0.33, 0.31, 0.33]), limb([0, -0.05, 0.2], [0, -0.09, 0.5], 0.2, 0.15)], { cells: 48, dent: 0.015 }),
    clay("ink", ball([0, 0.02, 0.63], [0.09, 0.075, 0.07]), { cells: 18, dent: 0 }),
    ...[1, -1].flatMap((s) => [
      clay("brown", put(ball([0, -0.2, 0], [0.09, 0.27, 0.16]), [s * 0.31, 0.2, -0.02], [0, 0, s * 16]), { cells: 28, dent: 0.01 }),
      clay("ink", ball([s * 0.14, 0.14, 0.27], [0.05, 0.062, 0.05]), { cells: 16, dent: 0 }),
    ]),
  );
  const tail = new THREE.Group();
  tail.position.set(0, 1.0, -0.74);
  tail.add(clay("sand", roll([[0, 0, 0, 0.1], [0, 0.26, -0.16, 0.09], [0, 0.55, -0.12, 0.06]]), { cells: 30, dent: 0 }));
  const shank = clay("sand", [limb([0, 0, 0], [0, -0.6, 0], 0.15, 0.1), ball([0, -0.66, 0.05], [0.13, 0.09, 0.17])], { cells: 34, dent: 0.01 }).geometry;
  const legs = [[0.19, 0.42], [-0.19, 0.42], [0.19, -0.48], [-0.19, -0.48]].map(([x, z]) => {
    const leg = new THREE.Mesh(shank, materials.sand);
    leg.position.set(x, 0.75, z);
    return leg;
  });
  dog.add(trunkOf, patch, collar, head, tail, ...legs);

  // The lead: short rolls laid along a hanging line between the hand and the collar.
  const link = clay("blue", limb([0, -0.5, 0], [0, 0.5, 0], 0.045), { cells: 40, dent: 0 }).geometry;
  const lead = Array.from({ length: 9 }, () => new THREE.Mesh(link, materials.blue));
  group.add(place, person, dog, ...lead);

  const [from, to, a, b, way] = Array.from({ length: 5 }, () => new THREE.Vector3());
  const up = new THREE.Vector3(0, 1, 0);
  const hang = (k, out) => out.lerpVectors(from, to, k).setY(from.y + (to.y - from.y) * k - 1.5 * k * (1 - k));
  return {
    group,
    update(time) {
      const t = step(time, 15);
      const gone = 1.55 * t;
      place.position.set(1.2 - gone * Math.sin(heading), 0, 0.2 - gone * Math.cos(heading));
      person.position.set(-1.0, 0, 0.6);
      person.walk(gone, { k: 1, over: { from: "stand", head: [4, -26, 0], rightArm: [30, 10, 0, 50] } });
      person.face("glad");
      const beat = t * 9;
      dog.position.set(1.15, 0.04 * Math.abs(Math.sin(beat)), 1.6);
      dog.rotation.y = heading + 0.06 * Math.sin(beat / 2);
      legs.forEach((leg, i) => {
        leg.rotation.x = 0.5 * Math.sin(beat + (i === 0 || i === 3 ? 0 : Math.PI));
      });
      tail.rotation.z = 0.6 * Math.sin(t * 17);
      head.rotation.set(0.08 * Math.sin(beat), 0.35 * easeInOut(0.9, 1.4, t) - 0.35 * easeInOut(2.2, 2.6, t), 0.1 * Math.sin(beat / 2));
      group.updateMatrixWorld(true);
      group.worldToLocal(from.copy(person.spot("rightHand")));
      group.worldToLocal(to.set(0, 1.36, 0.52).applyMatrix4(dog.matrixWorld));
      lead.forEach((one, i) => {
        hang(i / lead.length, a);
        hang((i + 1) / lead.length, b);
        way.subVectors(b, a);
        one.position.addVectors(a, b).multiplyScalar(0.5);
        one.quaternion.setFromUnitVectors(up, way.clone().normalize());
        one.scale.set(1, way.length(), 1);
      });
    },
    parts: { person, dog, lead },
    contacts: [["person", "lead"], ["dog", "lead"]],
  };
}
const ring_ = (style, radius, tube) => style.ring(0, radius, tube);

// A phone set down against a lump of clay, a chart on its screen.
function phone({ THREE, style, screen }, start) {
  const { clay, block, ball, lathe, hollow, step, squash, knead } = style;
  const group = new THREE.Group();
  const device = new THREE.Group();
  const body = clay("denim", [block([0, 2.35, 0], [2.7, 4.7, 0.42], 0.2), hollow(block([0, 2.42, 0.24], [2.36, 4.0, 0.2], 0.06))], { cells: 110, soft: 0.05, dent: 0.03 });
  const button = clay("ink", ball([1.38, 3.3, 0], [0.09, 0.34, 0.11]), { cells: 30, dent: 0 });
  const eye = clay("ink", ball([0, 4.53, 0.2], [0.09, 0.09, 0.05]), { cells: 16, dent: 0 });
  const face = screen([
    { type: "chart", id: "days", kind: "bars", suffix: "%", place: { row: 0, rows: 6, col: 1, cols: 10 }, at: start, until: start * 1.5, enter: "none", grow: [start + 0.25, start + 1.1], bars: [{ label: "mon", value: 38, at: start + 0.1 }, { label: "tue", value: 55, at: start + 0.25 }, { label: "wed", value: 73, at: start + 0.4 }], max: 100, accent: [2] },
  ], { width: 2.28, height: 3.92, pixels: 520, grid: { columns: 12, rows: 6, gutter: 0 } });
  face.position.set(0, 2.42, 0.17);
  device.add(body, button, eye, face);
  device.rotation.x = -0.16;
  const rest = new THREE.Group();
  rest.add(device);
  rest.position.set(0, 0.02, 0.5);
  const prop = clay("coral", [ball([0, 0.55, 0], [1.25, 0.75, 0.6])], { cells: 56, dent: 0.12, cut: (x, y) => -y });
  prop.position.set(0.1, 0, -0.75);
  const crumbs = [[-1.95, 1.1, 0.3, "accent"], [2.0, 0.9, 0.24, "mint"], [1.55, 1.6, 0.15, "accent"]].map(([x, z, r, name]) => {
    const crumb = clay(name, ball([0, r * 0.8, 0], [r, r * 0.85, r]), { cells: 30, dent: 0.05 });
    crumb.position.set(x, 0, z);
    return crumb;
  });
  group.add(rest, prop, ...crumbs);
  return {
    group,
    update(time) {
      const t = step(time, 15);
      // It is set down: a short drop, then the clay gives.
      const fall = Math.max(0, 1 - t / 0.2);
      rest.position.y = 0.02 + 0.5 * fall * fall;
      squash(rest, knead(t, -0.3, 0.2, 0.09));
      rest.rotation.y = 0.03 * Math.sin(Math.floor(t * 3) * 1.3);
      crumbs.forEach((crumb, i) => squash(crumb, 0.1 * Math.max(0, Math.sin((t - 0.2 - i * 0.05) * 12)) * Math.max(0, 1 - (t - 0.2) / 0.6) * (t > 0.2 ? 1 : 0)));
    },
    parts: { phone: rest, prop, crumbs },
    contacts: [["phone", "prop"]],
  };
}
