// The starter scene of Hologram, in three parts that share the video's length: a kettle at work, a person walking a dog
// past a tree, and a phone that opens into its layers, with a number and a chart. Everything is built here from scratch
// with the world's shapes and the style's tools. The words are written here for the starter only: a video's own words
// are keys of "labels" in scenes.json.
const WORDS = { charged: "charged", first: "10 min", second: "20 min", third: "30 min" };

export function createWorld(kit) {
  const { timing, scene, surface, shots, frame } = kit;
  timing.labels = { ...WORDS, ...timing.labels };
  const part = timing.duration / 3;
  const parts = [kettle(kit), walk(kit), phone(kit, 2 * part, part)];
  for (const { group } of parts) scene.add(group);
  surface({ y: 0, radius: 26 });
  const aim = shots([
    { at: 0, azimuth: 0.42, elevation: 0.2, distance: 31, target: [0.05, 4.3, 0] },
    { at: 0.01, move: part, azimuth: 0.12 },
    { at: part, cut: true, azimuth: 0.7, elevation: 0.13, distance: 35, target: [0.15, 4.2, -0.6] },
    { at: part + 0.01, move: part, azimuth: 0.56, distance: 33, target: [1.75, 4.2, -0.6] },
    { at: 2 * part, cut: true, azimuth: -0.3, elevation: 0.1, distance: 32, target: [0, 4.7, 0] },
    { at: 2 * part + 0.01, move: part * 0.7, azimuth: -0.68, distance: 34, target: [0, 4.7, -2.3] },
  ], { drift: 0.4 });
  return {
    update(t) {
      const now = Math.min(Math.floor(t / part), 2);
      parts.forEach(({ group, pose }, i) => {
        group.visible = i === now;
        if (i === now) pose(t - i * part, part);
      });
      aim(t);
    },
    anchors: {},
    callouts: [],
    claims: [],
    parts: {},
  };
}

// A steady random number for each whole one.
const chance = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

// An electric kettle, seen through: the element glows at its foot, the water boils, steam leaves the spout.
function kettle(kit) {
  const { THREE, materials, shell, turnedGeometry, rodGeometry, easeInOut, smooth } = kit;
  const { clay, cap, tube, appear, burn } = kit.style;
  const group = new THREE.Group();
  const add = (geometry, material, parent = group) => {
    const mesh = new THREE.Mesh(geometry, material);
    parent.add(mesh);
    return mesh;
  };
  const wall = (y) => 2.45 - 0.115 * (y - 0.8);
  const stand = add(turnedGeometry([[0, 0], [2.75, 0], [2.8, 0.12], [2.62, 0.42], [0, 0.42]], { segments: 96 }), materials.dim);
  const plug = add(turnedGeometry([[0, 0.43], [0.62, 0.43], [0.62, 0.7], [0, 0.7]]), materials.blue);
  // The body and its spout are one skin.
  const ROUND = 0.28;
  const body = {
    f(x, y, z) {
      const [dr, dy] = [Math.hypot(x, z) - wall(y) + ROUND, Math.abs(y - 3.62) - 3.07 + ROUND];
      return Math.min(Math.max(dr, dy), 0) + Math.hypot(Math.max(dr, 0), Math.max(dy, 0)) - ROUND;
    },
    low: [-2.5, 0.55, -2.5], high: [2.5, 6.7, 2.5],
  };
  const skin = shell(clay([body, { ...cap([-1.45, 4.9, 0], [-2.62, 6.28, 0], 0.8, 0.3), soft: 0.35 }], { soft: 0.3, cells: 110 }), group, { strength: 0.6 });
  const lid = new THREE.Group();
  lid.position.set(0.1, 6.6, 0);
  group.add(lid);
  add(turnedGeometry([[0, 0], [1.68, 0], [1.62, 0.2], [1.1, 0.42], [0, 0.5]], { segments: 72 }), materials.steel, lid);
  add(turnedGeometry([[0, 0.5], [0.26, 0.5], [0.3, 0.84], [0, 0.92]]), materials.blue, lid);
  const handle = add(tube([[1.75, 5.85, 0], [2.5, 6.2, 0], [3.2, 5.75, 0], [3.38, 4.6, 0], [3.15, 3.2, 0], [2.7, 2.45, 0], [2.1, 2.3, 0]], 0.27, 0.22, { segments: 90 }), materials.steel);
  const cord = add(tube([[2.4, 0.2, -0.6], [3.2, 0.12, -1.2], [3.6, 0.1, -2.6], [2.6, 0.1, -4.4], [3.2, 0.1, -6.5], [6.5, 0.1, -8.5]], 0.1, 0.1, { segments: 120 }), materials.dim);
  // The element: a coil of two turns, and its two ends going down through the floor.
  const turns = Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * Math.PI * 5;
    const r = 1.75 - 1.05 * (i / 48);
    return [r * Math.cos(a), 1.32, r * Math.sin(a)];
  });
  const coil = new THREE.Group();
  group.add(coil);
  add(tube([[1.75, 0.72, 0], ...turns, [-0.7, 0.72, 0]], 0.11, 0.11, { segments: 320, around: 16 }), materials.steel, coil);
  // The water stands in the body up to its level.
  const LEVEL = 4.75;
  const water = add(turnedGeometry([[0, 0.72], [wall(0.72) - 0.16, 0.72], [wall(LEVEL) - 0.16, LEVEL], [0, LEVEL]], { segments: 96 }), materials.liquid);
  water.userData.liquid = true;
  const ball = new THREE.SphereGeometry(1, 20, 14);
  const bubbles = Array.from({ length: 34 }, () => add(ball, materials.pale));
  // Steam: soft balls of mist that leave the spout, grow, and thin out.
  const steam = Array.from({ length: 18 }, () => add(ball, materials.mist.clone()));
  return {
    group,
    pose(t, length) {
      const pace = Math.min(length / 3, 1);
      const shown = easeInOut(0, 0.9 * pace, t);
      appear([stand, plug, cord, lid, handle, coil, water], t, 0, 1.0 * pace);
      skin.visible = shown > 0.02;
      kit.drawn(skin, { lines: shown, shade: shown, color: shown });
      burn(coil, smooth(0.5 * pace, 1.3 * pace, t));
      const heat = smooth(0.7 * pace, 1.5 * pace, t);
      bubbles.forEach((bubble, i) => {
        const life = 0.75 + 0.5 * chance(i);
        const age = t / life + chance(i + 60);
        const p = age % 1;
        const run = Math.floor(age) * 40 + i;
        const a = chance(run) * Math.PI * 2;
        const r = 0.35 + 1.4 * chance(run + 9);
        bubble.position.set(r * Math.cos(a) + 0.08 * Math.sin(p * 9 + i), 1.5 + (LEVEL - 1.62) * p ** 1.25, r * Math.sin(a));
        const size = (0.06 + 0.13 * chance(run + 5)) * (0.4 + 0.8 * p) * heat;
        bubble.visible = size > 0.02;
        bubble.scale.set(size, size * (p > 0.96 ? 0.6 : 1), size);
      });
      lid.position.y = 6.6 + 0.05 * heat * Math.max(0, Math.sin(t * 23)) * (0.6 + 0.4 * Math.sin(t * 7));
      steam.forEach((puff, i) => {
        const age = t / 1.8 + i / steam.length;
        const p = age % 1;
        const run = Math.floor(age) * 18 + i;
        puff.position.set(-2.66 - 0.1 * p + (0.2 + 0.4 * p) * (chance(run) - 0.5) + 0.2 * Math.sin(p * 5 + 1), 6.5 + 3.4 * p, 0.6 * p * (chance(run + 4) - 0.5));
        const size = 0.16 + (0.5 + 0.3 * chance(run + 8)) * p ** 0.8;
        puff.scale.set(size, size * 1.25, size);
        puff.material.opacity = heat * smooth(0, 0.1, p) * (1 - smooth(0.35, 1, p));
        puff.visible = puff.material.opacity > 0.01;
      });
    },
  };
}

// A person walking a dog past a tree.
function walk(kit) {
  const { THREE, materials, figure, easeInOut } = kit;
  const { clay, cap, egg, tube, joined, noise } = kit.style;
  const group = new THREE.Group();
  const add = (geometry, material, parent = group, position = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  };
  // The tree: its trunk and branches go on inside the crown.
  const tree = new THREE.Group();
  tree.position.set(0.0, 0, -5.0);
  tree.scale.setScalar(0.88);
  group.add(tree);
  const limbs = [
    tube([[0, 0.02, 0], [0.06, 1.8, 0], [-0.08, 3.6, 0.05], [0.1, 5.4, 0], [0.05, 7.6, 0]], 0.46, 0.08, { foot: true }),
    tube([[-0.04, 3.4, 0], [-0.8, 4.5, 0.3], [-1.7, 5.4, 0.5], [-2.1, 6.4, 0.5]], 0.21, 0.05),
    tube([[0.02, 4.0, 0], [0.9, 5.0, -0.2], [1.6, 5.7, -0.3], [2.1, 6.9, -0.2]], 0.2, 0.05),
    tube([[0.08, 5.0, 0], [-0.5, 6.1, -0.5], [-0.9, 7.4, -0.7]], 0.14, 0.04),
    tube([[0.08, 5.3, 0], [0.7, 6.4, 0.6], [0.9, 7.8, 0.8]], 0.13, 0.04),
  ];
  const wood = new THREE.Group();
  tree.add(wood);
  for (const limb of limbs) add(limb, materials.blue, wood);
  joined(wood);
  const crown = Array.from({ length: 30 }, (_, i) => {
    const [a, y] = [i * 2.4, 1 - (2 * i + 1) / 30];
    const r = Math.sqrt(1 - y * y);
    const size = 0.72 + 0.4 * chance(i);
    return egg([1.95 * r * Math.cos(a), 7.0 + 1.75 * y, 1.95 * r * Math.sin(a)], [size, size * 0.86, size]);
  });
  add(clay([egg([0, 7, 0], [1.9, 1.7, 1.9]), ...crown], { soft: 0.34, cells: 84, folds: (x, y, z) => 0.1 * (noise(x * 2.6, y * 2.6, z * 2.6) - 0.5) }), materials.leaf, tree);

  const person = figure({ height: 6, top: 0, legs: "clothBlue" });
  person.rotation.y = Math.PI / 2;
  group.add(person);

  // The dog, nose toward +x: its body is one skin, its legs swing at the shoulder and the hip.
  const dog = new THREE.Group();
  group.add(dog);
  const coat = materials.pale;
  add(clay([
    egg([0.52, 1.5, 0], [0.52, 0.47, 0.37]),
    egg([-0.45, 1.5, 0], [0.62, 0.4, 0.33]),
    { ...cap([0.78, 1.66, 0], [1.16, 2.24, 0], 0.32, 0.25), soft: 0.24 },
    { ...egg([1.28, 2.42, 0], [0.34, 0.3, 0.28]), soft: 0.14 },
    { ...cap([1.48, 2.34, 0], [1.84, 2.27, 0], 0.18, 0.135), soft: 0.1 },
    { ...egg([1.96, 2.35, 0], [0.07, 0.06, 0.08]), soft: 0.02 },
    // The ears hang at the sides of the head.
    ...[1, -1].map((s) => ({ ...cap([1.14, 2.6, s * 0.24], [1.02, 2.2, s * 0.35], 0.085, 0.12), soft: 0.05 })),
  ], { soft: 0.3, cells: 110 }), coat, dog);
  const tail = new THREE.Group();
  tail.position.set(-1.05, 1.62, 0);
  dog.add(tail);
  add(tube([[0.08, -0.04, 0], [-0.22, 0.12, 0], [-0.42, 0.44, 0], [-0.44, 0.78, 0]], 0.1, 0.045), coat, tail);
  const LEG = [0.68, 0.7];
  const thighs = { front: clay([cap([0, 0.08, 0], [-0.03, -LEG[0], 0], 0.19, 0.095)], { cells: 40 }), back: clay([egg([0.0, -0.05, 0], [0.26, 0.32, 0.16]), cap([0.03, -0.1, 0], [-0.03, -LEG[0], 0], 0.17, 0.09)], { soft: 0.14, cells: 40 }) };
  const shank = clay([cap([-0.03, 0, 0], [0, -LEG[1] + 0.07, 0], 0.105, 0.078), egg([0.06, -LEG[1] + 0.065, 0], [0.13, 0.075, 0.09])], { soft: 0.05, cells: 44 });
  const legs = [[0.62, 0.19, 0, "front"], [0.62, -0.19, 1, "front"], [-0.78, 0.18, 1, "back"], [-0.78, -0.18, 0, "back"]].map(([x, z, beat, kind]) => {
    const hip = new THREE.Group();
    hip.position.set(x, LEG[0] + LEG[1], z);
    dog.add(hip);
    add(thighs[kind], coat, hip);
    const knee = new THREE.Group();
    knee.position.y = -LEG[0];
    hip.add(knee);
    add(shank, coat, knee);
    return { hip, knee, beat };
  });
  joined(dog);
  const collar = add(new THREE.TorusGeometry(0.3, 0.045, 12, 40), materials.ember, group, [0, 0, 0]);
  collar.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0.38, 0.58, 0).normalize());
  collar.geometry.userData.kit = true;

  // The leash hangs from the hand to the collar: a chain of short links, set anew for each frame.
  const LINKS = 26;
  const leash = Array.from({ length: LINKS }, () => add(clay([cap([0, 0, 0], [0, 1, 0], 0.03)], { cells: 24 }), materials.ember));
  const [hand, neck, from, to, up] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(0, 1, 0)];
  const hang = (out, k) => {
    out.lerpVectors(hand, neck, k);
    out.y -= 0.9 * 4 * k * (1 - k);
    return out;
  };
  return {
    group,
    pose(t, length) {
      const gone = (t / Math.max(length, 0.1)) * 3 * 0.95;
      person.walk(gone);
      person.position.set(-2.7 + gone, 0, 0.2);
      const stride = 2.3;
      const phase = (gone / stride) * Math.PI * 2;
      const swing = 0.4 * Math.sin(phase);
      const lift = Math.cos(phase);
      for (const { hip, knee, beat } of legs) {
        const side = beat ? -1 : 1;
        hip.rotation.z = swing * side;
        const up = Math.max(0, lift * side);
        knee.rotation.z = -0.85 * up;
        hip.rotation.z += 0.4 * up;
      }
      dog.position.set(0.2 + gone, -(LEG[0] + LEG[1]) * (1 - Math.cos(swing)), 0.75);
      collar.position.set(dog.position.x + 0.97, dog.position.y + 1.97, dog.position.z);
      tail.rotation.x = 0.4 * Math.sin(t * 13);
      person.reach("right", new THREE.Vector3(person.position.x + 1.15, 3.35 + 0.05 * Math.sin(phase * 2), 0.95), 1);
      person.updateWorldMatrix(true, true);
      person.hands.right.getWorldPosition(hand);
      neck.set(dog.position.x + 0.78, dog.position.y + 2.12, dog.position.z);
      leash.forEach((link, i) => {
        hang(from, i / LINKS);
        hang(to, (i + 1) / LINKS).sub(from);
        const long = to.length();
        link.position.copy(from);
        link.quaternion.setFromUnitVectors(up, to.normalize());
        link.scale.set(1, long, 1);
      });
    },
  };
}

// A phone that opens into its layers: the screen in front with the number and the chart, then the frame, the battery,
// the board, and the back.
function phone(kit, start, length) {
  const { THREE, materials, screen, plateGeometry, blockGeometry, rodGeometry, turnedGeometry, easeInOut } = kit;
  const { apart } = kit.style;
  const group = new THREE.Group();
  const [W, H] = [4.5, 9.2];
  const card = (w, h, r) => {
    const [x, y] = [w / 2, h / 2];
    return new THREE.Shape().moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  };
  const layer = (z) => {
    const made = new THREE.Group();
    made.position.set(0, H / 2 + 0.05, z);
    group.add(made);
    return made;
  };
  const add = (geometry, material, parent, position = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    parent.add(mesh);
    return mesh;
  };
  const front = layer(0.24);
  add(plateGeometry(card(W, H, 0.62), 0.08, { bevel: 0.02 }), materials.dark, front, [0, 0, 0.03]);
  const until = start + length;
  const glass = screen([
    { type: "number", id: "charge", from: 0, to: 73, suffix: "%", size: "display", caption: "charged", place: { row: 1, rows: 4, col: 1, cols: 6 }, at: start, until, enter: "none", exit: "none", count: [start + length * 0.1, start + length * 0.36] },
    { type: "chart", id: "bars", kind: "bars", suffix: "%", accent: [2], place: { row: 5, rows: 7, col: 1, cols: 6 }, at: start, until, enter: "none", exit: "none", grow: [start + length * 0.12, start + length * 0.34],
      bars: [{ label: "first", value: 31 }, { label: "second", value: 54 }, { label: "third", value: 73 }] },
  ], { width: W - 0.24, height: H - 0.36, pixels: 720, grid: { columns: 8, rows: 13, gutter: 0 } });
  glass.position.z = 0.085;
  front.add(glass);
  // The frame with the battery in it: warm up to its charge.
  const middle = layer(0.1);
  const ring = card(W + 0.06, H + 0.06, 0.65);
  ring.holes.push(card(W - 0.3, H - 0.3, 0.46));
  add(plateGeometry(ring, 0.36, { bevel: 0.05 }), materials.steel, middle);
  add(blockGeometry(2.6, 6.6, 0.26, { bevel: 0.08 }), materials.clear, middle, [-0.55, -0.7, 0]);
  const charge = add(blockGeometry(2.36, 6.36, 0.14, { bevel: 0.05 }).translate(0, 3.18, 0), materials.ember, middle, [-0.55, -3.88, 0]);
  const board = layer(-0.12);
  add(blockGeometry(3.7, 2.6, 0.08), materials.teal, board, [0, 2.75, 0]);
  add(blockGeometry(0.8, 5.0, 0.08), materials.teal, board, [-1.45, -1.06, 0]);
  for (const [x, y, w, h] of [[-0.75, 2.75, 1.1, 1.1], [0.75, 3.2, 0.9, 0.6], [0.75, 2.2, 0.9, 0.7], [-1.45, 0.6, 0.45, 0.6], [-1.45, -0.6, 0.45, 0.8], [-1.45, -2.2, 0.45, 0.9]]) add(blockGeometry(w, h, 0.14, { bevel: 0.03 }), materials.pale, board, [x, y, 0.12]);
  const back = layer(-0.3);
  add(plateGeometry(card(W, H, 0.62), 0.1, { bevel: 0.03 }), materials.clear, back);
  for (const [x, y] of [[1.35, 3.6], [1.35, 2.3]]) add(rodGeometry(0.5, 0.3, { segments: 48 }), materials.steel, back, [x, y, -0.18]).rotation.x = Math.PI / 2;
  const layers = [front, middle, board, back];
  return {
    group,
    pose(t) {
      const open = easeInOut(length * 0.1, length * 0.65, t);
      apart(layers, { along: [0, 0, -1], gap: 2.0, open });
      charge.scale.y = 0.02 + 0.71 * easeInOut(length * 0.1, length * 0.36, t);
    },
  };
}
