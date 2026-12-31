// How an engine's valves open: a piece of an ordinary video, with its captions. Four cylinders at work; then the front
// one slowed down: a cam comes round, tips the rocker, the rocker pushes the valve open, and its spring shuts it again.
// Everything follows from one angle, the camshaft's: the crankshaft turns twice for each of its turns, the pistons hang
// on the crankshaft, and the outline of the cams is worked out from the way the rocker has to go.
export const seconds = 14;
export const captions = [
  { at: 0, text: "How engine valves open" },
  { at: 2.8, text: "A cam comes around" },
  { at: 5.6, text: "It tips the rocker" },
  { at: 8.1, text: "The valve drops open" },
  { at: 10.7, text: "A spring shuts it" },
];

const TAU = Math.PI * 2;
const rad = Math.PI / 180;
const clamp = (v) => Math.min(1, Math.max(0, v));
const soft = (a, b, t) => { const x = clamp((t - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };

// ---- The camshaft's angle: fast, then one opening of the front valve slowed down, then fast again. Three whole turns.
const TURNS = 3;
const SLOW = 0.068 * TAU; // a second
const pace = (t) => 1 - soft(2.0, 3.0, t) + soft(12.7, 13.7, t);
const STEPS = 1400;
const summed = [0];
for (let i = 0; i < STEPS; i++) summed.push(summed[i] + pace(((i + 0.5) / STEPS) * seconds) * (seconds / STEPS));
const EXTRA = (TURNS * TAU - SLOW * seconds) / summed[STEPS];
const turned = (t) => {
  const at = clamp(t / seconds) * STEPS;
  const i = Math.min(STEPS - 1, Math.floor(at));
  return SLOW * t + EXTRA * (summed[i] + (summed[i + 1] - summed[i]) * (at - i));
};
const PEAK = 9.35; // the second the front valve is open the most

// ---- The engine, in units: the pistons go along y, the shafts lie along z.
const SPACING = 2.75;
const ROW = [1.5, 0.5, -0.5, -1.5].map((k) => k * SPACING);
const FIRES = [0, 540, 180, 360].map((v) => v * rad); // how far each cylinder is behind the first: the order is 1, 3, 4, 2
const INTAKE = 470 * rad; // of the crankshaft after the first cylinder fires: where a valve is open the most
const EXHAUST = 250 * rad;
const CRANK = { y: -4.55, r: 0.95, rod: 2.6 };
const PIN = 0.72; // from the pin to the piston's crown
const PIVOT = [-1.35, 3.4];
const ARM = [1.05, 1.35]; // to the roller, to the valve
const ROLLER = 0.2;
const PAD = 0.2;
const CAM = [PIVOT[0] - ARM[0], PIVOT[1] - 0.6 - ROLLER];
const TIP = 0.36; // how far the rocker tips
const HALF = 68 * rad; // of the camshaft: how long before its middle an opening starts
const tipped = (d) => { const u = Math.abs(d) / HALF; return u >= 1 ? 0 : TIP * (0.5 + 0.5 * Math.cos(Math.PI * u)) ** 1.05; };
const near = (a) => a - TAU * Math.round(a / TAU);
const roller = (tip) => [PIVOT[0] - ARM[0] * Math.cos(tip), PIVOT[1] + ARM[0] * Math.sin(tip)];
const pad = (tip) => [PIVOT[0] + ARM[1] * Math.cos(tip), PIVOT[1] - ARM[1] * Math.sin(tip)];

export function createWorld(kit) {
  const { THREE, scene, materials: M, shots, surface, shell, plateGeometry, rodGeometry, turnedGeometry, springGeometry, blockGeometry, gap, lights } = kit;
  const engine = new THREE.Group();
  scene.add(engine);
  const mesh = (geometry, material, at = [0, 0, 0], into = engine) => {
    const one = new THREE.Mesh(geometry, material);
    one.position.set(...at);
    one.castShadow = one.receiveShadow = true;
    into.add(one);
    return one;
  };
  const along = (radius, length, material, at, into = engine, options = {}) => {
    const one = mesh(rodGeometry(radius, length, options), material, at, into);
    one.rotation.x = Math.PI / 2;
    return one;
  };
  const outline = (points) => new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const hole = (shape, x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, TAU, true); shape.holes.push(p); return shape; };

  // ---- The cam: where the roller has to be at each angle, seen from the turning cam, less the roller itself.
  const COUNT = 240;
  const way = Array.from({ length: COUNT }, (_, i) => {
    const d = (i / COUNT) * TAU - Math.PI;
    const [x, y] = roller(tipped(d));
    const [dx, dy] = [x - CAM[0], y - CAM[1]];
    return [dx * Math.cos(d) - dy * Math.sin(d), dx * Math.sin(d) + dy * Math.cos(d)];
  });
  const camShape = outline(way.map(([x, y], i) => {
    const [ax, ay] = way[(i + COUNT - 1) % COUNT];
    const [bx, by] = way[(i + 1) % COUNT];
    const l = Math.hypot(bx - ax, by - ay);
    return [x - ((by - ay) / l) * ROLLER, y + ((bx - ax) / l) * ROLLER];
  }));
  const camGeometry = plateGeometry(camShape, 0.46, { bevel: 0.035 });

  // ---- The camshaft and the rockers' shaft.
  const LONG = SPACING * 4 + 0.9;
  const camshaft = new THREE.Group();
  camshaft.position.set(CAM[0], CAM[1], 0);
  engine.add(camshaft);
  along(0.27, LONG, M.steel, [0, 0, 0.1], camshaft);
  const pivot = along(0.2, LONG, M.nickel, [PIVOT[0], PIVOT[1], 0.1]);

  // ---- A rocker: a bar over its shaft, a roller at the cam's end, a round pad at the valve's.
  const rockerShape = (() => {
    const s = new THREE.Shape();
    s.moveTo(-ARM[0] - 0.12, -0.03);
    s.quadraticCurveTo(-ARM[0] - 0.16, 0.2, -ARM[0] + 0.02, 0.2);
    s.quadraticCurveTo(-0.55, 0.3, -0.3, 0.36);
    s.quadraticCurveTo(0, 0.46, 0.3, 0.36);
    s.quadraticCurveTo(0.7, 0.26, ARM[1], 0.2);
    s.absarc(ARM[1], 0, PAD, Math.PI / 2, -Math.PI / 2, true);
    s.quadraticCurveTo(0.8, -0.16, 0.36, -0.28);
    s.quadraticCurveTo(0, -0.42, -0.34, -0.27);
    s.quadraticCurveTo(-0.7, -0.1, -ARM[0] - 0.12, -0.03);
    return hole(s, 0, 0, 0.21);
  })();
  const rockerGeometry = plateGeometry(rockerShape, 0.4, { bevel: 0.05 });

  // ---- A valve, its head down at y = 0, its stem up to the rocker.
  const TOP = pad(0)[1] - PAD;
  const SEAT = 0.12;
  const stem = TOP - SEAT;
  const valveGeometry = turnedGeometry([[0, 0], [0.44, 0], [0.47, 0.05], [0.45, 0.12], [0.3, 0.2], [0.17, 0.36], [0.105, 0.62], [0.095, 0.9], [0.095, stem - 0.04], [0.07, stem], [0, stem]], { segments: 64 });
  const keeperGeometry = turnedGeometry([[0.1, 0], [0.24, 0], [0.4, 0.07], [0.42, 0.13], [0.4, 0.17], [0.2, 0.17], [0.16, 0.26], [0.1, 0.26]], { segments: 64 });
  const guideGeometry = turnedGeometry([[0.11, 0], [0.2, 0], [0.2, 0.9], [0.44, 0.9], [0.44, 1.0], [0.11, 1.0]], { segments: 48 });
  const FOOT = 1.62; // where the springs stand
  const KEEPER = TOP - 0.42;
  const FREE = KEEPER - FOOT;
  const springs = springGeometry({ radius: 0.33, coils: 6, wire: 0.055, height: FREE });

  const valves = ROW.flatMap((z, i) => [[0.55, INTAKE], [-0.55, EXHAUST]].map(([dz, peak], k) => {
    const hero = i === 0 && k === 0;
    const at = z + dz;
    const cam = mesh(camGeometry, hero ? M.accent : M.brass, [0, 0, at], camshaft);
    const rocker = new THREE.Group();
    rocker.position.set(PIVOT[0], PIVOT[1], at);
    engine.add(rocker);
    mesh(rockerGeometry, M.brushed, [0, 0, 0], rocker);
    along(ROLLER, 0.5, M.nickel, [-ARM[0], 0, 0], rocker);
    const valve = new THREE.Group();
    valve.position.set(0, SEAT, at);
    engine.add(valve);
    mesh(valveGeometry, hero ? M.accent : M.nickel, [0, 0, 0], valve);
    mesh(keeperGeometry, M.steel, [0, KEEPER - SEAT, 0], valve);
    const guide = mesh(guideGeometry, M.bronze, [0, FOOT - 1.0, at]);
    const spring = mesh(springs, M.blued, [0, FOOT, at]);
    return { hero, cam, rocker, valve, guide, spring, peak: (peak + FIRES[i]) / 2 };
  }));

  // ---- The crankshaft, the rods, and the pistons.
  const crank = new THREE.Group();
  crank.position.set(0, CRANK.y, 0);
  engine.add(crank);
  const web = (() => {
    const s = new THREE.Shape();
    s.absarc(0, CRANK.r, 0.42, 0, Math.PI, false);
    s.quadraticCurveTo(-0.5, 0.35, -0.95, -0.2);
    s.absarc(0, 0, 1.2, Math.PI + 0.3, TAU - 0.3, false);
    s.quadraticCurveTo(0.5, 0.35, 0.42, CRANK.r);
    return s;
  })();
  const webGeometry = plateGeometry(web, 0.3, { bevel: 0.05 });
  along(0.34, SPACING * 4 + 1.5, M.steel, [0, 0, -0.25], crank);
  const THROW = [0, Math.PI, Math.PI, 0];
  const rodShape = (() => {
    const s = new THREE.Shape();
    const L = CRANK.rod;
    s.absarc(0, 0, 0.5, Math.PI * 0.8, Math.PI * 2.2, false);
    s.quadraticCurveTo(0.17, 0.8, 0.15, L - 0.45);
    s.absarc(0, L, 0.32, -Math.PI * 0.3, Math.PI * 1.3, false);
    s.quadraticCurveTo(-0.17, 0.8, -0.4, 0.3);
    return hole(hole(s, 0, 0, 0.3), 0, L, 0.17);
  })();
  const rodPlate = plateGeometry(rodShape, 0.34, { bevel: 0.04 });
  const pistonGeometry = turnedGeometry([[0, PIN - 0.32], [0.72, PIN - 0.32], [0.8, -0.42], [0.98, -0.42], [0.98, 0.2], [0.93, 0.2], [0.93, 0.27], [0.98, 0.27], [0.98, 0.36], [0.93, 0.36], [0.93, 0.43], [0.98, 0.43], [0.98, 0.52], [0.93, 0.52], [0.93, 0.58], [0.98, 0.58], [0.98, PIN], [0, PIN]], { segments: 96 });
  const cylinders = ROW.map((z, i) => {
    const arm = new THREE.Group();
    arm.rotation.z = THROW[i];
    arm.position.z = z;
    crank.add(arm);
    for (const s of [-1, 1]) mesh(webGeometry, M.steel, [0, 0, s * 0.42], arm);
    along(0.29, 0.7, M.nickel, [0, CRANK.r, 0], arm);
    const piston = new THREE.Group();
    piston.position.z = z;
    engine.add(piston);
    mesh(pistonGeometry, M.nickel, [0, 0, 0], piston);
    const rod = mesh(rodPlate, M.brass, [0, 0, z]);
    const wrist = along(0.165, 1.5, M.steel, [0, 0, 0], piston);
    return { piston, rod, wrist, angle: THROW[i] };
  });

  // ---- The belt at the back: the wheel of the camshaft has twice the teeth of the crankshaft's.
  const BACK = -SPACING * 2 - 0.75;
  const toothed = (teeth, r, holes) => {
    const s = new THREE.Shape();
    for (let i = 0; i < teeth; i++) for (const [k, d] of [[0, -0.05], [0.22, 0.05], [0.5, 0.05], [0.72, -0.05]]) {
      const a = ((i + k) / teeth) * TAU;
      s[i || k ? "lineTo" : "moveTo"]((r + d) * Math.cos(a), (r + d) * Math.sin(a));
    }
    s.closePath();
    for (let i = 0; i < holes; i++) hole(s, 0.56 * r * Math.cos((i / holes) * TAU), 0.56 * r * Math.sin((i / holes) * TAU), 0.2 * r);
    return plateGeometry(s, 0.34, { bevel: 0.03 });
  };
  const R1 = 0.62;
  mesh(toothed(16, R1, 0), M.brass, [0, 0, BACK], crank);
  mesh(toothed(32, R1 * 2, 5), M.brass, [0, 0, BACK], camshaft);
  const belt = (() => {
    const [dx, dy] = [CAM[0], CAM[1] - CRANK.y];
    const far = Math.hypot(dx, dy);
    const lean = Math.atan2(dy, dx);
    const spread = Math.acos((R1 * 2 - R1) / far); // the straight runs touch both wheels here
    const loop = (grow) => {
      const points = [];
      for (let i = 0; i <= 40; i++) { const a = lean - spread + (2 * spread * i) / 40; points.push([dx + (R1 * 2 + grow) * Math.cos(a), dy + (R1 * 2 + grow) * Math.sin(a)]); }
      for (let i = 0; i <= 40; i++) { const a = lean + spread + ((TAU - 2 * spread) * i) / 40; points.push([(R1 + grow) * Math.cos(a), (R1 + grow) * Math.sin(a)]); }
      return points.map(([x, y]) => new THREE.Vector2(x, y));
    };
    const s = new THREE.Shape(loop(0.17));
    s.holes.push(new THREE.Path(loop(0.06).reverse()));
    return mesh(plateGeometry(s, 0.4, { bevel: 0.02 }), M.rubber, [0, CRANK.y, BACK]);
  })();

  // ---- The housing, all of it clear: four cylinders, and the head with the valves in it.
  const clear = { reflection: 0.6 };
  const sleeve = turnedGeometry([[1.01, -3.1], [1.17, -3.1], [1.17, 0], [1.01, 0]], { segments: 96 });
  for (const z of ROW) shell(sleeve, engine, clear).position.set(0, 0, z);
  shell(blockGeometry(2.7, FOOT - 0.16, SPACING * 4 + 0.2, { bevel: 0.12 }), engine, { ...clear, strength: 0.7 }).position.set(0, (FOOT + 0.1) / 2, 0);

  surface({ y: CRANK.y - 1.37, radius: 13 });
  lights.key.target.position.set(0, 0.6, 1);
  const Z = ROW[0] + 0.55; // the front valve
  const aim = shots([
    { at: 0, azimuth: 0.8, elevation: 0.24, distance: 44.5, target: [-1.45, -1.2, 0] },
    { at: 0.05, move: 2.7, azimuth: 0.7, distance: 38.5 },
    { at: 2.8, cut: true, azimuth: 0.3, elevation: 0.12, distance: 10, target: [CAM[0] + 0.3, CAM[1] + 0.32, Z], surface: 0 },
    { at: 2.85, move: 2.5, azimuth: 0.18, distance: 9.4 },
    { at: 5.4, move: 1.3, azimuth: 0.1, elevation: 0.1, distance: 15.5, target: [-1.2, 2.95, Z] },
    { at: 7.5, move: 1.2, azimuth: 0.2, elevation: 0.05, distance: 18.5, target: [-0.85, 1.25, Z] },
    { at: 10.5, move: 1.4, azimuth: 0.34, elevation: 0.1, distance: 14.5, target: [-0.6, 1.75, Z] },
    { at: 12.5, move: 1.48, azimuth: 0.8, elevation: 0.24, distance: 44.5, target: [-1.45, -1.2, 0], surface: 1 },
  ], { drift: 0 });

  const front = valves[0];
  const zero = front.peak - turned(PEAK);
  return {
    update(t) {
      aim(t);
      const cam = turned(t) + zero;
      const turn = cam * 2;
      camshaft.rotation.z = -cam;
      for (const one of valves) {
        const d = near(cam - one.peak);
        const tip = tipped(d);
        one.cam.rotation.z = one.peak;
        one.rocker.rotation.z = -tip;
        const drop = pad(0)[1] - pad(tip)[1];
        one.valve.position.y = SEAT - drop;
        one.spring.scale.y = (FREE - drop) / FREE;
      }
      crank.rotation.z = -turn;
      for (const { piston, rod, angle } of cylinders) {
        const a = turn + angle;
        const x = CRANK.r * Math.sin(a);
        const y = CRANK.y + CRANK.r * Math.cos(a);
        const pin = y + Math.sqrt(CRANK.rod ** 2 - x ** 2);
        piston.position.y = pin;
        rod.position.set(x, y, rod.position.z);
        rod.rotation.z = Math.atan2(x, pin - y);
      }
    },
    anchors: {}, callouts: [], texts: [],
    claims: [
      { at: 3.2, until: 12.2, says: "The cam and the rocker's roller touch", holds: () => gap(front.cam, front.rocker) < 0.03 },
      { at: PEAK, says: "The front valve is open", holds: () => front.valve.position.y < SEAT - 0.4 },
      { at: 12.6, says: "The front valve is shut", holds: () => front.valve.position.y > SEAT - 0.03 },
    ],
    parts: {
      cams: valves.map((v) => v.cam), rockers: valves.map((v) => v.rocker), valves: valves.map((v) => v.valve), springs: valves.map((v) => v.spring),
      pistons: cylinders.map((c) => c.piston), rods: cylinders.map((c) => c.rod), crank, belt, pivot,
    },
    contacts: [["cams", "rockers"], ["rockers", "valves"], ["rockers", "pivot"], ["valves", "springs"], ["pistons", "rods"], ["rods", "crank"], ["belt", "crank"], ["belt", "cams"]],
    sounds: [],
  };
}
