// The myth that only a tenth of the brain works: a piece of an ordinary video, with its captions. The myth is printed
// in the first ink and the fact in the second. The brain is drawn as ten folds, so one of them is the tenth.
export const seconds = 14;
export const captions = [
  { at: 0, text: "The 10% brain myth" },
  { at: 2.6, text: "Only a tenth works" },
  { at: 5.1, text: "Scans say otherwise" },
  { at: 7.8, text: "Every part gets used" },
  { at: 10.5, text: "Even while asleep" },
];
export const labels = { myth: "the myth", fact: "the fact" };

const EMPTY = 2.7; // the other nine folds go blank from here
const SCAN = [5.3, 7.3]; // the scanner goes down the head
const SLEEP = 10.4; // a new sheet: the head on a pillow
const AGAIN = 13.35; // and the first one again, so the clip runs in a circle

const HEAD = [[322, 1340], [345, 1240], [300, 1130], [238, 985], [240, 800], [330, 655], [480, 585], [640, 598], [752, 685], [792, 800], [790, 868], [812, 915], [862, 992], [842, 1016], [806, 1026], [816, 1058], [802, 1080], [814, 1106], [794, 1136], [802, 1186], [764, 1226], [688, 1236], [650, 1268], [662, 1340]];
const MIDDLE = [545, 940];
// The folds: each a thick bent bar. An arc is part of an oval around the middle of the brain, in degrees.
const arc = (rx, ry, from, to) => Array.from({ length: 7 }, (_, i) => {
  const a = ((from + ((to - from) * i) / 6) * Math.PI) / 180;
  const bump = 1 + 0.07 * Math.sin(i * 2.1 + from);
  return [512 + rx * bump * Math.cos(a), 812 - ry * bump * Math.sin(a)];
});
const FOLDS = [
  { points: arc(192, 134, -14, 22), r: 42 },
  { points: arc(188, 134, 50, 78), r: 42 },
  { points: arc(188, 134, 104, 132), r: 42 },
  { points: arc(192, 134, 160, 196), r: 42 },
  { points: [[612, 792], [570, 762], [532, 780]], r: 38 },
  { points: [[450, 776], [420, 800], [436, 836]], r: 38 },
  { points: [[652, 900], [600, 872], [540, 880]], r: 40 },
  { points: [[448, 918], [400, 916], [372, 908]], r: 38 },
  { points: [[610, 968], [560, 972], [502, 966]], r: 36 },
  { points: [[424, 1006], [396, 1012], [366, 998]], r: 40 },
];
const TENTH = 1; // the fold that works in the myth

export function createWorld(kit) {
  const { print, layer, stamp, rect, disc, poly, tube, carve, curve, line, clamp, cycle } = kit.style;
  kit.timing.labels = { ...labels, ...kit.timing.labels };
  const low = FOLDS.map(({ points }) => Math.max(...points.map(([, y]) => y)));

  // What a fold is printed with now.
  function swatch(i, t) {
    const scanned = 560 + ((t - SCAN[0]) / (SCAN[1] - SCAN[0])) * 560;
    if (t >= AGAIN || t < SCAN[0] || low[i] > scanned) {
      const blank = t > EMPTY + (i < TENTH ? i : i - 1) * 0.16 && t < AGAIN;
      if (i === TENTH) return cycle(t, 2, 3) ? "both" : "a";
      return blank ? "paper" : "a.4";
    }
    // At work: the folds take turns to flare in the deep color.
    return (Math.floor(t * 5) + i * 3) % 10 < 2 ? "both" : "b";
  }

  function draw(ctx, t) {
    const asleep = t >= SLEEP && t < AGAIN;
    const fact = t >= SCAN[1] && t < AGAIN;
    const turn = asleep ? { turn: -90, about: MIDDLE, x: 0, y: 40 } : {};
    disc(ctx, fact ? "b.24" : "a.2", 540, 970, 385);
    if (asleep) {
      // The night: a moon with a bite of paper out of it, and a few stars.
      const moon = layer(ctx);
      disc(moon, "a", 884, 402, 96);
      carve(moon, (mask) => disc(mask, "a", 838, 370, 86));
      stamp(ctx, moon);
      for (const [x, y, r] of [[770, 560, 13], [960, 600, 11], [768, 300, 10]]) disc(ctx, cycle(t, 4, 4) === Math.round(r) % 4 ? "a" : "b", x, y, r);
      rect(ctx, "a.45", 80, 1200, 920, 176, 80);
      const pillow = layer(ctx);
      rect(pillow, "b", 150, 1196, 560, 120, 60);
      stamp(ctx, pillow, { rim: 9 });
    }
    // The head, breathing when it is asleep.
    const breath = asleep ? -4 * cycle(t, 2, 1) : 0;
    const head = layer(ctx);
    poly(head, "a", curve(HEAD, true));
    stamp(ctx, head, { ...turn, y: (turn.y ?? 0) + breath, rim: 10 });
    const brain = layer(ctx);
    FOLDS.forEach(({ points, r }, i) => tube(brain, swatch(i, t), curve(points, false).map(([x, y]) => [x, y, r])));
    stamp(ctx, brain, { ...turn, y: (turn.y ?? 0) + breath, rim: 13 });
    // The blank folds keep an edge, so nine are seen to be there.
    if (t > EMPTY && t < SCAN[1]) FOLDS.forEach(({ points, r }, i) => {
      if (swatch(i, t) !== "paper") return;
      const one = layer(ctx);
      const way = curve(points, false);
      tube(one, "a.55", way.map(([x, y]) => [x, y, r]));
      carve(one, (mask) => tube(mask, "a", way.map(([x, y]) => [x, y, r - 9])));
      stamp(ctx, one);
    });
    // The scanner: a bar of the second ink over everything, with its light above it.
    if (t >= SCAN[0] && t < SCAN[1]) {
      const y = 560 + ((t - SCAN[0]) / (SCAN[1] - SCAN[0])) * 560;
      rect(ctx, "+b.4", 170, y - 90, 740, 90);
      rect(ctx, "b", 130, y - 12, 820, 24, 12);
      for (const x of [130, 950]) disc(ctx, "both", x, y, 26);
    }
    // The blanket, over the end of the neck.
    if (asleep) {
      const cover = layer(ctx);
      poly(cover, "both", curve([[1060, 846], [930, 868], [862, 960], [846, 1120], [838, 1260], [850, 1384], [1060, 1384]], false));
      line(cover, "b", curve([[1060, 912], [962, 930], [916, 1000], [902, 1130], [896, 1384]], false), 20);
      stamp(ctx, cover, { rim: 10, y: breath });
    }
  }

  const laid = (t) => {
    const from = t >= AGAIN ? AGAIN : t >= SLEEP ? SLEEP : -9;
    return { a: clamp(0.35 + (t - from) * 2.6), b: clamp((t - from - 0.1) * 2.9) };
  };
  const number = { type: "number", place: { row: 0, rows: 4, col: 0, cols: 4 } };
  return {
    palette: "blue-pink",
    elements: [
      { id: "picture", type: "custom", place: { row: 4, rows: 8 }, at: 0, until: seconds, enter: "none", exit: "none", draw: (node, t, box) => print(node, box, t, draw, { lay: laid(t) }) },
      { ...number, id: "myth", from: 10, to: 10, suffix: "%", caption: "myth", at: 0, until: SCAN[0], enter: "none", exit: "none" },
      { ...number, id: "fact", from: 10, to: 100, suffix: "%", caption: "fact", tone: "accent", at: SCAN[0], until: AGAIN, count: SCAN, enter: "none", exit: "none" },
      { ...number, id: "again", from: 10, to: 10, suffix: "%", caption: "myth", at: AGAIN, until: seconds, enter: "none" },
    ],
    claims: [kit.claimShows("fact", 100, SCAN[1] + 0.1)],
    sounds: [],
  };
}
