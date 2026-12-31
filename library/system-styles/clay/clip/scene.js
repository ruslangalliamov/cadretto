// Why dough rises: a piece of an ordinary video, with its captions. A bowl of dough on the table; inside the dough the
// yeast eats the sugar and breathes out gas; the bowl cut open, with the gas caught in the dough; and the dough at twice
// its size. Then it sinks back to where it started, so the clip runs in a circle.
export const seconds = 14;
export const captions = [
  { at: 0, text: "Why does dough rise" },
  { at: 2.6, text: "Yeast eats the sugar" },
  { at: 5.6, text: "It breathes out gas" },
  { at: 8.4, text: "The dough traps it" },
  { at: 11, text: "And doubles in size" },
];
const [INSIDE, GAS, CUT, WHOLE] = [2.6, 5.6, 8.4, 11];
const LEVELS = 11; // how many doughs are modelled between the low one and the high one

const steady = (i, k = 1) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};
const clamp = (v) => Math.min(1, Math.max(0, v));

export function createWorld(kit) {
  const { THREE, scene, shots, surface, easeInOut, lerp } = kit;
  const { clay, ball, block, lathe, curve, limb, roll, hollow, half, step, squash, knead } = kit.style;

  // ---- The bowl, and the dough in it at a level from 0 to 1.
  const inner = (y) => 2.16 * Math.sqrt(clamp(1 - ((2.5 - y) / 2.3) ** 2 * 0.86)); // the bowl's inside, y from 0.3 to 2.5
  const bowlShape = () => {
    const ys = [0.3, 0.55, 0.9, 1.4, 1.95, 2.5];
    return lathe(curve([[0, 0], [1.0, 0], [1.0, 0], [1.08, 0.16], ...ys.slice(1).map((y) => [inner(y) + 0.24, y - 0.06]), [2.44, 2.56], [2.3, 2.66], ...ys.slice().reverse().map((y) => [inner(y), y]), [0, 0.28], [0, 0.28]]), 0.04);
  };
  const doughShape = (k) => {
    const edge = lerp(1.15, 2.42, Math.min(1, k * 1.25)); // where the dough meets the bowl
    const dome = lerp(0.42, 1.75, k);
    const over = 0.34 * clamp((k - 0.62) / 0.38); // it leans out over the rim
    const ys = [0.32, 0.6, 0.95, 1.4, 1.9, 2.4].filter((y) => y < edge - 0.12);
    return {
      top: edge + dome,
      shape: lathe(curve([[0, 0.3], [0, 0.3], ...ys.map((y) => [inner(y) - 0.02, y]), [inner(Math.min(2.5, edge)) - 0.02 + over * 0.5, edge], [inner(Math.min(2.5, edge)) * 0.96 + over, edge + dome * 0.3], [1.52 + over * 0.6, edge + dome * 0.74], [0.8, edge + dome * 0.96], [0, edge + dome], [0, edge + dome]]), 0.05),
    };
  };
  const levels = Array.from({ length: LEVELS }, (_, i) => i / (LEVELS - 1));

  const table = new THREE.Group();
  const bowl = clay("coral", bowlShape(), { cells: 110, dent: 0.02 });
  const doughs = levels.map((k) => clay("cream", doughShape(k).shape, { cells: 70, dent: 0.05 }));
  const cloth = clay("denim", block([0, 0, 0], [5.6, 0.24, 4.9], 0.09), { cells: 120, dent: 0.02 });
  cloth.position.set(0.1, 0.14, 0);
  cloth.rotation.y = 0.28;
  const pin = clay("brown", [limb([-1.15, 0, 0], [1.15, 0, 0], 0.34, 0.34), limb([-1.75, 0, 0], [1.75, 0, 0], 0.15, 0.15)], { cells: 90, dent: 0.03, soft: 0.05 });
  pin.position.set(-1.15, 0.57, 2.3);
  pin.rotation.y = 0.32;
  const cubes = [[1.3, 1.85, 0.3], [1.92, 1.5, 1.1], [1.62, 1.7, 0.7]].map(([x, z, turn], i) => {
    const one = clay("white", block([0, 0.24, 0], [0.48, 0.48, 0.48], 0.07), { cells: 30, dent: 0.02 });
    one.position.set(x, i === 2 ? 0.7 : 0.23, z);
    one.rotation.y = turn;
    return one;
  });
  const pot = new THREE.Group();
  pot.position.y = 0.24;
  pot.add(bowl, ...doughs);
  table.add(cloth, pin, pot, ...cubes);

  // ---- The same bowl cut open with a wire: the gas sits in the dough, and swells with it.
  const HOLES = [];
  for (let i = 0; i < 900 && HOLES.length < 24; i++) {
    const one = { x: steady(i) * 1.8 - 0.9, y: steady(i, 2), r: 0.62 + 0.6 * steady(i, 3) };
    if (HOLES.every(({ x, y, r }) => Math.hypot((x - one.x) * 2.1, (y - one.y) * 3.4) > (r + one.r) * 0.36 + 0.07)) HOLES.push(one);
  }
  const cutBowl = clay("coral", bowlShape(), { cells: 110, dent: 0.02, cut: half([0, 0, 1]) });
  const open = new THREE.Group();
  open.position.y = 0.24;
  open.add(cutBowl);
  const slices = levels.map((k) => {
    const { shape, top } = doughShape(k);
    const at = HOLES.map(({ x, y, r }) => {
      const height = 0.45 + y * (top - 0.65);
      const wide = height < 2.5 ? inner(Math.max(0.45, height)) : lerp(2.2, 0.9, clamp((height - 2.5) / (top - 2.2)));
      return { c: [x * wide * 0.98, height, 0], r: r * lerp(0.11, 0.36, k) };
    }).filter(({ c, r }) => c[1] + r < top - 0.12 && c[1] - r > 0.36);
    const slice = new THREE.Group();
    slice.add(clay("cream", [shape, ...at.map(({ c, r }) => hollow(ball(c, [r, r, r])))], { cells: 96, soft: 0.04, dent: 0.03, cut: half([0, 0, 1], [0, 0, -0.04]) }));
    for (const { c, r } of at) {
      const gas = clay("sky", ball([0, 0, 0], [1, 1, 1]), { cells: 24, dent: 0.01 });
      gas.scale.setScalar(r * 0.86);
      gas.position.set(c[0], c[1], -0.04 - r * 0.3);
      slice.add(gas);
    }
    open.add(slice);
    return slice;
  });

  // ---- Inside the dough: a hollow in it, the yeast on its floor, the sugar, and the gas.
  const deep = new THREE.Group();
  const FLOOR = 0.9;
  const rooms = [0, 0.33, 0.66, 1].map((k) => clay("cream", [
    block([0, 3, -1.6], [9.4, 12, 3.2], 0.1),
    hollow(ball([0, 2.75 + 0.25 * k, 0], [2.15 + 0.3 * k, 2.35 + 0.45 * k, 1.9])),
    hollow(ball([-3.1, 5.9, 0], [0.75, 0.62, 0.6])), hollow(ball([3.05, 6.3, 0], [0.55, 0.7, 0.6])), hollow(ball([3.2, 0.2, 0], [0.62, 0.5, 0.5])), hollow(ball([-3.1, -0.3, 0], [0.5, 0.62, 0.5])),
  ], { cells: 110, soft: 0.1, dent: 0.06 }));
  deep.add(...rooms);
  const yeast = [[-1.12, 1.5, 0.76, "orange", -1], [0.95, 1.42, 0.7, "coral", 1], [-0.05, 2.62, 0.62, "accent", 1]].map(([x, y, r, color, side], i) => {
    const one = new THREE.Group();
    const face = new THREE.Group();
    const mouth = clay("wine", ball([0, 0, 0], [0.24, 0.24, 0.1]), { cells: 30, dent: 0 });
    mouth.position.set(0, -0.2, 0.93);
    face.add(mouth, ...[-1, 1].map((s) => clay("ink", ball([s * 0.3, 0.22, 0.9], [0.1, 0.14, 0.08]), { cells: 24, dent: 0 })), ...[-1, 1].map((s) => clay("white", ball([s * 0.3 + 0.035, 0.28, 0.975], [0.035, 0.04, 0.03]), { cells: 16, dent: 0 })));
    // A bud on its side: that is how yeast grows.
    const body = clay(color, [ball([0, 0, 0], [1, 0.94, 0.95]), ball([side * 0.86, 0.62, -0.1], [0.36, 0.34, 0.34])], { cells: 64, dent: 0.05, soft: 0.14 });
    const all = new THREE.Group();
    all.add(body, face);
    all.scale.setScalar(r);
    one.add(all);
    one.position.set(x, y, -0.55 - (i === 2 ? 0.55 : 0));
    deep.add(one);
    return { one, all, mouth, x, y, r, z: one.position.z };
  });
  // Six cubes of sugar, two for each: they wait, go to the mouth, and are gone in three bites.
  const bites = [[0, 0.35, -1.75, 3.25], [1, 0.6, 1.7, 3.1], [2, 0.85, -1.1, 4.25], [0, 1.45, -0.55, 0.98], [1, 1.7, 0.2, 1.0], [2, 1.95, 1.05, 4.2]].map(([who, at, x, y], i) => {
    const cube = clay("white", block([0, 0, 0], [0.5, 0.5, 0.5], 0.07), { cells: 30, dent: 0.02 });
    cube.rotation.set(0.3 * steady(i), 0.5 * steady(i, 2), 0.6 * steady(i, 3) - 0.3);
    deep.add(cube);
    return { cube, who, at: INSIDE + at, from: [x, y, 0.12] };
  });
  const puffs = Array.from({ length: 12 }, (_, i) => {
    const gas = clay("sky", ball([0, 0, 0], [1, 1, 1]), { cells: 28, dent: 0.01 });
    const col = (i * 5) % 12;
    const x = -1.55 + (col / 11) * 3.1;
    const r = 0.26 + 0.17 * steady(i, 4);
    deep.add(gas);
    return { gas, who: i % 3, at: GAS + 0.1 + i * 0.17, to: [x, 4.75 - 0.42 * x * x * 0.62 - (i > 6 ? 0.55 : 0), -0.35 - 0.3 * (i % 2)], r };
  });

  scene.add(table, open, deep);
  surface({ y: 0, radius: 12 });
  const aim = shots([
    { at: 0, azimuth: 0.2, elevation: 0.44, distance: 22.5, target: [0, 1.62, 0], focus: [0, 1.8, 1.9] },
    { at: 0.9, move: 1.6, distance: 20, target: [0, 1.95, 0] },
    { at: INSIDE, cut: true, azimuth: 0, elevation: 0.03, distance: 20, target: [0, 2.75, 0], focus: [0, 2.2, 0.1], surface: 0 },
    { at: INSIDE + 0.1, move: 5.6, distance: 18 },
    { at: CUT, cut: true, azimuth: 0.1, elevation: 0.16, distance: 20.5, target: [0, 2.05, 0], focus: [0, 2, 0], surface: 1 },
    { at: CUT + 0.1, move: 2.4, azimuth: -0.08, distance: 19.5, target: [0, 2.25, 0] },
    { at: WHOLE, cut: true, azimuth: 0.2, elevation: 0.3, distance: 21.5, target: [0, 2.1, 0], focus: [0, 2.2, 1.9] },
    { at: 13, move: 0.9, elevation: 0.44, distance: 22.5, target: [0, 1.62, 0], focus: [0, 1.8, 1.9] },
  ], { drift: 0 });

  const only = (list, k) => {
    const now = Math.round(clamp(k) * (list.length - 1));
    list.forEach((one, i) => { one.visible = i === now; });
  };
  return {
    update(time) {
      aim(time);
      const t = step(time);
      const t15 = step(time, 15);
      const inside = time >= INSIDE && time < CUT;
      const cut = time >= CUT && time < WHOLE;
      deep.visible = inside;
      open.visible = cut;
      cloth.visible = pin.visible = !inside;
      table.visible = !inside;
      pot.visible = !cut;
      // The dough: a little up at first, to twice its size at the end, and back down.
      const rise = time < INSIDE ? 0.2 + 0.2 * easeInOut(0.6, 2.4, t) : 0.2 + 0.8 * easeInOut(WHOLE + 0.1, 12.7, t) - 0.8 * easeInOut(13.15, 13.6, t15);
      only(doughs, rise);
      squash(pot, knead(t15, 13.1, 13.6, 0.05) * (time > 13 ? 1 : 0));
      only(slices, 0.1 + 0.75 * easeInOut(CUT + 0.3, WHOLE - 0.3, t));

      if (inside) {
        only(rooms, easeInOut(GAS + 0.3, CUT - 0.2, t));
        const busy = yeast.map(() => 0);
        for (const { cube, who, at, from } of bites) {
          const { x, y, r, z } = yeast[who];
          const p = easeInOut(at - 0.35, at, t15);
          const eaten = clamp((t15 - at) / 0.36);
          if (t15 > at - 0.35 && t15 < at + 0.5) busy[who] = t15 < at ? 1 : 0.35 + 0.65 * Math.abs(Math.cos((t15 - at) * 14));
          cube.visible = eaten < 1;
          cube.position.set(lerp(from[0], x, p), lerp(from[1], y - 0.2 * r, p) + 0.25 * Math.sin(Math.PI * p), lerp(from[2], z + r * 1.05, p));
          cube.scale.setScalar(1 - 0.3 * Math.ceil(eaten * 3));
        }
        for (const { gas, who, at, to, r } of puffs) {
          const { x, y, z, r: size } = yeast[who];
          const born = clamp((t15 - at) / 0.3);
          const p = easeInOut(at + 0.2, at + 1.1, t15);
          if (t15 > at - 0.1 && t15 < at + 0.3) busy[who] = 0.8;
          gas.visible = born > 0;
          const wobble = 1 + 0.06 * Math.sin(t15 * 9 + who * 2);
          gas.scale.set(r * born * wobble, r * born / wobble, r * born);
          gas.position.set(lerp(x, to[0], p) + 0.12 * Math.sin(p * 9), lerp(y - 0.2 * size, to[1] + 0.35 * easeInOut(GAS + 0.6, CUT, t), p), lerp(z + size * 1.15, to[2], p));
        }
        yeast.forEach(({ all, mouth, one, y, r }, i) => {
          const open_ = busy[i];
          mouth.scale.set(0.85 + 0.35 * open_, 0.18 + 1.1 * open_, 1);
          const bob = Math.sin(t * 5 + i * 2);
          all.scale.set(r * (1 + 0.025 * bob), r * (1 - 0.03 * bob + 0.05 * open_), r);
          one.position.y = y + 0.03 * bob;
          one.rotation.z = 0.06 * Math.sin(t * 2.6 + i * 1.7);
        });
      }
    },
    anchors: {}, callouts: [], texts: [], claims: [],
    parts: { bowl: pot, open, yeast: yeast.map(({ one }) => one) },
    contacts: [["bowl", "open"]],
    sounds: [],
  };
}
