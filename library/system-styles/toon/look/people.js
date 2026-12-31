// The people of Toon: round and simple, a large head on a small soft body, in shapes that flow into one another, with a
// face that is a few ink marks. The world gives the skeleton and the poses; see "Parts" and "Faces" in
// worlds/solid/figure.js for what each shape gets.
import { blobGeometry, tubeGeometry } from "./soft.js";

export const PEOPLE = { head: 0.29, limb: 0.05, legs: 0.47, arms: 0.47 };

// The faces a person can show, by name: person.face("happy").
//   calm       open eyes, a small smile
//   happy      eyes closed in two arches, an open mouth
//   effort     eyes shut tight, brows down, a flat mouth
//   surprised  wide eyes, brows up, a round mouth
//   worried    brows up in the middle, a mouth turned down
export const FACES = ["calm", "happy", "effort", "surprised", "worried"];

export function peopleParts(THREE, materials) {
  const mark = new THREE.MeshBasicMaterial({ color: materials.print.color });
  const glint = new THREE.MeshBasicMaterial({ color: "#ffffff" });
  const { pink, flesh } = materials;
  const blob = (parts, options) => blobGeometry(THREE, parts, options);
  const tube = (points, options) => tubeGeometry(THREE, points, options);
  // The head: a ball of radius R, a little taller than wide. Shares of R below.
  const R = (m) => 0.455 * m.head;
  const TALL = 1.07;

  return {
    head(m) {
      const r = R(m);
      const skull = blob([
        { at: [0, 0, 0], r: [r, r * TALL, r * 0.97] },
        { at: [0.5 * r, -0.42 * r, 0.3 * r], r: 0.46 * r, blend: 0.4 * r }, { at: [-0.5 * r, -0.42 * r, 0.3 * r], r: 0.46 * r, blend: 0.4 * r },
        { at: [r * 1.1, -0.1 * r, -0.04 * r], r: [0.13 * r, 0.22 * r, 0.17 * r], blend: 0.05 * r }, { at: [-r * 1.1, -0.1 * r, -0.04 * r], r: [0.13 * r, 0.22 * r, 0.17 * r], blend: 0.05 * r },
        { at: [0, -0.13 * r, 0.99 * r], r: [0.11 * r, 0.09 * r, 0.1 * r], blend: 0.06 * r },
      ], { detail: 60 });
      const items = [{ geometry: skull, material: "skin", as: "head" }];
      if (m.cut !== "none") {
        // Hair is a shell a little off the skull, cut away over the face in one clean curve.
        const hair = [{ at: [0, 0.07 * r, -0.05 * r], r: [1.1 * r, 1.13 * r, 1.09 * r] }, { at: [0.35 * r, 0.86 * r, 0.35 * r], r: 0.42 * r, blend: 0.3 * r }];
        if (m.cut === "long") hair.push({ from: [0.62 * r, -0.2 * r, -0.4 * r], to: [0.66 * r, -1.25 * r, -0.36 * r], r: [0.46 * r, 0.32 * r], blend: 0.3 * r }, { from: [-0.62 * r, -0.2 * r, -0.4 * r], to: [-0.66 * r, -1.25 * r, -0.36 * r], r: [0.46 * r, 0.32 * r], blend: 0.3 * r }, { from: [0, -0.2 * r, -0.62 * r], to: [0, -1.2 * r, -0.55 * r], r: [0.55 * r, 0.4 * r], blend: 0.3 * r });
        // The face, narrower than the head, so hair comes down in front of the ears; then the fringe, swept to one side.
        hair.push({ at: [0, -0.5 * r, 0.72 * r], r: [0.9 * r, 1.12 * r, 0.98 * r], cut: true, blend: 0.08 * r });
        hair.push({ from: [0.42 * r, 0.74 * r, 0.74 * r], to: [-0.5 * r, 0.52 * r, 0.8 * r], r: [0.17 * r, 0.13 * r], blend: 0.1 * r });
        if (m.cut !== "long") hair.push({ at: [0, -1.42 * r, 0.15 * r], r: [1.6 * r, 0.95 * r, 1.7 * r], cut: true, blend: 0.08 * r });
        if (m.cut === "bun") hair.push({ at: [0, 1.22 * r, -0.4 * r], r: 0.44 * r, blend: 0.1 * r });
        items.push({ geometry: blob(hair, { detail: 72, blend: 0.1 * r }), material: "hair", as: "hair" });
      }
      return items;
    },
    neck: (m) => ({ geometry: tube([[0, -0.12 * m.chest, 0], [0, 0.12 * m.head, 0]], { r: 0.17 * m.head }), material: "skin", as: "head" }),
    trunk(m) {
      const [w, c] = [m.halfChest, m.chest];
      return blob([
        { from: [-0.1 * w, 0.16 * c, 0], to: [0.1 * w, 0.16 * c, 0], r: 0.74 * w },
        { at: [0, 0.14 * c, 0], r: [1.02 * w, 0.2 * c, 0.78 * w] },
        { at: [0, 0.5 * c, 0], r: [0.98 * w, 0.42 * c, 0.74 * w] },
        { from: [-m.shoulder[0] * 0.8, m.shoulder[1] - 0.02 * c, 0], to: [m.shoulder[0] * 0.8, m.shoulder[1] - 0.02 * c, 0], r: 1.12 * m.limb },
      ], { blend: 0.32 * w, detail: 44 });
    },
    hips: (m) => ({ geometry: blob([{ at: [0, 0.03 * m.chest, 0], r: [0.98 * m.halfChest, 0.2 * m.chest, 0.72 * m.halfChest] }], { detail: 36 }), as: "hips" }),
    // A short sleeve that opens a little, and the bare arm out of it down to the hand.
    upperArm: (m) => [
      { geometry: tube([[0, 0, 0, 1.24 * m.limb], [0, -0.5 * m.arm, 0, 1.24 * m.limb], [0, -0.74 * m.arm, 0, 1.3 * m.limb]]), as: `sleeve ${m.side}` },
      { geometry: tube([[0, -0.5 * m.arm, 0], [0, -m.arm, 0]], { r: 0.86 * m.limb }), material: "skin", as: `arm ${m.side}` },
    ],
    forearm: (m) => ({ geometry: tube([[0, 0, 0, 0.86 * m.limb], [0, -m.fore, 0, 0.74 * m.limb]]), material: "skin", as: `arm ${m.side}` }),
    // A mitten with a thumb: the palm faces the body, the thumb points ahead.
    hand(m) {
      const h = m.hand;
      return {
        geometry: blob([
          { at: [0, -0.45 * h, 0], r: [0.7 * h, 1.0 * h, 0.92 * h] },
          { at: [0, -1.2 * h, -0.02 * h], r: [0.6 * h, 0.85 * h, 0.82 * h], blend: 0.4 * h },
          { from: [0, -0.35 * h, 0.55 * h], to: [-0.12 * h * m.side, -1.0 * h, 1.18 * h], r: [0.36 * h, 0.32 * h], blend: 0.25 * h },
        ], { detail: 40 }),
        material: "skin", as: `arm ${m.side}`,
      };
    },
    thigh: (m) => ({ geometry: tube([[0, 0, 0, 1.36 * m.limb], [0, -m.thigh, 0, 1.18 * m.limb]]), as: `leg ${m.side}` }),
    shin: (m) => ({ geometry: tube([[0, 0, 0, 1.18 * m.limb], [0, -0.8 * m.shin, 0, 1.12 * m.limb]]), as: `leg ${m.side}` }),
    shoe(m) {
      const [h, l] = [m.foot + 0.55 * m.limb, m.limb];
      return [
        { geometry: blob([{ from: [0, -m.foot + 0.5 * h, -0.5 * l], to: [0, -m.foot + 0.42 * h, 1.9 * l], r: [0.5 * h, 0.42 * h] }, { at: [0, -m.foot + 0.42 * h, 0.7 * l], r: [1.2 * l, 0.42 * h, 2.5 * l] }, { at: [0, -m.foot + 0.8 * h, -0.2 * l], r: 1.05 * l }], { blend: 0.5 * l, detail: 40 }), as: `shoe ${m.side}` },
      ];
    },
    faces(m) {
      const r = R(m);
      // A point of the face, across and up in shares of R, and the way out of the head there.
      const on = (x, y, out) => {
        const z = Math.sqrt(Math.max(0.05, 1 - x * x - (y * y) / (TALL * TALL)));
        const normal = new THREE.Vector3(x, y / (TALL * TALL), z).normalize();
        // The cheeks stand a little proud of the ball.
        const puff = 0.03 * Math.max(0, 1 - Math.hypot(Math.abs(x) - 0.5, y + 0.42) / 0.5);
        return { point: new THREE.Vector3(x * r, y * r, z * 0.97 * r).addScaledVector(normal, (out + puff) * r), normal };
      };
      const lay = (geometry, x, y, out) => {
        const { point, normal } = on(x, y, out);
        geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal));
        return geometry.translate(point.x, point.y, point.z);
      };
      const dot = (x, y, w, h, material, as, out = 0, thick = 0.05) => ({ geometry: lay(new THREE.SphereGeometry(1, 28, 14).scale(w * r, h * r, thick * r), x, y, out), material, as });
      const arch = (x, y, radius, from, to, as, thick = 0.042) => {
        const points = Array.from({ length: 9 }, (_, i) => { const a = from + ((to - from) * i) / 8; return [radius * r * Math.cos(a), radius * r * Math.sin(a), 0]; });
        return { geometry: lay(tube(points, { r: thick * r, around: 12, steps: 3 }).scale(1, 1, 0.6), x, y, 0.02), material: mark, as };
      };
      const both = (make) => [-1, 1].flatMap(make);
      const eyes = (w, h, y = 0.06) => both((s) => [
        dot(0.36 * s, y, w, h, mark, `eye ${s}`, 0.005, 0.06),
        dot(0.36 * s + 0.35 * w, y + 0.42 * h, 0.36 * w, 0.3 * h, glint, `eye ${s}`, 0.05, 0.03),
      ]);
      const cheeks = both((s) => dot(0.6 * s, -0.27, 0.17, 0.11, pink, "head", -0.03, 0.05));
      const brow = (y, tilt) => both((s) => ({ geometry: lay(tube([[-0.13 * r, -s * tilt * 0.13 * r, 0], [0, 0.025 * r, 0], [0.13 * r, s * tilt * 0.13 * r, 0]], { r: 0.042 * r, around: 12, steps: 4 }).scale(1, 1, 0.6), 0.37 * s, y, 0.02), material: mark, as: `brow ${s}` }));
      const P = Math.PI;
      return {
        calm: [...eyes(0.105, 0.155), ...cheeks, ...brow(0.36, -0.1), arch(0, -0.33, 0.17, 1.2 * P, 1.8 * P, "mouth")],
        happy: [...both((s) => arch(0.36 * s, 0.0, 0.13, 0.1 * P, 0.9 * P, `eye ${s}`, 0.048)), ...cheeks, ...brow(0.38, 0), dot(0, -0.42, 0.21, 0.15, mark, "mouth", 0.0), dot(0, -0.5, 0.13, 0.065, flesh, "mouth", 0.03)],
        effort: [...both((s) => [arch(0.36 * s, -0.03, 0.13, 0.15 * P, 0.85 * P, `eye ${s}`, 0.048)]), ...brow(0.24, 0.5), ...cheeks, { geometry: lay(tube([[-0.16 * r, 0, 0], [0.16 * r, 0, 0]], { r: 0.045 * r, around: 12 }).scale(1, 1, 0.6), 0, -0.46, 0.02), material: mark, as: "mouth" }],
        surprised: [...eyes(0.13, 0.19), ...brow(0.46, 0), ...cheeks, dot(0, -0.48, 0.1, 0.13, mark, "mouth", 0.0)],
        worried: [...eyes(0.105, 0.145), ...brow(0.36, -0.65), ...cheeks, arch(0, -0.6, 0.16, 0.2 * P, 0.8 * P, "mouth")],
      };
    },
  };
}
