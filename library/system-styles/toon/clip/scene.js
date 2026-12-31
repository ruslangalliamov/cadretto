// Why a kettle gets loud before it boils: a piece of an ordinary video, with its captions. A kettle cut in half rumbles;
// close by, bubbles form on the hot coil, rise into cooler water, and collapse there; each collapse knocks; then all the
// water is hot, the bubbles reach the top, and it goes quiet. After that it starts over, so the clip runs in a circle.
export const seconds = 14;
export const captions = [
  { at: 0, text: "Why kettles get loud" },
  { at: 2.7, text: "Bubbles form down low" },
  { at: 5.3, text: "Cooler water crushes them" },
  { at: 8, text: "Every collapse makes noise" },
  { at: 10.7, text: "Boiling water is quieter" },
];
export const labels = { cool: "Cooler", hot: "Hot" };
const [FORM, CRUSH, NOISE, BOIL] = [2.7, 5.3, 8, 10.7];
const TOP = 4.42; // the water's level
const COIL = 2.42;

const clamp = (v) => Math.min(1, Math.max(0, v));

export function createWorld(kit) {
  const { THREE, scene, materials: m, shots, surface, easeInOut, lerp } = kit;
  const { ground, one, opened, bent, tube, blob, cutLiquid, puffs, seeded } = kit.style;
  const kettle = new THREE.Group();
  scene.add(kettle);
  const add = (geometry, material, parent = kettle) => { const made = new THREE.Mesh(geometry, material); parent.add(made); return made; };

  // ---- The kettle, cut in half: its stand, the body with the spout, the lid, the handle, the cord, the hot coil.
  const stand = opened([[0, 0.012], [2.6, 0.012], [2.6, 0.5], [0, 0.5]], { material: m.slate, round: 0.16 });
  scene.add(stand);
  const inside = [[2.12, 1.74], [2.2, 2.3], [2.12, 3.2], [1.84, 4.3], [1.48, 5.3]];
  const body = opened([[0, 1.46], [1.95, 1.46], [1.95, 0.6], [2.3, 0.6], [2.42, 1.3], [2.48, 2.3], [2.4, 3.25], [2.1, 4.4], [1.76, 5.3], ...inside.slice().reverse(), [0, 1.74]], { material: m.teal, round: 0.07, mouths: [{ side: -1, from: 3.98, to: 4.6 }] });
  const spout = bent([[-1.86, 4.28], [-2.12, 4.33], [-2.5, 4.55], [-2.86, 5.0], [-3.12, 5.6]], { inner: 0.3, outer: 0.5, taper: 0.78, material: m.teal });
  kettle.add(body, spout);
  one(body.userData.body, spout.userData.body);
  const lid = opened([[0, 0], [1.42, 0], [1.42, 0.1], [1.78, 0.1], [1.78, 0.3], [1.1, 0.62], [0, 0.72]], { material: m.teal, round: 0.09 });
  add(blob([{ at: [0, 0.96, 0], r: [0.42, 0.32, 0.42] }]), m.slate, lid);
  kettle.add(lid);
  add(tube([[2.0, 4.85, -0.4, 0.26], [2.85, 5.2, -0.4, 0.3], [3.45, 4.5, -0.4, 0.32], [3.3, 3.1, -0.4, 0.3], [2.5, 2.35, -0.4, 0.24]]), m.slate);
  add(tube([[2.4, 0.24, -0.5], [3.4, 0.2, -0.7], [4.4, 0.16, -1.8], [6.4, 0.16, -2.6]], { r: 0.13 }), m.slate, scene);
  for (const [side, material] of [[-1, m.red], [1, m.blue]]) add(tube([[side * 0.3, 0.86, 0.02], [side * 0.9, 0.86, 0.02], [side * 1.4, 1.04, 0.02], [side * 1.48, 1.55, 0.02]], { r: 0.075 }), material);
  const TURNS = 6;
  const wound = Array.from({ length: TURNS * 10 + 1 }, (_, i) => {
    const a = (i / 10) * 2 * Math.PI;
    return [-1.2 + (2.4 * i) / (TURNS * 10), COIL - 0.3 * Math.cos(a), 0.42 + 0.3 * Math.sin(a)];
  });
  const heat = m.accent.clone();
  add(tube([[-1.48, 1.6, 0.04], [-1.48, 1.85, 0.08], [-1.36, 2.05, 0.25], ...wound, [1.36, 2.05, 0.25], [1.48, 1.85, 0.08], [1.48, 1.6, 0.04]], { r: 0.115, steps: 3, around: 18 }), heat);
  const [red, glowing] = [new THREE.Color("#e8492d"), new THREE.Color("#ff8a2b")];

  const water = cutLiquid({ inside });
  kettle.add(water);
  const steam = puffs({ path: [[-3.1, 5.55, -0.1], [-3.05, 6.3, -0.1], [-2.6, 7.1, -0.2], [-2.75, 8.0, -0.3]], count: 9, size: [0.2, 0.66], spread: 0.22, seed: 5 });
  scene.add(steam);

  // ---- The bubbles. Each sits on the coil and grows, lets go, and rises. While the water above is cool it shrinks away
  // on the way, and a small star flashes there; when all the water boils it grows up to the surface.
  const random = seeded(11);
  const round = new THREE.IcosahedronGeometry(1, 5);
  const ray = (() => {
    const shape = new THREE.Shape();
    for (let i = 0; i < 16; i++) { const [a, r] = [(i / 16) * Math.PI * 2, i % 2 ? 0.42 : 1]; shape[i ? "lineTo" : "moveTo"](r * Math.cos(a), r * Math.sin(a)); }
    shape.closePath();
    return kit.plateGeometry(shape, 0.16, { bevel: 0.02 });
  })();
  const bubbles = Array.from({ length: 30 }, (_, i) => {
    const ball = add(round, m.steam);
    const star = add(ray, m.lit);
    ball.userData.shadow = star.userData.shadow = false;
    const x = -1.2 + (2.4 * ((i * 11) % 30)) / 29;
    return { ball, star, x, z: 0.5 + 0.22 * random(), laps: 6 + (i % 4), start: random(), size: 0.12 + 0.1 * random(), high: 3.1 + 0.65 * random(), lean: (random() - 0.5) * 0.5, turn: random() * 3 };
  });
  // How far the water has come to the boil; before and after the clip it is as at its start.
  const boil = (t) => easeInOut(BOIL - 0.8, BOIL + 0.2, t) - easeInOut(13.0, 13.45, t);

  // ---- The noise: three bars bent round, on each side of the kettle.
  const arcs = [-1, 1].flatMap((side) => [0, 1, 2].map((k) => {
    const r = 0.8 + 0.55 * k;
    const wide = 0.62;
    const middle = side < 0 ? Math.PI * 0.86 : Math.PI * 0.16;
    const made = add(tube(Array.from({ length: 9 }, (_, i) => { const a = middle - wide + (2 * wide * i) / 8; return [r * Math.cos(a), r * Math.sin(a), 0, 0.085 + 0.015 * k]; }), { around: 14 }), m.accent, scene);
    made.position.set(side < 0 ? -0.9 : 1.1, 6.75, -0.3);
    made.userData.shadow = false;
    return { made, k };
  }));

  surface({ y: 0, radius: 26 });
  const whole = { azimuth: 0.14, elevation: 0.14, distance: 32.5, target: [0, 4.25, 0] };
  const aim = shots([
    { at: 0, ...whole },
    { at: 0.1, move: 2.5, distance: 31 },
    { at: FORM, cut: true, azimuth: 0.05, elevation: 0.08, distance: 16.4, target: [0, 2.4, 0.2] },
    { at: FORM + 0.1, move: 2.4, distance: 15.4 },
    { at: CRUSH, cut: true, azimuth: -0.03, distance: 15.8, target: [0, 2.42, 0.2] },
    { at: CRUSH + 0.1, move: 2.5, distance: 15 },
    { at: NOISE, cut: true, azimuth: -0.12, elevation: 0.12, distance: 30, target: [0, 4.3, 0] },
    { at: NOISE + 0.1, move: 2.5, distance: 31 },
    { at: BOIL, move: 1.6, azimuth: 0.02, distance: 32, target: [-0.05, 4.45, 0] },
    { at: 12.6, move: 1.35, ...whole },
  ], { drift: 0 });
  const anchors = { cool: new THREE.Vector3(1.4, 3.5, 0.3), hot: new THREE.Vector3(0, 1.95, 0.1) };
  const LAP = seconds;

  return {
    update(t) {
      ground("cream");
      aim(t);
      const b = boil(t);
      const loud = 1 - b;
      // It trembles while it is loud, and stands still at the boil. Whole swings in the clip, so its end meets its start.
      const beat = (n, k = 0) => Math.sin(((t / LAP) * n + k) * Math.PI * 2);
      const close = t >= FORM && t < NOISE;
      const shake = close ? 0 : loud;
      kettle.position.set(0.035 * shake * beat(154), 0.025 * shake * Math.abs(beat(98)), 0);
      kettle.rotation.z = 0.006 * shake * beat(126);
      stand.position.x = 0;
      lid.position.y = 5.32 + (0.05 * loud + 0.03 * b) * Math.max(0, beat(84)) * (close ? 0.4 : 1);
      lid.rotation.z = 0.014 * loud * beat(112);
      heat.color.copy(red).lerp(glowing, 0.5 - 0.5 * Math.cos((t / LAP) * Math.PI * 2 * 9));
      water.fill(TOP - 1.74, { wave: 0.035 + 0.06 * b, at: (t / LAP) * 16 });
      steam.run((t / LAP) * 6);
      const gone = easeInOut(BOIL - 0.5, BOIL + 0.4, t) - easeInOut(12.5, 13, t);
      for (const puff of steam.children) puff.scale.multiplyScalar(Math.max(gone, 0.001));
      steam.visible = gone > 0.02;
      // The big bubbles of the boil shrink away, and small ones take their place before the clip starts again.
      const back = t < 13.45 ? 1 - easeInOut(13.05, 13.45, t) : easeInOut(13.45, 13.9, t);

      for (const one_ of bubbles) {
        const { ball, star, x, z, laps, start, size, high, lean, turn } = one_;
        const age = (t / LAP) * laps + start;
        const p = age - Math.floor(age);
        const born = t - (p * LAP) / laps;
        const was = boil(born + 0.9);
        const hot = t < 13.45 ? was : 0;
        const from = COIL + 0.4;
        const reach = lerp(high, TOP - 0.02, hot);
        const grown = Math.min(1, p / 0.34);
        const up = clamp((p - 0.34) / 0.5);
        const y = from + size * 0.7 * grown + (reach - from) * up ** 1.35;
        const over = clamp((p - (0.84 - 0.12)) / 0.12); // it is crushed at the end of its way
        const crushed = lerp(1 - over ** 1.5, over < 1 ? 1 : 0, hot);
        const r = size * (0.15 + 0.85 * grown ** 0.7) * (1 + 0.8 * hot * up) * crushed * lerp(1, back, t > 13 ? Math.min(1, was * 4) : 0);
        ball.visible = r > 0.012;
        ball.scale.set(r * (1 + 0.25 * over * loud), r * (1 - 0.2 * over * loud), r);
        const px = x + lean * up + 0.05 * Math.sin(up * 9 + turn);
        ball.position.set(px, y, z);
        const flash = clamp((p - 0.83) / 0.1);
        const burst = hot < 0.5 && p > 0.83 && p < 0.95 ? Math.sin(Math.PI * Math.min(1, flash * 0.8 + 0.1)) : 0;
        star.visible = burst > 0.03;
        star.position.set(px, y, z);
        star.scale.setScalar(Math.max(0.001, 0.27 * burst));
        star.rotation.z = turn;
      }
      // The bars run outward, and are gone when the kettle is quiet.
      for (const { made, k } of arcs) {
        const push = (((t / LAP) * 28 - k / 3) % 1 + 1) % 1;
        const on = clamp(loud * 1.3 - 0.15 - 0.1 * k);
        const s = on * (0.92 + 0.1 * Math.sin(Math.PI * push));
        made.visible = s > 0.05 && !close;
        made.scale.setScalar(Math.max(s, 0.001));
      }
    },
    anchors,
    callouts: [
      { anchor: "cool", label: "cool", at: CRUSH + 0.2, until: NOISE - 0.1, dx: -20, dy: -230, place: "above" },
      { anchor: "hot", label: "hot", at: CRUSH + 0.2, until: NOISE - 0.1, dx: 0, dy: 170, place: "below" },
    ],
    texts: [], claims: [],
    parts: { kettle, lid },
    contacts: [["kettle", "lid"]],
    sounds: [],
  };
}
