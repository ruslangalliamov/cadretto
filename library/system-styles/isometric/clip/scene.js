// What happens after someone presses "pay": a piece of an ordinary video, with its captions. The phone, the shop, and
// the bank stand on three islands with bridges between them. The request runs to the bank, the bank sets the money
// aside and says yes, the parcel comes out, and the coins themselves follow later. Then it starts again.
export const seconds = 14;
export const captions = [
  { at: 0, text: "You press pay" },
  { at: 2.4, text: "Shop asks the bank" },
  { at: 5.2, text: "Bank sets money aside" },
  { at: 8.2, text: "And says yes" },
  { at: 10.6, text: "Money comes later" },
];

// Where the islands lie: their far corner and size.
const SHOP = [-3, 0.2];
const BANK = [0.2, -3];
const PHONE = [3.95, 4.35];
// The middle of the phone's foot.
const FOOT = [PHONE[0] + 0.45, PHONE[1] + 1];
const SIDE = 2.8;
// The ways of what runs between them.
const TO_SHOP = [[4.2, FOOT[1], 0], [-0.6, FOOT[1], 0], [-0.6, 2.75, 0]];
const TO_BANK = [[-0.3, 1, 0], [2.45, 1, 0], [2.45, -0.55, 0]];
const TRAY = [2.45, -1.05];
const back = (way) => [...way].reverse();

// When things happen.
const PRESS = 0.75;
const ASKS = [[1.25, 2.7, TO_SHOP], [3.2, 4.7, TO_BANK]];
const YES = [[8.45, 9.35, back(TO_BANK)], [9.5, 10.6, back(TO_SHOP)]];
const PAID = 10.6;
const RESET = 13.2;
// Where the picture looks: the time it gets there from and to, the pixels in a unit, and the point. The bank close up
// is cut to and from right on a new phrase: a move would carry the phone under the caption.
const LOOKS = [
  [0, 0, 158, [4.05, 4.2, 1.42]],
  [1.5, 2.5, 94, [1.6, 1.6, 0]],
  [5.19, 5.2, 164, [2.24, -1.84, 0.72]],
  [5.2, 8.1, 176, [2.24, -1.84, 0.72]],
  [8.19, 8.2, 94, [1.6, 1.6, 0]],
  [13, 13.9, 158, [4.05, 4.2, 1.42]],
];

export function createWorld(kit) {
  const { page, floor, shadow, thing, put, block, extrude, cylinder, flat, line, lay, rounded, oval, along, ease, land, cycle, mix, clamp } = kit.style;

  function islands(view) {
    const ground = thing(view, { at: [0, 0, 0] });
    // Far ones first, and the bridges between.
    const slab = (x, y, w, d) => block(ground, "white", [x, y, -0.42], [w, d, 0.42], { r: 0.25 });
    const bridge = (x, y, w, d) => block(ground, "grey", [x, y, -0.2], [w, d, 0.16]);
    slab(...BANK, SIDE, SIDE);
    slab(...SHOP, SIDE, SIDE);
    bridge(2.2, -0.2, 0.5, 1.45);
    bridge(-0.2, 0.75, 2.4, 0.5);
    bridge(-0.85, 3, 0.5, 2.6);
    bridge(-0.35, 5.1, 4.3, 0.5);
    slab(...PHONE, 2.8, 2);
    put(view, ground);
  }

  function shop(view, t) {
    const at = [...SHOP, 0];
    shadow(view, rounded(at[0] + 0.3, at[1] + 0.2, 2.2, 1.5, 0), 0.5, 0, "white.2");
    const g = thing(view, { at });
    block(g, "teal", [0.3, 0.2, 0], [2.2, 1.5, 1.5]);
    // The window with things on two shelves, and the door.
    flat(g, "cream.0", lay("left", [0.3, 1.7, 0], rounded(0.14, 0.3, 1.16, 0.78, 0.05)), { line: "teal.3" });
    for (const [u, v, r, color] of [[0.4, 0.44, 0.1, "red"], [0.72, 0.44, 0.1, "blue"], [1.04, 0.44, 0.1, "yellow"]]) flat(g, color, lay("left", [0.3, 1.7, 0], rounded(u - r, v - 0.13, r * 2, 0.24, 0.04)), { line: "ink.3" });
    flat(g, "ink", lay("left", [0.3, 1.7, 0], rounded(1.46, 0, 0.56, 1.06, 0.03)), { line: "teal.3" });
    flat(g, "cream.0", lay("right", [2.5, 0.2, 0], rounded(0.35, 0.45, 0.8, 0.6, 0.05)), { line: "teal.3" });
    block(g, "teal", [0.2, 0.1, 1.5], [2.4, 1.7, 0.16]);
    // The awning, in stripes.
    const [top, low, out] = [1.5, 1.14, 0.55];
    flat(g, "red.2", [[2.6, 1.8, top], [2.6, 1.8 + out, low], [2.6, 1.8, low]], { line: "red.3" });
    for (let i = 0; i < 8; i++) {
      const [a, b] = [0.2 + i * 0.3, 0.5 + i * 0.3];
      flat(g, i % 2 ? "white.0" : "red.0", [[a, 1.8, top], [b, 1.8, top], [b, 1.8 + out, low], [a, 1.8 + out, low]], { line: "red.3" });
      flat(g, i % 2 ? "white" : "red", [[a, 1.8 + out, low], [b, 1.8 + out, low], [b, 1.8 + out, low - 0.16], [a, 1.8 + out, low - 0.16]], { line: "red.3" });
    }
    // The sign on the roof: a bag.
    extrude(g, "yellow", "left", [0.95, 0.75, 1.66], [[0.06, 0], [0.86, 0], [0.92, 0.8], [0, 0.8]], 0.36);
    line(g, "yellow.3", lay("left", [0.95, 1.11, 1.66], [[0.26, 0.62], [0.27, 0.4], [0.36, 0.3], [0.56, 0.3], [0.65, 0.4], [0.66, 0.62]]), 7);
    put(view, g);
    // The parcel comes out of the door once the bank has said yes.
    const out2 = ease(t, 9.45, 10.05) - (t >= RESET ? 1 : 0);
    if (out2 > 0) {
      const box = thing(view, { at: [at[0] + 1.72, at[1] + 1.72 + 0.62 * out2, 0], width: 5, depth: 2 });
      const s = 0.3 + 0.26 * out2;
      block(box, "brown", [0, -s / 2, 0], [s, s, s]);
      flat(box, "cream.0", lay("top", [0, -s / 2, s], rounded(s * 0.38, 0, s * 0.24, s, 0)));
      flat(box, "cream", lay("left", [0, s / 2, 0], rounded(s * 0.38, s * 0.5, s * 0.24, s * 0.5, 0)));
      put(view, box);
    }
  }

  function bank(view, t) {
    const at = [...BANK, 0];
    shadow(view, rounded(at[0] + 0.25, at[1] + 0.15, 2.3, 1.25, 0), 0.4, 0, "white.2");
    const g = thing(view, { at });
    block(g, "grey", [0.25, 0.15, 0], [2.3, 1.3, 0.12]);
    block(g, "grey", [0.36, 0.15, 0.12], [2.08, 1.16, 0.12]);
    block(g, "blue", [0.5, 0.2, 0.24], [1.8, 0.7, 1.12]);
    flat(g, "ink", lay("left", [0.5, 0.9, 0.24], rounded(0.66, 0, 0.48, 0.86, 0.04)), { line: "blue.3" });
    for (let i = 0; i < 4; i++) cylinder(g, "white", [0.6 + i * 0.53, 1.1, 0.24], 0.1, 1.12);
    block(g, "white", [0.4, 0.15, 1.36], [2, 1.12, 0.16]);
    extrude(g, "blue", "left", [0.4, 0.15, 1.52], [[0, 0], [2, 0], [1, 0.62]], 1.12);
    flat(g, "yellow.0", lay("left", [0.4, 1.27, 1.52], oval(1, 0.25, 0.15)), { line: "yellow.3" });
    put(view, g);

    // The money: three piles. A light runs up them while it is counted; three coins go aside, and later to the shop.
    const HIGH = 0.1;
    const R = 0.22;
    const coins = [];
    const coin = (color, x, y, z) => coins.push({ color, at: [x, y, z] });
    const pour = (list) => list.sort((a, b) => a.at[0] - b.at[0] || a.at[2] - b.at[2]).forEach(({ color, at: spot }) => {
      const c = thing(view, { at: spot, width: 4 });
      cylinder(c, color, [0, 0, 0], R, HIGH);
      put(view, c);
    });
    const gone = [];
    const tray = thing(view, { at: [...TRAY, 0], width: 4 });
    cylinder(tray, t > 6.5 && t < 8.2 ? "orange" : "grey", [0, 0, 0], 0.34, 0.06);
    put(view, tray);
    const count = t > 5.6 && t < 6.6 ? Math.floor((t - 5.6) * 15) : -1;
    for (let pile = 0; pile < 3; pile++) {
      const x = at[0] + 0.42 + pile * 0.56;
      for (let i = 0; i < 5; i++) {
        const moved = pile === 2 && i >= 2 ? 4 - i : -1;
        const lit = count === pile * 5 + i;
        if (moved < 0 || t >= RESET) { coin(lit ? "orange" : "yellow", x, TRAY[1], i * HIGH); continue; }
        // The first to go aside is the top one; it lies lowest on the tray and leaves last.
        const aside = ease(t, 6.65 + moved * 0.3, 7.15 + moved * 0.3);
        const from = [x, i * HIGH];
        const to = [TRAY[0], 0.06 + moved * HIGH];
        const leaves = 11 + (2 - moved) * 0.4;
        if (t < leaves) {
          coin(aside > 0 || lit ? "orange" : "yellow", mix(from[0], to[0], aside), TRAY[1], mix(from[1], to[1], aside) + 0.5 * Math.sin(Math.PI * aside));
          continue;
        }
        const p = ease(t, leaves, leaves + 1.25);
        const [cx, cy] = along([[...TRAY, 0], ...back(TO_BANK), [-0.42, 2.6, 0]], p);
        gone.push({ color: "orange", at: [cx, cy, p < 0.1 ? mix(to[1], 0, p * 10) : p > 0.9 ? (2 - moved) * HIGH * (p - 0.9) * 10 : 0] });
      }
    }
    pour(coins);
    // Those on their way go over the shop's island, so they are put after the shop.
    return () => pour(gone);
  }

  function phone(view, t) {
    shadow(view, rounded(FOOT[0], FOOT[1] - 0.3, 1.9, 0.3, 0), 0.4, 0, "white.2");
    const g = thing(view, { at: [...FOOT, 0] });
    extrude(g, "violet", "left", [0, -0.3, 0], rounded(0, 0, 1.9, 3.32, 0.28), 0.3);
    const on = (shape) => lay("left", [0, 0, 0], shape);
    flat(g, "white.0", on(rounded(0.11, 0.11, 1.68, 3.1, 0.19)), { line: "violet.3" });
    flat(g, "ink", on(rounded(0.7, 2.99, 0.5, 0.1, 0.05)));
    flat(g, "violet.2", lay("right", [1.9, -0.22, 2.1], rounded(0, 0, 0.12, 0.6, 0.05)));
    const paid = t >= PAID && t < RESET;
    if (paid) {
      const grow = land(t, PAID, PAID + 0.4);
      flat(g, "green", on(oval(0.95, 1.98, 0.6 * grow)), { line: "green.3" });
      if (grow > 0.8) line(g, "white.0", on([[0.66, 1.96], [0.88, 1.72], [1.28, 2.22]]), view.unit * 0.13);
      flat(g, "grey.0", on(rounded(0.4, 1.08, 1.1, 0.14, 0.07)));
      flat(g, "grey.0", on(rounded(0.6, 0.78, 0.7, 0.14, 0.07)));
    } else {
      // What is bought: a lamp on its card, and two bars for the words.
      flat(g, "water.0", on(rounded(0.26, 1.6, 1.38, 1.24, 0.12)), { line: "water.2" });
      flat(g, "ink", on(rounded(0.91, 1.84, 0.08, 0.5, 0.02)));
      flat(g, "ink", on(rounded(0.66, 1.74, 0.58, 0.12, 0.05)));
      flat(g, "red", on([[0.72, 2.7], [1.18, 2.7], [1.4, 2.22], [0.5, 2.22]]), { line: "red.3" });
      flat(g, "grey.2", on(rounded(0.26, 1.32, 0.92, 0.13, 0.06)));
      flat(g, "grey.0", on(rounded(0.26, 1.1, 0.6, 0.13, 0.06)));
      // The button goes in, a ring runs out from it, and it waits with three dots.
      const waits = t >= PRESS + 0.35 && t < RESET;
      const inward = t < RESET ? mix(0.12, 0.02, ease(t, PRESS - 0.12, PRESS) - ease(t, PRESS + 0.2, PRESS + 0.35)) : 0.12;
      for (const late of [0, 0.16]) {
        const p = (t - PRESS - late) / 0.5;
        if (p <= 0 || p >= 1) continue;
        const d = 0.24 * p;
        const ring = on(rounded(0.26 - d, 0.34 - d, 1.38 + d * 2, 0.52 + d * 2, 0.16 + d));
        line(g, "orange", [...ring, ring[0]], view.unit * 0.05 * (1 - p * 0.7));
      }
      extrude(g, waits ? "grey" : "orange", "left", [0.26, 0, 0.34], rounded(0, 0, 1.38, 0.52, 0.16), inward);
      const face = (shape) => lay("left", [0.26, inward, 0.34], shape);
      if (waits) for (let i = 0; i < 3; i++) flat(g, Math.floor(t * 5) % 3 === i ? "ink" : "white.0", face(oval(0.45 + i * 0.24, 0.26, 0.065)));
      else {
        // A bank card on the button.
        flat(g, "white.0", face(rounded(0.46, 0.12, 0.46, 0.29, 0.05)));
        flat(g, "ink", face(rounded(0.46, 0.28, 0.46, 0.07, 0)));
      }
    }
    put(view, g);
  }

  // A tile that runs along a bridge: the request with a card on it, or the answer with a check.
  function message(view, t, [from, to, way], yes) {
    if (t < from || t > to) return;
    const p = ease(t, from, to);
    const size = clamp(Math.min(t - from, to - t) / 0.12, 0.2, 1);
    const g = thing(view, { at: along(way, p), width: 5, depth: 2 });
    const [w, d] = [0.78 * size, 0.56 * size];
    block(g, yes ? "green" : "orange", [-w / 2, -d / 2, 0.02], [w, d, 0.16], { r: 0.08 });
    const top = (shape) => lay("top", [-w / 2, -d / 2, 0.18], shape.map(([x, y]) => [x * w, y * d]));
    if (yes) line(g, "white.0", top([[0.28, 0.5], [0.44, 0.74], [0.74, 0.26]]), view.unit * 0.08);
    else {
      flat(g, "white.0", top(rounded(0.2, 0.2, 0.6, 0.6, 0.08)));
      flat(g, "ink", top(rounded(0.2, 0.32, 0.6, 0.16, 0)));
    }
    put(view, g);
  }

  function draw(node, t, box) {
    let [, , unit, look] = LOOKS[0];
    for (const [from, to, u, point] of LOOKS.slice(1)) {
      const p = ease(t, from, to);
      unit = mix(unit, u, p);
      look = look.map((v, i) => mix(v, point[i], p));
    }
    const view = page(node, box, { unit, look });
    floor(view, { step: 2, z: -0.42 });
    islands(view);
    const paying = bank(view, t);
    shop(view, t);
    paying();
    for (const one of ASKS) message(view, t, one, false);
    for (const one of YES) message(view, t, one, true);
    phone(view, t);
  }

  return {
    elements: [{ id: "picture", type: "custom", place: { row: 0, rows: 12 }, at: 0, until: seconds, enter: "none", exit: "none", draw }],
    claims: [],
    sounds: [],
  };
}
