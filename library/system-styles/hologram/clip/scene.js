// Why a phone gets hot on a fast charger: a piece of an ordinary video, with its captions. A phone seen through from its
// back: the current runs up the cable to the battery, the battery's layers stand in its way and warm up, the heat
// spreads through the phone, and the phone lets less current in. Then the current is back, and the clip runs in a circle.
export const seconds = 14;
export const captions = [
  { at: 0, text: "Fast charging runs hot" },
  { at: 2.7, text: "Current pours in" },
  { at: 5.3, text: "The battery resists it" },
  { at: 8.1, text: "That turns into heat" },
  { at: 10.8, text: "So charging slows down" },
];
const [IN, LAYERS, HEAT, LESS] = [2.7, 5.3, 8.1, 10.8];

const clamp = (v) => Math.min(1, Math.max(0, v));
const chance = (n) => {
  const s = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return s - Math.floor(s);
};

export function createWorld(kit) {
  const { THREE, scene, materials, surface, shots, plateGeometry, blockGeometry, rodGeometry, turnedGeometry, easeInOut, lerp } = kit;
  const { tube, burn } = kit.style;
  const [W, H] = [4.5, 8.8];
  const UP = 6.7; // the phone's middle over the floor
  const phone = new THREE.Group();
  phone.position.y = UP;
  scene.add(phone);
  const add = (geometry, material, at = [0, 0, 0], into = phone) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...at);
    into.add(mesh);
    return mesh;
  };
  const card = (w, h, r) => {
    const [x, y] = [w / 2, h / 2];
    return new THREE.Shape().moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0).lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2).lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI).lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  };

  // ---- The phone, its back to the viewer: the screen behind, the frame, the boards, the battery, the clear back.
  const front = add(plateGeometry(card(W - 0.1, H - 0.1, 0.62), 0.08, { bevel: 0.02 }), materials.dark, [0, 0, -0.34]);
  const ring = card(W + 0.06, H + 0.06, 0.68);
  ring.holes.push(card(W - 0.26, H - 0.26, 0.5));
  const frame = add(plateGeometry(ring, 0.62, { bevel: 0.07 }), materials.steel);
  const back = add(plateGeometry(card(W - 0.1, H - 0.1, 0.62), 0.06, { bevel: 0.02 }), materials.clear, [0, 0, 0.34]);
  const lenses = [[-1.25, 3.35], [-1.25, 2.15], [-0.2, 2.75]].map(([x, y]) => {
    const one = add(turnedGeometry([[0, 0], [0.46, 0], [0.46, 0.34], [0.36, 0.34], [0.3, 0.2], [0, 0.2]], { segments: 64 }), materials.blue, [x, y, 0.2]);
    one.rotation.x = Math.PI / 2;
    return one;
  });
  const board = add(blockGeometry(3.9, 2.2, 0.08, { bevel: 0.03 }), materials.teal, [0, 2.95, -0.12]);
  const low = add(blockGeometry(3.7, 0.62, 0.08, { bevel: 0.03 }), materials.teal, [0, -3.72, -0.12]);
  const chips = [[1.35, 3.5, 0.75, 0.6], [0.55, 3.62, 0.5, 0.42], [-1.35, -3.72, 0.62, 0.36], [1.3, -3.72, 0.5, 0.36]].map(([x, y, w, h]) => add(blockGeometry(w, h, 0.14, { bevel: 0.03 }), materials.pale, [x, y, -0.02]));
  // The chip that lets the current in, the strip that brings it up from the port, and the port.
  const gate = add(blockGeometry(0.86, 0.72, 0.18, { bevel: 0.04 }), materials.violet, [1.35, 2.4, 0]);
  const strip = add(blockGeometry(0.24, 5.6, 0.05, { bevel: 0.02 }), materials.blue, [1.84, -0.72, -0.05]);
  const port = add(blockGeometry(1.02, 0.6, 0.36, { bevel: 0.1 }), materials.steel, [0, -3.98, 0]);
  const plug = new THREE.Group();
  phone.add(plug);
  add(blockGeometry(0.8, 0.5, 0.24, { bevel: 0.1 }), materials.pale, [0, -4.42, 0], plug);
  add(blockGeometry(1.1, 1.15, 0.5, { bevel: 0.18 }), materials.steel, [0, -5.2, 0], plug);
  const CORD = [[0, -5.75, 0], [0, -6.1, 0.05], [-0.25, -6.42, 0.5], [-1.0, -6.55, 1.5], [-2.4, -6.56, 2.2], [-4.6, -6.56, 2.2], [-9, -6.56, 0.8]];
  add(tube(CORD, 0.15, 0.15, { segments: 160 }), materials.dim, [0, 0, 0], plug);

  // The battery: thin sheets one behind another in a clear pouch.
  const SHEETS = 7;
  const CELL = [0.0, -0.68];
  const [BW, BH] = [2.95, 5.0];
  const cell = new THREE.Group();
  cell.position.set(CELL[0] - 0.12, CELL[1], 0);
  phone.add(cell);
  const pouch = add(blockGeometry(BW + 0.12, BH + 0.12, 0.42, { bevel: 0.08 }), materials.clear, [0, 0, 0], cell);
  const sheets = Array.from({ length: SHEETS }, (_, i) => add(blockGeometry(BW - 0.1, BH - 0.1, 0.03, { bevel: 0.01 }), i % 2 ? materials.steel : materials.blue, [0, 0, 0], cell));
  const lead = add(blockGeometry(0.5, 0.5, 0.05, { bevel: 0.02 }), materials.blue, [0.72, BH / 2 + 0.22, 0], cell);

  // ---- The current: sparks along the cable, the port, the strip, the chip, and into the battery's lead.
  const route = new THREE.CatmullRomCurve3([...CORD.slice().reverse(), [0, -5.2, 0], [0, -4.4, 0], [0, -3.98, 0.12], [0.5, -3.72, 0.16], [1.5, -3.7, 0.12], [1.84, -3.4, 0.08], [1.84, -2.4, 0.08], [1.84, -0.7, 0.08], [1.84, 1.0, 0.08], [1.8, 1.95, 0.1], [1.35, 2.4, 0.2], [0.9, 2.38, 0.14], [0.62, 2.1, 0.12], [0.6, 1.6, 0.1]].map((p) => new THREE.Vector3(...p)), false, "centripetal");
  const COUNT = 54;
  const spark = new THREE.SphereGeometry(1, 14, 10);
  const sparks = Array.from({ length: COUNT }, () => add(spark, materials.lit));
  // Inside the battery each of them has to get through the sheets, one after another.
  const crowd = Array.from({ length: 46 }, () => add(spark, materials.lit, [0, 0, 0], cell));

  surface({ y: 0, radius: 26 });
  const aim = shots([
    { at: 0, azimuth: 0.46, elevation: 0.1, distance: 34, target: [-0.15, 6.2, 0] },
    { at: 0.02, move: 2.7, azimuth: 0.3, distance: 32 },
    { at: IN, cut: true, azimuth: 0.34, elevation: 0.08, distance: 14.5, target: [0.35, UP - 3.9, 0], surface: 0 },
    { at: IN + 0.35, move: 2.1, azimuth: 0.2, distance: 14, target: [0.75, UP + 1.6, 0] },
    { at: LAYERS, cut: true, azimuth: 0.72, elevation: 0.12, distance: 24, target: [0.1, UP - 0.6, 0] },
    { at: LAYERS + 0.02, move: 2.7, azimuth: 0.92, distance: 22 },
    { at: HEAT, cut: true, azimuth: 0.12, elevation: 0.1, distance: 31, target: [-0.15, 6.2, 0], surface: 1 },
    { at: HEAT + 0.02, move: 2.6, azimuth: 0.28, distance: 32.5 },
    { at: LESS, move: 3.18, azimuth: 0.46, distance: 34 },
  ], { drift: 0 });

  // How far the current has run, in steps between two sparks: fast, then slow, then fast; a whole number in all.
  const speed = (t) => 1 - 0.8 * easeInOut(LESS + 0.1, LESS + 1.1, t) + 0.8 * easeInOut(13.2, 13.9, t);
  const run = [0];
  for (let i = 0; i < 700; i++) run.push(run[i] + speed((i + 0.5) / 50) / 50);
  const STEPS = 60; // steps in the whole clip
  const gone = (t) => { const x = clamp(t / seconds) * 700; const i = Math.min(699, Math.floor(x)); return (lerp(run[i], run[i + 1], x - i) / run[700]) * STEPS; };
  const point = new THREE.Vector3();

  return {
    update(t) {
      aim(t);
      // Heat: some at the start, more; all of it once the layers have warmed; less again when the current is cut.
      const cool = easeInOut(LESS + 0.4, 12.7, t) - easeInOut(13.15, 13.95, t);
      const heat = t < IN ? lerp(0.93, 1, easeInOut(0.1, 2.2, t)) : t < LAYERS ? 0.35 : t < HEAT ? lerp(0.1, 0.85, easeInOut(LAYERS + 0.9, HEAT - 0.2, t)) : lerp(lerp(1, 0.93, easeInOut(13.15, 13.95, t)), 0.3, cool);
      const spread = t < HEAT ? 0 : easeInOut(HEAT + 0.3, HEAT + 1.9, t) * (1 - easeInOut(LESS + 0.4, 12.7, t));
      const less = easeInOut(LESS + 0.1, LESS + 1.1, t) - easeInOut(13.2, 13.9, t);

      const open = t >= LAYERS && t < HEAT ? easeInOut(LAYERS + 0.1, LAYERS + 1.1, t) : 0;
      const middle = (SHEETS - 1) / 2;
      sheets.forEach((sheet, i) => {
        sheet.position.z = (i - middle) * lerp(0.05, 0.82, open);
        // The sheets warm one after another from the side the current comes from.
        const own = t >= LAYERS && t < HEAT ? clamp(heat * 1.7 - 0.7 * (1 - i / (SHEETS - 1))) : heat;
        burn(sheet, clamp(own), "ember");
      });
      pouch.visible = open < 0.02;
      const alone = t >= LAYERS && t < HEAT;
      for (const part of [front, back, board, low, gate, strip, port, plug, frame, ...lenses, ...chips, lead]) part.visible = !alone;
      burn(gate, Math.max(t < LAYERS && t >= IN ? 0.75 * easeInOut(4.2, 5, t) : 0, 0.7 * spread, 0.55 * less), "ember");
      for (const part of [board, low, strip]) burn(part, 0.55 * spread, "ember");
      burn(frame, 0.42 * spread, "ember");

      const step = gone(t);
      sparks.forEach((one, i) => {
        const p = (((i + step) % COUNT) + COUNT) % COUNT / COUNT;
        route.getPointAt(p, point);
        one.position.copy(point);
        // When less is let in, two of three don't come.
        const here = i % 3 === 0 ? 1 : 1 - less;
        const size = 0.085 * here * clamp(p / 0.04) * clamp((1 - p) / 0.02);
        one.visible = size > 0.004 && !alone;
        one.scale.setScalar(Math.max(size, 0.001));
      });
      crowd.forEach((one, i) => {
        const age = t * (0.42 + 0.2 * chance(i)) + chance(i + 90);
        const p = age % 1;
        const lap = Math.floor(age) * 50 + i;
        // It goes sheet by sheet, and stops for a moment at each.
        const u = p * (SHEETS + 0.6) - 0.3;
        const k = Math.floor(u);
        const at = k + clamp((u - k) * 2.2 - 0.6) ** 2;
        const x = (chance(lap) - 0.5) * (BW - 0.6) + 0.12 * Math.sin(k * 3.1 + i);
        const y = (chance(lap + 7) - 0.5) * (BH - 0.7) + 0.16 * Math.sin(k * 2.3 + i * 2);
        const jitter = 0.03 * Math.sin(t * 40 + i * 1.7) * (at - k < 0.01 ? 1 : 0);
        one.position.set(x + jitter, y + jitter, (middle - at) * -lerp(0.05, 0.82, open) - 0.18);
        const size = 0.075 * open * clamp(p / 0.06) * clamp((1 - p) / 0.06);
        one.visible = size > 0.004 && alone;
        one.scale.setScalar(Math.max(size, 0.001));
      });
    },
    anchors: {}, callouts: [], texts: [], claims: [],
    parts: { phone },
    sounds: [],
  };
}
