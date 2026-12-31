// The starter scene of Voxel, in three parts: a thing cut open at work, a kettle that boils; a place with someone in it,
// a walk with a dog past a tree; and a gadget with a number, a phone, its charge, and a chart. It shows the style's
// tools at work. All of it is drawn here, for this scene: a video draws its own things.
// The words of the last part, for a project whose scenes.json has none yet. A video keeps its words in scenes.json.
export const labels = { charge: "charged by noon", "charge.unit": "%", days: "Charge at noon", mon: "Mon", tue: "Tue", wed: "Wed" };

export function createWorld(kit) {
  const { THREE, scene, timing, shots, surface } = kit;
  timing.labels = { ...labels, ...timing.labels };
  const part = timing.duration / 3;
  const last = part * 2;
  const stages = [kettle(kit), walk(kit, part), phone(kit, last)];
  const groups = stages.map(({ things }) => {
    const group = new THREE.Group();
    group.add(...things);
    scene.add(group);
    return group;
  });
  surface({ y: 0, radius: 17 });
  const aim = shots([
    { at: 0, azimuth: 0.42, elevation: 0.3, distance: 24.5, target: [0, 2.35, 0] },
    { at: part, cut: true, azimuth: 0.3, elevation: 0.2, distance: 27, target: [-1.7, 3, 0] },
    { at: part + 0.05, move: part - 0.1, target: [1.9, 3, 0] },
    { at: last, cut: true, azimuth: -0.25, elevation: 0.2, distance: 25, target: [0, 3.9, 0] },
  ]);
  return {
    update(t) {
      const now = Math.min(2, Math.floor(t / part + 1e-6));
      groups.forEach((group, i) => (group.visible = i === now));
      aim(t);
      groups[now].updateMatrixWorld(true);
      stages[now].pose(t - now * part);
    },
    anchors: {},
    callouts: [],
    texts: [{ kind: "number", text: "charge", value: 73, place: "top", from: last + 0.15, to: timing.duration }],
    claims: [],
    parts: stages[1].parts,
    contacts: [["walker", "leash"], ["dog", "leash"]],
  };
}

// A kettle on its stand, its front half cut away: the coil glows, the water over it boils, and steam goes up.
function kettle(kit) {
  const { drawing, curve, hash, mix } = kit.style;
  const body = [[12.6, 3], [13, 6], [12.4, 15], [10.6, 25], [9.4, 29]];
  const inner = [[11, 4], [11, 6], [10.4, 15], [8.6, 25], [7.6, 28]];
  const pot = drawing();
  pot.tube("ink", curve([[0, 0.6, -10], [8, 0.6, -15], [18, 0.6, -13], [26, 0.6, -20]]), 0.8);
  pot.turned("ink", [0, 0, 0], [[11, 0], [11, 1], [12, 1], [12, 2]]);
  pot.turned("steel", [0, 0, 0], [[10, 2], [10, 3]]);
  pot.turned("teal", [0, 0, 0], body);
  pot.turned("chalk", [0, 0, 0], [[9, 29], [9, 30], [6, 31], [6, 32]]).turned("ink", [0, 0, 0], [[2, 32], [2, 34]]);
  pot.carve.turned([0, 0, 0], inner);
  // The front half goes; what is cut shows a light edge.
  pot.carve.where((x, y, z) => z > 0 && y >= 3);
  pot.paint.where("teal.0", (x, y, z, name) => z === 0 && name === "teal");
  // The spout and the handle stay whole.
  pot.plate("teal", [[-11.6, 18], [-19, 27], [-19.5, 29], [-15.5, 29], [-9.6, 26]], -2, 2);
  pot.carve.plate([[-11, 22], [-17.5, 29.5], [-15.5, 29.5], [-9, 26]], -1, 1);
  pot.tube("ink", curve([[9, 26.5, 0], [16, 27, 0], [19, 22, 0], [18, 12, 0], [12.5, 8, 0]]), 1.9);
  pot.box("lamp", [18, 24, 2], [18, 25, 2]);
  const shell = pot.thing();

  // What is inside: water up to its level, and the coil in it.
  const pool = drawing();
  pool.turned("water", [0, 0, 0], [[11, 4], [11, 6], [10.4, 15], [9.6, 20], [9.4, 22]]).carve.where((x, y, z) => z > 0);
  // The coil stays whole, so its front half stands out of the cut.
  const coil = (x, y, z) => y === 6 && [4, 8.4].some((r) => Math.abs(Math.hypot(x, z) - r) < 0.9);
  pool.fill("hot", [-10, 6, -10], [10, 6, 10], coil);
  const inside = pool.thing({ ground: false });
  const bubbles = Array.from({ length: 26 }, (_, i) => ({ x: Math.round((hash(i, 1) - 0.5) * 17), z: -Math.floor(hash(i, 2) * 2.4), off: hash(i, 3), quick: 11 + 7 * hash(i, 4), big: hash(i, 5) > 0.55 }));
  const steam = drawing();
  steam.fill("steam", [-30, 29, -5], [-8, 56, 5]);
  const cloud = steam.thing({ ground: false });
  return {
    things: [shell, inside, cloud],
    pose(t) {
      const step = Math.floor(t * 12);
      const s = step / 12;
      const now = bubbles.map(({ x, z, off, quick, big }) => [x, 8 + Math.floor((s * quick + off * 14) % 14), z, big]);
      inside.change(step, (x, y, z, name) => {
        if (coil(x, y, z)) return hash(x, z, Math.floor(s * 4)) < 0.85 ? "hot" : "lamp";
        const top = 20 + Math.round(0.8 * Math.sin(x * 0.5 + z * 0.4 + s * 9) + 0.6 * Math.sin(x * 0.9 - z * 0.7 - s * 12));
        if (y > top) return null;
        for (const [bx, by, bz, big] of now) if (z === bz && y >= by && y <= by + (big ? 1 : 0) && x >= bx && x <= bx + (big ? 1 : 0)) return "chalk";
        return y === top ? "water.0" : name;
      });
      cloud.change(step, (x, y, z, name) => {
        for (let i = 0; i < 5; i++) {
          const p = (s * 0.42 + i / 5) % 1;
          const [cx, cy, r] = [-17.5 - 3 * p + 2.4 * Math.sin(p * 6 + i * 2), 30 + 22 * p, 1.5 + 2.7 * p];
          if (Math.hypot(x - cx, y - cy, z - Math.sin(i * 4)) < r && hash(x, y, z + i) > p * p * 0.9) return name;
        }
        return null;
      });
    },
  };
}

// Somebody walks a dog along a path, past a tree.
function walk(kit, part) {
  const { THREE, figure } = kit;
  const { CUBE, drawing, mix, hash, curve } = kit.style;
  const land = drawing();
  const edge = (x, z) => 1.5 * Math.sin(x * 0.21) + 1.2 * Math.sin(z * 0.4);
  land.fill(mix("leaf", "leaf.0", 0.28), [-46, 0, -26], [46, 1, 20], (x, y, z) => (x / 44) ** 4 + ((z + 3) / 19) ** 4 < 1 + 0.03 * edge(x, z));
  land.paint.fill(mix("sand", "sand.0", 0.4), [-46, 1, 0], [46, 1, 12], (x, y, z) => Math.abs(z - 5.5 - Math.round(0.8 * Math.sin(x * 0.12))) < 5.5);
  land.paint.fill(mix("sand.2", "sand", 0.5), [-46, 0, -26], [46, 0, 20], () => true);
  for (const [x, z, color] of [[-30, -8, "tomato"], [-24, -13, "sun"], [-6, -9, "rose"], [2, -14, "tomato"], [26, -7, "sun"], [32, -13, "rose"], [-14, 15, "sun"], [18, 14, "tomato"]]) land.box("leaf.2", [x, 2, z], [x, 3, z]).box(color, [x, 4, z], [x, 4, z]);
  const tree = [9, -12];
  land.tube("cocoa", [[tree[0], 1, tree[1], 3.4], [tree[0], 8, tree[1], 2.4], [tree[0] + 1, 26, tree[1], 2]]);
  land.tube("cocoa", [[tree[0], 18, tree[1], 1.6], [tree[0] - 8, 27, tree[1] + 1, 1]]);
  land.carve.where((x, y) => y < 0);
  const crown = drawing();
  const leaves = (x, y, z) => (hash(x, y, z) < 0.12 ? "leaf.0" : y < 28 + 4 * hash(x, z) ? "leaf.2" : hash(x, y, z + 9) < 0.3 ? "leaf.0" : "leaf");
  for (const [x, y, z, r] of [[1, 36, 0, 10], [-9, 32, 1, 7.5], [10, 32, -1, 7.5], [2, 43, 0, 7], [-1, 30, 5, 6.5]]) crown.ball(leaves, [x, y, z], [r, r * 0.88, r]);
  crown.carve.where((x, y, z) => hash(x, y + 31, z) > 0.93);
  land.add(crown, [tree[0], 0, tree[1]]);
  const place = land.thing();
  const sky = drawing();
  sky.ball("chalk", [0, 0, 0], [8, 3.4, 4]).ball("chalk", [-7, -1, 0], [5, 2.6, 3]).ball("chalk", [8, -1, 0], [6, 2.6, 3]).carve.where((x, y) => y < -2);
  const cloud = sky.thing({ ground: false });

  const walker = figure({ height: 4, skin: 0, top: 0, hair: 0, wear: 1 });
  walker.rotation.y = Math.PI / 2;
  walker.face("smile");

  // The dog: four drawings of its legs, one after another as it goes.
  const legs = [[2, 0], [0, 0], [-2, 0], [0, 2]]; // how far ahead a paw stands, and how high
  const dogs = legs.map((_, k) => {
    const dog = drawing();
    const coat = (x, y, z) => (hash(x, y, z) < 0.1 ? "honey.0" : "honey");
    dog.box(coat, [-8, 6, -2], [5, 11, 2], { round: 1 });
    dog.box("chalk", [-3, 6, -1], [5, 6, 1]).box("chalk", [6, 7, -1], [6, 9, 1]);
    dog.box(coat, [4, 11, -2], [7, 14, 2]);
    dog.box(coat, [4, 13, -3], [10, 18, 3], { round: 1 }).box("chalk", [11, 13, -1], [13, 14, 1]).box("ink", [13, 15, 0], [13, 15, 0]).box(coat, [11, 15, -1], [12, 15, 1]);
    dog.box("ink", [10, 16, -2], [10, 16, -2]).box("ink", [10, 16, 2], [10, 16, 2]);
    dog.box("cocoa", [5, 14, -4], [7, 18, -4]).box("cocoa", [5, 14, 4], [7, 18, 4]);
    dog.paint.box("tomato", [4, 11, -3], [8, 12, 3]);
    dog.tube(coat, [[-8, 10, 0], [-11, 13, 0], [-11, 16 + (k % 2), k % 2 ? 1 : -1]], 1.1);
    const leg = (x, z, phase) => {
      const [ahead, up] = legs[(k + phase) % 4];
      dog.box(coat, [x, 3, z], [x + 2, 6, z + 1]).box("chalk", [x + ahead, up, z], [x + ahead + 2, 2 + up, z + 1]);
      if (ahead) dog.box(coat, [x + Math.sign(ahead), 3, z], [x + 2 + Math.sign(ahead), 3, z + 1]);
    };
    leg(3, 1, 0);
    leg(-8, -2, 0);
    leg(3, -2, 2);
    leg(-8, 1, 2);
    return dog.thing({ ground: false });
  });
  const dog = new THREE.Group();
  dog.add(...dogs);

  const line = drawing();
  line.fill("tomato", [-6, 8, 0], [34, 32, 18]);
  const leash = line.thing({ ground: false });
  const path = [0, 2 * CUBE, 5 * CUBE];
  const hand = new THREE.Vector3();
  const collar = new THREE.Vector3();
  return {
    things: [place, cloud, walker, dog, leash],
    parts: { walker, dog, leash },
    pose(t) {
      const gone = 1.35 * t;
      const x = -3.9 + gone;
      walker.position.set(x, path[1], path[2]);
      // The hand with the leash is held in front, and the other swings with the step.
      walker.walk(gone, { over: { from: "stand", rightArm: [30, 4, 0, 84], leftArm: [24 * Math.cos(gone * 3.3), 8, 0, 24] } });
      cloud.position.set(-3 + 0.12 * t, 7, -4);
      dog.position.set(x + 3.1, path[1], path[2] + 0.35);
      const step = Math.floor(gone / (2 * CUBE)) % 4;
      dogs.forEach((one, i) => (one.visible = i === step));
      // The leash: the cells on a hanging line from the hand to the collar.
      walker.updateMatrixWorld(true);
      walker.hands.right.getWorldPosition(hand);
      collar.set(dog.position.x + 4 * CUBE, path[1] + 13 * CUBE, dog.position.z);
      const foot = [Math.round(x / CUBE) * CUBE, 0, 0];
      leash.position.set(...foot);
      const at = (k) => [0, 1, 2].map((i) => {
        const [a, b] = [hand.getComponent(i), collar.getComponent(i)];
        return (a + (b - a) * k - (i === 1 ? 0.8 * k * (1 - k) : 0) - foot[i]) / CUBE;
      });
      const on = new Set();
      for (let i = 0; i <= 60; i++) {
        const [a, b, c] = at(i / 60);
        on.add(`${Math.round(a)},${Math.floor(b)},${Math.round(c)}`);
      }
      leash.change([...on].join(" "), (a, b, c, name) => (on.has(`${a},${b},${c}`) ? name : null));
    },
  };
}

// A phone with a chart on its screen, and a battery that fills beside it, one row of cubes after another.
function phone(kit, start) {
  const { screen, timing } = kit;
  const { CUBE, drawing, mix } = kit.style;
  const device = drawing();
  device.box("ink", [-13, 0, -2], [13, 41, 2], { round: 2 });
  device.paint.box("accent", [-13, 0, -2], [13, 41, -2]).paint.box("steel", [-5, 0, 2], [5, 0, 2]);
  device.box("steel", [14, 28, 0], [14, 33, 0]);
  const body = device.thing();
  const { duration } = timing;
  const glass = screen([
    { type: "text", id: "days", label: "days", size: "body", place: { row: 0, rows: 2, col: 1, cols: 12 }, valign: "middle", at: start, until: duration, enter: "none" },
    { type: "chart", id: "chart", kind: "bars", suffix: "%", place: { row: 2, rows: 9, col: 1, cols: 12 }, at: start, until: duration, enter: "none", grow: [start + 0.2, start + 1],
      bars: [{ label: "mon", value: 38 }, { label: "tue", value: 55 }, { label: "wed", value: 73 }], max: 100, accent: [2] },
  ], { width: 25 * CUBE, height: 37 * CUBE, pixels: 620, grid: { columns: 14, rows: 12, gutter: 0 } });
  glass.position.set(0, 21.5 * CUBE, 2.5 * CUBE + 0.008);
  body.add(glass);
  body.position.set(0.95, 0, -0.4);
  body.rotation.y = -0.12;

  const ROWS = 15;
  const FULL = 11; // 11 rows of 15 are 73 of 100
  const cell = drawing();
  cell.box("ink", [-5, 0, -5], [5, 1, 5]).box("ink", [-5, ROWS + 2, -5], [5, ROWS + 2, 5]).box("steel", [-2, ROWS + 3, -2], [2, ROWS + 4, 2]);
  for (const [x, z] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) cell.box("ink", [x, 2, z], [x, ROWS + 1, z]);
  cell.fill(mix("leaf", "leaf.0", 0.3), [-4, 2, -4], [4, FULL + 1, 4]);
  const battery = cell.thing();
  battery.position.set(-2.05, 0, 0.9);
  battery.rotation.y = 0.2;
  return {
    things: [body, battery],
    pose(t) {
      const filled = FULL * kit.easeInOut(0.1, 1.1, t);
      const step = Math.floor(filled * 6);
      battery.change(step, (x, y, z, name) => {
        if (!name.startsWith("leaf")) return name;
        // The top row comes in cube by cube.
        return y - 2 + kit.style.hash(x, y, z) < step / 6 ? name : null;
      });
    },
  };
}
