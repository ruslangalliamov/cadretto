// The starter scene of Ink: a kettle cut open at work, a person walking a dog past a tree, and a phone beside a number
// and a chart. It shows the line that is drawn stroke by stroke, the hatching, the one spot of wash in each picture,
// red ink on what matters, and movement drawn anew twelve times a second.
// The words of its last part. A video keeps its own in scenes.json.
export const labels = { full: "in half an hour", ten: "10 min", twenty: "20 min", thirty: "30 min" };

export function createWorld(kit) {
  const { sheet, thing, curve, oval, box, limb, joint, toward, round, steps, clamp, lerp, smooth } = kit.style;
  const { duration } = kit.timing;
  kit.timing.labels = { ...labels, ...kit.timing.labels };
  const cut = [0, duration / 3, (duration * 2) / 3, duration];
  // The pictures are drawn for a frame with captions; without them they stand a little lower.
  const down = kit.frame.ACTION_CENTER - 710;
  const picture = (id, part, draw, place = { row: 0, rows: 12 }) => ({
    id, type: "custom", place, at: cut[part], until: cut[part + 1], enter: "none", exit: "none",
    draw: (node, t, place) => draw(sheet(node, place, t), t - cut[part], cut[part]),
  });

  // ---- A kettle, cut open.
  function kettle(page, t, from) {
    const at = from - 0.95;
    const y = -70 + down;
    const inside = "M 352 548 C 330 700 306 900 296 1058 L 296 1086 L 716 1086 L 716 1058 C 706 900 684 700 660 548 Z";
    const level = (x) => 664 + 5 * Math.sin(x / 34 + t * 9) + 4 * Math.sin(x / 19 - t * 13);
    const water = [];
    for (let x = 340; x <= 674; x += 12) water.push([x, level(x)]);
    water.push([690, 800], [710, 1000], [714, 1060], [298, 1060], [304, 1000], [322, 800]);

    // The stand and its cord.
    thing(page, { at, over: 0.8, y }, (pen) => {
      pen.line(curve([[770, 1172], [860, 1180], [920, 1130], [1000, 1150], [1100, 1120]]), { w: 9 });
      pen.shape(box(232, 1130, 548, 62, 26), { w: 8 });
      pen.hatch(box(232, 1130, 548, 62, 26), { tone: toward(300, 1120, 760, 1200, 0.95), angle: 80, gap: 11 });
      // The switch, with its light on.
      pen.shape(box(300, 1144, 74, 32, 14), { w: 5 });
      pen.dab(oval(337, 1160, 8, 8), { color: "accent" });
    });
    // The handle, behind the body.
    thing(page, { at: at + 0.1, over: 1, y }, (pen) => {
      const grip = limb([[668, 566, 24], [790, 560, 27], [872, 640, 30], [868, 820, 30], [812, 960, 25], [712, 1000, 22]]);
      pen.shape(grip, { w: 8 });
      pen.hatch(grip, { tone: (x, yy) => clamp((x - 760) / 130) * 0.7 + clamp((yy - 700) / 420) * 0.5, angle: 20, gap: 10 });
    });
    // The body, the spout, and the lid.
    thing(page, { at, over: 1.3, y }, (pen) => {
      const body = "M 330 520 C 306 700 274 900 262 1080 Q 262 1122 306 1126 L 706 1126 Q 750 1122 750 1080 C 738 900 706 700 682 520 Z";
      const spout = "M 338 560 C 280 552 232 560 176 520 C 186 610 232 690 316 716 Z";
      pen.shape([body, spout], { w: 9 });
      pen.hatch(body, { tone: (x, yy) => (x > 500 ? 0.95 : clamp((yy - 780) / 380) * 0.8), angle: 84, gap: 10, w: 3.4, not: inside, cross: 0.6 });
      pen.hatch(spout, { tone: toward(230, 540, 300, 720, 1), angle: 30, gap: 11 });
      const lid = "M 322 522 C 350 440 660 440 690 522 Q 506 548 322 522 Z";
      pen.shape(lid, { w: 8 });
      pen.hatch(lid, { tone: toward(430, 470, 690, 530, 1), angle: -60, gap: 11 });
      pen.shape(oval(506, 432, 36, 26), { w: 7 });
      pen.hatch(oval(506, 432, 36, 26), { tone: round(506, 432, 36, 26), gap: 9 });
      // The cut: its edge is a line of its own, and what is inside is bare paper.
      pen.shape(inside, { w: 7 });
    });
    // The water: the one spot of wash. Its top never rests.
    thing(page, { at: at + 0.9, over: 0.9, y }, (pen) => {
      pen.line(water.slice(0, 29), { w: 5 });
      pen.wash(water, "blue", { x: 8, y: 3 });
    });
    // Bubbles rise from the heater, and grow.
    thing(page, { at: at + 1, over: 0.7, y }, (pen) => {
      for (let i = 0; i < 15; i++) {
        const run = (steps(t, 15) * (0.62 + 0.3 * ((i * 7) % 5) / 5) + i * 0.37) % 1;
        const x = 340 + ((i * 97) % 330) + 12 * Math.sin(run * 9 + i);
        const top = 700;
        const r = 7 + 15 * run * (0.6 + ((i * 3) % 4) / 5);
        pen.line([...oval(x, lerp(1010, top, run), r, r * 0.94), oval(x, lerp(1010, top, run), r)[0]], { w: 4, taper: 0.5, loose: 0.3 });
      }
    });
    // The heater: a coil in red ink, and the heat that leaves it.
    thing(page, { at: at + 0.7, over: 0.8, y }, (pen) => {
      const coil = [];
      for (let k = 0; k <= 120; k++) { const a = (k / 120) * 2 * Math.PI * 8; coil.push([lerp(344, 668, k / 120) + 20 * Math.sin(a), 1048 - 17 * Math.cos(a)]); }
      pen.line(coil, { w: 8 + 1.5 * Math.sin(steps(t, 12) * 8), color: "accent", taper: 0.3, loose: 0.5 });
      for (let i = 0; i < 6; i++) {
        const run = (steps(t, 12) * 0.9 + i * 0.41) % 1;
        const x = 366 + i * 56;
        pen.line(curve([[x, 1012], [x - 13, 984], [x + 11, 956], [x - 9, 928], [x + 6, 902]]), { w: 6, color: "accent", part: [run * 1.6 - 0.6, run * 1.6], taper: 0.8 });
      }
      pen.line([[330, 1086], [338, 1040]], { w: 7 });
      pen.line([[682, 1086], [676, 1040]], { w: 7 });
    });
    // Steam: curls that run up from the spout and are gone.
    thing(page, { at: at + 1.2, over: 0.3, y }, (pen) => {
      [[190, 500, 0], [136, 512, 0.36], [236, 486, 0.7]].forEach(([x, top, phase], i) => {
        const run = (steps(t, 15) * 0.6 + phase) % 1;
        const curl = curve([[x, top], [x - 22, top - 60], [x + 14, top - 130], [x - 20, top - 205], [x + 18, top - 280], [x + i * 8 - 6, top - 350]]);
        pen.line(curl, { w: 10, part: [run * 1.5 - 0.5, run * 1.5], taper: 0.9 });
      });
    });
  }

  // ---- A person and a dog, past a tree.
  function walk(page, now, from) {
    const at = from - 0.6;
    // They are drawn standing, and then they go.
    const t = steps(Math.max(0, now - 0.45), 12) + 0.18;
    const ground = 1240 + down;
    const pace = 230;
    const way = t * pace;

    // The tree stands; the two go by, so on the page it goes back.
    thing(page, { at, over: 1, x: 760 - way * 0.62, y: ground - 14, seed: 3 }, (pen) => {
      const trunk = "M -62 0 C -30 -40 -34 -160 -40 -300 C -44 -400 -90 -470 -150 -520 L -120 -548 C -70 -510 -30 -480 -8 -440 C -6 -520 -20 -580 -30 -640 L 14 -646 C 20 -590 30 -540 34 -470 C 60 -520 100 -540 150 -570 L 172 -540 C 110 -500 60 -440 48 -340 C 40 -180 44 -60 84 0 Z";
      const crown = curve([[-250, -520], [-292, -610], [-250, -700], [-262, -800], [-160, -860], [-90, -940], [20, -930], [110, -950], [190, -870], [280, -820], [270, -720], [310, -630], [240, -540], [140, -560], [60, -520], [-40, -550], [-140, -500]], true);
      pen.shape(trunk, { w: 7, color: "thin" });
      pen.hatch(trunk, { tone: toward(-60, -200, 50, -160, 1), angle: 86, gap: 11, cross: 0.6, color: "thin" });
      pen.shape(crown, { w: 7, color: "thin" });
      pen.hatch(crown, { tone: round(-10, -740, 300, 230, 1.1), angle: -48, gap: 13, w: 3.4, bend: 30, cross: 0.6, color: "thin" });
      for (const [x, y, r] of [[-150, -720, 46], [-20, -840, 52], [110, -760, 48], [-60, -640, 44], [180, -650, 40]]) pen.line(curve([[x - r, y], [x - r * 0.6, y - r * 0.55], [x, y - r * 0.3], [x + r * 0.5, y - r * 0.6], [x + r, y]]), { w: 5, color: "thin" });
    });
    // The ground: one line, and tufts that pass.
    thing(page, { at: at + 0.1, over: 0.7, seed: 4 }, (pen) => {
      pen.line(curve([[-20, ground + 6], [260, ground], [560, ground + 8], [840, ground + 1], [1100, ground + 7]]), { w: 6 });
      for (let i = 0; i < 8; i++) {
        const x = ((((i * 173 - way) % 1240) + 1240) % 1240) - 80;
        const y = ground + 34 + ((i * 53) % 70);
        pen.line([[x, y], [x + 60 + ((i * 31) % 50), y + 3]], { w: 4 });
        if (i % 2) for (const k of [-8, 0, 8]) pen.line([[x + 20 + k * 0.4, ground + 4], [x + 20 + k, ground - 24 - (k ? 0 : 8)]], { w: 4 });
      }
    });

    const cycle = 1.12;
    const phase = t / cycle;
    // Where a foot is in its step: on the ground it goes back with it, then swings forward, lifted.
    const foot = (p, reach, lift) => {
      const q = ((p % 1) + 1) % 1;
      if (q < 0.6) return [lerp(reach, -reach, q / 0.6), 0, 0];
      const u = (q - 0.6) / 0.4;
      return [lerp(-reach, reach, smooth(u)), -lift * Math.sin(u * Math.PI), Math.sin(u * Math.PI)];
    };
    const px = 330;
    const bob = -7 * Math.abs(Math.sin(phase * 2 * Math.PI));
    const hand = [px + 128, ground - 372 + bob + 6 * Math.sin(phase * 4 * Math.PI)];
    const dx = 742 + 8 * Math.sin(t * 2.2);

    // The dog: body, neck, and head are one line.
    thing(page, { at: at + 0.35, over: 1, x: dx, y: ground, seed: 6 }, (pen) => {
      const trot = t / 0.56;
      const hop = -5 * Math.abs(Math.sin(trot * 2 * Math.PI));
      const leg = (hx, p, back) => {
        const [fx, fy] = foot(p, 38, 26);
        const hip = [hx, -92 + hop];
        const paw = [hx + fx + (back ? -4 : 4), fy - 9];
        const knee = joint(hip, paw, 50, 48, back ? -1 : 1);
        return [limb([[...hip, back ? 24 : 19], [...knee, 11], [...paw, 8]]), oval(paw[0] + 8, paw[1] + 1, 15, 8)];
      };
      // The far legs first.
      for (const [hx, p, back] of [[-74, trot + 0.5, true], [62, trot, false]]) {
        const far = leg(hx, p, back);
        pen.shape(far, { w: 5 });
        pen.hatch(far, { tone: 0.75, gap: 9, angle: 60 });
      }
      pen.place({ y: hop }, () => {
        const wag = 16 * Math.sin(t * 15);
        const tail = limb([[-96, -132, 11], [-128, -162, 9], [-146, -196, 7], [-142 + wag, -232, 3]]);
        const trunk = limb([[-84, -114, 36], [-30, -112, 36], [34, -110, 42], [68, -120, 36]]);
        const neck = limb([[60, -126, 32], [96, -170, 27], [112, -196, 26]]);
        const head = "M 84 -214 C 88 -250 128 -258 150 -238 C 160 -228 176 -222 200 -216 C 214 -212 212 -192 198 -188 C 172 -180 150 -172 126 -172 C 100 -172 82 -188 84 -214 Z";
        pen.shape([tail, trunk, neck, head], { w: 6 });
        pen.hatch(trunk, { tone: toward(-10, -128, 10, -74, 0.95), angle: -40, gap: 9, bend: 8, cross: 0.8 });
        pen.hatch(neck, { tone: toward(96, -190, 60, -110, 0.7), angle: -30, gap: 9 });
        // The ear flaps with the step.
        const flap = 8 * Math.sin(trot * 4 * Math.PI);
        const ear = curve([[104, -240], [80, -226], [66 - flap, -196], [72 - flap, -168], [92 - flap * 0.5, -176], [110, -212]], true);
        pen.shape(ear, { w: 5 });
        pen.hatch(ear, { tone: 0.95, gap: 7, angle: 70 });
        pen.dab(oval(148, -222, 5, 6));
        pen.dab(oval(204, -207, 9, 8));
        pen.line([[196, -191], [172, -194], [160, -200]], { w: 4 });
        pen.line([[76, -164], [100, -142], [118, -154]], { w: 9, color: "accent" });
      });
      for (const [hx, p, back] of [[-74, trot, true], [62, trot + 0.5, false]]) {
        const near = leg(hx, p, back);
        pen.shape(near, { w: 5 });
        pen.hatch(near, { tone: toward(hx, -110, hx, 60, 0.7), gap: 9, angle: 60 });
      }
    });

    // The person: far arm and leg, body, near leg, coat, head, near arm.
    thing(page, { at, over: 1.25, x: px, y: ground, seed: 9 }, (pen) => {
      const leg = (p) => {
        const [fx, fy, up] = foot(p, 84, 26);
        const hip = [-4, -300 + bob];
        const heel = [hip[0] + fx + 6, fy - 26];
        const knee = joint(hip, heel, 146, 142, -1);
        const tip = up * 24 * (fx < 0 ? 1 : -0.7);
        return {
          cloth: limb([[...hip, 44], [...knee, 29], [heel[0], heel[1] - 6, 21]]),
          shoe: [heel[0], heel[1], tip],
        };
      };
      const boot = ([x, y, turn]) => pen.place({ x, y, turn }, () => {
        const shoe = "M -24 -12 C -26 6 -28 16 -26 24 L 62 24 C 64 6 40 -2 22 -14 Z";
        pen.shape(shoe, { w: 6 });
        pen.hatch(shoe, { tone: 0.95, gap: 7, angle: 20 });
      });
      // The coat and the head are drawn before the legs and the arms.
      pen.when(2, () => {
        const far = leg(phase + 0.5);
        boot(far.shoe);
        pen.shape(far.cloth, { w: 6 });
        pen.hatch(far.cloth, { tone: 0.8, gap: 10, angle: 70 });
        const near = leg(phase);
        boot(near.shoe);
        pen.shape(near.cloth, { w: 6 });
        pen.hatch(near.cloth, { tone: toward(20, -200, -50, -160, 0.75), gap: 11, angle: 76 });
      });
      pen.place({ y: bob, turn: 3, about: [0, -300] }, () => {
        // The far arm holds the lead.
        const elbow = [66, -392];
        const sleeve = limb([[14, -486, 30], [...elbow, 25], [hand[0] - px - 12, hand[1] - ground - bob, 18]]);
        const fist = oval(hand[0] - px + 8, hand[1] - ground - bob, 17, 16);
        pen.when(1, () => {
          pen.shape(fist, { w: 5 });
          pen.shape(sleeve, { w: 6 });
          pen.hatch(sleeve, { tone: 0.7, gap: 10, angle: 60 });
        });

        // The coat swings behind the step.
        const sway = 16 * Math.sin(phase * 4 * Math.PI);
        const coat = `M -34 -530 C -72 -520 -86 -470 -88 -400 C -90 -330 -100 -270 ${-116 + sway} -206 C -60 -190 20 -188 ${78 + sway * 0.5} -204 C 72 -280 66 -340 64 -400 C 62 -470 52 -514 26 -530 Z`;
        pen.shape(coat, { w: 8 });
        pen.hatch(coat, { tone: toward(10, -420, -110, -300, 1), angle: 78, gap: 12, w: 3.4, bend: 10, cross: 0.72 });
        pen.line(curve([[34, -520], [44, -420], [46, -300], [52 + sway * 0.4, -200]]), { w: 5 });
        for (const y of [-440, -384, -328]) pen.dab(oval(26, y, 5, 5));

        // Head in profile: hair and hat over one line of a face.
        const face = "M -30 -640 C -10 -664 34 -660 44 -634 C 46 -622 46 -616 48 -610 L 64 -588 C 64 -580 54 -580 50 -578 C 54 -570 54 -564 48 -560 C 50 -546 40 -536 22 -536 C 16 -530 16 -520 18 -508 L -30 -508 C -26 -530 -40 -560 -38 -600 Z";
        pen.shape(face, { w: 6 });
        const hair = "M -34 -640 C -52 -610 -48 -570 -32 -548 C -18 -546 -10 -556 -8 -574 C -2 -590 2 -600 0 -626 Z";
        pen.shape(hair, { w: 5 });
        pen.hatch(hair, { tone: 1, angle: 74, gap: 7, w: 3.6 });
        pen.dab(oval(32, -604, 4, 6));
        pen.line([[20, -621], [38, -624]], { w: 5 });
        pen.line([[48, -563], [38, -558], [28, -562]], { w: 4 });
        const cap = "M -50 -628 C -60 -690 20 -708 48 -652 C 64 -648 84 -642 90 -630 C 70 -626 40 -632 10 -630 C -10 -628 -30 -622 -50 -628 Z";
        pen.shape(cap, { w: 7 });
        pen.hatch(cap, { tone: toward(30, -680, -50, -630, 1), angle: 30, gap: 9, cross: 0.7 });
        // The scarf: once around the neck, and its end in the wind.
        const blow = (k) => 12 * Math.sin(t * 9 - k);
        const end = limb([[-26, -520, 17], [-76, -520 + blow(0.6), 19], [-126, -500 + blow(1.7), 21], [-172, -506 + blow(2.8), 23]]);
        pen.shape(end, { w: 6 });
        pen.hatch(end, { tone: 0.6, angle: 88, gap: 15, w: 5 });
        const wrap = "M -42 -544 C -20 -528 16 -526 36 -538 C 46 -524 44 -508 34 -500 C 8 -490 -26 -492 -44 -506 C -52 -520 -50 -536 -42 -544 Z";
        pen.shape(wrap, { w: 6 });
        pen.hatch(wrap, { tone: 0.6, angle: 80, gap: 15, w: 5 });

        // The near arm swings against the near leg.
        const swing = Math.sin(phase * 2 * Math.PI + 1.9);
        const [ex, ey] = [-34 - 30 * swing, -404 + 4 * swing];
        const [wx, wy] = [-10 - 74 * swing, -312 - 16 * Math.abs(swing)];
        pen.when(1, () => {
          pen.shape(oval(wx + 3, wy + 16, 17, 20), { w: 5 });
          const arm = limb([[-20, -482, 33], [ex, ey, 27], [wx, wy, 21]]);
          pen.shape(arm, { w: 7 });
          pen.hatch(arm, { tone: toward(ex + 30, ey - 20, ex - 34, ey + 40, 0.95), angle: 70, gap: 11 });
        });
        pen.when(3, () => pen.wash(coat, "red", { x: 10, y: -6 }));
      });
    });
    // The lead, slack between hand and collar.
    thing(page, { at: at + 1.1, over: 0.3, seed: 12 }, (pen) => {
      const neck = [dx + 92, ground - 146];
      pen.line(curve([[hand[0] + 8, hand[1]], [lerp(hand[0], neck[0], 0.45), lerp(hand[1], neck[1], 0.7) + 34 + 8 * Math.sin(t * 6)], neck]), { w: 5, taper: 0.3 });
    });
  }

  // ---- A phone, with the world's number and chart beside it.
  const rise = [cut[2] + 0.2, cut[2] + 1.05];
  function phone(page, t, from) {
    const at = from - 0.55;
    const y = down;
    const full = 0.73 * smooth(clamp((t + from - rise[0]) / (rise[1] - rise[0])));
    thing(page, { at, over: 1.2, y, turn: -4, about: [250, 780] }, (pen) => {
      const side = box(84, 372, 372, 816, 62);
      const body = box(66, 360, 372, 816, 62);
      pen.shape([side, body], { w: 8 });
      pen.hatch(side, { tone: 0.95, gap: 8, angle: 20, not: body });
      pen.line([...body, body[0]], { w: 7 });
      const glass = box(92, 392, 320, 752, 40);
      pen.shape(glass, { w: 5 });
      pen.dab(oval(252, 422, 9, 9));
      // The battery on its screen, as much of it red as the number says.
      const cell = box(152, 560, 200, 420, 30);
      pen.shape(box(214, 528, 76, 36, 10), { w: 6 });
      pen.shape(cell, { w: 8 });
      if (full > 0.02) {
        const top = 964 - 388 * full;
        const wave = 6 * Math.sin(t * 5);
        const charge = [...curve([[164, top + wave], [210, top - wave], [260, top + wave * 0.5], [300, top + wave], [340, top - wave * 0.6]]), [340, 958], [326, 970], [178, 970], [164, 958]];
        pen.wash(charge, "red", { x: 6, y: -4 });
        pen.hatch(charge, { tone: toward(200, 700, 360, 980, 0.8), angle: -52, gap: 12, color: "accent" });
      }
      // A bolt, and light on the glass.
      pen.line([[124, 520], [204, 426]], { w: 4 });
      pen.line([[128, 560], [170, 510]], { w: 4 });
      pen.line([[210, 1112], [296, 1110]], { w: 7 });
    });
  }

  return {
    elements: [
      picture("kettle", 0, kettle),
      picture("walk", 1, walk),
      // The phone takes the left half of the grid, and leaves the right one to the words.
      picture("phone", 2, phone, { row: 0, rows: 12, col: 0, cols: 3 }),
      { id: "full", type: "number", from: 0, to: 73, suffix: "%", caption: "full", size: "display", tone: "accent", place: { row: 1, rows: 5, col: 3, cols: 3 }, at: cut[2] + 0.05, until: duration, count: rise, enter: "wipe", exit: "none" },
      {
        id: "charge", type: "chart", kind: "bars", suffix: "%", place: { row: 6, rows: 5, col: 3, cols: 3 }, at: cut[2] + 0.15, until: duration, exit: "none",
        bars: [{ label: "ten", value: 31, at: cut[2] + 0.2 }, { label: "twenty", value: 56, at: cut[2] + 0.35 }, { label: "thirty", value: 73, at: cut[2] + 0.5 }], accent: [2],
      },
    ],
    claims: [kit.claimShows("full", 73, rise[1], { until: duration - 0.1 })],
    sounds: [],
  };
}
