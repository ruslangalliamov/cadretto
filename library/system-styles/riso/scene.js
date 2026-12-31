// The starter scene of Riso, three sheets one after another: a thing cut open and at work, people and a place, and a
// gadget with a number. It shows the manner: flat shapes in two inks, tones in dots, the third color where the inks
// cross, a rim of bare paper around what stands in front, and movement drawing by drawing. Each sheet is laid ink by
// ink. A video's own scene replaces it.
export const labels = { left: "left by evening", morning: "Morning", noon: "Noon", evening: "Evening" };

export function createWorld(kit) {
  const { print, clamp } = kit.style;
  const { duration } = kit.timing;
  // The words a new project doesn't have yet.
  kit.timing.labels = { ...labels, ...kit.timing.labels };
  const cuts = [0, duration / 3, (duration * 2) / 3, duration];
  // The first ink goes down the sheet, and the second after it.
  const laid = (s) => ({ a: clamp(0.35 + s * 2.6), b: clamp((s - 0.1) * 2.9) });
  const sheet = (id, k, place, draw) => ({
    id, type: "custom", place, at: cuts[k], until: cuts[k + 1], enter: "none", exit: "none",
    draw: (node, t, box) => print(node, box, t, (ctx, now) => draw(kit.style, ctx, Math.max(0, now - cuts[k])), { lay: laid(t - cuts[k]) }),
  });
  const last = cuts[2];
  return {
    elements: [
      sheet("kettle", 0, { row: 0, rows: 12 }, kettle),
      sheet("walk", 1, { row: 0, rows: 12 }, walk),
      sheet("phone", 2, { row: 0, rows: 7, col: 3, cols: 1 }, phone),
      { id: "charge", type: "number", from: 99, to: 73, suffix: "%", caption: "left", place: { row: 2, rows: 4, cols: 3 }, at: last + 0.2, count: [last + 0.3, last + 0.8] },
      { id: "day", type: "chart", kind: "bars", suffix: "%", place: { row: 8, rows: 4 }, at: last + 0.2, grow: [last + 0.25, last + 0.6], stagger: 0.1, accent: [2],
        bars: [{ label: "morning", value: 100 }, { label: "noon", value: 88 }, { label: "evening", value: 73 }] },
    ],
    claims: [kit.claimShows("charge", 73, last + 0.8)],
    sounds: [],
  };
}

// An electric kettle cut open: the shell keeps its solid ink, the water is a tone, the heat is the second ink over it.
function kettle({ W, H, layer, stamp, inside, carve, edge, fade, glow, rect, disc, poly, line, curve, tube, hash, clamp }, ctx, t) {
  disc(ctx, "b.3", 540, 650, 500);
  rect(ctx, fade(ctx, "a.34", "a.04", 0, 1300, 0, 1900), 0, 1300, W, H - 1300);

  // Steam: puffs of bare paper that run together into one plume, with a tone low along its side.
  const steam = layer(ctx);
  for (let i = 0; i < 12; i++) {
    const age = (t * 0.5 + i / 12) % 1;
    const r = (26 + age * 62) * (age > 0.75 ? (1 - age) * 4 : 1);
    disc(steam, "paper", 190 + age * 170 + Math.sin(age * 8 + 2.4) * 44, 470 - age * 250, r);
  }
  edge(steam, "a.42", -16, -20);
  stamp(ctx, steam);

  // The cord and the stand.
  line(ctx, "both", curve([[760, 1290], [900, 1330], [960, 1390], [1100, 1380]], false), 20);
  rect(ctx, "both", 190, 1226, 620, 84, [16, 16, 30, 30]);

  const body = [[288, 470], [712, 470], [768, 1206], [232, 1206]];
  // The handle, behind the shell.
  const handle = layer(ctx);
  tube(handle, "both", curve([[690, 560, 38], [850, 545, 40], [915, 640, 40], [890, 850, 38], [742, 960, 32]], false));
  stamp(ctx, handle, { rim: 9 });

  const shell = layer(ctx);
  poly(shell, "a", [[300, 480], [168, 498], [272, 660]]);
  poly(shell, "a", body);
  carve(shell, (mask) => poly(mask, "a", [[330, 520], [672, 520], [712, 1098], [288, 1098]]));
  stamp(ctx, shell, { rim: 9 });

  // The inside: paper, water in a tone, and the glow of the heat printed over it.
  const heat = clamp(0.35 + t * 0.4);
  const room = layer(ctx);
  poly(room, "paper", [[330, 520], [672, 520], [712, 1098], [288, 1098]]);
  inside(room, () => {
    const top = [];
    for (let x = 260; x <= 740; x += 20) top.push([x, 668 + Math.sin(x / 31 + t * 19) * 9 + Math.sin(x / 13 - t * 23) * 6]);
    poly(room, "a.42", [...top, [740, 1120], [260, 1120]]);
    disc(room, glow(room, "+b.95", "+b.0", 500, 1070, 200 + 190 * heat), 500, 1070, 200 + 190 * heat);
    // Bubbles, born on the heater and growing as they rise.
    for (let i = 0; i < 17; i++) {
      const age = (t * (0.75 + hash(i, 4) * 0.4) + hash(i, 1)) % 1;
      const r = 9 + age * (13 + hash(i, 2) * 17);
      disc(room, "paper", 340 + (((i * 7) % 17) / 16) * 320 + Math.sin(age * 9 + i) * 12, 1030 - age * 352, r);
    }
    // The heater: one coil in the second ink, solid.
    const coil = [];
    for (let x = 326; x <= 674; x += 4) coil.push([x, 1048 + Math.sin((x - 326) / 348 * Math.PI * 12) * 24]);
    line(room, "paper", coil, 38);
    line(room, "b", coil, 22);
  });
  stamp(ctx, room);

  // Under the floor: the wires to the coil, and the lamp.
  line(ctx, "b", [[360, 1098], [360, 1152], [640, 1152], [640, 1098]], 14);
  disc(ctx, "b", 500, 1152, 23);
  rect(ctx, "b", 236, 1256, 70, 22, 11);

  // The lid rattles.
  const jump = [0, -7, -2, -10, -1, -5][Math.floor(t * 10 + 0.01) % 6];
  const lid = layer(ctx);
  rect(lid, "both", 450, 372, 100, 56, 22);
  rect(lid, "a", 278, 414, 444, 50, [30, 30, 8, 8]);
  stamp(ctx, lid, { y: jump, turn: jump / 9, about: [712, 460], rim: 7 });
}

// A person walks a dog past a tree. The ground runs under them.
function walk({ W, H, layer, stamp, inside, edge, fade, rect, disc, poly, line, curve, tube, hash }, ctx, t) {
  const SPEED = 262;
  const GROUND = 1310;
  disc(ctx, "b.62", 650, 430, 296);
  // Far hills, slower than the ground.
  const far = t * 40;
  poly(ctx, "a.2", [...curve([[-300 - far, 1180], [-60 - far, 1000], [260 - far, 1090], [560 - far, 960], [900 - far, 1080], [1260 - far, 980], [1500 - far, 1100]], false), [W + 200, H], [-300, H]]);
  rect(ctx, fade(ctx, "a.62", "a.1", 0, GROUND, 0, 1900), 0, GROUND - 22, W, H);
  for (let i = 0; i < 16; i++) {
    const x = ((hash(i, 7) * 1500 - t * SPEED) % 1500 + 1500) % 1500 - 200;
    rect(ctx, "paper", x, GROUND + 40 + hash(i, 8) * 420, 60 + hash(i, 9) * 90, 12, 6);
  }

  // The tree: its crown is printed over the sun, so the two inks mix there.
  const tx = 958 - t * SPEED;
  const tree = layer(ctx);
  poly(tree, "both", curve([[tx - 62, GROUND], [tx - 26, GROUND - 90], [tx - 20, 760], [tx - 12, 420], [tx + 12, 420], [tx + 18, 760], [tx + 24, GROUND - 90], [tx + 58, GROUND]]));
  tube(tree, "both", [[tx - 2, 720, 16], [tx - 96, 560, 9]]);
  tube(tree, "both", [[tx, 680, 14], [tx + 98, 540, 8]]);
  stamp(ctx, tree);
  const crown = layer(ctx);
  const sway = Math.sin(t * 3) * 6;
  for (const [x, y, r] of [[-160, 500, 112], [150, 505, 120], [-96, 372, 128], [100, 362, 132], [0, 262, 112], [0, 440, 160]]) disc(crown, "a", tx + x + sway * (640 - y) / 300, y, r);
  stamp(ctx, crown, { over: true });

  person({ layer, stamp, inside, edge, disc, poly, line, curve, tube }, ctx, 392, GROUND, t);
  dog({ layer, stamp, disc, poly, line, curve, tube }, ctx, 770, GROUND, t);
  const lead = layer(ctx);
  line(lead, "both", curve([[524, GROUND - 334], [640, GROUND - 268], [740, GROUND - 236], [838, GROUND - 222]], false), 9);
  stamp(ctx, lead, { rim: 5 });
}

// Where a knee is, for a hip, a foot, and two lengths of bone; bend 1 bends it forward.
function knee([hx, hy], [fx, fy], upper, lower, bend) {
  const d = Math.min(Math.hypot(fx - hx, fy - hy), upper + lower - 1);
  const base = Math.atan2(fy - hy, fx - hx);
  const angle = Math.acos((upper * upper + d * d - lower * lower) / (2 * upper * d));
  return [hx + Math.cos(base - bend * angle) * upper, hy + Math.sin(base - bend * angle) * upper];
}
// Where a foot is in its step: on the ground it goes back with it, then swings forward. step: half its length.
function footAt(phase, step, lift) {
  const p = ((phase % 1) + 1) % 1;
  // The heel comes up before the foot leaves the ground: the turn of the foot, and how far that lifts the ankle.
  const heel = p < 0.36 || p > 0.8 ? 0 : p < 0.5 ? ((p - 0.36) / 0.14) * 0.6 : 0.6 * (1 - (p - 0.5) / 0.3);
  const up = -Math.sin(heel) * 46 * (lift / 44);
  if (p < 0.5) return [step - p * 4 * step, up, heel];
  const q = (p - 0.5) * 2;
  return [-step + q * 2 * step, up - Math.sin(q * Math.PI) * lift * 0.6, q < 0.6 ? heel : -0.3 * ((q - 0.6) / 0.4)];
}

function person({ layer, stamp, inside, edge, disc, poly, line, curve, tube }, ctx, x, ground, t) {
  const phase = t / 1.2;
  const hip = [x, ground - 318 - Math.abs(Math.sin(phase * Math.PI * 2)) * 10];
  const leg = (k, swatch) => {
    const [fx, fy, tilt] = footAt(phase + k, 78, 44);
    const ankle = [x + fx, ground - 26 + fy];
    const [kx, ky] = knee(hip, ankle, 156, 150, 1);
    const one = layer(ctx);
    tube(one, swatch, [[...hip, 42], [kx, ky, 29], [...ankle, 20]]);
    const [c, n] = [Math.cos(tilt), Math.sin(tilt)];
    tube(one, "b", [[ankle[0] - 6 * c, ankle[1] + 6 - 6 * n, 22], [ankle[0] + 50 * c, ankle[1] + 12 + 50 * n, 14]]);
    stamp(ctx, one, { rim: 6 });
  };
  const swing = Math.sin(phase * Math.PI * 2);
  leg(0.5, "both");
  leg(0, "both");
  const [hx, hy] = hip;
  // The arm that holds the lead, behind the coat.
  const lead = layer(ctx);
  tube(lead, "a", [[hx + 14, hy - 205, 30], [hx + 62, hy - 100, 25], [x + 118, ground - 334, 20]]);
  disc(lead, "b", x + 130, ground - 332, 20);
  stamp(ctx, lead, { rim: 6 });
  // The head: a profile, skin in the second ink, hair in both. Solid: a tone this small would fall apart into dots.
  const head = layer(ctx);
  tube(head, "b", [[hx + 4, hy - 236, 24], [hx + 12, hy - 282, 24]]);
  poly(head, "b", curve([[hx - 36, hy - 330], [hx + 10, hy - 384], [hx + 58, hy - 356], [hx + 62, hy - 330], [hx + 78, hy - 312], [hx + 60, hy - 300], [hx + 52, hy - 268], [hx + 8, hy - 262], [hx - 28, hy - 286]]));
  poly(head, "both", curve([[hx + 62, hy - 362], [hx + 30, hy - 404], [hx - 30, hy - 400], [hx - 64, hy - 346], [hx - 48, hy - 284], [hx - 14, hy - 276], [hx - 4, hy - 318], [hx + 22, hy - 346]]));
  disc(head, "both", hx - 66, hy - 384, 34);
  stamp(ctx, head, { rim: 6 });
  // The coat.
  const coat = layer(ctx);
  poly(coat, "a", curve([[hx - 8, hy - 246], [hx + 44, hy - 216], [hx + 62, hy - 110], [hx + 72 + swing * 6, hy + 62], [hx - 10, hy + 74], [hx - 86 + swing * 8, hy + 58], [hx - 66, hy - 90], [hx - 56, hy - 210]]));
  inside(coat, () => {
    for (let k = 0; k < 4; k++) line(coat, "paper", [[hx - 120, hy + 34 - k * 66], [hx + 100, hy + 28 - k * 66]], 10);
  });
  stamp(ctx, coat, { rim: 6 });
  const arm = layer(ctx);
  const elbow = [hx - 20 - swing * 40, hy - 96];
  tube(arm, "a", [[hx - 12, hy - 200, 31], [...elbow, 26], [hx + 6 - swing * 88, hy - 2 - Math.abs(swing) * 14, 20]]);
  disc(arm, "b", hx + 10 - swing * 98, hy + 14 - Math.abs(swing) * 16, 19);
  stamp(ctx, arm, { rim: 6 });
}

function dog({ layer, stamp, disc, poly, line, curve, tube }, ctx, x, ground, t) {
  const phase = t / 0.6;
  const y = ground - 152 - Math.abs(Math.sin(phase * Math.PI * 2)) * 6;
  const leg = (at, k, bend, swatch) => {
    const [fx, fy] = footAt(phase + k, 38, 26);
    const foot = [at + fx, ground - 12 + fy];
    const top = [at, y + 10];
    const [kx, ky] = knee(top, foot, 76, 72, bend);
    const one = layer(ctx);
    tube(one, swatch, [[...top, 28], [kx, ky, 15], [...foot, 11]]);
    tube(one, swatch, [[foot[0], foot[1], 12], [foot[0] + 16, foot[1] + 1, 10]]);
    stamp(ctx, one, { rim: 5 });
  };
  leg(x - 86, 0.5, -1, "both");
  leg(x + 70, 0, 1, "both");
  const one = layer(ctx);
  const wag = Math.sin(t * 20) * 26;
  tube(one, "b", curve([[x - 104, y - 26, 16], [x - 142, y - 58, 12], [x - 158 + wag, y - 100, 7]], false));
  tube(one, "b", [[x - 88, y, 48], [x - 10, y + 4, 46], [x + 66, y, 58]]);
  tube(one, "b", [[x + 80, y - 20, 46], [x + 116, y - 96, 34]]);
  tube(one, "b", [[x + 122, y - 118, 44], [x + 188, y - 100, 23]]);
  disc(one, "both", x + 208, y - 108, 12);
  disc(one, "both", x + 142, y - 126, 8);
  line(one, "both", [[x + 74, y - 72], [x + 134, y - 52]], 20);
  stamp(ctx, one, { rim: 6 });
  leg(x - 94, 0, -1, "b");
  leg(x + 62, 0.5, 1, "b");
  const ear = layer(ctx);
  poly(ear, "both", curve([[x + 92, y - 154], [x + 122, y - 146], [x + 112, y - 84], [x + 84, y - 66], [x + 70, y - 104]]));
  stamp(ctx, ear);
}

// A phone whose screen is a level that sinks: what the number says, drawn.
function phone({ layer, stamp, inside, edge, disc, rect, poly, line, clamp }, ctx, t) {
  disc(ctx, "a.3", 890, 590, 322);
  const turned = { turn: 6, about: [860, 580] };
  const one = layer(ctx);
  rect(one, "both", 696, 240, 328, 680, 54);
  stamp(ctx, one, { ...turned, rim: 10 });
  const screen = layer(ctx);
  rect(screen, "paper", 718, 262, 284, 636, 36);
  const share = 1 - 0.27 * clamp((t - 0.3) / 0.5);
  inside(screen, () => {
    const top = [];
    const level = 898 - 600 * share;
    for (let x = 700; x <= 1020; x += 20) top.push([x, level + Math.sin(x / 34 + t * 9) * 9]);
    poly(screen, "b", [...top, [1020, 920], [700, 920]]);
  });
  rect(screen, "both", 808, 280, 104, 22, 11);
  poly(screen, "both", [[876, 480], [796, 622], [850, 622], [828, 736], [924, 578], [866, 578]]);
  stamp(ctx, screen, turned);
}
