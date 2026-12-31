// The starter scene of Paper Cut, in three parts, each a page laid over the one before it: a kettle cut open that
// boils, a person who walks a dog past a tree, and a phone with a number, a chart, and a caption. It shows sheets
// that lie over one another, a window cut in a thing, tracing paper, a torn edge, limbs on pins, and paper that slides
// in and lies down.

// The words of the third part. In a video they are in "labels" of its scenes.json, and the tool that shoots a clip of
// this scene takes them from here.
export const labels = { left: "battery left", mon: "Mon", tue: "Tue", wed: "Wed", hint: "One charge, three days" };

export function createWorld(kit) {
  const { FLOOR, table, sheet, place, within, ground, spread, oval, puff, block, curve, strip, wave, along, joint, step, swing, glide, lay, hash, clamp } = kit.style;
  const { duration } = kit.timing;
  const part = duration / 3;
  const has = (key) => Boolean(kit.timing.labels?.[key]);
  // The scene is drawn for a frame without captions; with them everything stands higher and a little smaller.
  const fit = FLOOR < 1500 ? { scale: 0.82, about: [540, 120], y: 40 } : {};

  // ---- One: a kettle, cut open.
  function kettle(ctx, t) {
    // The wall and the table it stands on.
    sheet(ctx, "yellow.2", wave(-260, 1340, 1370, 10, 900, { phase: 0.1 }), { lift: 12 });
    sheet(ctx, "brown.1", wave(-260, 1340, 1440, 8, 1300, { phase: 0.4 }), { lift: 10 });

    const boil = clamp((t - 0.1) / 1.1);
    const body = [[318, 560], [722, 560], [800, 1262], [240, 1262]];
    const window = curve([[372, 640], [540, 628], [668, 640], [700, 800], [738, 1120], [722, 1186], [540, 1196], [318, 1186], [302, 1120], [340, 800]], true, 8);

    // The handle and the spout lie behind the body.
    sheet(ctx, "ink.1", strip(curve([[700, 610], [850, 590], [930, 680], [930, 860], [880, 1010], [770, 1040]], false), 36), { lift: 14 });
    sheet(ctx, "red.2", [...curve([[360, 800], [262, 742], [226, 640], [168, 566]], false), [252, 540], ...curve([[330, 610], [380, 640]], false)], { lift: 10 });
    sheet(ctx, "red.3", curve([[172, 562], [214, 541], [254, 542], [212, 564]], true, 4), { lift: 1 });

    // Inside, from the back wall forward.
    within(ctx, [[334, 580], [706, 580], [776, 1240], [264, 1240]], () => {
      sheet(ctx, "red.3", block(240, 600, 580, 640), { lift: 0 });
      const level = 800;
      sheet(ctx, "sky.2", wave(240, 830, level - 12, 13, 210, { phase: step(t) * 0.7, bottom: 1260 }), { lift: 8, seed: 3 });
      sheet(ctx, "blue.0", wave(240, 830, level + 26, 15, 260, { phase: -step(t) * 0.8 + 0.3, bottom: 1260 }), { lift: 8, seed: 4 });
      sheet(ctx, "blue", wave(240, 830, level + 92, 12, 330, { phase: step(t) * 0.5, bottom: 1260 }), { lift: 8, seed: 5 });

      // The heater glows: papers of hotter colors laid one on another, wider as it heats.
      const coil = curve([[360, 1130], [420, 1084], [480, 1130], [540, 1084], [600, 1130], [660, 1084], [700, 1130]], false);
      const pulse = swing(t, 3, 0.6);
      if (boil > 0.35) sheet(ctx, "sky.1", puff(520, 1112, 236 * boil + pulse * 2, 104 * boil + pulse, { bumps: 13, deep: 0.1 }), { lift: 5 });
      if (boil > 0.12) sheet(ctx, "yellow.0", strip(coil, 42 * boil + pulse), { lift: 5 });
      sheet(ctx, boil > 0.2 ? "orange" : "grey.2", strip(coil, 21), { lift: 7 });
      sheet(ctx, boil > 0.5 ? "yellow.0" : boil > 0.2 ? "orange.0" : "grey.1", strip(coil, 7), { lift: 2 });

      // Bubbles leave the heater, grow, and go at the surface.
      for (let i = 0; i < 15; i++) {
        const life = (step(t) * (0.62 + 0.3 * hash(i, 1)) + hash(i, 2)) % 1;
        const r = (9 + 17 * hash(i, 3)) * (0.5 + 0.6 * life) * clamp(boil * 1.6 - hash(i, 4) * 0.5);
        if (r < 5) continue;
        const x = 350 + 350 * hash(i, 5) + 12 * Math.sin(life * 9 + i);
        const y = 1080 - (1080 - level - 20) * life;
        sheet(ctx, "sky.0", oval(x, y, r), { lift: 5, seed: i });
        if (r > 15) sheet(ctx, "cream.0", oval(x - r * 0.3, y - r * 0.3, r * 0.26), { lift: 0, seed: i });
      }
      // Steam over the water, inside.
      for (let i = 0; i < 3; i++) {
        sheet(ctx, "cream.0", cloud(400 + i * 122 + swing(t, 16, 1.6, i / 3), 716 + swing(t, 9, 1.2, i / 4), 66 + 8 * (i % 2), i + 2), { lift: 6, clear: 0.35, seed: 20 + i });
      }
    });

    // The shell: one red sheet with the window cut in it, so the inside lies deep.
    sheet(ctx, "red", body.flatMap((p, i) => corner(body, i, [30, 30, 66, 66][i])), { lift: 22, holes: [window] });
    sheet(ctx, "red.0", curve([[286, 930], [300, 800], [330, 622], [344, 622], [318, 800], [303, 930]], true, 6), { lift: 1 });
    // The rim, the lid, and its knob: the lid jumps when the water boils.
    const jump = boil > 0.8 ? Math.abs(swing(t, 9, 0.4)) : 0;
    place(ctx, { y: -jump, turn: boil > 0.8 ? swing(t, 1.4, 0.4) : 0, about: [520, 560] }, () => {
      sheet(ctx, "ink", block(490, 462, 60, 56, 22), { lift: 6 });
      sheet(ctx, "red.2", curve([[336, 562], [380, 520], [520, 498], [660, 520], [704, 562]], false), { lift: 10 });
    });
    sheet(ctx, "cream.1", block(302, 548, 436, 34, 14), { lift: 8 });
    // The foot with its light, and the cord.
    sheet(ctx, "ink", strip(curve([[800, 1330], [900, 1352], [990, 1330], [1110, 1350]], false), 11), { lift: 6 });
    sheet(ctx, "ink.1", block(196, 1256, 648, 60, [16, 16, 30, 30]), { lift: 14 });
    sheet(ctx, "ink", block(230, 1306, 580, 48, [6, 6, 24, 24]), { lift: 10 });
    sheet(ctx, boil > 0.15 ? "orange" : "grey.2", oval(520, 1285, 13), { lift: 2 });

    // Steam from the spout: torn sheets that rise, turn, and grow thin.
    for (let i = 0; i < 6; i++) {
      const life = (step(t) * 0.52 + i / 6) % 1;
      const size = (44 + 96 * life) * clamp(boil * 1.5 - 0.3);
      if (size < 14) continue;
      const x = 206 - 10 * life + 50 * Math.sin(life * 5 + i * 0.6);
      place(ctx, { turn: 30 * life * (i % 2 ? 1 : -1), about: [x, 520 - 330 * life] }, () => {
        sheet(ctx, "cream.0", cloud(x, 520 - 330 * life, size, i + 1), { lift: 8, clear: clamp(life * 1.2 - 0.3, 0.06, 0.94), seed: 40 + i });
      });
    }
  }
  // The points of a rounded corner i of a shape with straight sides.
  function corner(shape, i, r) {
    const [p, a, b] = [shape[i], shape[(i + 3) % 4], shape[(i + 1) % 4]];
    const to = (q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [p[0] + ((q[0] - p[0]) / l) * r, p[1] + ((q[1] - p[1]) / l) * r]; };
    const [s, e] = [to(a), to(b)];
    return Array.from({ length: 7 }, (_, k) => { const u = k / 6; return [0, 1].map((q) => (1 - u) ** 2 * s[q] + 2 * u * (1 - u) * p[q] + u * u * e[q]); });
  }
  const cloud = (x, y, r, seed = 1) => puff(x, y, r, r * 0.7, { bumps: 8, seed });

  // ---- Two: a walk past a tree.
  // A limb of two pieces pinned at the hip, or the shoulder, and at the knee.
  function limb(ctx, color, from, to, lengths, widths, side, options = {}) {
    const knee = joint(from, to, ...lengths, side);
    sheet(ctx, color, strip([[...knee, widths[1]], [...to, widths[2]]], 0), { lift: 5, ...options });
    sheet(ctx, color, strip([[...from, widths[0]], [...knee, widths[1] * 1.04]], 0), { lift: 5, ...options });
    return knee;
  }
  // Where a foot is in its step: it stands and slides back for a bit over half of the time, then swings forward.
  function foot(phase, stride, high) {
    const p = ((phase % 1) + 1) % 1;
    if (p < 0.55) return { x: stride * (0.5 - p / 0.55), y: 0, turn: 0 };
    const u = (p - 0.55) / 0.45;
    return { x: stride * (u - 0.5), y: -high * Math.sin(Math.PI * u), turn: 26 * Math.sin(2 * Math.PI * u) };
  }
  function walk(ctx, t) {
    const pace = 0.88;
    // The ground runs back as fast as a standing foot does.
    const gone = (step(t) * pace * 232) / 0.55;
    // The sun, the far hills, and the near ones: each row slides by slower the farther it lies.
    sheet(ctx, "yellow.0", oval(812, 400, 128), { lift: 5 });
    sheet(ctx, "yellow", oval(812, 400, 92), { lift: 5 });
    for (const [x, y, r] of [[250, 330, 120], [610, 610, 88]]) sheet(ctx, "cream.0", puff(x - gone * 0.03, y, r, r * 0.52, { bumps: 9, seed: r }), { lift: 10, seed: r });
    sheet(ctx, "teal.0", wave(-260, 1340, 860, 60, 940, { phase: 0.1 - gone * 0.00004 }), { lift: 8 });
    sheet(ctx, "green.0", wave(-260, 1340, 980, 46, 760, { phase: 0.55 - gone * 0.0001 }), { lift: 10 });
    place(ctx, { x: 330 - gone * 0.3 }, () => tree(ctx, t));
    sheet(ctx, "green", wave(-260, 1340, 1188, 16, 640, { phase: 0.2 - gone * 0.0006 }), { lift: 10 });
    sheet(ctx, "kraft.0", wave(-260, 1340, 1262, 9, 900, { phase: 0.3 - gone * 0.00111 }), { lift: 8, torn: true });
    // Stones and tufts at the edge of the path, in the pace of the walk.
    sheet(ctx, "green.2", wave(-260, 1340, 1520, 20, 520, { phase: 0.7 - gone * 0.0021 }), { lift: 14 });
    for (let i = 0; i < 5; i++) {
      const x = ((((i * 290 + 70 * hash(i, 1) - gone) % 1450) + 1450) % 1450) - 160;
      if (i % 2) for (const [turn, tall] of [[-24, 62], [0, 88], [22, 66]]) place(ctx, { turn, about: [x, 1546] }, () => sheet(ctx, "green.3", [[x - 13, 1550], [x - 3, 1550 - tall], [x + 13, 1550]], { lift: 5 }));
      else sheet(ctx, "kraft.2", curve([[x - 40, 1494], [x - 18, 1470], [x + 20, 1474], [x + 42, 1496]], true, 5), { lift: 4 });
    }

    dog(ctx, t, 770, 1394, pace);
    person(ctx, t, 400, 1394, pace);
  }
  function tree(ctx, t) {
    const sway = swing(t, 1.3, 2.6);
    sheet(ctx, "brown.2", [[-46, 1260], [-26, 900], [-34, 640], [36, 640], [34, 900], [66, 1260]], { lift: 12 });
    sheet(ctx, "brown.2", strip([[4, 830, 22], [104, 690, 13]], 0), { lift: 8 });
    sheet(ctx, "brown.2", strip([[0, 780, 20], [-104, 640, 12]], 0), { lift: 8 });
    const crown = [["green.3", -40, 500, 230], ["green.3", 130, 590, 170], ["green.2", -150, 610, 160], ["green.2", 90, 430, 180], ["green", -90, 440, 150], ["green", 70, 590, 128], ["green.0", -30, 370, 92], ["green.0", 150, 500, 70]];
    crown.forEach(([color, x, y, r], i) => place(ctx, { turn: sway * (1 + i * 0.35), about: [0, 760] }, () => sheet(ctx, color, puff(x, y, r, r * 0.84, { bumps: 8 + (i % 4), deep: 0.14, seed: i + 3 }), { lift: 11, seed: 60 + i })));
    for (let i = 0; i < 6; i++) place(ctx, { turn: sway * 2.4, about: [0, 760] }, () => sheet(ctx, "red", oval(-170 + 66 * i, 460 + 150 * hash(i, 7), 17), { lift: 5 }));
  }
  function person(ctx, t, x, floor, pace) {
    const phase = step(t) * pace;
    const bob = -9 * Math.abs(Math.sin(2 * Math.PI * phase));
    const hip = [x, floor - 336 + bob];
    const neck = [x + 14, hip[1] - 280];
    const leg = (k, color, shoe) => {
      const f = foot(phase + k, 232, 58);
      const ankle = [x + f.x, floor - 42 + f.y];
      limb(ctx, color, hip, ankle, [156, 156], [44, 34, 25], -1);
      place(ctx, { turn: f.turn, about: ankle }, () => sheet(ctx, shoe, curve([[ankle[0] - 38, ankle[1] - 8], [ankle[0] + 16, ankle[1] - 16], [ankle[0] + 70, ankle[1] + 16], [ankle[0] + 74, ankle[1] + 40], [ankle[0] - 40, ankle[1] + 40]], true, 5), { lift: 6 }));
    };
    const arm = (k, color, reach) => {
      const shoulder = [x + 6, neck[1] + 52];
      const hand = reach ?? [shoulder[0] + 104 * Math.sin(2 * Math.PI * (phase + k)) + 14, shoulder[1] + 214];
      sheet(ctx, "skin", oval(hand[0] + 6, hand[1] + 6, 25), { lift: 4 });
      limb(ctx, color, shoulder, [hand[0] - 14, hand[1] - 22], [118, 110], [36, 31, 25], 1);
      return hand;
    };
    arm(0.5, "red.3");
    leg(0.5, "blue.3", "brown.3");
    leg(0, "blue.2", "brown.2");
    // The head: the neck, the hair behind, the face with its nose, the ear, the cap.
    const nod = swing(t, 1.6, 1 / pace);
    place(ctx, { turn: nod, about: neck }, () => {
      const [hx, hy] = [x + 30, neck[1] - 92];
      sheet(ctx, "skin.2", strip([[x + 12, neck[1] + 20], [x + 18, neck[1] - 50]], 30), { lift: 4 });
      sheet(ctx, "brown.3", curve([[hx - 92, hy - 20], [hx - 40, hy - 92], [hx + 40, hy - 84], [hx + 30, hy + 10], [hx - 34, hy + 74], [hx - 86, hy + 66]], true, 6), { lift: 6 });
      sheet(ctx, "skin", curve([[hx - 52, hy - 40], [hx + 10, hy - 78], [hx + 66, hy - 44], [hx + 74, hy - 8], [hx + 104, hy + 20], [hx + 74, hy + 32], [hx + 62, hy + 66], [hx + 14, hy + 84], [hx - 42, hy + 48]], true, 7), { lift: 7 });
      sheet(ctx, "skin.2", oval(hx - 30, hy + 12, 14, 19), { lift: 3 });
      sheet(ctx, "ink", oval(hx + 46, hy - 6, 7, 9), { lift: 0 });
      sheet(ctx, "red.0", oval(hx + 30, hy + 34, 15, 11), { lift: 0 });
      sheet(ctx, "yellow", curve([[hx - 84, hy - 34], [hx - 66, hy - 92], [hx + 4, hy - 122], [hx + 62, hy - 88], [hx + 74, hy - 44], [hx - 10, hy - 48]], true, 6), { lift: 8 });
      sheet(ctx, "yellow.2", strip([[hx - 82, hy - 36], [hx - 6, hy - 50], [hx + 78, hy - 46]], 14), { lift: 5 });
      sheet(ctx, "cream", oval(hx - 6, hy - 128, 24), { lift: 6 });
    });
    // The coat, its pocket, and the scarf that flies behind.
    const flap = swing(t, 8, 1 / pace / 2);
    sheet(ctx, "red", curve([[x - 50, neck[1] + 6], [x + 56, neck[1] + 4], [x + 84, neck[1] + 130], [x + 92 + flap, hip[1] + 78], [x - 4, hip[1] + 92], [x - 104 - flap, hip[1] + 74], [x - 80, neck[1] + 130]], true, 7), { lift: 10 });
    sheet(ctx, "red.2", block(x + 14, hip[1] - 40, 58, 14, 4), { lift: 2 });
    for (const k of [0, 1, 2]) sheet(ctx, "cream", oval(x + 66 + k * 5, neck[1] + 80 + k * 62, 9), { lift: 2 });
    const fly = swing(t, 15, 0.7);
    sheet(ctx, "yellow.2", strip(curve([[x - 20, neck[1] + 6], [x - 104, neck[1] + 22 + fly * 0.5], [x - 172, neck[1] - 12 - fly], [x - 236, neck[1] + 16 + fly]], false), 25, { flat: true }), { lift: 8 });
    sheet(ctx, "yellow", strip(curve([[x - 48, neck[1] - 6], [x + 10, neck[1] + 20], [x + 70, neck[1] - 4]], false), 27), { lift: 7 });
    // The near arm holds the leash.
    const pull = swing(t, 10, 1 / pace);
    const hand = [x + 172 + pull, neck[1] + 196];
    const collar = [770 + 84, floor - 262 + dogBob(t, pace)];
    sheet(ctx, "ink.1", strip(curve([hand, [hand[0] + 110, hand[1] + 92 + pull], [collar[0] - 70, collar[1] + 26], collar], false), 6), { lift: 6 });
    arm(0, "red.2", hand);
  }
  const dogBob = (t, pace) => -7 * Math.abs(Math.sin(2 * Math.PI * step(t) * pace * 1.8));
  function dog(ctx, t, x, floor, pace) {
    const phase = step(t) * pace * 1.8;
    const top = floor - 214 + dogBob(t, pace);
    const leg = (at, k, color) => {
      const f = foot(phase + k, 128, 30);
      const paw = [x + at + f.x, floor - 14 + f.y];
      limb(ctx, color, [x + at, top + 74], paw, [70, 72], [27, 18, 13], at < 0 ? 1 : -1);
      sheet(ctx, color, oval(paw[0] + 9, paw[1], 22, 14), { lift: 3 });
    };
    // The far legs, the tail, the body, the near legs, the head.
    leg(-88, 0.5, "kraft.3");
    leg(70, 0, "kraft.3");
    place(ctx, { turn: swing(t, 20, 0.4), about: [x - 118, top + 22] }, () => sheet(ctx, "kraft.2", strip(curve([[x - 112, top + 26], [x - 166, top - 14], [x - 178, top - 84]], false).map(([a, b], i, all) => [a, b, 19 - (11 * i) / all.length]), 0), { lift: 6 }));
    sheet(ctx, "kraft.2", curve([[x - 132, top + 30], [x - 92, top - 14], [x + 10, top - 4], [x + 78, top - 40], [x + 116, top + 10], [x + 104, top + 88], [x + 10, top + 90], [x - 90, top + 104]], true, 7), { lift: 9 });
    leg(-100, 0, "kraft.2");
    leg(84, 0.5, "kraft.2");
    place(ctx, { turn: swing(t, 4, 0.63), about: [x + 96, top - 10] }, () => {
      const [hx, hy] = [x + 128, top - 86];
      sheet(ctx, "kraft.2", strip([[x + 76, top + 24, 44], [hx - 8, hy + 16, 40]], 0), { lift: 4 });
      sheet(ctx, "red", strip([[x + 62, top - 24], [x + 122, top + 2]], 13), { lift: 5 });
      sheet(ctx, "kraft.2", curve([[hx - 58, hy - 8], [hx - 24, hy - 56], [hx + 32, hy - 44], [hx + 56, hy - 10], [hx + 112, hy + 4], [hx + 116, hy + 38], [hx + 40, hy + 52], [hx - 34, hy + 48]], true, 7), { lift: 8 });
      sheet(ctx, "cream", curve([[hx + 48, hy + 12], [hx + 112, hy + 8], [hx + 114, hy + 37], [hx + 44, hy + 48]], true, 5), { lift: 2 });
      sheet(ctx, "ink", oval(hx + 110, hy + 4, 17, 13), { lift: 4 });
      sheet(ctx, "ink", oval(hx + 26, hy - 10, 8, 10), { lift: 0 });
      place(ctx, { turn: swing(t, 9, 0.63, 0.25), about: [hx - 28, hy - 36] }, () => sheet(ctx, "kraft.3", curve([[hx - 40, hy - 46], [hx - 8, hy - 34], [hx - 10, hy + 32], [hx - 38, hy + 62], [hx - 62, hy + 22]], true, 6), { lift: 8 }));
    });
  }

  // ---- Three: a phone and how much of its battery is left.
  const FULL = 0.73;
  function phone(ctx, t) {
    sheet(ctx, "pink.1", wave(-260, 1340, 1170, 44, 780, { phase: 0.2 }), { lift: 10 });
    sheet(ctx, "pink.2", wave(-260, 1340, 1540, 38, 900, { phase: 0.72 }), { lift: 12 });
    place(ctx, { turn: -5 + swing(t, 1.1, 1.8), about: [254, 730] }, () => {
      const [x, y, w, h] = [64, 330, 380, 800];
      sheet(ctx, "ink.3", block(x + 14, y + 10, w, h, 62), { lift: 26 });
      const screen = block(x + 26, y + 28, w - 52, h - 56, 40);
      within(ctx, block(x + 14, y + 14, w - 28, h - 28, 46), () => {
        sheet(ctx, "blue.3", block(x, y, w, h), { lift: 0 });
        sheet(ctx, "blue.2", wave(x - 20, x + w + 20, y + 610, 34, 420, { phase: 0.2, bottom: y + h + 20 }), { lift: 6 });
        // The battery: a slot in a cream sheet, and the charge laid into it, one strip of paper after another.
        const [bx, by, bw, bh] = [x + 94, y + 190, 192, 420];
        sheet(ctx, "cream.1", block(bx + 56, by - 40, 80, 50, 14), { lift: 6 });
        sheet(ctx, "ink.2", block(bx + 8, by + 8, bw - 16, bh - 16, 20), { lift: 0 });
        within(ctx, block(bx + 8, by + 8, bw - 16, bh - 16, 20), () => {
          const strips = 8;
          const high = ((bh - 40) * FULL) / strips;
          for (let i = 0; i < strips; i++) {
            const comes = lay(t, 0.45 + i * 0.13, { from: [i % 2 ? 210 : -210, -20], turn: i % 2 ? 12 : -12, time: 0.3 });
            const top = by + bh - 20 - high * (i + 1);
            place(ctx, { ...comes, about: [bx + bw / 2, top] }, () => sheet(ctx, ["green.2", "green.1", "green.0"][i < 3 ? 0 : i < 6 ? 1 : 2], block(bx + 4, top - 4, bw - 8, high + 12), { lift: 6, seed: 70 + i }));
          }
        });
        sheet(ctx, "cream.1", block(bx - 14, by - 14, bw + 28, bh + 28, 40), { lift: 9, holes: [block(bx + 14, by + 14, bw - 28, bh - 28, 18)] });
        const flash = 1 + (t > 1.5 ? swing(t, 0.05, 0.8) : 0);
        place(ctx, { ...lay(t, 1.55, { from: [0, -300], turn: -40, time: 0.35 }), scale: flash, about: [bx + bw / 2, by + bh / 2] }, () => {
          const [cx, cy] = [bx + bw / 2, by + bh / 2];
          sheet(ctx, "yellow.1", [[cx + 26, cy - 100], [cx - 56, cy + 16], [cx - 6, cy + 16], [cx - 26, cy + 100], [cx + 56, cy - 20], [cx + 6, cy - 20]], { lift: 10 });
        });
        // Lines of words on the screen are strips.
        sheet(ctx, "blue.0", block(x + 86, y + 676, 208, 26, 8), { lift: 4 });
        sheet(ctx, "blue.1", block(x + 116, y + 720, 148, 22, 8), { lift: 4 });
      });
      sheet(ctx, "ink.1", block(x, y, w, h, 64), { lift: 14, holes: [screen] });
      sheet(ctx, "ink.3", block(x + 130, y + 44, 120, 30, 15), { lift: 3 });
    });
  }

  const [two, three] = [part, part * 2];
  const strollPage = (ctx, t) => spread(ctx, t, two, { color: "sky.0" }, () => place(ctx, fit, () => walk(ctx, t - two)));
  const words = { at: three + 0.5, until: duration };
  return {
    elements: [
      {
        id: "picture", type: "custom", place: { row: 0, rows: 12 }, at: 0, until: three, enter: "none", exit: "none",
        draw(node, t, box) {
          const ctx = table(node, box);
          if (t < two + 0.6) {
            ground(ctx, "yellow");
            place(ctx, fit, () => kettle(ctx, t));
          }
          strollPage(ctx, t);
        },
      },
      {
        // The page fills the frame, and the phone stands in the left half of the grid: the other half is bare paper, so
        // words stand on it without a slip.
        id: "phone", type: "custom", place: { row: 0, rows: 9, col: 0, cols: 3 }, at: three, until: duration, enter: "none",
        draw(node, t, box) {
          const ctx = table(node, box);
          if (t < three + 0.6) strollPage(ctx, t);
          spread(ctx, t, three, { color: "pink.0", from: [0, kit.style.H + 60] }, () => place(ctx, fit, () => phone(ctx, t - three)));
        },
      },
      { id: "charge", type: "number", from: 0, to: 73, suffix: "%", count: [three + 0.5, three + 1.4], size: "title", ...(has("left") ? { caption: "left" } : {}), place: { row: 1, rows: 3, col: 3, cols: 3 }, ...words },
      ...(has("mon") ? [{ id: "days", type: "chart", kind: "bars", suffix: "%", place: { row: 4, rows: 5, col: 3, cols: 3 }, bars: [{ label: "mon", value: 100, at: three + 0.6 }, { label: "tue", value: 88, at: three + 0.75 }, { label: "wed", value: 73, at: three + 0.9 }], accent: [2], ...words }] : []),
      ...(has("hint") ? [{ id: "hint", type: "text", label: "hint", size: "body", fill: "ink", align: "center", valign: "middle", place: { row: 10, rows: 1, col: 0, cols: 6 }, ...words, at: three + 1 }] : []),
    ],
    claims: [],
    sounds: [],
  };
}
