// The starter scene of Blueprint, in three parts that share the video's length: a kettle cut open at work, a person
// walking a dog past a tree, and a phone with a number and a chart. Everything is drawn here from scratch with the
// style's tools. The words are written here for the starter only: a video's own words are keys of "labels" in scenes.json.
const WORDS = { charged: "charged", first: "10 min", second: "20 min", third: "30 min" };

export function createWorld(kit) {
  const { timing, frame } = kit;
  const tools = kit.style;
  timing.labels = { ...WORDS, ...timing.labels };
  const part = timing.duration / 3;
  // The pen of a part draws faster when the part is short.
  const pace = Math.min(1, part / 3);
  // The drawings are made around the middle of the picture, which stands lower in a video without captions.
  const down = frame.ACTION_CENTER - 710;
  const picture = (id, index, columns, draw) => ({
    id, type: "custom", place: { row: 0, rows: 12, col: 0, cols: columns }, at: index * part, until: (index + 1) * part, enter: "none", exit: "fade",
    draw(node, t, box) {
      const ctx = tools.sheet(node, box);
      const now = t - index * part;
      const pen = (at, over) => tools.pen(now, at * pace, over * pace);
      tools.place(ctx, { y: down }, () => draw(tools, ctx, now, pen, pace));
    },
  });
  const [chart, end] = [2 * part, 3 * part];
  return {
    elements: [
      picture("kettle", 0, 6, kettle),
      picture("walk", 1, 6, walk),
      picture("phone", 2, 3, phone),
      { id: "charge", type: "number", from: 0, to: 73, suffix: "%", caption: "charged", tone: "accent", place: { row: 2, rows: 4, col: 3, cols: 3 }, at: chart, until: end, count: [chart + 0.35 * pace, chart + 1.15 * pace] },
      { id: "bars", type: "chart", kind: "bars", suffix: "%", accent: [2], place: { row: 6, rows: 5, col: 3, cols: 3 }, at: chart + 0.2 * pace, until: end, grow: [chart + 0.3 * pace, chart + 0.95 * pace],
        bars: [{ label: "first", value: 31 }, { label: "second", value: 54 }, { label: "third", value: 73 }] },
    ],
    claims: [kit.claimShows("charge", 73, chart + 1.15 * pace)],
    sounds: [],
  };
}

// An electric kettle cut down the middle. Its walls, lid, handle, and base are cut faces; the heater is the one warm thing.
function kettle(tools, ctx, t, pen) {
  const { place, inside, line, solid, section, liquid, marks, center, dim, limb, block, oval, curve, hash, clamp } = tools;
  place(ctx, { x: 505, y: 1105, scale: 1.32 }, () => {
    line(ctx, [[0, -545], [0, 130]], { weight: "center", p: pen(0, 0.5), alpha: 0.8 });

    // The water: its level swells a little, bubbles leave the heater and grow on the way up.
    const level = -285;
    const top = Array.from({ length: 25 }, (_, i) => {
      const x = -178 + (356 * i) / 24;
      return [x, level + 4 * Math.sin(x / 26 + t * 9) + 3 * Math.sin(x / 11 - t * 13)];
    });
    const water = [...top, [200, 10], [-200, 10]];
    const wet = [[-161, -332], [156, -424], [192, 4], [-192, 4]];
    inside(ctx, wet, () => {
      liquid(ctx, water, { p: pen(0.7, 0.6), drift: t * 26 });
      line(ctx, top, { weight: "part", color: "muted", p: pen(0.7, 0.5) });
      for (let i = 0; i < 16; i++) {
        const age = (t * (0.7 + 0.3 * hash(i, 1)) + (i * 0.618) % 1) % 1;
        const x = -141 + 18.8 * ((i * 7) % 16) + 9 * Math.sin(age * 9 + i);
        const y = -62 - age * (level * -1 - 62);
        solid(ctx, oval(x, y, 4 + age * (7 + 8 * hash(i, 3))), { weight: "fine", wash: 0.12, tint: "ink", alpha: pen(0.9, 0.5) * clamp(age * 8) * clamp((1 - age) * 9) });
      }
    });

    // The heater: a coil in the water, cut through, so each turn of it is a ring, and heat rising off it.
    const heat = pen(0.5, 0.6);
    for (let i = 0; i < 6; i++) {
      const x = -125 + i * 50;
      section(ctx, oval(x, -36, 16), { color: "accent", weight: "part", p: heat, gap: 7 });
      marks(ctx, [[x, -58], [x, -132]], { gap: 34, from: t * 70, size: 9, alpha: heat });
    }

    // The shell with its spout, one cut face from the spout's tip down, under the floor, and up to the handle.
    section(ctx, [[-268, -432], [-184, -322], [-216, 26], [216, 26], [178, -424], [156, -424], [192, 4], [-192, 4], [-161, -332], [-238, -432]], { weight: "main", p: pen(0.05, 0.8), gap: 11 });
    // The handle and the lid are other parts, so they are hatched the other way.
    section(ctx, limb(curve([[184, -392, 19], [268, -396, 21], [322, -352, 22], [318, -240, 22], [282, -130, 20], [208, -96, 16]]), 20), { p: pen(0.25, 0.7), gap: 11, turn: -45 });
    const lift = -3 * Math.abs(Math.sin(t * 11)) * clamp((t - 1) * 2);
    place(ctx, { y: lift }, () => {
      section(ctx, [[-146, -426], [172, -426], ...curve([[164, -444], [130, -461], [80, -472], [30, -476]]), [26, -490], [-26, -490], ...curve([[-30, -476], [-76, -472], [-116, -461], [-140, -444]])], { p: pen(0.3, 0.6), gap: 11, turn: -45 });
      solid(ctx, block(-42, -514, 84, 24, 10), { p: pen(0.4, 0.5) });
    });

    // The base it stands on, its contact, and the cord that runs off the sheet.
    section(ctx, block(-232, 34, 464, 44, [6, 6, 14, 14]), { p: pen(0.2, 0.6), gap: 11, turn: -45 });
    solid(ctx, block(-34, 32, 68, 32, 4), { weight: "part", color: "accent", p: pen(0.4, 0.5) });
    for (const x of [-125, 125]) line(ctx, [[x, -20], [x, 48], [Math.sign(x) * 34, 48]], { color: "accent", weight: "part", p: pen(0.5, 0.5) });
    solid(ctx, limb(curve([[232, 58], [290, 60], [340, 74], [460, 74]]), 6), { weight: "fine", p: pen(0.5, 0.5) });
    line(ctx, [[-420, 79], [460, 79]], { weight: "fine", p: pen(0.1, 0.5) });

    // Steam leaves the spout in soft lines without an outline.
    const steam = pen(1, 0.6);
    for (let i = 0; i < 3; i++) {
      const way = Array.from({ length: 31 }, (_, k) => {
        const u = k / 30;
        return [-226 + 30 * i - 26 * u + (4 + 15 * u) * Math.sin(u * 8 - t * 5), -452 - u * [170, 230, 190][i]];
      });
      line(ctx, way, { weight: "part", color: "muted", p: steam });
    }

    dim(ctx, [-232, 79], [-268, -432], { off: 46, along: "y", text: "22 cm", p: pen(0.8, 0.7) });
  });
}

// A person walks a dog past a tree. Feet are set by where they stand on the ground, and joint() finds the knees.
function walk(tools, ctx, t, pen) {
  const { place, line, solid, hatch, arrow, center, ground, dim, limb, block, oval, arc, curve, joint, hash, lerp } = tools;
  const floor = 1190;
  // Where a foot is in its step, u from 0 to 1: on the ground it goes back, then it is lifted and carried forward.
  const foot = (u, reach, high) => {
    const v = ((u % 1) + 1) % 1;
    if (v < 0.6) return [lerp(reach, -reach, v / 0.6), 0, 0];
    const w = (v - 0.6) / 0.4;
    return [lerp(-reach, reach, w * w * (3 - 2 * w)), -high * Math.sin(Math.PI * w), 26 * Math.sin(Math.PI * w) - 10 * w];
  };
  // Steps a second, and how fast the ground goes by, so a foot that stands doesn't slide.
  const speed = 0.86;
  const walked = 43 * t;
  const passed = ((2 * 74 * speed) / 0.6) * t - walked;

  ground(ctx, [27, floor], [1053, floor], { p: pen(0, 0.6), from: -passed });

  // The tree goes by behind them: a tapering trunk, boughs, and a crown of round scallops with a hatched shade side.
  place(ctx, { x: 815 - passed, y: floor }, () => {
    const p = pen(0.1, 0.9);
    const ring = (rx, ry, n, deep, turn = 0) => Array.from({ length: n * 14 }, (_, k) => {
      const a = (k / (n * 14)) * Math.PI * 2 + turn;
      const r = 1 + deep * Math.abs(Math.sin((k / 14) * Math.PI)) + 0.05 * Math.sin(a * 3 + 1);
      return [rx * r * Math.cos(a), -590 + ry * r * Math.sin(a)];
    });
    const crown = ring(262, 246, 13, 0.13);
    solid(ctx, crown, { weight: "part", p, wash: 0.1 });
    tools.inside(ctx, crown, () => {
      const lit = oval(-70, -650, 285, 270);
      hatch(ctx, [[[-400, -1000], [400, -1000], [400, -200], [-400, -200]], lit], { gap: 13, turn: 45, p: pen(0.5, 0.8), alpha: 0.6 });
      for (const [x, y, r] of [[-150, -660, 60], [40, -760, 66], [130, -600, 58], [-60, -520, 62], [-10, -640, 52]]) line(ctx, arc(x, y, r, 200, 340), { weight: "fine", p: pen(0.5, 0.6) });
    });
    const trunk = [
      curve([[-54, 0], [-34, -50], [-27, -240], [-24, -340], [24, -340], [30, -240], [36, -50], [58, 0]]),
      limb(curve([[0, -320, 24], [6, -430, 15], [-8, -530, 9], [6, -620, 4]])),
      limb(curve([[-8, -300, 18], [-50, -380, 13], [-108, -424, 8], [-150, -490, 4]])),
      limb(curve([[8, -330, 18], [58, -410, 13], [104, -440, 8], [140, -520, 4]])),
    ];
    solid(ctx, trunk, { weight: "part", p });
    hatch(ctx, [[8, 0], [10, -300], [26, -300], [30, -240], [36, -50], [58, 0]], { gap: 9, turn: 45, p: pen(0.6, 0.5) });
  });

  // The person: legs from the hip, a coat, a head in profile, and the arm that holds the lead.
  const px = 300 + walked;
  const hipY = floor - 268 + 5 * Math.cos(t * speed * Math.PI * 4);
  const leg = (u, near) => {
    const [fx, fy, tip] = foot(u, 74, 34);
    const hip = [px, hipY];
    const ankle = [px + fx - 4, floor - 22 + fy];
    const knee = joint(hip, ankle, 128, 124, -1);
    const p = pen(0.35, 0.7);
    solid(ctx, [limb([[...hip, 34], [...knee, 25]]), limb([[...knee, 25], [ankle[0], ankle[1] - 10, 19]])], { weight: near ? "main" : "part", p, gap: near ? 5 : 0 });
    if (!near) hatch(ctx, limb([[...hip, 34], [...knee, 25], [ankle[0], ankle[1] - 10, 19]]), { gap: 10, p: pen(0.6, 0.5), alpha: 0.7 });
    else center(ctx, ...knee, 15, { p: pen(0.8, 0.4) });
    place(ctx, { turn: tip, about: ankle }, () => solid(ctx, curve([[ankle[0] - 22, ankle[1] - 12], [ankle[0] + 16, ankle[1] - 12], [ankle[0] + 40, ankle[1] + 4], [ankle[0] + 58, ankle[1] + 12], [ankle[0] + 58, ankle[1] + 21], [ankle[0] - 20, ankle[1] + 21]], true), { p, wash: near ? 0.1 : 0.2, gap: near ? 4 : 0 }));
  };
  const u = t * speed + 0.15;
  const shoulder = [px + 4, hipY - 196];
  const p = pen(0.35, 0.7);
  leg(u + 0.5, false);
  const back = Math.sin(u * Math.PI * 2);
  const farHand = [shoulder[0] - 30 * back + 8, shoulder[1] + 168];
  solid(ctx, limb([[...shoulder, 22], [...joint(shoulder, farHand, 92, 88, 1), 18], [...farHand, 15]]), { p, wash: 0.2 });
  leg(u, true);
  const sway = 5 * back;
  // Head and neck, hair, coat.
  const [hx, hy] = [px + 16, hipY - 292];
  solid(ctx, [limb([[px + 6, hipY - 200, 20], [hx - 2, hy + 24, 18]]), curve([[hx - 40, hy - 6], [hx - 28, hy - 42], [hx + 8, hy - 52], [hx + 36, hy - 34], [hx + 38, hy - 10], [hx + 52, hy + 8], [hx + 38, hy + 14], [hx + 34, hy + 34], [hx + 10, hy + 42], [hx - 24, hy + 26]], true)], { weight: "main", p, gap: 5 });
  hatch(ctx, curve([[hx - 42, hy - 4], [hx - 30, hy - 44], [hx + 8, hy - 54], [hx + 38, hy - 36], [hx + 8, hy - 26], [hx - 6, hy - 4], [hx - 14, hy + 14], [hx - 28, hy + 22]], true), { gap: 8, p: pen(0.7, 0.4) });
  line(ctx, curve([[hx + 38, hy - 36], [hx + 8, hy - 26], [hx - 6, hy - 4], [hx - 14, hy + 14], [hx - 26, hy + 24]]), { weight: "fine", p: pen(0.7, 0.4) });
  line(ctx, [[hx + 24, hy - 9], [hx + 24, hy - 1]], { weight: "part", p: pen(0.8, 0.2) });
  const coat = curve([[px - 18, hipY - 232], [px + 28, hipY - 232], [px + 50, hipY - 180], [px + 48, hipY - 60], [px + 58 + sway, hipY + 46], [px - 46 + sway, hipY + 46], [px - 42, hipY - 60], [px - 46, hipY - 180]], true);
  solid(ctx, coat, { weight: "main", p, wash: 0.16, gap: 5 });
  line(ctx, curve([[px + 30, hipY - 226], [px + 38, hipY - 120], [px + 36, hipY - 40], [px + 42 + sway, hipY + 44]]), { weight: "fine", p: pen(0.8, 0.4) });

  // The dog, one outline around its body, neck, and head; its lead is the one warm line.
  const dx = px + 330;
  const bob = 4 * Math.sin(u * Math.PI * 4);
  const by = floor - 148 + bob;
  const paw = (x, phase, hind) => {
    const [fx, fy] = foot(u * 1.9 + phase, 39, 20);
    const root = [dx + x, by + (hind ? 10 : 14)];
    const end = [dx + x + fx + (hind ? -8 : 6), floor - 12 + fy];
    const knee = joint(root, end, 66, 66, hind ? -1 : 1);
    return [limb([[...root, hind ? 30 : 24], [...knee, 14]]), limb([[...knee, 14], [...end, 10]]), limb([[end[0], end[1] + 2, 9], [end[0] + 15, end[1] + 3, 8]])];
  };
  for (const far of [paw(-70, 0.5, true), paw(70, 0, false)]) {
    solid(ctx, far, { weight: "part", p, gap: 5 });
    for (const shape of far.slice(0, 2)) hatch(ctx, shape, { gap: 9, p: pen(0.7, 0.4), alpha: 0.6 });
  }
  const wag = 16 * Math.sin(t * 13);
  solid(ctx, limb(curve([[dx - 100, by - 18, 12], [dx - 136, by - 50, 10], [dx - 150 + wag * 0.5, by - 92, 8], [dx - 138 + wag, by - 128, 5]])), { weight: "part", p, gap: 5 });
  const body = curve([[dx - 112, by - 10], [dx - 92, by - 40], [dx - 20, by - 38], [dx + 50, by - 48], [dx + 96, by - 20], [dx + 92, by + 26], [dx + 50, by + 40], [dx - 30, by + 24], [dx - 88, by + 30]], true);
  const neck = limb([[dx + 66, by - 16, 36], [dx + 112, by - 88, 27]]);
  const skull = curve([[dx + 88, by - 112], [dx + 112, by - 136], [dx + 146, by - 128], [dx + 160, by - 108], [dx + 204, by - 98], [dx + 208, by - 80], [dx + 170, by - 68], [dx + 122, by - 66], [dx + 92, by - 82]], true);
  solid(ctx, [body, neck, skull, ...paw(-80, 0, true), ...paw(62, 0.5, false)], { weight: "main", p, wash: 0.1, gap: 5 });
  line(ctx, arc(dx - 78, by + 8, 31, 330, 460), { weight: "fine", p: pen(0.8, 0.4) });
  line(ctx, arc(dx + 60, by + 8, 27, 250, 380), { weight: "fine", p: pen(0.8, 0.4) });
  solid(ctx, curve([[dx + 98, by - 128], [dx + 118, by - 132], [dx + 122, by - 96], [dx + 108, by - 66 + bob], [dx + 90, by - 84]], true), { weight: "part", p });
  solid(ctx, oval(dx + 205, by - 94, 8), { weight: "part", p, wash: 0.9, tint: "ink" });
  line(ctx, [[dx + 148, by - 108], [dx + 148, by - 103]], { weight: "main", p: pen(0.8, 0.2) });

  // The near arm holds the lead, over everything.
  const hand = [shoulder[0] + 104 + 6 * back, shoulder[1] + 118];
  const collar = [dx + 64, by - 70];
  const slack = 46 + 8 * Math.sin(t * 7);
  line(ctx, curve([hand, [lerp(hand[0], collar[0], 0.5), lerp(hand[1], collar[1], 0.5) + slack], collar]), { weight: "main", color: "accent", p: pen(0.7, 0.6) });
  line(ctx, curve([[dx + 62, by - 71], [dx + 86, by - 46], [dx + 117, by - 37]]), { weight: 11, color: "accent", p: pen(0.7, 0.3) });
  solid(ctx, limb([[...shoulder, 23], [...joint(shoulder, hand, 92, 88, 1), 19], [...hand, 15]]), { weight: "main", p, gap: 5 });
  center(ctx, ...shoulder, 16, { p: pen(0.8, 0.4) });

  dim(ctx, [px - 60, floor], [px - 60, hy - 56], { off: 66, text: "1.8 m", p: pen(0.9, 0.6) });
}

// A phone seen through its glass: the battery inside fills as it charges.
function phone(tools, ctx, t, pen, pace) {
  const { inside, line, solid, hatch, wash, marks, block, oval, limb, curve } = tools;
  const [x, y, w, h] = [92, 330, 366, 740];
  const p = pen(0, 0.7);
  solid(ctx, block(x, y, w, h, 54), { weight: "main", p });
  line(ctx, block(x + 14, y + 14, w - 28, h - 28, 42), { weight: "fine", p, closed: true });
  for (const [top, long] of [[150, 90], [268, 56]]) solid(ctx, block(x + w + 7, y + top, 9, long, 3), { weight: "fine", p: pen(0.2, 0.4) });
  // The parts of the inside in thin line: the camera, the board with its chips, the speaker.
  solid(ctx, block(x + 34, y + 36, 128, 128, 30), { weight: "part", p: pen(0.2, 0.6) });
  for (const [cx, cy, r] of [[66, 70, 25], [66, 130, 25], [130, 100, 25]]) {
    solid(ctx, oval(x + cx, y + cy, r), { weight: "part", p: pen(0.3, 0.5) });
    line(ctx, oval(x + cx, y + cy, r - 11), { weight: "hair", p: pen(0.4, 0.5), closed: true });
  }
  line(ctx, block(x + 184, y + 36, 148, 128, 8), { weight: "fine", p: pen(0.3, 0.5), closed: true });
  for (const [cx, cy, cw, ch] of [[200, 52, 62, 56], [276, 52, 40, 26], [276, 90, 40, 18], [200, 122, 116, 26]]) solid(ctx, block(x + cx, y + cy, cw, ch, 3), { weight: "fine", p: pen(0.4, 0.5), wash: 0.2 });

  // The battery: its charge is the one warm thing, a cut face that rises with the number.
  const charge = 0.73 * tools.pen(t, 0.35 * pace, 0.8 * pace);
  const [bx, by, bw, bh] = [x + 48, y + 214, w - 96, 400];
  solid(ctx, block(bx + bw / 2 - 40, by - 20, 80, 20, 4), { weight: "part", p: pen(0.3, 0.5) });
  const cell = block(bx, by, bw, bh, 16);
  solid(ctx, cell, { weight: "main", p: pen(0.2, 0.6) });
  const level = by + bh - 14 - (bh - 28) * charge;
  if (charge > 0.01) {
    inside(ctx, block(bx + 14, by + 14, bw - 28, bh - 28, 6), () => {
      const full = [[bx, level], [bx + bw, level], [bx + bw, by + bh], [bx, by + bh]];
      wash(ctx, full, { color: "accent", share: 0.25 });
      hatch(ctx, full, { color: "accent", gap: 16, weight: "fine", alpha: 1 });
      line(ctx, [[bx, level], [bx + bw, level]], { color: "accent", weight: "main" });
    });
  }
  // The charge comes up the cable.
  const mid = x + w / 2;
  const cable = curve([[mid, y + h + 90], [mid - 6, y + h + 150], [mid - 70, y + h + 196], [mid - 180, y + h + 206], [mid - 310, y + h + 206]]);
  solid(ctx, limb(cable, 11), { weight: "fine", p: pen(0.2, 0.5) });
  solid(ctx, block(mid - 34, y + h + 22, 68, 74, 10), { weight: "part", p: pen(0.2, 0.5) });
  solid(ctx, block(mid - 24, y + h - 12, 48, 34, 4), { weight: "part", p: pen(0.2, 0.5) });
  marks(ctx, [...cable].reverse().concat([[mid, by + bh + 14]]), { gap: 48, from: t * 110, size: 12, alpha: pen(0.5, 0.4) });
}
