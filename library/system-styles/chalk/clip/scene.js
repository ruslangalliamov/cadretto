// How one hand lifts a heavy rock: a piece of an ordinary video, with its captions. A person can't lift the rock, the
// board is wiped, and a plank on a stone does it. The law of the lever stands over the drawing, and its numbers are
// the ones the drawing is made with: the long arm is as many times longer as the push is lighter.
export const seconds = 14;
const ROCK = 80; // kilograms
const TIMES = 4; // the long arm in short ones
const PUSH = ROCK / TIMES;
export const captions = [
  { at: 0, text: `An ${ROCK} kg rock` },
  { at: 2.3, text: "One hand can't lift it" },
  { at: 4.9, text: "A board on a stone" },
  { at: 7.5, text: `One arm ${TIMES} times longer` },
  { at: 10.4, text: `Now ${PUSH} kg lifts it` },
];
export const labels = { rock: `${ROCK} kg`, push: `${PUSH} kg`, law: `${ROCK} × 1 = **${PUSH}** × ${TIMES}` };

const GROUND = 1200;
// The lever: the top of the stone it turns on, the short arm in pixels, and half the plank's thickness.
const STONE = [330, 1105];
const ARM = 140;
const HALF = 13;
const [LOW, HIGH] = [23.6, 2]; // how the plank leans, in degrees, with the rock down and lifted
const WIPE = 4.45; // the cloth takes the first drawing
const LAST = 12.75; // and the second one
const AGAIN = 13.02; // the first drawing comes back, so the clip runs in a circle

export function createWorld(kit) {
  const { board, hand, step, stroke, side, form, arrow, rub, curve, oval, tube, moved, clamp } = kit.style;
  kit.timing.labels = { ...labels, ...kit.timing.labels };
  const mix = (a, b, p) => (Array.isArray(a) ? a.map((v, i) => mix(v, b[i], p)) : a + (b - a) * p);
  const soft = (t, at, over) => { const p = clamp((t - at) / over); return p * p * (3 - 2 * p); };
  // The knee or the elbow between two ends, l long on both sides, bent to the side.
  const bend = ([ax, ay], [bx, by], l, way) => {
    const d = Math.min(Math.hypot(bx - ax, by - ay), 2 * l - 1);
    const a = Math.atan2(by - ay, bx - ax) + way * Math.acos(d / (2 * l));
    return [ax + l * Math.cos(a), ay + l * Math.sin(a)];
  };

  function rock(b, place, pens = {}) {
    const at = (points) => moved(points, place);
    form(b, at([[-215, 0], [-238, -120], [-160, -285], [0, -350], [150, -298], [232, -140], [208, 0]]), { fill: "chalk", press: 0.42, angle: 58, width: 12, gap: 8, pen: pens.line });
    side(b, "chalk", at([[60, -150], [150, -298], [232, -140], [208, 0], [40, 0]]), { press: 0.5, angle: 118, pen: pens.line });
    for (const crack of [[[0, -350], [60, -150], [40, 0]], [[60, -150], [232, -140]], [[-160, -285], [-90, -170], [60, -150]]]) stroke(b, "chalk", at(crack), { width: 7, pen: pens.line });
  }

  // A person from the side, looking left. pose: hip, chest, head, the two hands, and where the feet stand.
  function person(b, { hip, chest, head, near, far, feet }, pen) {
    const limb = (a, z, l, way, r, look) => form(b, tube(curve([a, bend(a, z, l, way), z].map(([x, y], i) => [x, y, r[i]])), 20), { width: 9, gap: 5, pen, ...look });
    const foot = (x) => form(b, curve([[x + 24, GROUND - 6], [x + 20, GROUND - 34], [x - 14, GROUND - 34], [x - 52, GROUND - 18], [x - 54, GROUND - 6]], true), { fill: "chalk", press: 0.85, width: 8, pen });
    const trousers = { fill: "chalk", press: 0.3, angle: 100 };
    limb([chest[0] - 8, chest[1] + 22], far, 128, -1, [22, 19, 17], { fill: "chalk", press: 0.3 });
    limb(hip, [feet[1], GROUND - 42], 131, 1, [38, 29, 22], { fill: "chalk", press: 0.18, angle: 100 });
    foot(feet[1]);
    limb(hip, [feet[0], GROUND - 42], 131, 1, [40, 31, 23], trousers);
    foot(feet[0]);
    // The shirt, from the shoulders to the hip.
    const lean = Math.atan2(chest[0] - hip[0], hip[1] - chest[1]);
    const long = Math.hypot(chest[0] - hip[0], chest[1] - hip[1]);
    form(b, moved(curve([[-34, 26], [-52, -long * 0.5], [-46, -long + 4], [-10, -long - 32], [34, -long - 14], [50, -long * 0.55], [44, 26]], true), { x: hip[0], y: hip[1], turn: (lean * 180) / Math.PI }), { fill: "chalk", press: 0.66, angle: 48, width: 10, gap: 6, pen });
    // The head: a bare face with a nose and a dot, and dark hair.
    const [hx, hy] = head;
    form(b, curve([[hx - 46, hy - 22], [hx - 60, hy + 6], [hx - 46, hy + 14], [hx - 42, hy + 42], [hx - 8, hy + 56], [hx + 34, hy + 40], [hx + 50, hy - 4], [hx + 30, hy - 48], [hx - 16, hy - 56]], true), { width: 10, gap: 6, pen });
    side(b, "chalk", curve([[hx - 50, hy - 26], [hx - 26, hy - 70], [hx + 26, hy - 66], [hx + 60, hy - 22], [hx + 52, hy + 30], [hx + 22, hy + 38], [hx + 14, hy - 8], [hx - 14, hy - 30]], true), { press: 0.95, angle: 40, pen });
    form(b, oval(hx - 28, hy - 2, 4, 5), { fill: "chalk", press: 1, width: 5, pen });
    limb([chest[0] + 8, chest[1] + 22], near, 128, -1, [25, 21, 19], { fill: "chalk", press: 0.66 });
  }

  const STAND = { hip: [775, 905], chest: [768, 725], head: [756, 628], near: [736, 882], far: [722, 968], feet: [745, 812] };
  const REACH = { hip: [815, 965], chest: [668, 842], head: [598, 772], near: [553, 1052], far: [566, 1010], feet: [735, 850] };
  const WATCH = { hip: [972, 905], chest: [958, 725], head: [940, 628], near: [842, 862], far: [992, 965], feet: [948, 990] };
  const PRESS = { hip: [985, 932], chest: [908, 806], head: [842, 736], near: [889, 1045], far: [962, 1010], feet: [948, 990] };
  const between = (a, z, p) => Object.fromEntries(Object.keys(a).map((key) => [key, mix(a[key], z[key], p)]));

  // The first drawing: a person and a rock, and a pull that does nothing.
  function alone(b, t, pens) {
    rock(b, { x: 335, y: GROUND - 6 }, { line: pens?.() });
    const p = soft(step(t, 8), 2.1, 0.6);
    const pose = between(STAND, REACH, p);
    if (t > 2.8 && t < WIPE) {
      const tug = Math.round((t - 2.8) * 6) % 2 ? 9 : -5;
      pose.hip = [pose.hip[0] + tug * 1.4, pose.hip[1]];
      pose.chest = [pose.chest[0] + tug * 1.6, pose.chest[1] - tug];
      pose.head = [pose.head[0] + tug * 1.6, pose.head[1] - tug];
      // The effort: three short strokes over the back of the head.
      for (const [dx, dy, ex, ey] of [[-46, -104, -64, -144], [6, -112, 8, -156], [56, -96, 78, -134]]) stroke(b, "accent", [[pose.head[0] + dx, pose.head[1] + dy], [pose.head[0] + ex, pose.head[1] + ey]], { width: 9 });
    }
    person(b, pose, pens?.());
  }

  // The second drawing: a plank on a stone, the rock on its short arm, and a hand on the long one.
  function lever(b, t) {
    const now = step(t, 8);
    const down = soft(now, 10.7, 1.3);
    const lean = mix(LOW, HIGH, down);
    const turn = -lean;
    const on = (points) => moved(points, { x: STONE[0], y: STONE[1] - HALF, turn });
    form(b, [[STONE[0] - 72, GROUND - 6], [STONE[0] - 40, STONE[1] + 34], [STONE[0] - 6, STONE[1]], [STONE[0] + 20, STONE[1] + 4], [STONE[0] + 52, STONE[1] + 44], [STONE[0] + 76, GROUND - 6]], { fill: "chalk", press: 0.75, angle: 120, pen: hand(t, 4.9, 3000) });
    const press = { ...between(WATCH, PRESS, down) };
    const [grip] = on([[ARM * TIMES, -HALF - 14]]);
    press.near = grip;
    const plank = hand(t, 5.35, 3600);
    form(b, on([[-ARM - 92, -HALF], [ARM * TIMES + 46, -HALF], [ARM * TIMES + 46, HALF], [-ARM - 92, HALF]]), { fill: "chalk", press: 0.2, angle: 8, width: 9, gap: 4, pen: plank });
    rock(b, { ...Object.fromEntries(["x", "y"].map((key, i) => [key, on([[-ARM, -HALF - 5]])[0][i]])), scale: 0.5, turn }, { line: hand(t, 5.95, 5200) });
    // The arms: the short one once, and the long one step by step, as many hops as it is longer. The hops are wiped
    // before the plank moves.
    const hops = (o, at) => {
      stroke(o, "chalk", on([[-ARM, 0], [0, 0]]), { width: 20, press: 1, pen: hand(at, 7.45, 700) });
      for (let i = 0; i < TIMES; i++) {
        const pen = hand(at, 8 + i * 0.36, 1000);
        stroke(o, "accent", on(oval(ARM * (i + 0.5), -HALF - 10, ARM / 2 - 5, 58, -90, 90)), { width: 10, pen });
        stroke(o, "accent", on([[ARM * i + 6, 0], [ARM * (i + 1) - 6, 0]]), { width: 18, press: 1, pen });
      }
    };
    if (t > 7.4 && t < 10.6) rub(b, (o) => hops(o, Math.min(t, 10.25)), (t - 10.25) / 0.33, { key: "hops", box: [300, 700, 640, 440] });
    person(b, press, hand(t, 6.3, 7600));
    if (t > 11.7) arrow(b, "accent", [[800, 868], [800, 1014]], { head: 34, pen: hand(t, 11.7, 700) });
  }

  const draw = (node, t, place) => board(node, place, (b) => {
    stroke(b, "chalk", [[78, GROUND], [560, GROUND + 3], [1004, GROUND - 1]], { width: 11 });
    for (let x = 110; x < 990; x += 88) stroke(b, "chalk", [[x + 26, GROUND + 14], [x, GROUND + 44]], { width: 6, press: 0.7 });
    const box = [60, 480, 960, 712];
    if (t < WIPE + 0.35) rub(b, (on) => alone(on, Math.min(t, WIPE)), (t - WIPE) / 0.35, { key: "alone", box });
    else if (t < AGAIN) {
      rub(b, (on) => alone(on, WIPE), 1, { key: "alone", box });
      rub(b, (on) => lever(on, Math.min(t, LAST)), (t - LAST) / 0.3, { key: "lever", box });
    } else {
      let at = AGAIN - 0.08;
      alone(b, 0, () => hand(t, (at += 0.08), 24000));
    }
  });

  const words = (id, label, size, place, at, until, more = {}) => ({ id, type: "text", label, size, place, at, until, align: "center", ...more });
  return {
    elements: [
      // The drawing takes the lower cells and the words the upper ones; its canvas is the whole frame all the same.
      { id: "picture", type: "custom", place: { row: 8, rows: 4 }, at: 0, until: seconds, enter: "none", exit: "none", draw },
      words("heavy", "rock", "display", { row: 2, rows: 2, col: 0, cols: 4 }, 0, WIPE + 0.1, { tone: "accent", enter: "none" }),
      words("load", "rock", "title", { row: 5, rows: 2, col: 0, cols: 2 }, 6.7, LAST + 0.1),
      words("law", "law", "title", { row: 2, rows: 2, col: 0, cols: 6 }, 9.4, LAST + 0.1),
      words("push", "push", "title", { row: 6, rows: 2, col: 3, cols: 2 }, 11.2, LAST + 0.1, { tone: "accent" }),
      words("heavy-again", "rock", "display", { row: 2, rows: 2, col: 0, cols: 4 }, AGAIN + 0.3, seconds, { tone: "accent" }),
    ],
    claims: [],
    sounds: [],
  };
}
