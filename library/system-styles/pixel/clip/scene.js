// How much sugar is in a can of cola: a piece of an ordinary video, with its captions. The can is cut open, its sugar
// jumps out cube by cube into a pile beside it, and goes back in, so the clip runs in a circle. A 12 oz can of cola
// has 39 grams of sugar, and a cube weighs about 4. The can and the cubes are drawn to one scale.
export const seconds = 14;
const GRAMS = 39;
const CUBES = Math.round(GRAMS / 4);
export const captions = [
  { at: 0, text: "One can of cola" },
  { at: 2.1, text: `${GRAMS} grams of sugar` },
  { at: 4.9, text: `That is ${CUBES} cubes` },
  { at: 10.2, text: "All in one can" },
];
export const labels = { sugar: "sugar", cubes: "cubes" };

const OPENS = 1.9;
const CLOSES = 13.3;
const FLOOR = 214;
const CAN = { x: 16, y: 98, w: 64, h: 116 };
const SIZE = 16;
// Where each cube lies in the pile, the lowest row first, when it lands there, and when it goes back.
const PILE = [];
for (let row = 0; PILE.length < CUBES; row++) for (let i = 0; i < 4 - row && PILE.length < CUBES; i++) PILE.push([97 + row * 9 + i * 18, FLOOR - SIZE - row * 17]);
const FLIGHT = 0.42;
const lands = (i) => 5.35 + i * 0.36;
const leaves = (i) => 10.5 + (CUBES - 1 - i) * 0.21;

// The can stands in the middle, and steps aside while its cubes are out.
const aside = (t) => 42 - 7 * Math.max(0, Math.min(6, Math.floor((t - 4.5) * 20), Math.ceil((13.25 - t) * 20)));

export function createWorld(kit) {
  const { layer, screen, stamp, inside, carve, rect, line, disc, poly, rounded, dots, edge, ground, cycle, hash } = kit.style;
  kit.timing.labels = { ...labels, ...kit.timing.labels };
  const mouth = [CAN.x + CAN.w / 2 - SIZE / 2, CAN.y - 6];

  function cube(ctx, x, y) {
    const one = layer(ctx);
    rect(one, "cream", x, y, SIZE, SIZE);
    edge(one, "cream.1", -3, -2);
    edge(one, "cream.0", 1, 1);
    for (let k = 0; k < 9; k++) rect(one, k % 3 ? "cream.0" : "cream.2", x + 2 + Math.floor(hash(k, 1) * (SIZE - 4)), y + 2 + Math.floor(hash(k, 2) * (SIZE - 4)), 1, 1);
    stamp(ctx, one);
  }

  function can(ctx, t) {
    const { y, w, h } = CAN;
    const x = CAN.x + aside(t);
    const body = layer(ctx);
    // The body with its shoulders and its foot.
    poly(body, "teal", [[x, y + 14], [x + 6, y + 5], [x + w - 6, y + 5], [x + w, y + 14], [x + w, y + h - 9], [x + w - 6, y + h], [x + 6, y + h], [x, y + h - 9]]);
    inside(body, () => {
      rect(body, "teal.0", x + 5, y + 5, 5, h);
      rect(body, "teal.2", x + w - 12, y + 5, 12, h);
      dots(body, "teal.2", 0.5, (mask) => rect(mask, "teal.2", x + w - 18, y + 5, 6, h));
      // The sign of the can: a wide wave and three bubbles.
      poly(body, "cream", [[x, y + 66], [x + 18, y + 54], [x + 40, y + 62], [x + w, y + 44], [x + w, y + 60], [x + 40, y + 78], [x + 18, y + 70], [x, y + 82]]);
      for (const [cx, cy, r] of [[20, 34, 6], [36, 26, 4], [44, 38, 3]]) disc(body, "cream", x + cx, y + cy, r);
      rect(body, "steel", x, y + 5, w, 5);
      rect(body, "steel.0", x, y + 5, w, 2);
      rect(body, "steel", x, y + h - 5, w, 5);
      rect(body, "steel.2", x, y + h - 2, w, 2);
    });
    const open = t >= OPENS && t < CLOSES;
    if (open) {
      // The window grows in three steps, and shuts the same way.
      const step = Math.min(3, 1 + Math.floor(Math.min(t - OPENS, CLOSES - t) * 9));
      const [wx, wy, ww, wh] = [x + 8, y + 18 + (3 - step) * 14, w - 16, 28 * step];
      const cut = layer(ctx);
      rounded(cut, "steel.0", wx - 2, wy - 2, ww + 4, wh + 4, 5);
      rounded(cut, "night.3", wx, wy, ww, wh, 4);
      const drink = layer(ctx);
      rounded(drink, "brown.2", wx, wy, ww, wh, 4);
      carve(drink, () => rect(drink, "night", wx, wy, ww, 7));
      inside(drink, () => {
        const wave = cycle(t, 4, 5);
        for (let i = 0; i < ww; i++) rect(drink, "brown.0", wx + i, wy + 7 + (((i + wave * 2) >> 3) % 2), 1, 2);
        rect(drink, "brown.3", wx + ww - 7, wy, 7, wh);
        // Bubbles go up; the sugar is grains that sink, fewer as the cubes leave.
        for (let i = 0; i < 9; i++) {
          const up = (Math.floor(t * 14) + i * 23) % (wh + 6);
          rect(drink, "brown.0", wx + 3 + ((i * 13) % (ww - 6)), wy + wh - up, 2, 2);
        }
        const out = PILE.filter((_, i) => t > lands(i) - FLIGHT && t < leaves(i) + FLIGHT).length;
        const grains = Math.round(90 * (1 - out / CUBES));
        for (let i = 0; i < grains; i++) {
          const down = (Math.floor(t * 5 + hash(i, 7) * 90)) % 74;
          rect(drink, i % 4 ? "cream" : "accent", wx + 2 + Math.floor(hash(i, 3) * (ww - 5)), wy + 11 + down, 2, 2);
        }
      });
      stamp(cut, drink, { outline: null });
      stamp(body, cut, { outline: null });
    }
    // The lid: a rim, and the hole with its tab.
    const lid = layer(ctx);
    disc(lid, "steel.0", x + w / 2, y + 5, w / 2 - 6, 5);
    disc(lid, "steel.2", x + w / 2, y + 5, w / 2 - 9, 3);
    disc(lid, "night.3", x + w / 2 - 6, y + 5, 8, 2);
    rounded(lid, "steel", x + w / 2 + 4, y + 3, 11, 4, 1);
    const shake = PILE.some((_, i) => Math.abs(t - (lands(i) - FLIGHT)) < 0.08 || Math.abs(t - leaves(i) - FLIGHT) < 0.08) ? 1 : 0;
    stamp(ctx, body, { y: shake });
    stamp(ctx, lid, { y: shake });
    // Fizz over the hole.
    for (let i = 0; i < 6; i++) {
      const up = (Math.floor(t * 12) + i * 5) % 22;
      if (up < 19 - (i % 3) * 3) rect(ctx, i % 2 ? "cream" : "teal.0", x + w / 2 - 12 + ((i * 7) % 15) + (up >> 3) % 2, y - 2 - up, up > 12 ? 1 : 2, up > 12 ? 1 : 2);
    }
  }

  // Where a cube is on its way: over in an arc, in whole steps.
  const fly = (a, b, p) => {
    const q = Math.floor(p * 7) / 7;
    return [Math.round(a[0] + (b[0] - a[0]) * q), Math.round(a[1] + (b[1] - a[1]) * q - 32 * 4 * q * (1 - q))];
  };

  function draw(node, t, place) {
    const ctx = screen(node, place);
    ground(ctx);
    // A table: a flat dim top with an edge, so the things stand on something.
    rect(ctx, "night.1", 0, FLOOR - 2, 180, 14);
    rect(ctx, "night", 0, FLOOR - 2, 180, 1);
    dots(ctx, "night.3", 0.6, (mask) => disc(mask, "night.3", CAN.x + aside(t) + CAN.w / 2 + 5, FLOOR + 1, 38, 3));
    const going = [];
    let lying = 0;
    PILE.forEach((spot, i) => {
      if (t < lands(i) - FLIGHT || t > leaves(i) + FLIGHT) return;
      if (t < lands(i)) going.push(fly(mouth, spot, (t - lands(i) + FLIGHT) / FLIGHT));
      else if (t > leaves(i)) going.push(fly(spot, mouth, (t - leaves(i)) / FLIGHT));
      else lying += 1;
    });
    if (lying) dots(ctx, "night.3", 0.6, (mask) => disc(mask, "night.3", 134, FLOOR + 1, 40, 3));
    PILE.forEach((spot, i) => {
      if (t >= lands(i) && t <= leaves(i)) cube(ctx, spot[0], spot[1] + (t - lands(i) < 0.07 ? 1 : 0));
    });
    // A cube that is inside the mouth is behind the can.
    for (const [x, y] of going) if (y > CAN.y - 12) cube(ctx, x, y);
    can(ctx, t);
    for (const [x, y] of going) if (y <= CAN.y - 12) cube(ctx, x, y);
  }

  const plate = { fill: "ink", tone: "accent", align: "center", over: "picture" };
  return {
    elements: [
      { id: "picture", type: "custom", place: { row: 0, rows: 12 }, at: 0, until: seconds, enter: "none", exit: "none", draw },
      { id: "grams", type: "number", from: 0, to: GRAMS, suffix: " g", caption: "sugar", place: { row: 0, rows: 3, col: 1, cols: 4 }, at: 2.2, until: 4.8, count: [2.3, 3.1], ...plate },
      { id: "count", type: "number", values: PILE.map((_, i) => ({ at: lands(i), value: i + 1, over: 0.04 })), caption: "cubes", place: { row: 0, rows: 3, col: 3, cols: 3 }, at: lands(0), until: 10.3, ...plate },
    ],
    claims: [kit.claimShows("grams", GRAMS, 3.2), kit.claimShows("count", CUBES, lands(CUBES - 1) + 0.3)],
    sounds: [],
  };
}
