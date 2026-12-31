// A coin a day: a piece of an ordinary video, with its captions. A piggy bank with a window cut in its side stands full;
// the coins fly out through the slot, and it fills again: one coin, a week of them, a month, a year. Every coin is there,
// 365 of them. It ends as full as it began, so the clip runs in a circle.
export const seconds = 14;
export const captions = [
  { at: 0, text: "One coin a day" },
  { at: 2.7, text: "After one week" },
  { at: 5.2, text: "After one month" },
  { at: 7.8, text: "After one year" },
  { at: 10.9, text: "Small change adds up" },
];
export const labels = { week: "coins", month: "coins", year: "coins" };
const [WEEK, MONTH, YEAR, SUM] = [2.7, 5.2, 7.8, 10.9];
const [WEEK_COINS, MONTH_COINS, YEAR_COINS] = [7, 30, 365];
const OUT = [0.4, 1.35]; // the coins leave

const clamp = (v) => Math.min(1, Math.max(0, v));

export function createWorld(kit) {
  const { THREE, scene, surface, shots, timing, easeInOut, lerp } = kit;
  const { drawing, curve, hash, mix, CUBE } = kit.style;
  timing.labels = { ...labels, ...timing.labels };

  // ---- The shelf, and on it the pig: a hollow body with a window in its side, a slot on its back.
  const shelf = drawing();
  shelf.box((x, y, z) => (z % 7 === 0 ? "honey.2" : hash(Math.floor(x / 9), z) < 0.3 ? "honey.0" : "honey"), [-25, 0, -14], [25, 1, 14]);
  scene.add(shelf.thing());

  const pig = new THREE.Group();
  scene.add(pig);
  const MID = 18; // the row of the body's middle
  const FLOOR = 10; // the row the coins lie on
  const LEVEL = 6; // the coins reach as far as this toward the viewer
  const inBody = (x, y, z, [a, b, c]) => (x / a) ** 2 + ((y - MID) / b) ** 2 + (z / c) ** 2 < 1;
  const HOLLOW = [17.4, 10.9, 10.9];
  const hole = (x, y, r = 1) => ((x - 2) / 14) ** 2 + ((y - MID) / 9.6) ** 2 < r;
  const body = drawing();
  body.ball("rose", [0, MID, 0], [19, 12.5, 12.5]);
  for (const x of [-10, 10]) for (const z of [-6, 6]) body.box("rose", [x - 2, 2, z - 2], [x + 2, 9, z + 2]).box("rose.2", [x - 2, 2, z - 2], [x + 2, 3, z + 2]);
  body.turned("rose.0", [-22, MID - 2, 0], [[5, 0], [5, 5]], { axis: "x" });
  body.paint.where("rose.2", (x, y, z) => x <= -21 && Math.abs(y - (MID - 2)) <= 1 && Math.abs(Math.abs(z) - 2) < 0.6);
  for (const z of [-7, 6]) body.plate("rose.2", [[-15.5, MID + 8], [-8, MID + 10], [-14.5, MID + 17]], z, z + 1);
  body.tube("rose.2", curve([[18, MID + 1, 0], [21, MID + 3, 0], [23, MID + 1, 1], [21.5, MID - 1, 1], [20.5, MID + 1.5, 2], [23, MID + 4.5, 1]]), 0.9);
  body.paint.where("ink", (x, y, z) => x >= -15 && x <= -14 && y >= MID + 1 && y <= MID + 3 && z > 5);
  body.paint.where("chalk", (x, y, z) => x === -14 && y === MID + 3 && z > 5);
  body.carve.where((x, y, z) => y >= FLOOR && inBody(x, y, z, HOLLOW));
  body.carve.where((x, y, z) => z > 1 && y >= FLOOR && hole(x, y));
  body.paint.where("rose.0", (x, y, z) => z > 1 && y >= FLOOR - 1 && hole(x, y, 1.22));
  // What is behind the coins is light, so they stand out.
  body.paint.where("rose.0", (x, y, z) => inBody(x, y, z, HOLLOW.map((r) => r + 1.2)) && z < 6 && y < MID + 11);
  body.paint.where("rose.2", (x, y, z) => y >= MID + 11 && Math.abs(x) <= 4 && Math.abs(z) <= 1);
  body.carve.box([-2, MID + 10, 0], [2, MID + 13, 0]);
  pig.add(body.thing({ ground: false }));

  // ---- Every coin's own place: three cubes by three, one cube thick, in layers, a heap that is higher in the middle.
  const places = [];
  for (let y = FLOOR; y < MID + 9; y++) {
    const [sx, sz] = [(y * 2) % 3, y % 2];
    for (let x = -18 + sx; x <= 18; x += 3) for (let z = LEVEL - 1 - sz; z >= -11; z -= 3) {
      const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      if (corners.every(([dx, dz]) => inBody(x + dx, y, z + dz, HOLLOW))) places.push({ x, y, z });
    }
  }
  // The first week's seven lie in two rows, with gaps, so one can count them.
  const week = [[-4, -1], [2, 5], [8, -1], [-4, 5], [2, -1], [-10, -1], [5, 2]];
  const early = ({ x, y, z }) => (y === FLOOR ? week.findIndex(([wx, wz]) => wx === x && wz === z) : -1);
  const rank = (at) => (early(at) < 0 ? later(at) : early(at) - 100);
  const later = ({ x, y, z }) => y + 0.11 * Math.abs(x) + 0.05 * (LEVEL - z) + 0.8 * hash(x, y, z);
  places.sort((a, b) => rank(a) - rank(b));
  if (places.length < YEAR_COINS) throw new Error(`Only ${places.length} coins fit in the pig.`);
  const coins = places.slice(0, YEAR_COINS);
  const owner = new Map();
  const heap = drawing();
  coins.forEach(({ x, y, z }, i) => {
    heap.box("sun", [x - 1, y, z - 1], [x + 1, y, z + 1]);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) owner.set(`${x + dx},${y},${z + dz}`, i);
  });
  const TONES = ["sun", "sun.0", "sun.2", "sun", "tangerine.0"];
  const tone = coins.map(({ x, y, z }) => TONES[(((x - z) / 3 + 2 * y) % 5 + 5 | 0) % 5]);
  const pile = heap.thing({ ground: false });
  pig.add(pile);

  // ---- The coins on their way, on edge, so they go through the slot.
  const coin = drawing().box("sun", [-1, 0, 0], [1, 2, 0]);
  coin.paint.box("sun.0", [0, 1, 0], [0, 1, 0]);
  const flying = Array.from({ length: 20 }, () => { const one = coin.thing({ ground: false }); pig.add(one); return one; });
  const SKY = 68; // above the frame in every shot
  const FALL = 0.45;
  // When each coin comes to rest: one, then a week's, a month's, a year's.
  const YEAR_FALL = [YEAR + FALL, YEAR + 2.55];
  const rest = (i) => {
    if (i === 0) return 2.15;
    if (i < WEEK_COINS) return WEEK + FALL + 0.14 * (i - 1);
    if (i < MONTH_COINS) return MONTH + FALL + 0.038 * (i - WEEK_COINS);
    return lerp(YEAR_FALL[0], YEAR_FALL[1], ((i - MONTH_COINS) / (YEAR_COINS - MONTH_COINS)) ** 0.9);
  };
  const rests = coins.map((_, i) => rest(i));
  const TRIPS = coins.map((_, i) => i).filter((i) => i < MONTH_COINS || i % 11 === 0);
  const lie = (t) => { let n = 0; while (n < YEAR_COINS && rests[n] <= t) n++; return n; };

  surface({ y: 0, radius: 17 });
  const whole = { azimuth: -0.3, elevation: 0.2, distance: 26.5, target: [0, 3.45, 0] };
  const aim = shots([
    { at: 0, ...whole },
    { at: 0.1, move: 2.5, distance: 25.5, azimuth: -0.22 },
    { at: WEEK, cut: true, azimuth: -0.06, elevation: 0.3, distance: 20.4, target: [0.1, 3.05, 0] },
    { at: WEEK + 0.1, move: 2.3, distance: 19.6, azimuth: 0.02 },
    { at: MONTH, move: 2.5, distance: 20.2, azimuth: 0.1, elevation: 0.24 },
    { at: YEAR, cut: true, azimuth: -0.1, elevation: 0.18, distance: 25.5, target: [0, 3.45, 0] },
    { at: YEAR + 0.1, move: 2.9, azimuth: -0.2 },
    { at: SUM, move: 3.08, ...whole },
  ], { drift: 0 });

  return {
    update(t) {
      aim(t);
      const leaving = easeInOut(OUT[0], OUT[1], t);
      const n = t < rests[0] ? Math.round(YEAR_COINS * (1 - leaving)) : lie(t);
      pile.change(n + 1, (x, y, z) => { const i = owner.get(`${x},${y},${z}`); return i < n ? tone[i] : null; });

      let free = 0;
      const put = (x, y, z) => { const one = flying[free++]; if (!one) return; one.visible = true; one.position.set(x * CUBE, y * CUBE, z * CUBE); };
      for (const i of TRIPS) {
        const p = (t - rests[i] + FALL) / FALL;
        if (p < 0 || p >= 1) continue;
        const { x, y, z } = coins[i];
        const high = lerp(SKY, y, 0.6 * p + 0.4 * p * p);
        const aside = clamp((MID + 8 - high) / (MID + 8 - y + 0.01));
        put(x * aside, high, z * aside);
      }
      for (let k = 0; k < 16; k++) {
        const p = (t - OUT[0] - k * 0.055) / 0.55;
        if (p <= 0 || p >= 1) continue;
        const high = lerp(lerp(MID, FLOOR, k / 15), SKY, p);
        put(high < MID + 8 ? 6 * (hash(k, 3) - 0.5) * (1 - p) : 0, high, 0);
      }
      for (let k = free; k < flying.length; k++) flying[k].visible = false;

      // It hops once, glad, when the year is in.
      const hop = clamp((t - SUM - 0.1) / 0.5);
      pig.position.y = 0.42 * Math.sin(Math.PI * hop) + 0.12 * Math.sin(Math.PI * clamp((t - SUM - 0.6) / 0.25));
    },
    anchors: {}, callouts: [], claims: [],
    texts: [
      { kind: "number", text: "week", value: WEEK_COINS, place: "top", from: rests[WEEK_COINS - 1], to: MONTH },
      { kind: "number", text: "month", value: MONTH_COINS, place: "top", from: rests[MONTH_COINS - 1], to: YEAR },
      { kind: "number", text: "year", value: YEAR_COINS, place: "top", from: YEAR_FALL[1] - 0.1, to: 13.75 },
    ],
    parts: { pig },
    sounds: [],
  };
}
