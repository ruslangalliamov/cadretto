// The people of Clay: modelled from lumps of plasticine, with no likeness of anyone. A round head with bead eyes, a lump of
// a nose, and a rolled mouth; a stout body like a pear, limbs rolled like sausages, mittens for hands. The world gives
// the skeleton and the poses; these are the shapes hung on it. See "Parts" and "Faces" in worlds/solid/figure.js.
// Every shape is made once, for a person 1 unit tall, and scaled to the figure's height.
import { cap, dents as hollows, egg, own, ring, roll, sculpt } from "./sculpt.js";

// A head a little large for the body, so its face reads.
export const PROPORTIONS = { head: 0.24, limb: 0.054, legs: 0.51, arms: 0.45 };

// What a person can wear. A scene picks one by its number.
export const WEAR = [
  { top: "jumper" },
  { top: "tee" },
  { top: "dress" },
  { top: "dungarees" },
  { top: "coat" },
  { top: "coat", hat: "beanie" },
  { top: "tee", hat: "cap" },
  { top: "jumper", beard: true },
];

// Thumb dents: a few soft hollows over a shape, where it was pressed into form.
const dents = (deep, size = 9) => hollows(deep / 2, 1 / size);

// A cone from a round base at y0 to a round tip at y1, leaning back by lean at its tip.
const cone = (y0, y1, r0, r1, lean = 0) => own((x, y, z) => {
  const t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0)));
  const zz = z + lean * t * t;
  return Math.max(Math.hypot(x, zz) - (r0 + (r1 - r0) * t), Math.max(y0 - y, y - y1)) * 0.8;
}, [-r0, y0, -r0 - Math.abs(lean)], [r0, y1, r0 + Math.abs(lean)]);

// The skin of a head of radius R, as head() below shapes it: how far a point is from it.
const skinOf = (R) => {
  const [skull, jaw] = [egg([0, 0, 0], [1.02 * R, R, 1.0 * R]), egg([0, -0.35 * R, 0.08 * R], [0.88 * R, 0.6 * R, 0.86 * R])];
  return (x, y, z) => {
    const [a, b] = [skull.f(x, y, z), jaw.f(x, y, z)];
    const h = Math.max(0.04 - Math.abs(a - b), 0) / 0.04;
    return Math.min(a, b) - h * h * 0.01;
  };
};
// A thin piece laid on the face: the outline as seen from the front, over the skin, as thick as deep.
const laid = (skin, outline, deep, [x, y], size, R) => own((px, py, pz) => {
  const a = outline(px, py) + 0.6 * deep;
  const b = Math.abs(skin(px, py, pz)) - 0.4 * deep;
  return pz < 0 ? 0.1 * R - pz : Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 0.6 * deep;
}, [x - size, y - size, 0.2 * R], [x + size, y + size, 1.15 * R]);

const made = new Map();
// The parts of a person, for the materials of a look.
export function people(THREE, { ink, white, red, blue, wine }) {
  // A shape made at the size of a person 1 unit tall, scaled to the one asked for.
  const sized = (make) => (m) => {
    const k = m.height;
    const at = Object.fromEntries(Object.entries(m).map(([key, value]) => [key, key === "side" ? value : typeof value === "number" ? value / k : Array.isArray(value) ? value.map((v) => v / k) : value]));
    const key = `${make.name} ${m.side} ${m.cut} ${JSON.stringify(m.wear)} ${[at.head, at.chest, at.limb, at.thigh].map((v) => v.toFixed(4))}`;
    if (!made.has(key)) made.set(key, make(at));
    return made.get(key).map(({ geometry, ...rest }) => {
      const copy = geometry.clone().scale(k, k, k);
      copy.userData.kit = true;
      return { geometry: copy, ...rest };
    });
  };
  const top = (m) => m.wear?.top ?? "jumper";
  const ball = (radius, at) => {
    const geometry = new THREE.SphereGeometry(radius, 16, 12).translate(...at);
    geometry.userData.kit = true;
    return geometry;
  };

  function trunk(m) {
    const [wide, high] = m.shoulder;
    const neck = 0.97 * m.chest;
    const w = m.halfChest;
    const kind = top(m);
    const body = [
      egg([0, 0.3 * m.chest, 0], [1.08 * w, 0.4 * m.chest, 0.84 * w]),
      egg([0, 0.66 * m.chest, 0], [0.94 * w, 0.34 * m.chest, 0.74 * w]),
      cap([-wide, high, 0], [wide, high, 0], 1.05 * m.limb),
      cap([0, high, 0], [0, neck, 0], 0.62 * w, 0.4 * w),
    ];
    // A dress and a coat flare out below the waist, like a bell.
    if (kind === "dress") body.push(cone(-0.5 * m.thigh, 0.35 * m.chest, 1.42 * w, 0.85 * w));
    if (kind === "coat") body.push(cone(-0.08 * m.thigh, 0.35 * m.chest, 1.2 * w, 0.9 * w));
    const list = [{ geometry: sculpt(THREE, body, { soft: 0.05, cells: 56, folds: dents(0.012) }), material: "top" }];
    if (kind === "jumper") list.push({ geometry: sculpt(THREE, [ring(0.05 * m.chest, 0.98 * w, 0.02, 1.7)], { soft: 0.01, cells: 44 }), material: "top" });
    if (kind === "dungarees") {
      // The bib and two straps over the shoulders, in the trousers' cloth.
      const bib = own((x, y, z) => Math.max(Math.abs(x) - 0.62 * w, Math.abs(y - 0.36 * m.chest) - 0.22 * m.chest, Math.abs(z - 0.72 * w) - 0.06) * 0.9, [-w, 0, 0.5 * w], [w, 0.6 * m.chest, w]);
      list.push({ geometry: sculpt(THREE, [bib], { soft: 0.02, cells: 44, cut: (x, y, z) => egg([0, 0.3 * m.chest, 0], [1.08 * w, 0.4 * m.chest, 0.84 * w]).f(x, y, z) - 0.028 }), material: "legs" });
      for (const s of [1, -1]) list.push({ geometry: sculpt(THREE, [roll([[s * 0.47 * w, 0.55 * m.chest, 0.76 * w], [s * 0.52 * w, 0.7 * m.chest, 0.72 * w], [s * 0.58 * w, high + 0.036, 0.42 * w], [s * 0.6 * w, high + 0.054, 0], [s * 0.6 * w, high + 0.03, -0.4 * w], [s * 0.55 * w, 0.62 * m.chest, -0.72 * w], [s * 0.5 * w, 0.4 * m.chest, -0.82 * w]], 0.022)], { soft: 0.01, cells: 64 }), material: "legs" });
      for (const s of [1, -1]) list.push({ geometry: ball(0.018, [s * 0.46 * w, 0.55 * m.chest, 0.8 * w]), material: white });
    }
    if (kind === "coat") for (let i = 0; i < 3; i++) list.push({ geometry: ball(0.022, [0, (0.62 - i * 0.2) * m.chest, 0.84 * w - i * 0.02 + (i === 2 ? 0.1 * w : 0)]), material: ink });
    return list;
  }

  function hips(m) {
    const w = m.halfChest;
    if (top(m) === "dress") return [];
    return [{ geometry: sculpt(THREE, [egg([0, 0, 0], [1.02 * w, 0.2 * m.chest, 0.8 * w]), cap([-m.hip, -0.04, 0], [m.hip, -0.04, 0], 1.35 * m.limb)], { soft: 0.04, cells: 48, folds: dents(0.01) }), material: "legs" }];
  }

  function neck(m) {
    return [{ geometry: sculpt(THREE, [cap([0, -0.02, 0], [0, 0.05, 0], 0.045)], { cells: 28 }), material: "skin" }];
  }

  // Rolled limbs, a little thicker at the top, with a dent or two where they were rolled.
  const rolled = (length, top, bottom, material) => [{ geometry: sculpt(THREE, [cap([0, 0, 0], [0, -length, 0], top, bottom)], { soft: 0.02, cells: 40, folds: dents(0.009, 12) }), material }];
  function upperArm(m) {
    return rolled(m.arm, 1.12 * m.limb, 1.0 * m.limb, "top");
  }
  function forearm(m) {
    // A short sleeve ends above the elbow's bend.
    if (top(m) === "tee") return [...rolled(m.fore - 0.4 * m.limb, 0.86 * m.limb, 0.8 * m.limb, "skin"), { geometry: sculpt(THREE, [cap([0, 0.01, 0], [0, -0.2 * m.fore, 0], 1.02 * m.limb, 1.14 * m.limb)], { soft: 0.02, cells: 36, folds: dents(0.009, 12) }), material: "top" }];
    return rolled(m.fore - 0.4 * m.limb, 1.0 * m.limb, 0.92 * m.limb, "top");
  }
  function thigh(m) {
    if (top(m) === "dress") return rolled(m.thigh, 1.15 * m.limb, 1.08 * m.limb, "skin");
    return rolled(m.thigh, 1.32 * m.limb, 1.2 * m.limb, "legs");
  }
  function shin(m) {
    if (top(m) === "dress") return rolled(m.shin - 0.4 * m.limb, 1.08 * m.limb, 1.0 * m.limb, "skin");
    return rolled(m.shin - 0.4 * m.limb, 1.2 * m.limb, 1.1 * m.limb, "legs");
  }

  // A mitten: a flat lump with a thumb, its middle at the wrist.
  function hand(m) {
    const h = m.hand;
    const inward = -m.side;
    return [{ geometry: sculpt(THREE, [egg([0, -1.15 * h, 0.1 * h], [1.15 * h, 1.45 * h, 0.85 * h]), cap([inward * 0.7 * h, -0.7 * h, 0.35 * h], [inward * 1.35 * h, -1.45 * h, 0.75 * h], 0.42 * h, 0.36 * h)], { soft: 0.02, cells: 36 }), material: "skin" }];
  }

  // A boot like a bean, flat underneath, its sole at the ankle's height under the joint.
  function shoe(m) {
    const f = m.foot;
    const r = 1.02 * m.limb;
    return [{ geometry: sculpt(THREE, [cap([0, -f + 0.7 * r, -0.3 * r], [0, -f + 0.7 * r, 1.4 * r], r, 1.05 * r), cap([0, 0.02, 0], [0, -f + 0.6 * r, 0.1 * r], 1.1 * m.limb)], { soft: 0.03, cells: 40, cut: (x, y) => -f - y }), material: "shoes" }];
  }

  function head(m) {
    const R = 0.5 * m.head;
    const face = egg([0, -0.35 * R, 0.08 * R], [0.88 * R, 0.6 * R, 0.86 * R]);
    const list = [{ geometry: sculpt(THREE, [egg([0, 0, 0], [1.02 * R, R, 1.0 * R]), face], { soft: 0.04, cells: 48, folds: dents(0.004, 9) }), material: "skin" }];
    // The nose: a round lump in the middle of the face, a little low, standing well out.
    list.push({ geometry: sculpt(THREE, [egg([0, -0.13 * R, 0.95 * R], [0.19 * R, 0.17 * R, 0.19 * R]), egg([0, 0.02 * R, 0.9 * R], [0.09 * R, 0.14 * R, 0.09 * R])], { soft: 0.012, cells: 30 }), material: "skin" });
    // The ears, pinched flat on the sides.
    for (const s of [1, -1]) list.push({ geometry: sculpt(THREE, [egg([s * 0.98 * R, -0.14 * R, 0.02 * R], [0.14 * R, 0.25 * R, 0.18 * R])], { soft: 0.01, cells: 24 }), material: "skin" });
    // Hair: a cap of clay pressed onto the head, with grooves of a tool, its edge high on the forehead.
    if (m.cut !== "none") {
      const hair = [egg([0, 0.12 * R, -0.04 * R], [1.1 * R, 1.04 * R, 1.08 * R])];
      if (m.cut === "bun") hair.push(egg([0, 1.0 * R, -0.42 * R], [0.46 * R, 0.42 * R, 0.46 * R]));
      if (m.cut === "long") for (const s of [1, -1]) hair.push(cap([s * 0.62 * R, -0.1 * R, -0.5 * R], [s * 0.72 * R, -1.3 * R, -0.42 * R], 0.3 * R, 0.24 * R));
      const grooves = (x, y, z) => 0.006 * Math.min(1, (Math.hypot(x, z) / R) ** 2 * 1.6) * Math.sin(Math.atan2(x, z) * 14 + y * 30);
      // The edge over the brow: soft scallops, parted to one side, as locks pressed down by a thumb.
      const brow = (x) => 0.6 * R + 0.045 * R * Math.cos(x / R * 11) - 0.5 * R * Math.max(0, Math.abs(x / R + 0.12) - 0.3);
      // Long hair hangs down the back: only the face and the front of the neck stay free.
      const open = (x, y, z) => Math.max(Math.min(z - 0.2 * R, brow(x) - y), m.cut === "long" && z < -0.1 * R ? -(y + 1.4 * R) : -(y + 0.28 * R) - Math.max(0, z) * 1.3) * 0.9;
      list.push({ geometry: sculpt(THREE, hair, { soft: 0.03, cells: 56, folds: grooves, cut: open }), material: "hair" });
    }
    if (m.wear?.beard) list.push({ geometry: sculpt(THREE, [egg([0, -0.72 * R, 0.5 * R], [0.62 * R, 0.42 * R, 0.46 * R]), egg([0, -1.0 * R, 0.6 * R], [0.34 * R, 0.34 * R, 0.3 * R])], { soft: 0.04, cells: 44, folds: (x, y) => 0.007 * Math.sin(x * 90 + y * 20), cut: (x, y) => y + 0.3 * R - Math.abs(x) * 0.4 }), material: "hair" });
    const hat = m.wear?.hat;
    if (hat === "beanie") {
      list.push({ geometry: sculpt(THREE, [egg([0, 0.22 * R, -0.04 * R], [1.1 * R, 0.98 * R, 1.1 * R]), ring(0.28 * R, 1.06 * R, 0.17 * R, 0.9)], { soft: 0.03, cells: 52, folds: (x, y, z) => 0.008 * Math.sin(Math.atan2(x, z) * 18), cut: (x, y) => 0.18 * R - y }), material: red });
      list.push({ geometry: sculpt(THREE, [egg([0, 1.28 * R, -0.08 * R], [0.34 * R, 0.32 * R, 0.34 * R])], { cells: 30, folds: dents(0.01, 30) }), material: white });
    }
    if (hat === "cap") {
      const visor = own((x, y, z) => Math.max(Math.hypot(x, (z - 0.72 * R) * 0.9) - 0.78 * R, Math.abs(y - 0.5 * R + 0.22 * (z - 0.9 * R) + 0.35 * x * x / R) - 0.07 * R) * 0.8, [-0.85 * R, 0.1 * R, 0], [0.85 * R, 0.8 * R, 1.7 * R]);
      list.push({ geometry: sculpt(THREE, [egg([0, 0.2 * R, -0.05 * R], [1.13 * R, 1.0 * R, 1.13 * R])], { soft: 0.03, cells: 52, folds: dents(0.008, 14), cut: (x, y) => 0.44 * R - y }), material: blue });
      list.push({ geometry: sculpt(THREE, [visor], { soft: 0.01, cells: 44, cut: (x, y, z) => 0.7 * R - z }), material: blue });
    }
    return list;
  }

  // Faces: what a scene can show with face(name). Two beads for eyes, two rolls for brows, a roll or a dent for a mouth,
  // laid on the head's own curve. One face is taken off and the next pressed on, as in a clay film.
  const FACES = {
    calm: { brow: [0, 0.03], mouth: { wide: 0.26, bend: 0.07 } },
    glad: { brow: [0.09, 0.05], mouth: { wide: 0.34, bend: 0.17, open: 0.2 } },
    sad: { brow: [0.05, -0.13], mouth: { wide: 0.24, bend: -0.1 }, look: -0.04 },
    cross: { brow: [-0.07, 0.15], mouth: { wide: 0.26, bend: -0.05 } },
    shock: { brow: [0.2, 0.04], mouth: { round: 0.15 }, eyes: "wide" },
    asleep: { brow: [-0.02, 0.02], mouth: { wide: 0.16, bend: 0.03 }, eyes: "shut" },
  };
  function faceShapes(m, { brow, mouth, eyes = "beads", look = 0 }) {
    const R = 0.5 * m.head;
    const skin = skinOf(R);
    // The point of the head's skin in front of (x, y), in head radii, and as far off it as out says.
    const on = (x, y, out = 0) => {
      let [near, far] = [1.3 * R, 0];
      for (let i = 0; i < 24; i++) {
        const z = (near + far) / 2;
        if (skin(x * R, y * R, z) > 0) near = z;
        else far = z;
      }
      return [x * R, y * R, near + out * R];
    };
    const list = [];
    const add = (shapes, material, cells = 24, options = {}) => list.push({ geometry: sculpt(THREE, shapes, { soft: 0.006, cells, ...options }), material });
    for (const s of [1, -1]) {
      const [x, y] = [s * 0.36, 0.12 + look];
      if (eyes === "shut") add([roll([-0.14, -0.05, 0.05, 0.14].map((d) => on(x + d, y - 0.05 + 2.6 * d * d, 0.01)), 0.035 * R)], ink, 26);
      else if (eyes === "wide") {
        add([egg(on(x, y + 0.02, -0.02), [0.19 * R, 0.22 * R, 0.11 * R])], white);
        add([egg(on(x, y + 0.02, 0.07), [0.075 * R, 0.085 * R, 0.05 * R])], ink, 18);
      } else {
        add([egg(on(x, y, 0), [0.105 * R, 0.135 * R, 0.08 * R])], ink);
        add([egg(on(x + 0.035, y + 0.055, 0.075), [0.028 * R, 0.028 * R, 0.016 * R])], white, 12);
      }
      const [up, slant] = brow;
      add([roll([-1, 0, 1].map((d) => on(x + d * 0.13, 0.4 + up + slant * d * s * 0.5 + (d ? 0 : 0.03), 0.02)), 0.042 * R)], "hair", 26);
    }
    if (mouth.round) add([egg(on(0, -0.56, -0.04), [0.8 * mouth.round * R, mouth.round * R, 0.08 * R])], wine);
    else {
      const line = (x) => -0.52 - mouth.bend * (1 - (x / mouth.wide) ** 2) + mouth.bend * 0.5;
      const steps = [-1, -0.5, 0, 0.5, 1].map((k) => k * mouth.wide);
      if (mouth.open) {
        // An open mouth: a half moon of dark clay laid flat on the face.
        const moon = (px, py) => {
          const x = px / R;
          const y = py / R;
          const low = line(x);
          const high = low + mouth.open * Math.max(0, 1 - (x / mouth.wide) ** 2) * 0.9;
          return Math.max(low - y, y - high, Math.abs(x) - mouth.wide) * 0.7 * R - 0.02 * R;
        };
        add([laid(skin, moon, 0.03 * R, [0, -0.52 * R], 0.45 * R, R)], wine, 60, { soft: 0.002 });
      } else add([roll(steps.map((x) => on(x, line(x), 0.012)), 0.036 * R)], wine, 56);
    }
    return list;
  }
  const faceSet = new Map();
  function faces(m) {
    const key = m.head / m.height;
    if (!faceSet.has(key)) faceSet.set(key, Object.entries(FACES).map(([name, face]) => [name, faceShapes({ head: key }, face)]));
    return Object.fromEntries(faceSet.get(key).map(([name, shapes]) => [name, shapes.map(({ geometry, material }) => {
      const copy = geometry.clone().scale(m.height, m.height, m.height);
      copy.userData.kit = true;
      return { geometry: copy, material };
    })]));
  }

  return Object.fromEntries([["faces", faces], ...[trunk, hips, thigh, shin, shoe, upperArm, forearm, hand, neck, head].map((make) => [make.name, sized(make)])]);
}
