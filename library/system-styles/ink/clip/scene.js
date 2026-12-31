// How a bee tells the hive where the flowers are: a piece of an ordinary video, with its captions. Each phrase is a page
// of its own: the bee at a flower, its dance on the comb, the angle of the dance, the same angle outside between the
// sun and the flowers, and the way there. Then the flower is drawn again, so the clip runs in a circle.
export const seconds = 14;
export const captions = [
  { at: 0, text: "A bee found flowers" },
  { at: 2.6, text: "At home she dances" },
  { at: 5.2, text: "Up means the sun" },
  { at: 7.6, text: "The tilt shows where" },
  { at: 11.3, text: "The hive flies there" },
];
const PAGES = [0, 2.6, 5.2, 9.1, 11.3, 13.2];
const TILT = 38; // degrees between the sun and the flowers, the same on the comb and outside

export function createWorld(kit) {
  const { sheet, thing, curve, oval, limb, toward, round, steps, clamp, lerp, smooth, wander } = kit.style;
  const glide = (t, at, over) => smooth(clamp((t - at) / over));
  const rad = Math.PI / 180;

  // ---- A bee from the side, about 520 px long, looking right, its middle at zero.
  function flier(page, t, { at, over = 1, x, y, turn = 0, scale = 1, wash = true, seed = 1 }) {
    const beat = Math.floor(t * 15) % 2;
    // The far wing, the body, the near wing: the wings are two strokes of one beat.
    const wing = (far) => {
      const lift = beat ? -14 : 34;
      const [bx, by] = far ? [30, -84] : [-4, -80];
      return curve([[bx, by], [bx - 40 + lift, by - 130], [bx - 130 + lift * 2, by - 236], [bx - 220 + lift * 2, by - 232], [bx - 214 + lift, by - 140], [bx - 110, by - 40]], true);
    };
    thing(page, { at, over: over * 0.8, x, y, turn, scale, seed: seed + 1 }, (pen) => {
      pen.shape(wing(true), { w: 5, color: "thin" });
      pen.line([[24, -98], [-60, -200], [-150, -270]], { w: 4, color: "thin" });
    });
    thing(page, { at, over, x, y, turn, scale, seed: seed + 2 }, (pen) => {
      // Legs hang down, a ball of pollen on the last one.
      for (const [lx, a, b] of [[74, 104, 150], [30, 44, 96], [-16, -34, 30]]) pen.shape(limb([[lx, 60, 12], [a, 116, 10], [b - 40, 168, 6], [b - 20, 196, 4]]), { w: 5 });
      const pollen = oval(-36, 134, 34, 28);
      pen.shape(pollen, { w: 6 });
      const tail = "M -10 -66 C -90 -112 -210 -92 -262 -10 C -282 30 -276 56 -258 66 C -200 104 -80 104 -8 60 Z";
      pen.shape(tail, { w: 8 });
      for (const k of [0, 1, 2]) {
        const bx = -78 - k * 66;
        const h = [88, 82, 58][k];
        const band = curve([[bx, 8 - h - 6], [bx - 30, 8 - h + 2], [bx - 44, 10], [bx - 24, 8 + h], [bx + 4, 8 + h + 4], [bx - 14, 10]], true);
        pen.hatch(band, { tone: 1, angle: 82, gap: 6, w: 4.6, cross: 0.3 });
      }
      pen.line([[-262, 26], [-296, 38]], { w: 8 });
      const chest = curve([[-26, -52], [6, -96], [62, -102], [108, -62], [112, 6], [74, 62], [10, 68], [-24, 22]], true);
      pen.shape(chest, { w: 8 });
      pen.hatch(chest, { tone: round(40, -16, 84, 84, 1), angle: -40, gap: 11, w: 3.6 });
      for (let i = 0; i < 13; i++) {
        const a = (200 + i * 14) * rad;
        pen.line([[42 + 74 * Math.cos(a), -18 + 82 * Math.sin(a)], [42 + 92 * Math.cos(a + 0.12), -18 + 102 * Math.sin(a + 0.12)]], { w: 4 });
      }
      const head = curve([[104, -58], [150, -76], [196, -44], [204, 10], [172, 48], [124, 42], [98, 0]], true);
      pen.shape(head, { w: 8 });
      const eye = curve([[144, -46], [172, -52], [188, -22], [184, 12], [160, 14], [142, -14]], true);
      pen.hatch(eye, { tone: 1, angle: 70, gap: 5, w: 4.4, cross: 0.4 });
      pen.shape([[172, -36], [180, -30], [176, -22], [169, -28]], { w: 2, clear: true });
      pen.line(curve([[168, -66], [186, -116], [232, -128], [262, -104]]), { w: 7 });
      pen.line(curve([[184, -52], [214, -92], [262, -92], [286, -62]]), { w: 7 });
      pen.line(curve([[186, 42], [204, 74], [198, 106]]), { w: 7 });
      if (wash) pen.when(3, () => pen.wash(tail, "ochre", { x: 8, y: -4 }));
    });
    thing(page, { at: at + 0.1, over: over * 0.8, x, y, turn, scale, seed: seed + 3 }, (pen) => {
      const near = wing(false);
      pen.shape(near, { w: 6 });
      const lift = beat ? -14 : 34;
      pen.line([[-10, -92], [-90 + lift, -190], [-190 + lift * 2, -286]], { w: 4 });
      pen.line([[-60 + lift * 0.5, -150], [-130 + lift, -170], [-204 + lift, -210]], { w: 4 });
    });
  }

  // A bee from above, about 250 px long, its head up, its middle at zero.
  function walker(page, t, { at, over = 0.8, x, y, turn = 0, scale = 1, wag = 0, wash = false, seed = 1 }) {
    thing(page, { at, over, x, y, turn, scale, seed }, (pen) => {
      const go = Math.sin(t * 16) * 9 * (wag ? 1 : 0.25);
      for (const s of [-1, 1]) for (const [ly, a, b, k] of [[-46, 62, -88, 1], [-20, 78, -8, -1], [2, 72, 66, 1]]) pen.line([[s * 22, ly], [s * a, ly + (b - ly) * 0.35 + go * k * s], [s * (a + 20), b + go * k * s]], { w: 7 });
      pen.place({ turn: wag, about: [0, -30] }, () => {
        const tail = "M -30 0 C -58 26 -58 96 0 142 C 58 96 58 26 30 0 C 14 -8 -14 -8 -30 0 Z";
        pen.shape(tail, { w: 7 });
        for (const [y0, r] of [[24, 46], [58, 46], [92, 34]]) pen.hatch(curve([[-r, y0], [0, y0 + 8], [r, y0], [r - 4, y0 + 17], [0, y0 + 26], [-r + 4, y0 + 17]], true), { tone: 1, angle: 86, gap: 5.5, w: 4.4 });
        if (wash) pen.when(3, () => pen.wash(tail, "ochre", { x: 6, y: -4 }));
      });
      pen.shape(oval(0, -34, 40, 42), { w: 7 });
      pen.hatch(oval(0, -34, 40, 42), { tone: round(0, -34, 40, 42, 1), angle: -40, gap: 8 });
      pen.shape(curve([[-34, -92], [0, -108], [34, -92], [30, -72], [0, -66], [-30, -72]], true), { w: 6 });
      for (const s of [-1, 1]) {
        pen.dab(oval(s * 27, -86, 7, 11));
        pen.line(curve([[s * 12, -104], [s * 22, -132], [s * 44, -146]]), { w: 5 });
        pen.shape(curve([[s * 14, -36], [s * 58, 10], [s * 84, 84], [s * 62, 104], [s * 30, 60]], true), { w: 5, clear: false });
      }
    });
  }

  // A flower on its stalk; its middle at x, y.
  function flower(page, t, { at, over = 0.9, x, y, foot, size = 1, seed, wash = null, lean = 0 }) {
    const sway = 5 * Math.sin((t * Math.PI * 2) / 3.5 + seed); // four swings in a clip, so it ends where it starts
    thing(page, { at, over, seed }, (pen) => {
      const stalk = curve([[x + sway, y + 30 * size], [x - 14 * size + sway * 0.5, lerp(y, foot, 0.5)], [x + lean, foot]]);
      pen.line(stalk, { w: 9 });
      const [lx, ly] = [x - 14 * size, lerp(y, foot, 0.62)];
      const leaf = curve([[lx, ly], [lx + 60 * size, ly - 66 * size], [lx + 150 * size, ly - 78 * size], [lx + 96 * size, ly - 14 * size]], true);
      pen.shape(leaf, { w: 6 });
      pen.hatch(leaf, { tone: toward(lx + 40, ly - 70, lx + 90, ly, 0.9), angle: 30, gap: 11 });
      const petals = Array.from({ length: 9 }, (_, i) => {
        const a = i * 40 * rad;
        const [cx, cy] = [x + sway + Math.cos(a) * 92 * size, y + Math.sin(a) * 60 * size];
        return oval(cx, cy, 56 * size, 27 * size, Math.atan2(Math.sin(a) * 0.66, Math.cos(a)) / rad);
      });
      for (const petal of petals) pen.shape(petal, { w: 6 });
      const heart = oval(x + sway, y, 46 * size, 30 * size);
      pen.shape(heart, { w: 7 });
      pen.hatch(heart, { tone: 0.9, angle: 40, gap: 8, cross: 0.6 });
      if (wash) pen.when(3, () => { for (const petal of petals) pen.wash(petal, wash, { x: 5, y: -4, strength: 0.8 }); });
    });
  }

  // The comb: rows of six-sided cells in thin ink, broken off at the edge.
  function comb(page, at, { r = 62, cx = 540, cy = 790, rx = 520, ry = 520 } = {}) {
    thing(page, { at, over: 0.8, seed: 70 }, (pen) => {
      const [dx, dy] = [r * Math.sqrt(3), r * 1.5];
      for (let row = -7; row <= 7; row++) for (let col = -6; col <= 6; col++) {
        const [x, y] = [cx + col * dx + (row % 2 ? dx / 2 : 0), cy + row * dy];
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 > 1 || x < -20 || x > 1100) continue;
        pen.line([0, 1, 2, 3].map((i) => { const a = (30 + i * 60) * rad; return [x + r * Math.cos(a), y + r * Math.sin(a)]; }), { w: 4.5, color: "thin", taper: 0.1 });
      }
    });
  }

  // The dance: straight ahead shaking, round by the right, ahead again, round by the left. Where it is at a time.
  const RUN = 330;
  function dance(t, x, y, turn) {
    const lap = (t / 1.5) % 2;
    const side = lap < 1 ? 1 : -1;
    const u = lap % 1;
    let local;
    let heading;
    if (u < 0.5) { local = [0, RUN / 2 - RUN * (u / 0.5)]; heading = 0; } else {
      const a = (u - 0.5) / 0.5 * Math.PI;
      local = [side * 170 * Math.sin(a), -RUN / 2 * Math.cos(a)];
      heading = side * (90 + ((u - 0.5) / 0.5 - 0.5) * 180);
      if (u < 0.56) heading *= (u - 0.5) / 0.06 * 0.5 + 0.5;
    }
    const [c, s] = [Math.cos(turn * rad), Math.sin(turn * rad)];
    return { x: x + local[0] * c - local[1] * s, y: y + local[0] * s + local[1] * c, turn: heading + turn, wag: u < 0.5 ? 15 * Math.sin(t * 38) : 0 };
  }
  // Its path: the straight run in red, waved, and the two ways round in thin ink.
  function trail(page, at, x, y, turn) {
    thing(page, { at, over: 0.8, x, y, turn, about: [0, 0], seed: 72 }, (pen) => {
      for (const s of [-1, 1]) pen.line(curve(Array.from({ length: 9 }, (_, i) => { const a = (i / 8) * Math.PI; return [s * 170 * Math.sin(a), -RUN / 2 * Math.cos(a)]; })), { w: 6, color: "thin" });
      pen.line(Array.from({ length: 23 }, (_, i) => [i % 2 ? 11 : -11, RUN / 2 - (i / 22) * RUN]), { w: 7, color: "accent", taper: 0.2 });
    });
  }

  function sun(page, t, at, x, y, r) {
    thing(page, { at, over: 0.6, seed: 80 }, (pen) => {
      pen.shape(oval(x, y, r, r), { w: 8 });
      pen.when(2, () => pen.wash(oval(x, y, r, r), "ochre", { x: 6, y: -4 }));
      for (let i = 0; i < 12; i++) {
        const a = i * 30 * rad;
        const far = r + 54 + 10 * Math.sin(steps(t, 6) * 3 + i * 2);
        pen.line([[x + Math.cos(a) * (r + 20), y + Math.sin(a) * (r + 20)], [x + Math.cos(a) * far, y + Math.sin(a) * far]], { w: 7 });
      }
    });
  }
  // The angle between two ways from one point: straight up, and at the tilt.
  function angle(page, at, x, y, r) {
    thing(page, { at, over: 0.5, seed: 82 }, (pen) => {
      const arc = Array.from({ length: 9 }, (_, i) => { const a = (-90 + (TILT * i) / 8) * rad; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
      pen.line(curve(arc), { w: 11, color: "accent" });
      const [ex, ey] = arc[8];
      const a = (TILT + 4) * rad;
      pen.line([[ex - 34 * Math.cos(a - 0.6), ey - 34 * Math.sin(a - 0.6)], [ex, ey], [ex - 34 * Math.cos(a + 0.6), ey - 34 * Math.sin(a + 0.6)]], { w: 10, color: "accent" });
    });
  }
  const dashes = (pen, from, to, color, w = 7) => {
    const n = Math.round(Math.hypot(to[0] - from[0], to[1] - from[1]) / 44);
    for (let i = 0; i < n; i++) pen.line([[lerp(from[0], to[0], i / n), lerp(from[1], to[1], i / n)], [lerp(from[0], to[0], (i + 0.55) / n), lerp(from[1], to[1], (i + 0.55) / n)]], { w, color, taper: 0.1 });
  };
  const tilted = (x, y, r) => [x + r * Math.sin(TILT * rad), y - r * Math.cos(TILT * rad)];

  // A woven hive on its stand, its door at x, y.
  function hive(page, at, x, y, s) {
    thing(page, { at, over: 0.8, x, y, scale: s, about: [0, 0], seed: 84 }, (pen) => {
      const dome = "M -150 60 C -170 -60 -130 -230 0 -240 C 130 -230 170 -60 150 60 Z";
      pen.shape([[-190, 62], [190, 62], [176, 96], [-176, 96]], { w: 7 });
      for (const lx of [-140, 120]) pen.shape([[lx, 96], [lx + 24, 96], [lx + 24, 170], [lx, 170]], { w: 6 });
      pen.shape(dome, { w: 8 });
      for (const [yy, r] of [[-196, 84], [-146, 122], [-94, 144], [-42, 154], [10, 154]]) pen.line(curve([[-r, yy], [0, yy + 18], [r, yy]]), { w: 6 });
      pen.hatch(dome, { tone: toward(-10, -100, 170, 20, 1), angle: 74, gap: 12, bend: 10 });
      pen.shape(curve([[-36, 58], [-34, 14], [0, -8], [34, 14], [36, 58]], true), { w: 6 });
      pen.hatch(curve([[-36, 58], [-34, 14], [0, -8], [34, 14], [36, 58]], true), { tone: 1, angle: 50, gap: 6, w: 4.5, cross: 0.5 });
    });
  }

  // The ground of the last two pages: flat by the hive, and a hill with the flowers on it.
  const HILL = curve([[30, 1296], [300, 1290], [470, 1294], [590, 1210], [680, 1000], [780, 890], [920, 856], [1060, 880]]);
  const HIVE = [330, 1130];
  function land(page, at) {
    thing(page, { at, over: 0.6, seed: 86 }, (pen) => {
      pen.line(HILL, { w: 7 });
      for (const [x, y, l] of [[90, 1324, 120], [430, 1328, 170], [760, 1190, 120], [880, 1040, 100], [800, 1326, 150]]) pen.line([[x, y], [x + l, y + 3]], { w: 4, color: "thin" });
    });
  }

  // ---- The pages.
  function meadow(page, t, at) {
    const hover = 12 * Math.sin(steps(t, 12) * ((Math.PI * 2) / 1.75));
    // Behind her: the sun, two far hills in thin ink with the hive she came from, and the ground with grass on it.
    sun(page, t, at + 0.2, 890, 330, 62);
    thing(page, { at, over: 0.6, seed: 60 }, (pen) => {
      pen.line(curve([[20, 1120], [180, 1050], [360, 1030], [560, 1090], [720, 1150]]), { w: 5, color: "thin" });
      pen.line(curve([[470, 1062], [640, 1000], [820, 985], [1060, 1050]]), { w: 5, color: "thin" });
    });
    hive(page, at + 0.1, 500, 1030, 0.3);
    thing(page, { at: at + 0.1, over: 0.7, seed: 62 }, (pen) => {
      pen.line(curve([[20, 1392], [300, 1384], [640, 1396], [1060, 1386]]), { w: 7 });
      for (const [x, s] of [[70, 0.9], [400, 1], [655, 1.2], [1000, 0.9]]) for (const [dx, h] of [[-26, 46], [-8, 78], [10, 64], [28, 40]]) pen.line(curve([[x + dx * 0.5 * s, 1388], [x + dx * s, 1388 - h * 0.6 * s], [x + dx * 1.7 * s, 1388 - h * s]]), { w: 5 });
    });
    flower(page, t, { at: at + 0.12, x: 520, y: 1210, foot: 1390, size: 0.55, seed: 6, wash: "rose", lean: 10 });
    flower(page, t, { at: at + 0.1, x: 250, y: 1090, foot: 1390, size: 0.8, seed: 5, lean: -20 });
    flower(page, t, { at: at + 0.15, x: 830, y: 900, foot: 1390, size: 1.45, seed: 7, wash: "rose", lean: 30 });
    flier(page, steps(t, 15), { at, x: 440, y: 640 + hover, turn: 12, scale: 1.12, seed: 10 });
  }

  function dancing(page, t, at) {
    comb(page, at - 0.6);
    trail(page, at - 0.2, 540, 800, 0);
    for (const [x, y, turn, k] of [[180, 560, 118, 1], [196, 1030, 66, 2], [900, 580, -112, 3], [880, 1060, -58, 4], [540, 1240, 4, 5]]) walker(page, steps(t + k, 8), { at: at - 0.45 + k * 0.06, x: x + 4 * wander(t * 0.8, k), y, turn: turn + 7 * wander(t * 0.7, k + 9), scale: 0.86, seed: 30 + k });
    walker(page, steps(t, 15), { at: at - 0.5, ...dance(steps(t, 15) - at + 0.1, 540, 800, 0), scale: 1.25, wash: true, seed: 40 });
  }

  function reading(page, t, at) {
    comb(page, at - 0.7, { cy: 860, ry: 450 });
    const tilt = TILT * glide(steps(t, 12), at + 2.5, 0.6);
    // Straight up on the comb stands for the sun.
    sun(page, t, at - 0.3, 540, 330, 58);
    thing(page, { at: at + 0.1, over: 0.6, seed: 73 }, (pen) => dashes(pen, [540, 1090], [540, 450], "ink"));
    thing(page, { at: at - 0.4, over: 0.7, x: 540, y: 1090, turn: tilt, about: [0, 0], seed: 74 }, (pen) => {
      pen.line(Array.from({ length: 33 }, (_, i) => [i % 2 ? 12 : -12, -(i / 32) * 520]), { w: 8, color: "accent", taper: 0.2 });
    });
    const go = ((steps(t, 15) - at) * 0.62) % 1;
    const [c, s] = [Math.sin(tilt * rad), Math.cos(tilt * rad)];
    walker(page, steps(t, 15), { at: at - 0.5, x: 540 + 470 * go * c, y: 1090 - 470 * go * s, turn: tilt, wag: 15 * Math.sin(steps(t, 15) * 38), scale: 1.2, wash: true, seed: 41 });
    angle(page, at + 3, 540, 1090, 330);
  }

  function outside(page, t, at) {
    const [hx, hy] = HIVE;
    const far = tilted(hx, hy, 740);
    land(page, at - 0.35);
    sun(page, t, at - 0.2, hx, 330, 62);
    thing(page, { at: at + 0.2, over: 0.4, seed: 87 }, (pen) => dashes(pen, [hx, 850], [hx, 450], "ink"));
    flower(page, t, { at, x: far[0], y: far[1], foot: 886, size: 0.95, seed: 8, wash: "rose", lean: 4 });
    thing(page, { at: at + 0.6, over: 0.5, seed: 88 }, (pen) => dashes(pen, tilted(hx, hy, 300), tilted(hx, hy, 590), "accent", 10));
    hive(page, at - 0.5, hx, hy, 1);
    angle(page, at + 1.05, hx, hy, 410);
  }

  function leaving(page, t, at) {
    const [hx, hy] = HIVE;
    land(page, -9);
    hive(page, -9, hx, hy, 1);
    for (const [k, x, y, foot, size] of [[0, 786, 547, 886, 0.95], [1, 962, 690, 858, 0.7], [2, 664, 850, 1030, 0.6]]) flower(page, t, { at: k ? at - 0.4 + k * 0.1 : -9, x, y, foot, size, seed: k ? 91 + k : 8, wash: "rose", lean: 4 });
    // One after another they leave the door and fly over to the flowers.
    for (let i = 0; i < 4; i++) {
      const p = (steps(t, 15) - at + 0.5 - i * 0.52) / 1.7;
      if (p <= 0.02 || p >= 1) continue;
      const end = [[690, 470], [880, 610], [590, 770], [730, 440]][i];
      const u = smooth(p);
      const x = lerp(hx + 50, end[0], u);
      const y = lerp(hy - 40, end[1], u) - 210 * Math.sin(Math.PI * u) + 12 * Math.sin(p * 20 + i);
      flier(page, steps(t, 15) + i / 15, { at: -9, x, y, turn: lerp(-48, 26, u), scale: 0.36, seed: 100 + i * 10 });
    }
  }

  const draws = [
    (page, t) => meadow(page, t, -9),
    (page, t) => dancing(page, t, PAGES[1]),
    (page, t) => reading(page, t, PAGES[2]),
    (page, t) => outside(page, t, PAGES[3]),
    (page, t) => leaving(page, t, PAGES[4]),
    (page, t) => meadow(page, t, PAGES[5] - 0.7),
  ];
  return {
    elements: draws.map((draw, i) => ({
      id: `page${i + 1}`, type: "custom", place: { row: 0, rows: 12 }, at: PAGES[i], until: PAGES[i + 1] ?? seconds, enter: "none", exit: "none",
      draw: (node, t, place) => draw(sheet(node, place, t), t),
    })),
    claims: [],
    sounds: [],
  };
}
