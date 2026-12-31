// The people of Hologram: a smooth body in real proportions, as a model of a person made of light. A head has the soft
// planes of a brow, a nose, a chin, and ears, so it shows where it looks, and no other face. Clothes are a second skin
// in a light of their own: a collar, sleeves, trousers, low shoes. The world gives the skeleton and the poses; these are
// the shapes hung on it. See "Parts" in worlds/solid/figure.js. Every shape is made once, for a person TALL units tall,
// and scaled to the figure's height.
import { cap, egg, sculpt } from "./sculpt.js";

const TALL = 1.72;
export const PROPORTIONS = { head: 0.136, limb: 0.034, legs: 0.55, arms: 0.44 };

// What a person can wear. A scene picks one by its number: 0 long sleeves, 1 short ones, 2 wide knee shorts.
export const WEAR = [{ sleeves: "long" }, { sleeves: "short" }, { sleeves: "long", shorts: true }];

const soft = (shape, k) => ({ ...shape, soft: k });
const made = new Map();

export function people(THREE) {
  // A shape made at the size of a person TALL units tall, scaled to the one asked for.
  const sized = (make) => (m) => {
    const k = m.height / TALL;
    const at = Object.fromEntries(Object.entries(m).map(([key, value]) => [key, key === "side" ? value : typeof value === "number" ? value / k : Array.isArray(value) ? value.map((v) => v / k) : value]));
    const key = `${make.name} ${m.side} ${m.cut} ${JSON.stringify(m.wear)} ${[at.head, at.chest, at.limb, at.thigh, at.arm].map((v) => v.toFixed(4))}`;
    if (!made.has(key)) made.set(key, make(at));
    return made.get(key).map(({ geometry, ...rest }) => {
      const copy = geometry.clone().scale(k, k, k);
      copy.userData.kit = true;
      return { geometry: copy, ...rest };
    });
  };
  // Shapes of one light run into one another with no line at a joint: they are one thing to the eye.
  const as = (geometry, material) => ({ geometry, material, as: material });
  const short = (m) => m.wear?.sleeves === "short";

  function trunk(m) {
    const [wide, high] = m.shoulder;
    const neck = 0.97 * m.chest;
    const shapes = [
      egg([0, 0.07, -0.004], [0.132, 0.12, 0.098]),
      egg([0, 0.2, -0.006], [0.124, 0.12, 0.09]),
      egg([0, 0.36, -0.01], [0.152, 0.17, 0.104]),
      cap([-wide * 0.8, high + 0.008, -0.02], [wide * 0.8, high + 0.008, -0.02], 0.054),
      cap([0, high, -0.01], [0, neck - 0.03, -0.004], 0.085, 0.062),
      ...[1, -1].map((s) => soft(cap([s * 0.03, high + 0.07, -0.026], [s * (wide - 0.03), high + 0.022, -0.022], 0.042, 0.034), 0.05)),
    ];
    return [as(sculpt(THREE, shapes, { soft: 0.07, cells: 84, cut: (x, y, z) => y - neck + 0.03 - 0.5 * Math.max(-z, 0) }), "top")];
  }
  function hips(m) {
    const shapes = [
      egg([0, 0.01, -0.004], [0.142, 0.105, 0.108]),
      cap([-m.hip, -0.035, 0], [m.hip, -0.035, 0], 0.09),
      ...[1, -1].map((s) => soft(egg([s * 0.058, -0.03, -0.052], [0.068, 0.078, 0.052]), 0.05)),
    ];
    return [as(sculpt(THREE, shapes, { soft: 0.06, cells: 64, cut: (x, y) => y - 0.05 }), "legs")];
  }
  function thigh(m) {
    const L = m.thigh;
    if (m.wear?.shorts) return [as(sculpt(THREE, [cap([0, -0.02, 0], [0, -L * 1.02, 0.004], 0.094, 0.1)], { soft: 0.05, cells: 64 }), "legs")];
    return [as(sculpt(THREE, [
      cap([0, -0.02, 0], [0, -L, 0.004], 0.09, 0.06),
      soft(egg([0, -0.38 * L, 0.018], [0.072, 0.18, 0.06]), 0.06),
      soft(egg([0, -0.5 * L, -0.022], [0.062, 0.16, 0.05]), 0.06),
    ], { soft: 0.05, cells: 72 }), "legs")];
  }
  // Trousers fall straight to the shoe.
  function shin(m) {
    const S = m.shin;
    if (m.wear?.shorts) return [as(sculpt(THREE, [cap([0, 0, 0], [0, -0.42 * S, 0], 0.1, 0.108)], { soft: 0.05, cells: 56, cut: (x, y) => -0.42 * S - y }), "legs"), as(sculpt(THREE, [cap([0, -0.3 * S, 0], [0, -S + 0.02, 0], 0.044, 0.034)], { cells: 56 }), "skin")];
    return [as(sculpt(THREE, [
      cap([0, 0, 0.004], [0, -S - 0.03, 0.002], 0.06, 0.054),
      soft(egg([0, -0.28 * S, -0.022], [0.056, 0.13, 0.05]), 0.05),
    ], { soft: 0.04, cells: 72, cut: (x, y) => -S - 0.012 - y }), "legs")];
  }
  function shoe(m) {
    const f = m.foot;
    return [as(sculpt(THREE, [
      cap([0, -f + 0.034, -0.03], [m.side * 0.008, -f + 0.026, 0.15], 0.04, 0.032),
      egg([m.side * 0.004, -f + 0.03, 0.095], [0.046, 0.03, 0.07]),
      cap([0, 0.02, 0], [0, -f + 0.04, -0.01], 0.036, 0.042),
    ], { soft: 0.03, cells: 64, cut: (x, y) => -f - y }), "shoes")];
  }
  function upperArm(m) {
    const A = m.arm;
    const shapes = [
      cap([0, -0.01, 0], [0, -A, 0], 0.056, 0.043),
      soft(egg([0, -0.05, 0.002], [0.066, 0.1, 0.064]), 0.05),
      soft(egg([0, -0.5 * A, 0], [0.046, 0.12, 0.052]), 0.04),
    ];
    if (!short(m)) return [as(sculpt(THREE, shapes, { soft: 0.04, cells: 64 }), "top")];
    const hem = -0.62 * A;
    return [
      as(sculpt(THREE, shapes.map((shape) => ({ ...shape, f: (x, y, z) => shape.f(x, y, z) - 0.006 })), { soft: 0.04, cells: 64, cut: (x, y) => hem - y }), "top"),
      as(sculpt(THREE, [cap([0, -0.4 * A, 0], [0, -A, 0], 0.044, 0.04)], { soft: 0.03, cells: 56 }), "skin"),
    ];
  }
  function forearm(m) {
    const end = -m.fore + 0.06;
    const arm = [cap([0, 0, 0], [0, end, 0], 0.041, 0.028), soft(egg([0, -0.26 * m.fore, 0.006], [0.047, 0.1, 0.042]), 0.05)];
    return [as(sculpt(THREE, short(m) ? arm : arm.map((shape) => ({ ...shape, f: (x, y, z) => shape.f(x, y, z) - 0.004 })), { soft: 0.04, cells: 56 }), short(m) ? "skin" : "top")];
  }
  // A hand with its fingers together and a little bent: its middle is the joint.
  function hand(m) {
    const inward = -m.side;
    const shapes = [cap([0, 0.07, 0], [0, 0, 0], 0.024, 0.032)];
    for (let i = 0; i < 4; i++) {
      const b = (i - 1.5) * 0.0175;
      shapes.push(cap([b, -0.015, 0], [b * 1.05, -0.055, 0.006], 0.0125, 0.011), cap([b * 1.05, -0.055, 0.006], [b * 1.05, -0.084 + Math.abs(b) * 0.5, 0.024], 0.011, 0.0095));
    }
    shapes.push(cap([inward * 0.026, 0.012, 0.004], [inward * 0.046, -0.028, 0.022], 0.0135, 0.01));
    return [as(sculpt(THREE, shapes, { soft: 0.009, cells: 72 }), "skin")];
  }
  function neck() {
    return [as(sculpt(THREE, [cap([0, -0.045, -0.008], [0, 0.09, 0.002], 0.058, 0.05)], { soft: 0.03, cells: 40 }), "skin")];
  }
  function head(m) {
    const skull = [
      egg([0, 0.034, -0.012], [0.077, 0.092, 0.096]),
      egg([0, -0.022, 0.026], [0.058, 0.07, 0.062]),
      ...[1, -1].map((s) => soft(cap([s * 0.048, -0.03, -0.01], [s * 0.012, -0.082, 0.05], 0.021, 0.019), 0.028)),
      soft(egg([0, -0.084, 0.056], [0.022, 0.017, 0.016]), 0.016),
      soft(egg([0, 0.03, 0.07], [0.054, 0.014, 0.022]), 0.022),
      soft(cap([0, 0.024, 0.086], [0, -0.016, 0.102], 0.0085, 0.0125), 0.014),
      ...[1, -1].map((s) => soft(egg([s * 0.077, 0.002, -0.008], [0.009, 0.028, 0.018]), 0.012)),
    ];
    const list = [as(sculpt(THREE, skull, { soft: 0.026, cells: 84 }), "skin")];
    // Hair: a cap over the crown and the back, its edge above the brow and before the ears.
    if (m.cut !== "none") {
      const edge = (x, y, z) => (z > -0.02 ? 0.082 - y - 9 * Math.max(Math.abs(x) - 0.052, 0) * (z < 0.05 ? 1 : 0.4) + 0.3 * Math.max(z - 0.06, 0) : (m.cut === "long" ? -0.13 : -0.05) - y);
      const hair = [egg([0, 0.044, -0.018], [0.087, 0.1, 0.106]), soft(cap([-0.034, 0.112, 0.058], [0.046, 0.122, 0.05], 0.03, 0.022), 0.03)];
      if (m.cut === "bun") hair.push(soft(egg([0, 0.1, -0.115], [0.04, 0.038, 0.036]), 0.012));
      if (m.cut === "long") hair.push(soft(egg([0, -0.05, -0.065], [0.082, 0.1, 0.05]), 0.03));
      list.push(as(sculpt(THREE, hair, { soft: 0.02, cells: 84, cut: edge, folds: (x, y, z) => 0.0022 * Math.sin((x + 0.35 * z) * 190 + 5 * Math.sin(z * 22 + y * 14)) }), "hair"));
    }
    for (const { geometry } of list) geometry.translate(0, -0.022, 0);
    return list;
  }
  return Object.fromEntries([trunk, hips, thigh, shin, shoe, upperArm, forearm, hand, neck, head].map((make) => [make.name, sized(make)]));
}
