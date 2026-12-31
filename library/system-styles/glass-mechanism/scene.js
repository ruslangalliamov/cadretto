// The starter scene of Glass Mechanism, in three parts that share the video's length: a music box that plays, a
// hydraulic jack that lifts, and a skateboard wheel that comes apart. Everything is built here from scratch with the
// kit's shapes and the style's materials, and moves as in life: the pins lift the teeth, the oil the pump pushes out
// raises the ram. The words are here for the starter only: a video's own are in "labels" in scenes.json.
const WORDS = { comb: "Comb", load: "Load", "load.up": "Rises", "load.held": "Holds", balls: "Seven balls" };
const TAU = Math.PI * 2;

export function createWorld(kit) {
  const { THREE, timing, scene, surface, shots, lights } = kit;
  timing.labels = { ...WORDS, ...timing.labels };
  const part = timing.duration / 3;
  const anchors = { comb: new THREE.Vector3(), load: new THREE.Vector3(), balls: new THREE.Vector3() };
  const parts = [musicBox(kit, anchors), jack(kit, anchors, part / 4), wheel(kit, anchors)];
  for (const { group } of parts) scene.add(group);
  surface({ y: 0, radius: 9 });
  lights.key.target.position.set(0, 2, 0);
  const aim = shots([
    { at: 0, azimuth: 0.66, elevation: 0.36, distance: 33, target: [-0.1, 1.6, 0.7] },
    { at: part * 0.26, move: part * 0.6, azimuth: 0.26, elevation: 0.76, distance: 14, target: [-0.05, 1.7, 0.6], surface: 0 },
    { at: part, cut: true, azimuth: 0.34, elevation: 0.16, distance: 29, target: [0.1, 3.2, 0], surface: 1 },
    { at: part + 0.01, move: part, azimuth: 0.12, distance: 27.5 },
    { at: 2 * part, cut: true, azimuth: 0.3, elevation: 0.3, distance: 19, target: [0, 2.1, 0] },
    { at: 2 * part + part * 0.08, move: part * 0.4, azimuth: 0.05, elevation: 0.36, distance: 29, target: [0, 4.8, 0] },
    { at: 2 * part + part * 0.56, move: part * 0.28, azimuth: -0.1, elevation: 0.62, distance: 11, target: [0, 6.3, 0], surface: 0 },
  ], { drift: 0.4 });
  const shown = (anchor, label, n, from, more = {}) => ({ anchor, label, at: n * part + from, until: (n + 1) * part, ...more });
  return {
    update(t) {
      const now = Math.min(Math.floor(t / part), 2);
      aim(t);
      parts.forEach(({ group, pose }, i) => {
        group.visible = i === now;
        pose(Math.min(Math.max(t - i * part, 0), part - 0.001), part);
      });
    },
    anchors,
    callouts: [
      shown("comb", "comb", 0, part * 0.55, { dx: 60, dy: 190, place: "below" }),
      shown("load", "load", 1, 0, { dx: 30, dy: -150, states: ["held", "up"], state: (t) => (parts[1].pushes(t - part) ? "up" : "held") }),
      shown("balls", "balls", 2, part * 0.5, { dx: 110, dy: 260, place: "below" }),
    ],
    claims: [],
    parts: {},
    reveal: { at: 0.35, over: 0.9 },
  };
}

// Puts a part into a group: a mesh that casts and takes shadows.
const adder = (THREE, group) => (geometry, material, at = [0, 0, 0], into = group) => {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(...at);
  mesh.castShadow = mesh.receiveShadow = true;
  into.add(mesh);
  return mesh;
};

// The outline of a gear whose first tooth points along +x.
function gearShape(THREE, teeth, radius, hole, deep = 0.075) {
  const shape = new THREE.Shape();
  for (let i = 0; i < teeth; i++) for (const [k, d] of [[-0.29, -deep], [-0.13, deep], [0.13, deep], [0.29, -deep]]) {
    const a = ((i + k) / teeth) * TAU;
    shape[i || k > -0.29 ? "lineTo" : "moveTo"]((radius + d) * Math.cos(a), (radius + d) * Math.sin(a));
  }
  shape.closePath();
  shape.holes.push(new THREE.Path().absarc(0, 0, hole, 0, TAU, true));
  return shape;
}

// A music box. Its cylinder turns, each pin lifts the tip of one tooth of the comb and lets it go, and the tooth
// rings. A train of gears drives a small fan, whose drag keeps the pace even. The axis of the works lies along z, and
// the whole is turned so that the comb faces the viewer.
function musicBox(kit, anchors) {
  const { THREE, materials: M, shell, blockGeometry, plateGeometry, rodGeometry } = kit;
  const group = new THREE.Group();
  const works = new THREE.Group();
  works.rotation.y = Math.PI / 2;
  works.position.y = 1.55;
  group.add(works);
  const add = adder(THREE, works);
  const along = (radius, length, material, at, into = works, options = {}) => {
    const rod = add(rodGeometry(radius, length, options), material, at, into);
    rod.rotation.x = Math.PI / 2;
    return rod;
  };
  const PACE = 0.8; // radians a second
  const TEETH = 15;
  const PITCH = 0.2;
  const R = 0.9;
  const PIN = 0.97; // from the axis to the end of a pin
  const TIP = 0.95; // from the axis to the tip of a tooth
  const AWAY = Math.acos(TIP / PIN); // the angle at which a pin slips off a tooth
  const place = (k) => (k - (TEETH - 1) / 2) * PITCH;

  // The cylinder, its pins, and its gear. A pin's angle is counted from the comb upwards.
  const cylinder = new THREE.Group();
  works.add(cylinder);
  along(R, TEETH * PITCH + 0.16, M.blued, [0, 0, 0], cylinder, { bevel: 0.03 });
  along(0.12, 4.9, M.nickel, [0, 0, 0.1], cylinder);
  for (const s of [-1, 1]) along(0.4, 0.1, M.brass, [s * 0.36, 0, 2.5], cylinder); // the key it is wound with
  const pinGeometry = rodGeometry(0.034, 0.14, { segments: 16 });
  const TUNE = [7, 10, 12, 5, 9, 14, 3, 7, 11, 2, 6, 9, 4, 8, 13, 1, 5, 10, 0, 7, 12, 3, 8, 11];
  const notes = TUNE.map((tooth, i) => ({ tooth, angle: AWAY - 0.12 - (i / TUNE.length) * TAU }));
  for (const { tooth, angle } of notes) {
    const pin = add(pinGeometry, M.nickel, [-(PIN - 0.07) * Math.cos(angle), (PIN - 0.07) * Math.sin(angle), place(tooth)], cylinder);
    pin.rotation.z = Math.PI / 2 - angle;
  }

  // The gears: the cylinder's drives a pinion with a wheel, and the wheel drives the pinion of the fan.
  const END = -(TEETH * PITCH) / 2 - 0.3;
  const mesh = (from, to, at) => { // turns the gear `to` with `from`, a tooth in a gap on the line between them
    to.turn = at + Math.PI - Math.PI / to.teeth - ((from.turn - at) * from.teeth) / to.teeth;
    to.body.rotation.z = to.turn;
  };
  const gear = (teeth, radius, material, z, into, thick = 0.16) => add(plateGeometry(gearShape(THREE, teeth, radius, 0.08), thick, { bevel: 0.012 }), material, [0, 0, z], into);
  const big = { teeth: 40, body: new THREE.Group() };
  const middle = { teeth: 10, body: new THREE.Group() };
  const last = { teeth: 10, body: new THREE.Group() };
  works.add(big.body, middle.body, last.body);
  gear(40, 1.12, M.brass, END, big.body);
  const [A1, A2] = [0.62, 2.5]; // the directions from a gear to the next
  middle.body.position.set(1.4 * Math.cos(A1), 1.4 * Math.sin(A1), 0);
  gear(10, 0.28, M.steel, END, middle.body, 0.2);
  gear(28, 0.62, M.brass, END - 0.24, middle.body, 0.12);
  along(0.07, 0.9, M.nickel, [0, 0, END - 0.1], middle.body);
  last.body.position.set(middle.body.position.x + 0.842 * Math.cos(A2), middle.body.position.y + 0.842 * Math.sin(A2), 0);
  gear(10, 0.222, M.steel, END - 0.24, last.body, 0.16);
  along(0.05, 1.5, M.nickel, [0, 0, END + 0.35], last.body);
  add(blockGeometry(0.05, 0.62, 0.5), M.copper, [0, 0, END + 0.75], last.body);

  // The comb: a plate cut on a slant, so the low teeth are long and the high ones short.
  const long = (k) => 1.5 - 0.05 * k;
  const back = -2.95;
  const half = (TEETH * PITCH) / 2;
  const plate = new THREE.Shape([[back, -half], [-(TIP + long(0)), -half], [-(TIP + long(TEETH - 1)), half], [back, half]].map(([x, z]) => new THREE.Vector2(x, z)));
  const comb = add(plateGeometry(plate, 0.12), M.brushed, [0, 0, 0]);
  comb.rotation.x = Math.PI / 2;
  add(blockGeometry(0.5, 1.2, half * 2 - 0.3), M.steel, [back + 0.4, -0.66, 0]);
  for (const z of [-1.1, 0, 1.1]) {
    const head = add(rodGeometry(0.15, 0.1), M.blued, [back + 0.32, 0.1, z]);
    add(blockGeometry(0.24, 0.03, 0.04), M.rubber, [0, 0.045, 0], head);
  }
  const teeth = Array.from({ length: TEETH }, (_, k) => {
    const root = new THREE.Group();
    root.position.set(-(TIP + long(k)), 0, place(k));
    works.add(root);
    const tooth = add(blockGeometry(long(k) + 0.1, 0.07, PITCH - 0.035, { bevel: 0.012 }), M.nickel, [long(k) / 2 - 0.05, 0, 0], root);
    return { root, tooth, long: long(k) };
  });

  // The bed, the two walls that carry the shafts, the feet, and the clear cover over it all.
  add(blockGeometry(5.3, 0.24, 4.6, { bevel: 0.05 }), M.brushed, [-0.8, -1.36, -0.1]);
  for (const z of [END - 0.52, half + 0.32]) add(blockGeometry(1.0, 1.6, 0.14), M.steel, [0, -0.46, z]);
  for (const [x, z] of [[-3.1, -2.0], [-3.1, 1.8], [1.5, -2.0], [1.5, 1.8]]) add(rodGeometry(0.22, 0.14), M.rubber, [x, -1.49, z]);
  shell(blockGeometry(5.0, 3.1, 4.3, { bevel: 0.14 }), works, { reflection: 0.7, strength: 0.8 }).position.set(-0.8, 0.31, -0.1);

  return {
    group,
    pose(t) {
      const turn = 0.12 + PACE * t;
      cylinder.rotation.z = -turn;
      big.turn = big.body.rotation.z = -turn;
      mesh(big, middle, A1);
      const wheel = { teeth: 28, turn: middle.turn };
      mesh(wheel, last, A2);
      teeth.forEach((one, k) => {
        let lift = 0;
        let since = Infinity; // seconds since a pin let this tooth go
        for (const { tooth, angle } of notes) {
          if (tooth !== k) continue;
          const at = ((((angle + turn) % TAU) + TAU + Math.PI) % TAU) - Math.PI;
          if (at > 0 && at < AWAY) lift = PIN * Math.sin(at);
          else if (at >= AWAY) since = Math.min(since, (at - AWAY) / PACE);
        }
        if (!lift && since < 1.2) lift = 0.13 * Math.exp(-4.5 * since) * Math.cos(TAU * 7 * since);
        one.root.rotation.z = lift / one.long;
        one.tooth.material = since < 0.42 ? M.accent : M.nickel;
      });
      anchors.comb.set(-0.35, works.position.y + 0.06, -back - 0.15);
    },
  };
}

// A hydraulic jack cut down to what works: a tank, a small pump, a large ram, and a ball valve on each side of the
// pump. Oil doesn't squeeze, so what the pump takes from the tank and pushes on is what lifts the ram.
// half: how many seconds the pump goes up, and then down.
function jack(kit, anchors, half) {
  const { THREE, materials: M, shell, liquidLevel, liquidColumn, throughLiquid, flowMarks, blockGeometry, plateGeometry, rodGeometry, turnedGeometry } = kit;
  const group = new THREE.Group();
  const add = adder(THREE, group);
  const RAM = { x: -1.55, r: 0.82 };
  const PUMP = { x: 0.95, r: 0.46, low: 0.35, stroke: 0.9 };
  const TANK = { x: 2.35, r: 0.62 };
  const FLOOR = 1.0; // where the vessels stand on the base
  const BORE = { y: 0.55, r: 0.13 };
  const share = (r) => (PUMP.r / r) ** 2;

  // The base with its channel, and the three vessels, all clear.
  const clear = { reflection: 0.6 };
  shell(blockGeometry(6.0, FLOOR, 2.3, { bevel: 0.1 }), group, clear).position.set(0.3, FLOOR / 2, 0);
  const vessel = ({ x, r }, height, wall) => {
    shell(turnedGeometry([[r + 0.02, 0], [r + wall, 0], [r + wall, height], [r + 0.02, height]], { segments: 96 }), group, clear).position.set(x, FLOOR, 0);
    add(turnedGeometry([[r + 0.03, height - 0.16], [r + wall + 0.09, height - 0.16], [r + wall + 0.09, height + 0.08], [r + 0.03, height + 0.08]], { segments: 96 }), M.steel, [x, FLOOR, 0]);
  };
  vessel(RAM, 2.1, 0.2);
  vessel(PUMP, 1.75, 0.16);
  vessel(TANK, 1.75, 0.1);

  // The oil: in the vessels, in the channel, and round the balls.
  const oil = { liquid: "oil" };
  const pool = ({ x, r }) => { const one = liquidLevel({ radius: r, ...oil }); one.position.set(x, FLOOR, 0); group.add(one); return one; };
  const [under, inside, tank] = [pool(RAM), pool(PUMP), pool(TANK)];
  const line = (points, radius = BORE.r) => {
    const curve = new THREE.CurvePath();
    for (let i = 1; i < points.length; i++) curve.add(new THREE.LineCurve3(new THREE.Vector3(...points[i - 1], 0), new THREE.Vector3(...points[i], 0)));
    const one = liquidColumn({ along: curve, radius, dash: BORE.r, fast: 6, ...oil });
    group.add(one);
    return one;
  };
  const elbow = (from, to) => line([[from, FLOOR], [from, BORE.y], [to, BORE.y], [to, FLOOR]]);
  const suction = elbow(TANK.x, PUMP.x + 0.2);
  const delivery = elbow(PUMP.x - 0.2, RAM.x);
  const balls = [1.72, -0.35].map((x) => {
    const room = liquidLevel({ radius: 0.31, ...oil });
    room.position.set(x, BORE.y - 0.27, 0);
    room.fill(0.54);
    group.add(room);
    return { x: x + 0.1, ball: throughLiquid(add(new THREE.SphereGeometry(0.19, 48, 32), M.nickel, [x, BORE.y, 0])) };
  });

  // The ram with its load, two painted weights.
  const ram = new THREE.Group();
  group.add(ram);
  add(turnedGeometry([[0, 0], [RAM.r, 0], [RAM.r, 0.16], [RAM.r - 0.05, 0.16], [RAM.r - 0.05, 0.3], [RAM.r, 0.3], [RAM.r, 0.5], [0.56, 0.5], [0.56, 2.2], [0, 2.2]], { segments: 96 }), M.blued, [RAM.x, 0, 0], ram);
  add(new THREE.TorusGeometry(RAM.r - 0.05, 0.06, 20, 96).rotateX(Math.PI / 2), M.rubber, [RAM.x, 0.23, 0], ram);
  const weight = turnedGeometry([[0, 0], [1.12, 0], [1.2, 0.08], [1.2, 0.5], [1.12, 0.58], [0.95, 0.58], [0.89, 0.5], [0.5, 0.5], [0.44, 0.58], [0, 0.58]], { segments: 128 });
  for (const y of [2.2, 2.8]) add(weight, M.paintBlue, [RAM.x, y, 0], ram);
  const pull = flowMarks({ along: [0, 1, 0], size: 0.26, fast: 0.6 });
  group.add(pull);

  // The plunger and its lever.
  const plunger = add(turnedGeometry([[0, 0], [PUMP.r, 0], [PUMP.r, 0.4], [0.26, 0.4], [0.26, 2.95], [0, 2.95]], { segments: 96 }), M.accent);
  const PIVOT = [0.02, 4.55];
  const ARM = PUMP.x - PIVOT[0];
  add(blockGeometry(0.34, 3.85, 0.18), M.steel, [PIVOT[0], FLOOR + 1.92, -0.42]);
  const lever = new THREE.Group();
  lever.position.set(...PIVOT, 0);
  group.add(lever);
  const bar = new THREE.Shape();
  bar.absarc(0, 0, 0.24, Math.PI / 2, -Math.PI / 2, false);
  bar.lineTo(2.9, -0.13);
  bar.lineTo(2.9, 0.13);
  bar.closePath();
  add(plateGeometry(bar, 0.16), M.brushed, [0, 0, 0.32], lever);
  add(rodGeometry(0.2, 1.1), M.rubber, [2.75, 0, 0.32], lever).rotation.z = Math.PI / 2;
  add(rodGeometry(0.12, 1.1), M.nickel, [0, 0, -0.02], lever).rotation.x = Math.PI / 2;
  const pin = add(rodGeometry(0.1, 0.8), M.nickel);
  pin.rotation.x = Math.PI / 2;

  const pushes = (t) => Math.floor(t / half) % 2 === 1;
  const PEAK = (PUMP.stroke * Math.PI) / 2 / half; // the plunger's top speed
  return {
    group,
    pushes,
    pose(t) {
      const push = pushes(t);
      const strokes = Math.floor(t / half / 2);
      const p = (t / half) % 1; // through this half of a stroke
      const gone = (1 - Math.cos(Math.PI * p)) / 2;
      const speed = PEAK * Math.sin(Math.PI * p);
      const sent = (strokes + (push ? gone : 0)) * PUMP.stroke;
      const drawn = (strokes + (push ? 1 : gone)) * PUMP.stroke;
      const high = PUMP.low + PUMP.stroke * (push ? 1 - gone : gone);
      plunger.position.set(PUMP.x, FLOOR + high, 0);
      inside.fill(high);
      const rise = 0.3 + sent * share(RAM.r);
      ram.position.y = FLOOR + rise;
      under.fill(rise);
      tank.fill(1.5 - drawn * share(TANK.r));
      const thin = share(BORE.r);
      suction.run({ fill: 1, travel: drawn * thin, speed: push ? 0 : speed * thin });
      delivery.run({ fill: 1, travel: sent * thin, speed: push ? speed * thin : 0 });
      const open = Math.min(1, 6 * Math.sin(Math.PI * p));
      balls.forEach(({ x, ball }, i) => { ball.position.x = x - 0.18 * ((i === 1) === push ? open : 0); });
      const y = FLOOR + high + 2.75;
      pin.position.set(PUMP.x, y, 0.1);
      lever.rotation.z = Math.atan((y - PIVOT[1]) / ARM);
      pull.position.set(RAM.x - 1.55, 3.0 + rise, 0);
      pull.run({ travel: sent * share(RAM.r), speed: push ? speed * share(RAM.r) : 0 });
      anchors.load.set(RAM.x, ram.position.y + 3.3, 0.9);
    },
  };
}

// A skateboard's wheel on its axle, which comes apart upwards into what it is made of, down to the balls.
function wheel(kit, anchors) {
  const { THREE, materials: M, turnedGeometry, plateGeometry, rodGeometry, easeInOut } = kit;
  const group = new THREE.Group();
  const add = adder(THREE, group);
  const piece = (up, first) => { const one = new THREE.Group(); one.userData = { up, first }; group.add(one); return one; };
  const turned = (points, material, into, y = 0) => add(turnedGeometry(points, { segments: 128 }), material, [0, y, 0], into);
  const tube = (inner, outer, height) => [[inner, 0], [outer, 0], [outer, height], [inner, height]];

  // The axle on its hanger stands still. The rest goes up, the top piece first. up: how far.
  turned([[0, 0], [1.15, 0], [1.2, 0.1], [0.85, 0.35], [0.55, 0.75], [0.5, 0.95], [0, 0.95]], M.paintBlack, group);
  turned([[0, 0.9], [0.3, 0.9], [0.3, 3.1], [0.25, 3.15], [0.25, 3.75], [0.2, 3.82], [0, 3.82]], M.nickel, group);
  for (let i = 0; i < 9; i++) add(new THREE.TorusGeometry(0.25, 0.028, 10, 64).rotateX(Math.PI / 2), M.steel, [0, 3.22 + i * 0.065, 0]);

  const washer = piece(0.35, 5);
  turned(tube(0.31, 0.5, 0.07), M.brass, washer, 0.95);

  // A bearing: two rings, seven balls between them, and a lid.
  const bearing = (y, up, first) => {
    const one = piece(up, first);
    turned([[0.8, 0], [0.98, 0], [0.98, 0.44], [0.8, 0.44], [0.8, 0.32], [0.76, 0.22], [0.8, 0.12]], M.nickel, one, y);
    turned([[0.32, 0], [0.5, 0], [0.5, 0.12], [0.54, 0.22], [0.5, 0.32], [0.5, 0.44], [0.32, 0.44]], M.nickel, one, y);
    const race = new THREE.Group();
    race.position.y = y + 0.22;
    one.add(race);
    for (let i = 0; i < 7; i++) add(new THREE.SphereGeometry(0.15, 48, 32), M.accent, [0.65 * Math.cos((i / 7) * TAU), 0, 0.65 * Math.sin((i / 7) * TAU)], race);
    return race;
  };
  const low = bearing(1.02, 1.0, 4);

  const tyre = piece(2.3, 3);
  const round = (y, from) => Array.from({ length: 13 }, (_, i) => { const a = from + (i / 12) * (Math.PI / 2); return [1.5 + 0.52 * Math.cos(a), y + 0.52 * Math.sin(a)]; });
  turned([[1.2, 0.1], [1.38, 0.02], ...round(0.52, -Math.PI / 2), ...round(1.48, 0), [1.38, 1.98], [1.2, 1.9]], M.plasticWhite, tyre, 1.0);
  turned([[0.99, 0], [1.21, 0.08], [1.21, 1.92], [0.99, 2.0], [0.99, 1.52], [0.8, 1.5], [0.8, 0.5], [0.99, 0.48]], M.plasticBlue, tyre, 1.0);

  const high = bearing(2.54, 3.75, 2);
  const lid = piece(4.55, 1);
  turned([[0.52, 0], [0.8, 0], [0.8, 0.05], [0.52, 0.05]], M.blued, lid, 2.98);
  const top = piece(5.0, 0.5);
  turned(tube(0.31, 0.5, 0.07), M.brass, top, 3.04);
  const nut = piece(5.5, 0);
  const hex = new THREE.Shape(Array.from({ length: 6 }, (_, i) => new THREE.Vector2(0.52 * Math.cos((i / 6) * TAU), 0.52 * Math.sin((i / 6) * TAU))));
  hex.holes.push(new THREE.Path().absarc(0, 0, 0.27, 0, TAU, true));
  add(plateGeometry(hex, 0.36, { bevel: 0.04 }), M.steel, [0, 3.3, 0], nut).rotation.x = Math.PI / 2;

  const pieces = [washer, low.parent, tyre, high.parent, lid, top, nut];
  return {
    group,
    pose(t, part) {
      const start = part * 0.1;
      const each = part * 0.03;
      for (const one of pieces) {
        const { up, first } = one.userData;
        const from = start + first * each;
        one.position.y = up * easeInOut(from, from + part * 0.34, t);
      }
      nut.rotation.y = -8 * easeInOut(start, start + part * 0.34, t);
      tyre.rotation.y = 2.4 * t;
      low.rotation.y = high.rotation.y = 0.95 * t;
      anchors.balls.set(0, high.parent.position.y + 2.86, 0.72);
    },
  };
}
