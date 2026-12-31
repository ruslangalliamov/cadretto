// The starter scene of Chalk, in three parts: a kettle cut open while it boils, a person walking a dog past a tree,
// and a phone beside a number and a chart. It shows the line, the side of the stick, a cut face, a thing in front of
// another, a drawing made stroke by stroke, movement in steps, and the cloth. Replace it with the video's own scene.

// The words of the last part. A video keeps its words in "labels" of scenes.json; this scene brings its own, so a
// new project draws before it has any.
export const labels = { batteryLeft: "battery left", monday: "Monday", tuesday: "Tuesday", wednesday: "Wednesday" };

export function createWorld(kit) {
  const { board, hand, step, stroke, side, form, clear, smear, rub, curve, oval, block, tube, moved, hash, clamp, AREA } = kit.style;
  const { duration } = kit.timing;
  kit.timing.labels = { ...labels, ...kit.timing.labels };
  // Three parts of the same length. Inside a part, time runs from 0 to 3 whatever the length is.
  const part = duration / 3;
  const RUB = 2.68;
  // Drawn for the taller area of a video without a voice, and made smaller when captions stand under the picture.
  const fit = (AREA.bottom - AREA.top) / 1430;
  const draw = (paint) => (node, t, place) => board(node, place, (b) => {
    b.translate(540, AREA.top);
    b.scale(fit, fit);
    b.translate(-540, -130);
    paint(b, t);
  });
  const rubbed = (b, key, paint, s) => rub(b, (on) => paint(on, Math.min(s, RUB)), (s - RUB) / (3 - RUB), { key, box: [90, 150, 900, 1340] });

  // ---- A kettle cut open: the walls are cut faces, the water boils over the one yellow thing, the heater.
  function kettle(b, s) {
    const body = hand(s, -0.3, 7000);
    const rest = hand(s, 0.25, 6000);
    const now = step(s, 10);
    const hot = clamp((s - 0.85) / 0.5);

    // Steam has no line: the side of the stick, light, and its smear.
    if (hot > 0) {
      const steam = (on, press) => {
        for (let i = 0; i < 3; i++) {
          const way = [];
          for (let k = 0; k <= 7; k++) way.push([196 + 5 * k + i * (50 + 3 * k) + (8 + k * 4) * Math.sin(k * 0.95 - now * 7 + i * 0.5), 506 - k * (36 + 9 * (i % 2)) * hot]);
          stroke(on, "chalk", curve(way), { width: 30 + 6 * i, press });
        }
      };
      smear(b, (on) => steam(on, 1), { press: 0.32, blur: 36 });
      steam(b, 0.5);
    }

    form(b, tube(curve([[690, 560], [850, 548], [902, 640], [898, 860], [868, 1010], [745, 1040]]), 31), { fill: "chalk", press: 0.3, pen: rest });
    form(b, block(205, 1352, 612, 58, 20), { fill: "chalk", press: 0.3, pen: rest });
    stroke(b, "chalk", curve([[817, 1384], [900, 1396], [960, 1360], [1000, 1384], [1030, 1420]]), { width: 13, pen: rest });

    const outer = [...curve([[332, 520], [268, 500], [196, 512], [232, 590], [288, 690]]), ...curve([[288, 690], [262, 1010], [240, 1290], [276, 1330]]), ...curve([[744, 1330], [780, 1290], [752, 960], [694, 520]])];
    const inner = [...curve([[352, 560], [300, 545], [262, 548], [288, 620], [330, 700]]), ...curve([[330, 700], [310, 980], [292, 1190], [312, 1222]]), ...curve([[706, 1222], [728, 1190], [706, 960], [660, 560]])];
    form(b, outer, { width: 11, pen: body });
    side(b, "chalk", outer, { width: 5, gap: 17, press: 0.8, pen: body });
    if (body.end - 0.4 < s) clear(b, inner);
    stroke(b, "chalk", inner, { closed: true, width: 8, pen: body });

    // Water, with a surface that jumps as it boils.
    const top = (x) => 800 + hot * 11 * Math.sin(x / 34 + now * 23) + 5 * Math.sin(x / 61 - now * 9);
    const surface = [];
    for (let x = 322; x <= 688; x += 12) surface.push([x, top(x)]);
    const water = hand(s, 0.7, 5200);
    side(b, "chalk", [...surface, [712, 1010], [726, 1190], [704, 1218], [314, 1218], [294, 1190], [308, 1010]], { angle: 14, press: 0.3, pen: water });
    stroke(b, "chalk", surface, { width: 8, pen: water });

    // The heater, on two legs through the floor.
    const coil = [[372, 1290], [372, 1130]];
    for (let i = 0; i <= 90; i++) coil.push([372 + (276 * i) / 90 + 34 * Math.sin((i / 90) * 10 * Math.PI), 1100 - 44 * Math.sin((i / 90) * 10 * Math.PI + Math.PI / 2)]);
    coil.push([648, 1130], [648, 1290]);
    const heat = hand(s, 0.55, 4200);
    const share = heat.take(2200);
    if (share > 0) clear(b, tube(coil, 17), {});
    stroke(b, "accent", coil, { width: 17, p: share });
    if (hot > 0) smear(b, (on) => stroke(on, "accent", coil.slice(2, -2), { width: 90, press: 1 }), { press: hot * (0.34 + 0.08 * hash(Math.round(now * 10), 4)), blur: 60 });

    // Bubbles leave the coil small and reach the surface large.
    for (let i = 0; i < 15; i++) {
      const life = 0.6 + 0.4 * hash(i, 1);
      const born = 0.8 + hash(i, 2) * life;
      if (now < born) continue;
      const p = ((now - born) / life) % 1;
      const r = 8 + 17 * p * (0.6 + 0.6 * hash(i, 3));
      const x = 372 + 276 * hash(i, 4) + 12 * Math.sin(p * 9 + i);
      const y = 1068 + (top(x) + r + 8 - 1068) * p;
      const ring = oval(x, y, r);
      clear(b, ring);
      stroke(b, "chalk", ring, { width: 6, closed: true });
    }

    form(b, [[352, 520], [360, 462], [664, 462], [676, 520]], { fill: "chalk", press: 0.45, pen: rest });
    form(b, block(470, 424, 86, 38, 14), { fill: "chalk", press: 0.7, pen: rest });
  }

  // ---- A person walks a dog past a tree. The dog is yellow, the main thing; the tree stands back.
  const GROUND = 1330;
  function walk(b, s) {
    const tree = hand(s, 0.1, 9000);
    const line = hand(s, 0.1, 3200);
    stroke(b, "chalk", curve([[70, GROUND + 8], [380, GROUND], [700, GROUND + 10], [1010, GROUND + 2]]), { width: 9, pen: line });
    const crown = curve([[700, 700], [610, 610], [640, 480], [620, 350], [740, 270], [850, 210], [950, 290], [1015, 400], [985, 520], [1010, 640], [900, 720], [800, 690]], true);
    form(b, [...curve([[752, GROUND], [790, 1180], [794, 900], [778, 690]]), ...curve([[868, 690], [862, 900], [872, 1180], [916, GROUND]])], { fill: "chalk", press: 0.24, angle: 84, pen: tree });
    form(b, crown, { fill: "chalk", press: 0.4, angle: 38, pen: tree });
    for (const [x, y] of [[700, 440], [850, 330], [900, 500], [770, 580]]) stroke(b, "chalk", curve([[x, y], [x + 34, y + 34], [x + 70, y + 8]]), { width: 6, press: 0.8, pen: tree });

    // They stand while they are drawn, then go: eight drawings a second, and the last two leave their trace.
    const START = 0.95;
    const RATE = 8;
    const steps = Math.max(0, Math.floor((s - START) * RATE + 1e-6));
    const pair = (on, n, pens) => {
      const x = 196 + n * 23;
      person(on, x, n, pens?.body, pens?.limbs);
      dog(on, x + 300, n, pens?.dog);
      const [hx, hy] = [x + 118, 930];
      stroke(on, "accent", curve([[hx, hy], [x + 230, 1020 + 8 * Math.sin(n)], [x + 398, 1010 + 4 * Math.sin(n * 1.6)]]), { width: 7, pen: pens?.dog });
    };
    for (const back of [2, 1]) if (steps >= back) smear(b, (on) => pair(on, steps - back, null), { press: 0.16 / back, blur: 10 });
    // Three hands at once: the coat and the head, then the limbs, and the dog.
    pair(b, steps, steps ? null : { body: hand(s, 0.08, 8000), limbs: hand(s, 0.32, 13000), dog: hand(s, 0.24, 15000) });
  }
  // Where a foot is in its step: on the ground it goes back under the body, then it swings forward in the air.
  const CYCLE = 10;
  function foot(n, shift, reach, lift) {
    const p = (((n / CYCLE + shift) % 1) + 1) % 1;
    if (p < 0.5) return [reach - 4 * reach * p, 0, 0];
    const u = (p - 0.5) * 2;
    return [-reach + 2 * reach * (0.5 - 0.5 * Math.cos(Math.PI * u)), -lift * Math.sin(Math.PI * u), 26 * Math.cos(Math.PI * u)];
  }
  // The joint between two bones that reach from a to b, bent to the side `bend`.
  function joint([ax, ay], [bx, by], one, two, bend) {
    const d = Math.min(Math.hypot(bx - ax, by - ay), one + two - 1);
    const a = Math.atan2(by - ay, bx - ax) + bend * Math.acos(clamp((one * one + d * d - two * two) / (2 * one * d), -1, 1));
    return [ax + one * Math.cos(a), ay + one * Math.sin(a)];
  }
  function person(b, x, n, pen, limbs) {
    const bob = -7 * Math.abs(Math.sin((n / CYCLE) * 2 * Math.PI));
    const hip = [x, 948 + bob];
    const leg = (shift, press) => {
      const [dx, dy, tilt] = foot(n, shift, 58, 46);
      const ankle = [x + dx + 4, GROUND - 40 + dy];
      const knee = joint(hip, ankle, 178, 178, -1);
      const shoe = moved([[-26, -22], [16, -24], [36, -2], [70, 8], [74, 34], [-28, 34]], { x: ankle[0], y: ankle[1] + 4, turn: tilt });
      form(b, curve(shoe, true, 4), { fill: "chalk", press: 0.85, pen: limbs });
      form(b, tube(curve([[...hip, 58], [...knee, 45], [ankle[0], ankle[1] - 6, 37]]), 36), { fill: press ? "chalk" : null, press, angle: 78, gap: 9, pen: limbs });
    };
    const arm = (to, press, gap, bone, pen) => {
      const shoulder = [x + 2, 700 + bob];
      const elbow = joint(shoulder, to, bone, bone, 1);
      form(b, oval(to[0] + 8, to[1] + 4, 22), { pen });
      form(b, tube(curve([[...shoulder, 34], [...elbow, 30], [...to, 25]]), 28), { fill: "chalk", press, angle: 20, gap, pen });
    };
    const swing = Math.sin((n / CYCLE) * 2 * Math.PI);
    arm([x - 24 - 50 * swing, 916 + bob - 8 * Math.abs(swing)], 0.3, 0, 113, limbs);
    leg(0.5, 0.25);
    leg(0, 0.45);
    // The coat, the neck, and the head, looking right.
    form(b, [[x - 20, 640 + bob], [x + 30, 640 + bob], [x + 34, 690 + bob], [x - 26, 690 + bob]], { pen });
    const hem = 12 * swing;
    form(b, curve([[x - 34, 662 + bob], [x + 34, 662 + bob], [x + 74, 720 + bob], [x + 78, 860 + bob], [x + 92 + hem, 1032 + bob], [x - 84 + hem, 1032 + bob], [x - 80, 860 + bob], [x - 82, 730 + bob]], true), { fill: "chalk", press: 0.55, angle: 60, width: 10, pen });
    const head = [x + 10, 570 + bob];
    form(b, moved(curve([[-58, 6], [-54, -34], [-22, -66], [24, -64], [54, -36], [58, -8], [78, 16], [58, 26], [54, 52], [22, 70], [-14, 64], [-42, 44]], true), { x: head[0], y: head[1] }), { pen });
    form(b, moved(curve([[-70, 4], [-62, -50], [-20, -84], [34, -76], [64, -34], [20, -30], [-10, -8], [-34, 30], [-60, 34]], true), { x: head[0], y: head[1] }), { fill: "chalk", press: 0.95, pen });
    stroke(b, "chalk", oval(head[0] + 34, head[1] - 4, 4, 6), { width: 8, closed: true, pen });
    arm([x + 112, 924 + bob * 0.4], 1, 12, 125, pen);
  }
  function dog(b, x, n, pen) {
    const bob = -5 * Math.abs(Math.sin((n / CYCLE) * 4 * Math.PI));
    const y = 1130 + bob;
    const leg = (at, shift, back) => {
      const [dx, dy] = foot(n * 1.25, shift, 40, 26);
      const paw = [x + at + dx, GROUND - 16 + dy];
      const top = [x + at, y + 30];
      const knee = joint(top, paw, 92, 92, back ? -1 : 1);
      form(b, tube(curve([[...top, back ? 36 : 28], [...knee, 19], [paw[0], paw[1] - 6, 15], [paw[0] + 18, paw[1], 13]]), 18), { fill: "accent", line: "accent", press: 0.6, gap: 8, pen });
    };
    const wag = 18 * Math.sin(n * 1.9);
    leg(-92, 0.5, true);
    leg(92, 0, false);
    form(b, tube(curve([[x - 118, y - 18, 17], [x - 170, y - 52, 14], [x - 190 + wag, y - 128, 7]]), 12), { fill: "accent", line: "accent", press: 0.8, pen });
    leg(-104, 0, true);
    leg(80, 0.5, false);
    // Body, neck, and head in one shape.
    form(b, curve([[x - 134, y - 4], [x - 108, y - 56], [x - 10, y - 58], [x + 70, y - 70], [x + 104, y - 130], [x + 128, y - 188], [x + 182, y - 196], [x + 212, y - 164], [x + 264, y - 146], [x + 262, y - 116], [x + 204, y - 104], [x + 164, y - 84], [x + 142, y - 10], [x + 104, y + 48], [x + 10, y + 40], [x - 90, y + 52]], true), { fill: "accent", line: "accent", press: 0.8, angle: 40, width: 10, pen });
    form(b, moved(curve([[0, 0], [26, 4], [22, 58], [-4, 84], [-26, 58], [-18, 18]], true), { x: x + 142, y: y - 186, turn: 6 * Math.sin(n * 1.3) }), { fill: "accent", line: "accent", press: 1, gap: 9, pen });
    const eye = oval(x + 206, y - 158, 4);
    clear(b, oval(x + 206, y - 158, 15));
    stroke(b, "chalk", eye, { width: 11, closed: true, pen });
    stroke(b, "accent", oval(x + 260, y - 140, 8), { width: 14, closed: true, pen });
    stroke(b, "chalk", [[x + 88, y - 104], [x + 160, y - 74]], { width: 15, pen });
  }

  // ---- A phone, and what is left in it. The number, its caption, and the chart are the world's own elements.
  const LEVEL = 0.73;
  function phone(b, s) {
    const pen = hand(s, 0, 9500);
    const body = moved(block(-172, -350, 344, 700, 54), { x: 262, y: 588, turn: -3 });
    const at = (points) => moved(points, { x: 262, y: 588, turn: -3 });
    form(b, moved(body, { x: 24, y: 12 }), { width: 7, fill: "chalk", press: 0.5, pen });
    form(b, body, { width: 12, pen });
    stroke(b, "chalk", at(block(-146, -322, 292, 644, 34)), { width: 6, closed: true, pen });
    stroke(b, "chalk", at([[-34, -290], [34, -290]]), { width: 14, pen });
    // A battery on the screen, filled to its level with the side of the yellow stick.
    form(b, at(block(-38, -226, 76, 30, 8)), { fill: "chalk", press: 0.8, pen });
    stroke(b, "chalk", at(block(-92, -196, 184, 420, 24)), { width: 10, closed: true, pen });
    const now = step(s, 10);
    const full = LEVEL * (1 - (1 - clamp((now - 0.5) / 0.8)) ** 2);
    if (full > 0) {
      const top = 206 - 384 * full;
      const wave = [];
      for (let x = -74; x <= 74; x += 14) wave.push([x, top + 5 * Math.sin(x / 20 + now * 8)]);
      const level = at([...wave, [74, 206], [-74, 206]]);
      side(b, "accent", level, { press: 0.95, angle: 48 });
      stroke(b, "accent", at(wave), { width: 9 });
      smear(b, (on) => side(on, "accent", level, { press: 1 }), { press: 0.22, blur: 60 });
    }
  }

  const third = 2 * part;
  const at = (s) => third + (s * part) / 3;
  return {
    elements: [
      {
        id: "picture", type: "custom", place: { row: 0, rows: 12 }, at: 0, until: third, enter: "none", exit: "none",
        draw: draw((b, t) => {
          const s = (t * 3) / part;
          if (s < 3) rubbed(b, "kettle", kettle, s);
          else {
            rub(b, (on) => kettle(on, RUB), 1, { key: "kettle" });
            rubbed(b, "walk", walk, s - 3);
          }
        }),
      },
      {
        id: "phone", type: "custom", place: { row: 0, rows: 7, col: 0, cols: 3 }, at: third, until: duration, enter: "none",
        draw: draw((b, t) => {
          rub(b, (on) => walk(on, RUB), 1, { key: "walk" });
          phone(b, ((t - third) * 3) / part);
        }),
      },
      { id: "left", type: "number", from: 0, to: 73, suffix: "%", caption: "batteryLeft", tone: "accent", place: { row: 2, rows: 4, col: 3, cols: 3 }, at: at(0.1), until: duration, count: [at(0.2), at(0.9)] },
      {
        id: "days", type: "chart", kind: "bars", suffix: "%", place: { row: 7, rows: 5 }, at: at(0), until: duration, accent: [2],
        bars: [{ label: "monday", value: 91 }, { label: "tuesday", value: 84, at: at(0.1) }, { label: "wednesday", value: 73, at: at(0.2) }],
      },
    ],
    claims: [kit.claimShows("left", 73, at(0.95))],
    sounds: [],
  };
}
