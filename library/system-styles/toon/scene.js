// The starter scene of Toon, three pictures one after another: a thing cut open and at work, people and a place, and a
// gadget with a number. It shows the manner: round shapes in flat tones and an ink line, pale clean cuts with bright
// parts inside, a calm ground, and moves with a little spring in them. A video's own scene replaces it.
export const labels = { heater: "Heater", charge: "left by evening", "charge.unit": "%", battery: "Battery", morning: "Morning", noon: "Noon", evening: "Evening" };

export function createWorld(kit) {
  const { THREE, scene, timing, shots, surface } = kit;
  const { ground } = kit.style;
  const { duration } = timing;
  // The words a new project doesn't have yet.
  timing.labels = { ...labels, ...timing.labels };
  const cuts = [0, duration / 3, (duration * 2) / 3];
  const anchors = { heater: new THREE.Vector3() };
  const pictures = [kettle(kit, anchors), walk(kit), phone(kit, cuts[2])];
  for (const { group } of pictures) scene.add(group);
  surface({ y: 0, at: [0, 0], radius: 26 });
  const grounds = ["sky", "cream", "lilac"];
  const aim = shots([
    { at: 0, azimuth: 0.28, elevation: 0.2, distance: 30.5, target: [-0.1, 4.0, 0] },
    { at: cuts[1], cut: true, azimuth: -0.42, elevation: 0.16, distance: 29, target: [0, 5.3, 0] },
    { at: cuts[2], cut: true, azimuth: -0.3, elevation: 0.08, distance: 32, target: [0, 6.0, 0] },
  ], { drift: 0 });
  return {
    update(t) {
      const now = t >= cuts[2] ? 2 : t >= cuts[1] ? 1 : 0;
      ground(grounds[now]);
      pictures.forEach(({ group, pose }, i) => {
        group.visible = i === now;
        if (i === now) pose(t - cuts[i]);
      });
      aim(t);
    },
    anchors,
    callouts: [{ anchor: "heater", label: "heater", at: 0.5, until: cuts[1] - 0.05, dx: -250, dy: -40, place: "left" }],
    texts: [{ kind: "number", text: "charge", value: 73, place: "top", from: cuts[2] + 0.15, to: duration }],
    claims: [],
    parts: { heater: pictures[0].heater, lid: pictures[0].lid, person: pictures[1].person, dog: pictures[1].dog, phone: pictures[2].body },
    contacts: [["person", "dog"]],
  };
}

// An electric kettle cut in half: water over a hot coil, the wires to it under the floor, steam out of the spout.
function kettle({ THREE, materials: m, plateGeometry, style }, anchors) {
  const { one, opened, bent, tube, blob, cutLiquid, puffs } = style;
  const group = new THREE.Group();
  const add = (geometry, material, parent = group) => { const made = new THREE.Mesh(geometry, material); parent.add(made); return made; };

  const stand = opened([[0, 0.012], [2.55, 0.012], [2.55, 0.52], [0, 0.52]], { material: m.slate, round: 0.16 });
  const body = opened([[0, 1.5], [1.98, 1.5], [1.98, 0.6], [2.24, 0.6], [2.24, 1.2], [1.76, 5.6], [1.5, 5.6], [1.96, 1.76], [0, 1.76]], { material: m.yellow, round: 0.07, mouths: [{ side: -1, from: 4.355, to: 4.945 }] });
  const spout = bent([[-1.63, 4.65], [-1.9, 4.685], [-2.22, 4.86], [-2.52, 5.24], [-2.75, 5.8]], { inner: 0.3, outer: 0.5, taper: 0.8, material: m.yellow });
  group.add(stand, body, spout);
  one(body.userData.body, spout.userData.body);
  const lid = opened([[0, 0], [1.44, 0], [1.44, 0.1], [1.8, 0.1], [1.8, 0.3], [1.1, 0.62], [0, 0.72]], { material: m.yellow, round: 0.09 });
  add(blob([{ at: [0, 0.95, 0], r: [0.4, 0.3, 0.4] }]), m.navy, lid);
  group.add(lid);
  add(tube([[1.98, 5.0, -0.35, 0.26], [2.75, 5.25, -0.35, 0.3], [3.3, 4.6, -0.35, 0.32], [3.15, 3.2, -0.35, 0.3], [2.24, 2.5, -0.35, 0.24]]), m.navy);
  add(tube([[2.4, 0.26, -0.5], [3.4, 0.2, -0.7], [4.4, 0.16, -1.8], [6.2, 0.16, -2.6]], { r: 0.13 }), m.slate);

  // Under the floor: the plug, a wire to each end of the coil, and the switch that turns it off.
  add(plateGeometry(rounded(THREE, 0.9, 0.62, 0.12), 0.5), m.brass).position.set(0, 0.8, -0.1);
  for (const [side, material] of [[-1, m.red], [1, m.blue]]) add(tube([[side * 0.3, 0.86, 0.02], [side * 0.85, 0.86, 0.02], [side * 1.33, 1.04, 0.02], [side * 1.4, 1.55, 0.02]], { r: 0.075 }), material);

  // The coil: a wire wound along x, half of it in front of the cut.
  const turns = 5;
  const wound = Array.from({ length: turns * 10 + 1 }, (_, i) => {
    const a = (i / 10) * 2 * Math.PI;
    return [-1.02 + (2.04 * i) / (turns * 10), 2.42 - 0.36 * Math.cos(a), 0.5 + 0.36 * Math.sin(a)];
  });
  const hot = m.accent.clone();
  const heater = add(tube([[-1.4, 1.6, 0.04], [-1.38, 1.8, 0.08], [-1.24, 2.0, 0.3], ...wound, [1.24, 2.0, 0.3], [1.38, 1.8, 0.08], [1.4, 1.6, 0.04]], { r: 0.115, steps: 3, around: 18 }), hot);
  anchors.heater.set(-1.0, 2.5, 0.8);

  const water = cutLiquid({ inside: [[1.96, 1.76], [1.5, 5.6]] });
  group.add(water);
  const bubbles = [-1.2, -0.7, -0.15, 0.4, 0.95].map((x, i) => puffs({ path: [[x, 2.5, 0.1], [x + 0.22 * (i % 2 ? 1 : -1), 3.2, 0.1], [x - 0.12 * (i % 2 ? 1 : -1), 3.75, 0.1], [x, 4.3, 0.1]], count: 3 + (i % 3), size: [0.04, [0.13, 0.19, 0.1, 0.16, 0.12][i]], spread: 0.16, seed: 7 * i + 2 }));
  const steam = puffs({ path: [[-2.72, 5.7, -0.1], [-2.95, 6.6, -0.1], [-2.5, 7.4, -0.2], [-2.8, 8.4, -0.3]], count: 9, size: [0.2, 0.72], spread: 0.25, seed: 5 });
  group.add(...bubbles, steam);
  const [cold, glowing] = [new THREE.Color("#e8492d"), new THREE.Color("#ff8a2b")];
  return {
    group, heater, lid,
    pose(t) {
      water.fill(2.62, { wave: 0.085, at: t * 1.3 });
      bubbles.forEach((column, i) => column.run(t * [0.8, 0.95, 1.2, 0.88, 1.1][i] + 0.37 * i));
      steam.run(t * 0.42);
      hot.color.copy(cold).lerp(glowing, 0.5 - 0.5 * Math.cos(t * 4));
      const jump = Math.max(0, Math.sin(t * 17)) * (0.6 + 0.4 * Math.sin(t * 5));
      lid.position.y = 5.62 + 0.075 * jump;
      lid.rotation.z = 0.02 * jump * Math.sin(t * 9);
    },
  };
}

function rounded(THREE, width, height, r) {
  const [w, h] = [width / 2, height / 2];
  const shape = new THREE.Shape();
  shape.moveTo(-w + r, -h).lineTo(w - r, -h).absarc(w - r, -h + r, r, -Math.PI / 2, 0).lineTo(w, h - r).absarc(w - r, h - r, r, 0, Math.PI / 2);
  shape.lineTo(-w + r, h).absarc(-w + r, h - r, r, Math.PI / 2, Math.PI).lineTo(-w, -h + r).absarc(-w + r, -h + r, r, Math.PI, 1.5 * Math.PI);
  return shape;
}

// A person walks a dog past a tree, on a strip of ground cut open. They walk to the left, into the light, and the
// picture goes with them.
function walk({ THREE, materials: m, figure, style }) {
  const { slab, blob, tube, one } = style;
  const group = new THREE.Group();
  const add = (geometry, material, parent = group) => { const made = new THREE.Mesh(geometry, material); parent.add(made); return made; };
  const TOP = 2.6;
  const land = new THREE.Group();
  group.add(land);
  land.add(slab({ x: [-18, 12], z: [-3.4, 1.5], top: TOP, layers: [{ depth: 0.42, material: m.grass, wave: 0.07 }, { depth: 1.05, material: m.soil, wave: 0.16 }, { depth: 1.118, material: m.clay }] }));
  // Stones and roots on the cut.
  [[-9.6, 0.7, 0.2], [-7.8, 1.6, 0.24], [-6.1, 0.6, 0.2], [-4.4, 1.55, 0.2], [-2.5, 0.7, 0.26], [-0.3, 1.75, 0.16], [1.2, 0.6, 0.22], [3.3, 1.5, 0.24], [4.9, 0.75, 0.2], [6.6, 1.65, 0.17]].forEach(([x, y, r], i) => {
    add(blob([{ at: [x, y, 1.5], r: [r * 1.35, r, 0.1], turn: [0, 0, 25 * (i % 3) - 20] }], { detail: 24 }), i % 2 ? m.rock : m.sand, land);
  });

  const tree = new THREE.Group();
  tree.position.set(-4.3, TOP, -2.1);
  land.add(tree);
  add(blob([{ along: [[0, -0.1, 0, 0.62], [0, 0.5, 0, 0.38], [0.05, 2.2, 0, 0.32], [0, 4, 0, 0.26]] }, { from: [0, 2.3, 0], to: [-1.0, 3.7, 0.1], r: [0.2, 0.13] }, { from: [0, 2.7, 0], to: [1.0, 3.9, 0.1], r: [0.18, 0.12] }], { blend: 0.25 }), m.brown, tree);
  const crown = add(blob([[-1.15, 0, 0, 1.0], [1.15, 0.05, 0, 1.05], [0, -0.1, 0.45, 1.0], [-0.7, 1.05, 0, 1.05], [0.75, 1.15, 0, 1.0], [0, 1.9, 0, 0.95]].map(([x, y, z, r]) => ({ at: [x, y, z], r })), { blend: 0.3, detail: 64 }), m.leaf, tree);
  crown.position.y = 4.2;
  const cloud = add(blob([[-1.1, 0, 0, 0.55], [0, 0.3, 0, 0.85], [1.05, 0.05, 0, 0.6], [0.4, -0.1, 0, 0.6], [-0.5, -0.1, 0, 0.6]].map(([x, y, z, r]) => ({ at: [x, y, z], r })), { blend: 0.15 }), m.steam);

  const person = figure({ height: 4.3, skin: 0, top: 2, hair: 1, cut: "bun", shoes: m.white });
  person.rotation.y = Math.PI / 2;
  const walkers = new THREE.Group();
  group.add(walkers);
  walkers.rotation.y = Math.PI;
  walkers.add(person);

  // The dog, built from soft shapes: a body, four legs, a tail, ears.
  const dog = new THREE.Group();
  walkers.add(dog);
  const trunk = new THREE.Group();
  dog.add(trunk);
  const coat = m.wood;
  const body = add(blob([
    { along: [[-0.72, 1.02, 0, 0.36], [0, 0.98, 0, 0.35], [0.62, 1.08, 0, 0.42]] },
    { from: [0.72, 1.2, 0], to: [1.02, 1.72, 0], r: [0.32, 0.27], blend: 0.25 },
    { at: [1.14, 1.95, 0], r: [0.42, 0.4, 0.4], blend: 0.15 }, { from: [1.35, 1.84, 0], to: [1.72, 1.78, 0], r: [0.23, 0.18], blend: 0.14 },
  ], { detail: 64 }), coat, trunk);
  add(blob([{ at: [1.9, 1.88, 0], r: [0.1, 0.09, 0.12] }], { detail: 16 }), m.ink, trunk);
  for (const side of [1, -1]) {
    add(blob([{ from: [1.0, 2.22, 0.27 * side], to: [0.86, 1.78, 0.44 * side], r: [0.13, 0.19] }], { detail: 24 }), m.brown, trunk);
    add(blob([{ at: [1.4, 2.06, 0.29 * side], r: [0.06, 0.085, 0.05] }], { detail: 14 }), m.print, trunk);
  }
  const collar = add(new THREE.TorusGeometry(0.31, 0.075, 14, 40), m.accent, trunk);
  collar.position.set(0.9, 1.5, 0);
  collar.rotation.set(Math.PI / 2, 0.52, 0);
  const tail = new THREE.Group();
  tail.position.set(-1.0, 1.14, 0);
  trunk.add(tail);
  one(body, add(tube([[0.1, -0.05, 0, 0.15], [-0.25, 0.25, 0, 0.13], [-0.4, 0.75, 0, 0.08]]), coat, tail));
  const legs = [[0.6, 0.24, 0], [0.6, -0.24, 0.5], [-0.68, 0.22, 0.5], [-0.68, -0.22, 0]].map(([x, z, phase]) => {
    const hip = new THREE.Group();
    hip.position.set(x, 0.95, z);
    trunk.add(hip);
    const upper = add(tube([[0, 0, 0, 0.21], [0, -0.42, 0, 0.14]]), coat, hip);
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);
    const lower = add(blob([{ from: [0, 0, 0], to: [0, -0.38, 0], r: [0.14, 0.12] }, { from: [0, -0.42, 0], to: [0.12, -0.43, 0], r: 0.13, blend: 0.08 }], { detail: 28 }), coat, knee);
    if (z > 0) one(body, upper, lower);
    else one(upper, lower);
    return { hip, knee, phase };
  });

  const leash = add(tube([[0, 0, 0], [0.5, -0.3, 0], [1, 0, 0]], { r: 0.05 }), m.accent);
  const [hand, ring, way] = [0, 0, 0].map(() => new THREE.Vector3());
  const X = new THREE.Vector3(1, 0, 0);
  const SPEED = 1.95;
  const CYCLE = 1.5;
  return {
    group, person, dog,
    pose(t) {
      const gone = SPEED * t;
      land.position.x = gone;
      crown.rotation.z = 0.035 * Math.sin(2.6 * t);
      cloud.position.set(1.5 + 0.2 * t, 9.7, -3);
      person.position.set(-1.3, TOP, -0.1);
      // The face is turned to the viewer, and the free arm swings.
      person.walk(gone, { over: { from: "stand", head: [0, 38, 0], rightArm: [20 * Math.sin(3.4 * t), 8, 0, 24] } });
      person.face("calm");
      dog.position.set(1.35, TOP, -0.25);
      trunk.position.y = 0.045 * Math.abs(Math.sin((2 * Math.PI * gone) / CYCLE));
      trunk.rotation.z = 0.02 * Math.sin((4 * Math.PI * gone) / CYCLE);
      tail.rotation.x = 0.55 * Math.sin(15 * t);
      for (const { hip, knee, phase } of legs) {
        const a = 2 * Math.PI * (gone / CYCLE + phase);
        hip.rotation.z = 0.46 * Math.cos(a) + 0.08;
        knee.rotation.z = -0.16 - 0.75 * Math.max(0, -Math.sin(a));
      }
      group.updateMatrixWorld(true);
      person.reach("left", hand.set(0.45, TOP + 1.95, 0.62), 1);
      group.updateMatrixWorld(true);
      person.hands.left.getWorldPosition(hand);
      collar.getWorldPosition(ring).add(way.set(0.12, 0.3, 0));
      way.copy(ring).sub(hand);
      leash.position.copy(hand);
      leash.scale.x = way.length();
      leash.quaternion.setFromUnitVectors(X, way.normalize());
    },
  };
}

// A phone with a chart on its live screen. The number beside it is the stage's.
function phone({ THREE, materials: m, plateGeometry, screen, style }, start) {
  const { settle } = style;
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const add = (geometry, material, z) => { const made = new THREE.Mesh(geometry, material); made.position.z = z; body.add(made); return made; };
  add(plateGeometry(rounded(THREE, 4.3, 7.7, 0.72), 0.5, { bevel: 0.12, curveSegments: 40 }), m.violet, 0);
  add(plateGeometry(rounded(THREE, 3.86, 7.26, 0.52), 0.04, { bevel: 0.01, curveSegments: 40 }), m.display, 0.25);
  add(plateGeometry(rounded(THREE, 1.1, 0.24, 0.12), 0.04, { bevel: 0.01, curveSegments: 24 }), m.ink, 0.28).position.y = 3.25;
  add(plateGeometry(rounded(THREE, 0.16, 1.0, 0.07), 0.2), m.navy, 0).position.set(2.2, 1.4, 0);
  const glass = screen([
    { type: "text", label: "battery", size: "title", align: "center", valign: "middle", place: { row: 0, rows: 2, col: 0, cols: 6 }, at: 0, enter: "none", until: start + 60 },
    { type: "chart", kind: "bars", suffix: "%", place: { row: 1, rows: 5, col: 0, cols: 6 }, at: 0, enter: "none", until: start + 60, grow: [start + 0.35, start + 0.95], stagger: 0.2, accent: [2],
      bars: [{ label: "morning", value: 100 }, { label: "noon", value: 88 }, { label: "evening", value: 73 }] },
  ], { width: 3.4, height: 5.9, pixels: 600 });
  glass.position.set(0, 0.22, 0.285);
  body.add(glass);
  return {
    group, body,
    pose(t) {
      body.position.y = 4.1 + 1.6 * (1 - settle(0, 0.5, t, 0.05));
      body.rotation.set(-0.03, 0.16 * Math.sin(1.5 * t + 0.6) - 0.08, 0.03 * Math.sin(1.9 * t));
    },
  };
}
