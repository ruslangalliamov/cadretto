// The starter scene of Woodblock, in three parts: a kettle cut open at the boil, a walk with a dog past a tree, and a
// phone beside a number and a chart. It shows the manner on a thing, on living figures in a place, and on a gadget
// with the world's own texts. Replace it with the video's scene.
export function createWorld(kit) {
  const { print, moved, area, cluster, cut, inside, fade, glow, shade, hatch, ground, curve, oval, box, rounded, limb, along, sway, pulled, hash, noise, clamp } = kit.style;
  const { duration } = kit.timing;
  // A starter has no scenes.json to keep its words in, so it brings them. A video's words stand there, not here.
  const labels = (kit.timing.labels ??= {});
  for (const [key, words] of Object.entries({ left: "battery left", fri: "Fri", sat: "Sat", sun: "Sun" })) labels[key] ??= words;

  const third = duration / 3;
  // On the frame a cover is cut from, a thing stands alone on the bare sheet.
  const alone = kit.timing.cover === true;
  const captions = kit.frame.captions !== false;
  const parts = [kettle, walk, phone];

  // ---- A kettle cut open: the element glows, bubbles climb, the water rolls, steam leaves by the spout.
  function kettle(sheet, t) {
    if (!alone) {
      area(sheet, "mist.0", box(0, 0, 1080, 1300), { key: 0 });
      ground(sheet, { color: "indigo", hold: 90, to: 700 });
      fade(sheet, "ochre.0", box(0, 800, 1080, 470), [0, 1270], [0, 800]);

      // The table: its top, one block of wood color, and under it the darker board of its front.
      area(sheet, "ochre", box(-10, 1262, 1100, 110), { key: 6 });
      hatch(sheet, box(0, 1272, 1080, 92), { gap: 24, length: 420, bare: 0.5, key: 3, line: "ochre.2", bend: 3, seed: 4 });
      area(sheet, "umber", box(-10, 1364, 1100, 600), { key: 6 });
      hatch(sheet, box(0, 1380, 1080, 540), { gap: 46, length: 460, bare: 0.4, key: 3.5, line: "umber.3", bend: 8, seed: 4 });
      fade(sheet, "umber.3", box(0, 1364, 1080, 560), [0, 1920], [0, 1420]);
      fade(sheet, "umber.3", box(0, 1364, 1080, 50), [0, 1364], [0, 1414], { most: 0.6 });
    }

    // The kettle and its steam are drawn at one size and enlarged as a whole.
    moved(sheet, { x: 22, y: 116, scale: 1.17, about: [518, 1172] }, () => {
      // Steam: puffs that climb from the spout, swell, and thin out, with one line around them all.
      const way = curve([[262, 560], [190, 478], [214, 390], [306, 322], [290, 240], [372, 170]], false);
      const steps = along(way, 6);
      const puffs = Array.from({ length: 11 }, (_, i) => {
        const u = (t / 5.2 + i / 11) % 1;
        const [x, y] = steps[Math.min(steps.length - 1, Math.floor(u * steps.length))];
        const r = (24 + 78 * u) * clamp(u * 9) * clamp((1 - u) * 4);
        return { x: x + sway(t, 16 * u, 3.4, i * 0.3), y, r, i };
      }).filter((puff) => puff.r > 6);
      cluster(sheet, "paper.0", puffs.flatMap(({ x, y, r, i }) => [oval(x, y, r, r * 0.9), oval(x + r * 0.75 * (i % 2 ? 1 : -1), y + r * 0.42, r * 0.62)]), { key: 4 });
      for (const { x, y, r, i } of puffs) if (r > 30) cut(sheet, oval(x, y, r * 0.55, r * 0.5, i % 2 ? 0.5 : 0.62, i % 2 ? 1.05 : 1.2), { key: 3, line: "mist.3" });

      // The shell, the handle behind it, and the lid.
      const grip = limb([[668, 612, 26], [812, 596, 30], [868, 700, 33], [846, 880, 31], [738, 992, 25]]);
      area(sheet, "ink.1", grip);
      shade(sheet, "ink.0", grip, 12, 9);
      const shell = curve([[262, 1112, 0], [286, 860], [330, 646], [318, 604], [232, 556, 0], [300, 524, 0], [690, 524, 0], [708, 646], [752, 860], [778, 1112, 0]]);
      area(sheet, "red", shell, { key: 7 });
      shade(sheet, "red.2", shell, -20, -6);
      shade(sheet, "red.0", shell, 12, 8);
      const lid = curve([[318, 524, 0], [330, 488], [420, 462], [590, 462], [676, 488], [688, 524, 0]]);
      area(sheet, "red.2", lid);
      shade(sheet, "red", lid, -4, -18);
      area(sheet, "ink.1", rounded(462, 424, 88, 42, 16));

      // The inside: air, water let down from deep to pale, and the element at the bottom of it.
      const room = curve([[312, 1010, 0], [330, 860], [372, 652], [366, 590], [324, 562, 0], [650, 562, 0], [664, 652], [704, 860], [726, 1010, 0]]);
      area(sheet, "paper.0", room, { key: 0 });
      const top = (x) => 716 + 9 * Math.sin(x / 34 + t * 5.4) + 7 * Math.sin(x / 19 - t * 4.1);
      inside(sheet, room, () => {
        fade(sheet, "mist", box(280, 540, 480, 200), [0, 540], [0, 740], { most: 0.7 });
        const line = Array.from({ length: 41 }, (_, i) => [290 + i * 12, top(290 + i * 12)]);
        const water = [...line, [780, 1020], [280, 1020]];
        area(sheet, "sea.0", water, { key: 0 });
        fade(sheet, "indigo", water, [0, 1020], [0, 730], { hold: 0.12 });
        cut(sheet, line, { key: 5, ends: [1, 1] });
        cut(sheet, line.map(([x, y]) => [x, y + 17]), { key: 3, line: "paper.0", ends: [1, 1] });
        // The water rolls: up in the middle, down along the walls.
        for (const [side, late] of [[-1, 0], [1, 0.5]]) {
          for (const k of [0, 1]) {
            const u = (t / 2.2 + late + k * 0.5) % 1;
            const roll = oval(518 + side * 104, 850, 66, 92, side * (u - 0.2), side * (u + 0.12));
            cut(sheet, roll, { key: 6, line: "sea.0", ends: [0, 0] });
          }
        }
        // The element: a loop of tube, red hot, its warmth let down into the water.
        const heat = 0.82 + 0.18 * Math.sin(t * 4.4);
        glow(sheet, "paper.0", 518, 966, 230, { most: 0.6 * heat });
        glow(sheet, "red.0", 518, 966, 210, { most: 0.72 * heat });
        const loop = curve([[396, 1030], [392, 976], [414, 940], [448, 934], [478, 962], [518, 984], [558, 962], [588, 934], [622, 940], [644, 976], [640, 1030]], false);
        area(sheet, "red", limb(loop, 15), { key: 5 });
        cut(sheet, loop.map(([x, y]) => [x - 2, y - 4]), { key: 9 * heat, line: "ochre.0", ends: [0.6, 0.6] });
        // Bubbles leave the element small and reach the top large.
        for (let i = 0; i < 26; i++) {
          const u = (t / (1.1 + hash(i, 2) * 0.7) + hash(i, 1)) % 1;
          const x = 400 + ((i * 0.618) % 1) * 238 + sway(t, 9, 0.9, hash(i, 4)) + (((i * 0.618) % 1) - 0.5) * 60 * u;
          const r = (5 + 17 * u) * (0.6 + 0.6 * hash(i, 6));
          const y = 938 - u * (938 - 728);
          area(sheet, "paper.0", oval(x, y, r), { key: 3 });
          if (r > 11) cut(sheet, oval(x, y, r * 0.55, r * 0.55, 0.5, 0.75), { key: 2.5, line: "mist.2" });
        }
      });
      inside(sheet, room, () => {}, { key: 6 });
      // The dry floor under the water: two wires from the element to the plug of the stand.
      const dry = curve([[308, 1030, 0], [730, 1030, 0], [738, 1096, 0], [300, 1096, 0]]);
      area(sheet, "ink.2", dry, { key: 4 });
      for (const x of [396, 640]) {
        area(sheet, "ochre", limb([[x, 1038], [x + (518 - x) * 0.1, 1062], [x + (518 - x) * 0.6, 1066], [x + (518 - x) * 0.72, 1108]], 7), { key: 3 });
        area(sheet, "ochre.2", rounded(x - 22, 1010, 44, 28, 6), { key: 4 });
      }
      const stand = rounded(228, 1112, 584, 62, 20);
      area(sheet, "ink.1", stand, { key: 6 });
      shade(sheet, "ink.0", stand, 0, 12);
      area(sheet, "ochre", oval(752, 1144, 12), { key: 3 });
      // The cut edge of the shell carries the light of the room.
      cut(sheet, curve([[288, 1080], [304, 880], [346, 664]], false), { key: 6, line: "red.0" });
    });
  }

  // ---- A walk: the land goes by at three paces, the two go at a stroll.
  function walk(sheet, t, length) {
    const pace = 190;
    const gone = (t - length / 2) * pace;
    const floor = 1176;
    area(sheet, "paper.0", box(0, 0, 1080, floor), { key: 0 });
    fade(sheet, "rose", box(0, 420, 1080, 480), [0, 880], [0, 430], { hold: 0.1 });
    ground(sheet, { color: "indigo", hold: 130, to: 640 });

    // The land and the two on it stand lower than they are drawn, so the sky has its room.
    moved(sheet, { y: 74 }, () => {
      // Far hills, the nearer ones deeper, each let down to mist at its foot.
      const hills = (name, base, high, wide, share, seed) => {
        const line = Array.from({ length: 93 }, (_, i) => [i * 12 - 12, base - high * noise((i * 12 + gone * share) / wide + 50, seed) - high * 0.16 * noise((i * 12 + gone * share) / 70 + 90, seed)]);
        const hill = [...line, [1100, base + 90], [-20, base + 90]];
        area(sheet, name, hill, { key: 3 });
        fade(sheet, "paper.0", box(0, base - 110, 1080, 210), [0, base + 60], [0, base - 110]);
      };
      hills("mist.1", 850, 250, 330, 0.08, 1);
      hills("mist.2", 920, 170, 210, 0.16, 2);
      // The river: deep at the near bank, pale at the far one, with ripples that drift.
      area(sheet, "sea.0", box(-10, 912, 1100, 200), { key: 3 });
      fade(sheet, "indigo", box(0, 912, 1080, 200), [0, 1112], [0, 940], { most: 0.9 });
      hatch(sheet, box(0, 932, 1080, 170), { gap: 24, length: 130, bare: 1.4, key: 3.5, line: "paper.0", run: -gone * 0.4 + t * 14, bend: 5, seed: 2 });
      // The near bank.
      const bank = Array.from({ length: 38 }, (_, i) => [i * 30 - 20, 1072 - 26 * noise((i * 30 + gone) / 120 + 20, 5)]);
      area(sheet, "leaf", [...bank, [1100, 1190], [-20, 1190]], { key: 4 });
      tree(sheet, t, 196 - gone, 1150);
      // The path under the feet, and the grass before it.
      area(sheet, "ochre.0", box(-10, 1140, 1100, 800), { key: 4 });
      hatch(sheet, box(0, 1156, 1080, 120), { gap: 25, length: 70, bare: 2.4, key: 3, line: "ochre.2", run: -gone, seed: 7 });
      const field = Array.from({ length: 38 }, (_, i) => [i * 30 - 20, 1306 - 24 * noise((i * 30 + gone * 1.25) / 150, 8)]);
      area(sheet, "leaf.2", [...field, [1100, 1930], [-20, 1930]], { key: 5 });
      fade(sheet, "pine.3", box(0, 1330, 1080, 590), [0, 1920], [0, 1380]);
      for (let i = -2; i < 24; i++) {
        const x = i * 56 - ((gone * 1.25) % 56);
        const n = Math.round((x + gone * 1.25) / 56);
        const [y, lean] = [1318 + hash(n, 3) * 50, sway(t, 9, 2.6, n * 0.13) - 6];
        for (const [dx, h] of [[-13, 42], [0, 66], [14, 48]]) cut(sheet, [[x + dx * 0.4, y], [x + dx + lean * 0.4, y - h * 0.55], [x + dx * 1.7 + lean, y - h]], { key: 5, line: "leaf.0", ends: [1, 0] });
      }

      // Leaves come off the crown and go with the wind.
      for (let i = 0; i < 12; i++) {
        const u = (t / 4.6 + hash(i, 11)) % 1;
        const x = 1000 * hash(i, 12) + 120 - u * 230 - gone * 0.6;
        const y = 380 + u * 800;
        const turn = t * 100 * (hash(i, 14) - 0.4) + i * 50;
        moved(sheet, { x: x + sway(t, 24, 1.9, i * 0.2), y, turn, about: [0, 0] }, () => {
          area(sheet, ["ochre", "red", "ochre.2"][i % 3], curve([[-21, 0, 0], [-4, -10], [21, 0, 0], [-4, 10]]), { key: 3 });
          cut(sheet, [[-14, 0], [14, 0]], { key: 2 });
        });
      }
      walker(sheet, t, 420, floor + 8, pace);
    });
  }

  function tree(sheet, t, x, y) {
    const bend = sway(t, 5, 4.2);
    const trunk = curve([[x - 150, y + 20, 0], [x - 76, y - 46], [x - 48, y - 160], [x - 24, y - 340], [x - 44, y - 560], [x + bend, y - 800, 0], [x + 46 + bend, y - 800, 0], [x + 36, y - 560], [x + 74, y - 340], [x + 58, y - 150], [x + 96, y - 40], [x + 178, y + 20, 0]]);
    const limbs = [
      [[x + 14, y - 420, 27], [x + 120, y - 560, 19], [x + 250 + bend, y - 640, 11]],
      [[x, y - 520, 24], [x - 110, y - 640, 16], [x - 230 + bend, y - 700, 9]],
      [[x + 6, y - 640, 20], [x + 90, y - 760, 13], [x + 190 + bend, y - 850, 7]],
    ].map((points) => limb(points));
    cluster(sheet, "umber", [trunk, ...limbs], { key: 5 });
    shade(sheet, "umber.2", trunk, -30, 0);
    hatch(sheet, trunk, { turn: 88, gap: 21, length: 90, bare: 0.8, key: 3.5, line: "umber.3", bend: 5, seed: 3 });
    // The crown: three clouds of leaves, the far one deep, the near one light.
    const crown = (name, seed, count, dx, dy, wide, high) => cluster(sheet, name, Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2;
      const q = 0.62 + 0.38 * hash(i, seed);
      const r = 58 + 38 * hash(i, seed + 1);
      const cx = x + dx + Math.cos(a) * wide * q + sway(t, 5, 3.1, i * 0.17);
      return scallop(cx, y + dy + Math.sin(a) * high * q, r, seed + i);
    }).concat([oval(x + dx, y + dy, wide * 0.8, high * 0.8)]), { key: 4 });
    crown("ochre.2", 21, 13, 40, -850, 330, 130);
    crown("ochre", 41, 12, -150, -780, 210, 105);
    crown("ochre", 61, 11, 260, -735, 200, 96);
    crown("ochre.0", 81, 9, 60, -905, 190, 72);
    // Leaves cut in the crown as short marks.
    for (let i = 0; i < 95; i++) {
      const [a, q] = [hash(i, 91) * 6.28, Math.sqrt(hash(i, 92))];
      const [cx, cy] = [x + 50 + Math.cos(a) * 400 * q + sway(t, 5, 3.1, i * 0.1), y - 822 + Math.sin(a) * 150 * q];
      cut(sheet, [[cx - 13, cy + 5], [cx, cy - 6], [cx + 13, cy + 5]], { key: 3.5, line: i % 3 ? "ochre.3" : "red", ends: [0.2, 0.2] });
    }
  }
  const scallop = (cx, cy, r, seed) => Array.from({ length: 40 }, (_, i) => {
    const a = (i / 40) * Math.PI * 2;
    const q = r * (0.88 + 0.14 * Math.abs(Math.sin(a * 3.5 + seed)));
    return [cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.86];
  });

  // One leg of a step: the foot stands still on the ground as the body goes over it, then swings forward.
  const STEP = 1.24;
  function foot(phase, stride, lift) {
    const u = ((phase % 1) + 1) % 1;
    if (u < 0.6) return { x: stride * (0.5 - u / 0.6), y: 0, turn: u < 0.08 ? -16 * (1 - u / 0.08) : u > 0.44 ? 34 * ((u - 0.44) / 0.16) : 0 };
    const v = (u - 0.6) / 0.4;
    const e = v * v * (3 - 2 * v);
    return { x: stride * (e - 0.5), y: -lift * Math.sin(v * Math.PI), turn: 34 * (1 - v) ** 2 - 16 * v ** 3 };
  }
  // Where a knee is, between a hip and an ankle.
  function knee([hx, hy], [ax, ay], upper, lower, side = 1) {
    const d = Math.min(Math.hypot(ax - hx, ay - hy), upper + lower - 1);
    const a = Math.acos(clamp((upper * upper + d * d - lower * lower) / (2 * upper * d), -1, 1));
    const b = Math.atan2(ay - hy, ax - hx) - side * a;
    return [hx + Math.cos(b) * upper, hy + Math.sin(b) * upper];
  }

  function walker(sheet, t, x, y, pace) {
    const stride = pace * STEP * 0.6;
    const beat = t / STEP;
    const bob = -5 * Math.cos(beat * Math.PI * 4);
    const hip = [x, y - 356 + bob];
    const hand = [x + 128 + sway(beat, 7, 0.5), y - 384 + bob];

    dog(sheet, t, x + 330, y + 4, pace, hand);

    const leg = (phase, name, dark) => {
      const f = foot(phase, stride, 34);
      const turn = f.turn / 57.3;
      // The heel leaves the ground first: the foot turns about its toes.
      const heel = [x + f.x, y - 34 + f.y - Math.max(0, Math.sin(turn)) * 66];
      const mid = knee(hip, heel, 172, 160);
      const shin = limb([[...hip, 44], [...mid, 32], [heel[0], heel[1] - 4, 22]]);
      area(sheet, name, shin, { key: 5 });
      if (dark) shade(sheet, dark, shin, 14, 0);
      const boot = curve([[-24, -26, 0], [22, -26, 0], [30, 2], [74, 14], [78, 32, 0], [-28, 32, 0]]).map(([a, b]) => [heel[0] + a * Math.cos(turn) - b * Math.sin(turn), heel[1] + a * Math.sin(turn) + b * Math.cos(turn)]);
      area(sheet, dark ? "umber.2" : "umber.3", boot, { key: 5 });
    };
    leg(beat + 0.5, "ink.2", null);
    leg(beat, "ink.1", "ink.0");

    const s = [x + 6, y - 640 + bob];
    // The far arm swings behind the coat.
    const back = sway(beat, 1, 1, 0.25);
    area(sheet, "indigo.3", limb([[s[0] + 6, s[1] + 26, 34], [s[0] - 34 - back * 34, s[1] + 146, 28], [s[0] - 30 - back * 74, s[1] + 262, 22]]), { key: 5 });

    // The coat: its hem goes with the step and the wind.
    const flow = sway(beat, 14, 0.5, 0.1);
    const coat = curve([[s[0] - 58, s[1] + 2], [s[0] - 14, s[1] - 26], [s[0] + 40, s[1] - 14], [s[0] + 72, s[1] + 60], [s[0] + 82, s[1] + 190], [s[0] + 108 + flow * 0.4, s[1] + 422, 0], [s[0] + 8, s[1] + 440], [s[0] - 128 - flow, s[1] + 412, 0], [s[0] - 92, s[1] + 210], [s[0] - 76, s[1] + 80]]);
    area(sheet, "indigo", coat, { key: 6 });
    inside(sheet, coat, () => {
      shade(sheet, "indigo.2", coat, 34, -8);
      fade(sheet, "indigo.3", box(s[0] - 200, s[1] + 230, 400, 220), [0, s[1] + 440], [0, s[1] + 260], { most: 0.75 });
      for (const [dx, dy, ex] of [[-44, 200, -84], [-8, 230, -26], [36, 250, 40]]) cut(sheet, [[s[0] + dx, s[1] + dy], [s[0] + (dx + ex) / 2 - 4, s[1] + dy + 110], [s[0] + ex - flow * 0.6, s[1] + 440]], { key: 4, ends: [0, 1] });
      for (let i = 0; i < 4; i++) area(sheet, "ochre", oval(s[0] + 58 + i * 3, s[1] + 82 + i * 72, 8), { key: 2.5 });
    }, { key: 6 });

    // The head, in profile: few lines, no likeness.
    const c = [s[0] + 26, s[1] - 104];
    area(sheet, "skin", limb([[s[0] + 10, s[1] - 8, 26], [c[0] - 4, c[1] + 40, 24]]), { key: 4 });
    const face = curve([[c[0] - 40, c[1] - 44], [c[0] + 18, c[1] - 58], [c[0] + 46, c[1] - 26], [c[0] + 48, c[1] - 6], [c[0] + 66, c[1] + 14, 0], [c[0] + 50, c[1] + 20], [c[0] + 52, c[1] + 36], [c[0] + 34, c[1] + 58], [c[0] - 8, c[1] + 52], [c[0] - 42, c[1] + 16]]);
    area(sheet, "skin", face, { key: 4.5 });
    cut(sheet, [[c[0] + 24, c[1] - 2], [c[0] + 33, c[1] + 2], [c[0] + 43, c[1] - 1]], { key: 4.5 });
    cut(sheet, [[c[0] + 20, c[1] - 19], [c[0] + 32, c[1] - 26], [c[0] + 44, c[1] - 25]], { key: 3 });
    cut(sheet, [[c[0] + 34, c[1] + 36], [c[0] + 49, c[1] + 33]], { key: 3.5, line: "red.2" });
    const hair = curve([[c[0] + 32, c[1] - 52], [c[0] + 12, c[1] - 24], [c[0] + 4, c[1] + 6], [c[0] - 10, c[1] + 46], [c[0] - 52, c[1] + 58], [c[0] - 72, c[1] + 10], [c[0] - 62, c[1] - 44], [c[0] - 16, c[1] - 74]]);
    area(sheet, "ink.2", hair, { key: 4 });
    for (const k of [0, 1, 2]) cut(sheet, [[c[0] - 12 - k * 14, c[1] - 40], [c[0] - 22 - k * 12, c[1] + 2], [c[0] - 28 - k * 8, c[1] + 42]], { key: 2.5, line: "ink.0" });
    const hat = curve([[c[0] - 74, c[1] - 28, 0], [c[0] - 66, c[1] - 78], [c[0] - 10, c[1] - 108], [c[0] + 42, c[1] - 80], [c[0] + 50, c[1] - 40, 0], [c[0] - 14, c[1] - 26]]);
    area(sheet, "paper.1", hat, { key: 5 });
    shade(sheet, "paper.3", hat, 16, -10);
    for (const k of [-2, -1, 0, 1]) cut(sheet, [[c[0] - 8 + k * 22, c[1] - 90 + Math.abs(k) * 8], [c[0] - 10 + k * 27, c[1] - 42]], { key: 3, line: "stone.2" });
    area(sheet, "red", oval(c[0] - 14, c[1] - 116, 21), { key: 4 });

    // The scarf: around the neck, and one end out on the wind.
    const wind = (k, late = 0) => sway(t, 10 + 30 * k, 1.25, late - k * 0.6);
    for (const [name, low, long, late] of [["red.2", 26, 210, 0.2], ["red", 0, 262, 0]]) {
      const end = [s[0] - long, s[1] + low + 26 + wind(1, late)];
      for (let k = -2; k <= 2; k++) cut(sheet, [[end[0] + 6, end[1] + k * 8], [end[0] - 30, end[1] + k * 9 + wind(0.3, late)]], { key: 5, line: name, ends: [1, 0.5] });
      const tail = limb([[s[0] - 26, s[1] - 16, 15], [s[0] - long * 0.36, s[1] + low - 16 + wind(0.35, late), 18], [s[0] - long * 0.7, s[1] + low + 14 + wind(0.7, late), 21], [...end, 22]]);
      area(sheet, name, tail, { key: 5 });
      inside(sheet, tail, () => cut(sheet, [[end[0] + 26, end[1] - 50], [end[0] + 26, end[1] + 50]], { key: 9, line: "paper.0", ends: [1, 1] }), { key: 5 });
    }
    const wrap = curve([[s[0] - 46, s[1] - 38], [s[0] + 20, s[1] - 46], [s[0] + 66, s[1] - 38], [s[0] + 70, s[1] + 2], [s[0] + 16, s[1] + 18], [s[0] - 46, s[1] + 4]]);
    area(sheet, "red", wrap, { key: 5 });
    cut(sheet, [[s[0] - 36, s[1] - 14], [s[0] + 14, s[1] - 10], [s[0] + 58, s[1] - 22]], { key: 3.5 });

    // The near arm holds the leash.
    const elbow = [s[0] + 26, s[1] + 176];
    const arm = limb([[s[0] - 6, s[1] + 38, 38], [elbow[0], elbow[1], 32], [hand[0] - 26, hand[1] - 2, 25]]);
    area(sheet, "indigo.0", arm, { key: 0 });
    area(sheet, "indigo", arm, { key: 5 });
    shade(sheet, "indigo.0", arm, 9, 10);
    area(sheet, "skin", oval(hand[0] - 2, hand[1] + 2, 22, 19), { key: 4 });
  }

  function dog(sheet, t, x, y, pace, hand) {
    const time = 0.82;
    const stride = pace * time * 0.6;
    const beat = t / time;
    const bob = -4 * Math.cos(beat * Math.PI * 4);
    const back = y - 206 + bob;
    const leg = (dx, phase, name, hind) => {
      const f = foot(phase, stride, 24);
      const from = [x + dx, back + 62];
      const paw = [x + dx + f.x, y - 12 + f.y];
      const mid = knee(from, paw, 72, 70, hind ? 1 : -1);
      area(sheet, name, limb([[...from, hind ? 36 : 28], [...mid, 17], [paw[0], paw[1] - 4, 12]]), { key: 4.5 });
      area(sheet, name === "ochre.2" ? "paper.2" : "paper.0", curve([[paw[0] - 15, paw[1] - 11], [paw[0] + 10, paw[1] - 12], [paw[0] + 27, paw[1] + 4], [paw[0] + 24, paw[1] + 13, 0], [paw[0] - 16, paw[1] + 13, 0]]), { key: 4 });
    };
    leg(-88, beat + 0.5, "ochre.2", true);
    leg(74, beat, "ochre.2", false);
    // The tail, curled over the back, wags.
    const wag = sway(t, 12, 0.5);
    area(sheet, "ochre", limb([[x - 108, back + 14, 26], [x - 150 + wag * 0.4, back - 44, 29], [x - 110 + wag, back - 92, 24], [x - 66 + wag, back - 62, 12]]), { key: 5 });
    const body = curve([[x - 126, back + 34], [x - 96, back - 14], [x - 10, back - 8], [x + 70, back - 18], [x + 116, back + 30], [x + 98, back + 92], [x + 16, back + 92], [x - 60, back + 78], [x - 112, back + 84]]);
    // The head stands up and forward; the neck and the body are one shape.
    const c = [x + 152, back - 62 + sway(beat, 4, 0.5, 0.2)];
    cluster(sheet, "ochre", [body, limb([[x + 66, back + 40, 50], [x + 104, back - 10, 42], [c[0] - 18, c[1] + 22, 38]])], { key: 5 });
    shade(sheet, "paper.0", body, 0, -26);
    for (let i = 0; i < 9; i++) cut(sheet, [[x - 84 + i * 21, back + 14 + 8 * (i % 3)], [x - 98 + i * 21, back + 24 + 8 * (i % 3)]], { key: 3.5, line: "ochre.3" });
    leg(-80, beat, "ochre", true);
    leg(84, beat + 0.5, "ochre", false);
    area(sheet, "ochre.2", curve([[c[0] - 4, c[1] - 34, 0], [c[0] + 20, c[1] - 78, 0], [c[0] + 38, c[1] - 28, 0]]), { key: 4 });
    const head = curve([[c[0] - 46, c[1] - 6], [c[0] - 26, c[1] - 44], [c[0] + 26, c[1] - 42], [c[0] + 50, c[1] - 12], [c[0] + 94, c[1] + 2], [c[0] + 98, c[1] + 20], [c[0] + 56, c[1] + 38], [c[0] + 4, c[1] + 46], [c[0] - 36, c[1] + 32]]);
    area(sheet, "ochre", head, { key: 5 });
    inside(sheet, head, () => area(sheet, "paper.0", curve([[c[0] + 40, c[1] + 4], [c[0] + 100, c[1] + 6], [c[0] + 100, c[1] + 60], [c[0] - 10, c[1] + 60], [c[0] + 2, c[1] + 26]]), { key: 0 }), { key: 5 });
    area(sheet, "ochre", curve([[c[0] - 42, c[1] - 14, 0], [c[0] - 22, c[1] - 84, 0], [c[0] + 14, c[1] - 34, 0]]), { key: 4.5 });
    area(sheet, "ink.2", oval(c[0] + 95, c[1] + 4, 11, 9), { key: 0 });
    area(sheet, "ink.3", oval(c[0] + 36, c[1] - 9, 6.5, 8), { key: 0 });
    area(sheet, "paper.0", oval(c[0] + 38, c[1] - 12, 2.2), { key: 0 });
    cut(sheet, [[c[0] + 92, c[1] + 20], [c[0] + 66, c[1] + 26], [c[0] + 48, c[1] + 18]], { key: 3.5 });
    const ring = [x + 104, back - 6];
    area(sheet, "red", limb([[ring[0] - 26, ring[1] - 34], [ring[0] - 4, ring[1] + 8], [ring[0] + 36, ring[1] + 34]], 10), { key: 4 });
    // The leash hangs from the hand to the collar.
    cut(sheet, curve([hand, [(hand[0] + ring[0]) / 2 - 10, (hand[1] + ring[1]) / 2 + 58 + sway(t, 8, 0.8)], [ring[0] - 8, ring[1]]], false), { key: 6, line: "red.2", ends: [1, 1] });
  }

  // ---- A phone: its charge is a little sea on the screen, as high as the number says.
  function phone(sheet, t) {
    const table = captions ? 930 : 1010;
    if (!alone) {
      area(sheet, "paper.0", box(0, 0, 1080, 1920), { key: 0 });
      ground(sheet, { color: "sea.2", hold: 90, to: 760 });
      area(sheet, "rose.0", box(-10, table, 1100, 1930 - table), { key: 4 });
      fade(sheet, "rose.2", box(0, table, 1080, 1920 - table), [0, 1920], [0, table], { most: 0.8 });
    }

    // Its shade on the table, then the thing itself, leaning a little. With captions the chart stands higher, so the
    // phone is drawn a little smaller.
    moved(sheet, { scale: captions ? 0.86 : 1, about: [80, 280] }, () => {
      const shadow = curve([[120, 1050], [330, 1036], [560, 1048], [600, 1074], [420, 1096], [160, 1092]]);
      area(sheet, "rose.2", shadow, { key: 0 });
      moved(sheet, { y: sway(t, 6, 3.2), turn: -3 + sway(t, 0.7, 4), about: [279, 1060] }, () => {
        const [x, y, w, h] = [96, 300, 366, 760];
        const side = rounded(x + 12, y + 8, w, h, 54);
        area(sheet, "ink.2", side, { key: 6 });
        const front = rounded(x, y, w, h, 54);
        area(sheet, "ink.1", front, { key: 5 });
        shade(sheet, "ink.0", front, 7, 7);
        const glass = rounded(x + 20, y + 22, w - 40, h - 44, 36);
        area(sheet, "ochre.0", glass, { key: 4 });
        inside(sheet, glass, () => {
          const [top, foot] = [y + 22, y + h - 22];
          fade(sheet, "red.0", glass, [0, top], [0, top + 260], { hold: 0.1, most: 0.85 });
          area(sheet, "red", oval(x + 252, top + 118, 40), { key: 4 });
          const level = foot - (foot - top) * 0.73 * clamp(0.25 + t * 1.1);
          const wave = (d, high, wide, speed) => Array.from({ length: 34 }, (_, i) => {
            const px = x + i * 12;
            return [px, level + d + high * Math.sin((px + t * speed) / wide)];
          });
          // A small boat rides the top of it.
          const bx = x + 150 + sway(t, 14, 5);
          const by = level + 4 + 9 * Math.sin((bx + t * 60) / 38);
          const lean = sway(t, 5, 1.9);
          moved(sheet, { turn: lean, about: [bx, by] }, () => {
            area(sheet, "paper.0", curve([[bx + 4, by - 122, 0], [bx + 62, by - 60], [bx + 54, by - 26, 0], [bx + 4, by - 26, 0]]), { key: 3.5 });
            area(sheet, "paper.1", curve([[bx - 6, by - 104, 0], [bx - 44, by - 26, 0], [bx - 6, by - 26, 0]]), { key: 3.5 });
            area(sheet, "umber", curve([[bx - 64, by - 18, 0], [bx + 70, by - 18, 0], [bx + 44, by + 16], [bx - 40, by + 16]]), { key: 4 });
          });
          area(sheet, "sea", [...wave(0, 9, 38, 60), [x + 400, foot], [x, foot]], { key: 5 });
          area(sheet, "indigo.1", [...wave(66, 10, 46, -46), [x + 400, foot], [x, foot]], { key: 4 });
          area(sheet, "indigo.2", [...wave(158, 12, 54, 38), [x + 400, foot], [x, foot]], { key: 4 });
          fade(sheet, "indigo.3", box(x, level + 200, w, foot - level - 200), [0, foot], [0, level + 220]);
          for (const [d, high, wide, speed, line] of [[20, 9, 38, 60, "sea.0"], [84, 10, 46, -46, "indigo.0"], [102, 10, 46, -46, "indigo.0"], [178, 12, 54, 38, "indigo.0"], [200, 12, 54, 38, "indigo.0"]]) cut(sheet, wave(d, high, wide, speed), { key: 3, line, ends: [1, 1] });
          hatch(sheet, box(x, level + 240, w, Math.max(10, foot - level - 250)), { gap: 32, length: 74, bare: 1.6, key: 3, line: "indigo.0", run: t * 16, bend: 5, seed: 6 });
        }, { key: 4 });
        area(sheet, "ink.2", rounded(x + w / 2 - 44, y + 40, 88, 22, 11), { key: 0 });
      });
    });
  }

  const last = third * 2;
  const every = { row: 0, rows: 12 };
  return {
    elements: [
      {
        id: "picture", type: "custom", place: every, at: 0, until: duration, enter: "none",
        draw(node, t, place) {
          const n = clamp(Math.floor(t / third), 0, 2);
          const now = t - n * third;
          print(node, place, (sheet) => parts[n](sheet, now, third), { pull: kit.timing.cover ? 1 : 0.16 + pulled(now, 0, 0.75) });
        },
      },
      { id: "charge", type: "number", from: 0, to: 73, suffix: "%", size: "title", caption: "left", fill: "ink", over: "picture", align: "center", valign: "middle",
        place: { row: 2, rows: captions ? 4 : 3, col: 3, cols: 3 }, at: last + 0.15, until: duration, count: [last + 0.25, last + 0.95] },
      { id: "days", type: "chart", kind: "bars", suffix: "%", fill: "ink", over: "picture", place: { row: 8, rows: 4 }, at: last + 0.15, until: duration, grow: [last + 0.3, last + 0.8],
        bars: [{ label: "fri", value: 91 }, { label: "sat", value: 84 }, { label: "sun", value: 73 }], max: 100, accent: [2] },
    ],
    claims: [kit.claimShows("charge", 73, last + 1.0, { until: duration - 0.1 })],
    sounds: [],
  };
}
