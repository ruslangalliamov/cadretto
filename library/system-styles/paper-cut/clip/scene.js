// Where a toothache starts: a piece of an ordinary video, with its captions. A tooth lies cut open, layer under layer,
// and a hole goes down through them. The enamel has no nerves, so nothing hurts there. Under it the dentin does feel,
// and deep in the pulp sits the nerve. Then the tooth is whole again, and the clip runs in a circle.
export const seconds = 14;
export const captions = [
  { at: 0, text: "Where tooth pain starts" },
  { at: 2.6, text: "Enamel feels nothing" },
  { at: 5.3, text: "Dentin feels cold" },
  { at: 8.2, text: "Then comes the nerve" },
  { at: 11.0, text: "Now it really hurts" },
];

const HOLE = 2.8; // the hole starts in the enamel
const DENTIN = 5.4;
const NERVE = 8.3;
const HEALS = 13.25;

export function createWorld(kit) {
  const { table, sheet, place, within, ground, oval, puff, block, curve, strip, wave, step, swing, glide, hash, clamp } = kit.style;

  // The tooth, a molar with two roots, and its layers.
  const TOOTH = curve([[262, 560], [300, 452], [392, 420], [476, 456], [540, 478], [604, 456], [690, 420], [782, 452], [818, 560], [806, 690], [770, 800], [752, 930], [722, 1090], [676, 1200], [634, 1180], [622, 1060], [594, 930], [540, 880], [486, 930], [458, 1060], [446, 1180], [404, 1200], [358, 1090], [328, 930], [310, 800], [274, 690]], true);
  const DENT = curve([[336, 590], [356, 520], [410, 500], [478, 532], [540, 552], [602, 532], [670, 500], [724, 520], [744, 590], [736, 690], [722, 790], [716, 930], [692, 1070], [668, 1150], [650, 1120], [642, 1010], [620, 890], [540, 826], [460, 890], [438, 1010], [430, 1120], [412, 1150], [388, 1070], [364, 930], [358, 790], [344, 690]], true);
  const PULP = curve([[434, 680], [446, 622], [490, 622], [540, 652], [590, 622], [634, 622], [646, 680], [650, 780], [674, 900], [676, 1010], [668, 1100], [656, 1010], [634, 880], [590, 776], [540, 752], [490, 776], [446, 880], [424, 1010], [412, 1100], [404, 1010], [406, 900], [430, 780]], true);
  const NERVES = [
    curve([[412, 1180], [414, 1010], [434, 850], [480, 720], [500, 660]], false),
    curve([[668, 1180], [666, 1010], [646, 850], [600, 720], [592, 652]], false),
    curve([[646, 850], [560, 716], [540, 690]], false),
  ];

  // How deep the hole is, 0 to 3: into the enamel, the dentin, the pulp.
  const depth = (t) => (t >= HEALS ? 0 : clamp((step(t) - HOLE) / 1.5) + clamp((step(t) - DENTIN) / 1.6) + clamp((step(t) - NERVE) / 0.8));
  // The hole: a ragged shape that widens inside, from the left hollow of the crown down.
  const hole = (d, grow = 0) => {
    const way = [[628, 440], [630, 500], [628, 560], [616, 620], [604, 668]];
    const wide = [40, 36, 62, 50, 26];
    const reach = clamp(d / 3) * (way.length - 1);
    const left = [];
    const right = [];
    for (let i = 0; i <= reach + 0.001; i++) {
      const r = (wide[i] + grow) * clamp(0.45 + (reach - i) * 0.7, 0.45, 1);
      left.push([way[i][0] - r - 5 * hash(i, 1), way[i][1]]);
      right.unshift([way[i][0] + r + 5 * hash(i, 2), way[i][1]]);
    }
    const i = Math.min(way.length - 2, Math.floor(reach));
    const u = reach - i;
    const end = [way[i][0] + (way[i + 1][0] - way[i][0]) * u, way[i][1] + (way[i + 1][1] - way[i][1]) * u + 18 + grow];
    return curve([...left, end, ...right], true, 6);
  };

  function draw(node, t, box) {
    const ctx = table(node, box);
    ground(ctx, "pink.0");
    const d = depth(t);
    const aches = t >= NERVE + 0.7 && t < HEALS;
    const beat = aches ? Math.max(0, Math.sin(step(t) * Math.PI * 2.4)) : 0;

    // Pain goes out from the tooth in rounds of red paper, laid far under everything.
    if (aches) for (let i = 2; i >= 0; i--) {
      const r = 400 + i * 95 + beat * 34;
      sheet(ctx, ["red.0", "pink", "pink.2"][i], puff(540, 790, r, r * 0.98, { bumps: 22, deep: 0.07, seed: 3 }), { lift: 6 });
    }

    // The gum: two rows, one behind the tooth and one before its roots.
    sheet(ctx, "pink.2", wave(-260, 1340, 832, 26, 540, { phase: 0.72, bottom: 1700 }), { lift: 12 });
    // The bone the roots stand in.
    sheet(ctx, "cream.2", wave(-260, 1340, 1000, 16, 420, { phase: 0.2, bottom: 1700 }), { lift: 8 });
    for (let i = 0; i < 26; i++) {
      const [x, y] = [40 + 1000 * hash(i, 11), 1060 + 290 * hash(i, 12)];
      if (Math.abs(x - 540) < 260 && y < 1230) continue;
      sheet(ctx, "cream.3", oval(x, y, 9 + 11 * hash(i, 13), 7 + 8 * hash(i, 14)), { lift: 0, seed: i });
    }

    const shake = aches ? swing(t, 5, 0.25) : 0;
    place(ctx, { x: shake }, () => {
      // The tooth itself, one layer on another: enamel, dentin, pulp, and the nerve.
      sheet(ctx, "cream.0", TOOTH, { lift: 20 });
      sheet(ctx, "sky.0", curve([[300, 560], [318, 500], [352, 470], [336, 520], [322, 640]], true), { lift: 0 });
      sheet(ctx, d > 1 && t < HEALS ? "yellow" : "yellow.0", DENT, { lift: 7 });
      sheet(ctx, aches ? "red" : "red.0", PULP, { lift: 6 });
      within(ctx, PULP, () => {
        for (const [i, way] of NERVES.entries()) sheet(ctx, aches ? "yellow.0" : "red.2", strip(way, i === 2 ? 7 : 9), { lift: 3, seed: i });
      });
      // The hole, cut through the layers: brown paper under, and a dark one deeper.
      if (d > 0.02) {
        within(ctx, TOOTH, () => {
          sheet(ctx, "brown.0", hole(d, 16), { lift: 0, seed: 7 });
          sheet(ctx, "brown.3", hole(d), { lift: 2, seed: 8 });
        });
        // Those who dig it: two green ones with an eye each, busy at the bottom.
        if (t < NERVE + 0.6) for (let i = 0; i < 2; i++) {
          const way = [[628, 452], [628, 500], [622, 566], [610, 632]][Math.min(3, Math.round(d))];
          const spot = [way[0] - 24 + i * 48 + swing(t, 7, 0.5, i / 3), way[1] - 12 + swing(t, 9, 0.4, i / 2)];
          sheet(ctx, i ? "green" : "green.0", oval(...spot, 24, 20), { lift: 5, seed: 30 + i });
          sheet(ctx, "cream.0", oval(spot[0] + 5, spot[1] - 4, 9), { lift: 1, seed: 32 + i });
          sheet(ctx, "ink", oval(spot[0] + 6, spot[1] - 2, 4), { lift: 0, seed: 34 + i });
        }
      }
    });

    // Before the hole is there, the two drop onto the crown and look for a place.
    if (t > 0.9 && t < HOLE + 0.15) for (let i = 0; i < 2; i++) {
      const fall = glide(t, 0.9 + i * 0.25, 0.6);
      const spot = [600 + i * 56 + swing(t, 7, 0.5, i / 3), -80 + 506 * fall - i * 10 - (fall === 1 ? Math.abs(swing(t, 16, 0.8, i / 3)) : 0)];
      sheet(ctx, i ? "green" : "green.0", oval(...spot, 24, 20), { lift: 9, seed: 30 + i });
      sheet(ctx, "cream.0", oval(spot[0] + 5, spot[1] - 4, 9), { lift: 1, seed: 32 + i });
      sheet(ctx, "ink", oval(spot[0] + 6, spot[1] - 2, 4), { lift: 0, seed: 34 + i });
    }

    // Cold comes from above: two cubes of ice, that knock at the hole while the dentin is open.
    const comes = glide(t, DENTIN + 0.7, 0.5) - glide(t, NERVE - 0.3, 0.4);
    if (comes > 0.01) {
      const knock = Math.abs(swing(t, 16, 0.9));
      place(ctx, { x: 0, y: -430 * (1 - comes) + knock, turn: swing(t, 3, 1.3), about: [470, 330] }, () => {
        sheet(ctx, "sky", block(388, 250, 150, 150, 26), { lift: 16 });
        sheet(ctx, "sky.0", block(406, 266, 60, 28, 12), { lift: 1 });
        sheet(ctx, "sky.0", block(406, 306, 24, 50, 10), { lift: 1 });
      });
      place(ctx, { x: 0, y: -430 * (1 - comes) + 16 - knock, turn: 12 + swing(t, 4, 1.1), about: [690, 320] }, () => {
        sheet(ctx, "sky.1", block(622, 254, 136, 136, 24), { lift: 14 });
        sheet(ctx, "sky.0", block(640, 270, 52, 24, 11), { lift: 1 });
        sheet(ctx, "sky.0", block(640, 306, 22, 44, 10), { lift: 1 });
      });
    }
  }

  return {
    elements: [
      { id: "picture", type: "custom", place: { row: 0, rows: 12 }, at: 0, until: seconds, enter: "none", exit: "none", draw },
    ],
    claims: [],
    sounds: [],
  };
}
