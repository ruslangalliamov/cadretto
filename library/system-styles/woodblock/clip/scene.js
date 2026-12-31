// How tea reached Moscow by land: a piece of an ordinary video, with its captions. The camels cross the mountains and
// the Gobi, a horse takes the chests on by sled through Siberia, and the domes come up. Each land slides in over the
// one before it while the caravan keeps its pace, and after Moscow the mountains come again, so the clip runs in a
// circle. The trip took sixteen months or more.
export const seconds = 14;
export const captions = [
  { at: 0, text: "How tea reached Moscow" },
  { at: 2.4, text: "Camels crossed the mountains" },
  { at: 4.8, text: "Then the Gobi desert" },
  { at: 7.7, text: "Then sleds through Siberia" },
  { at: 10.7, text: "16 months in all" },
];

// When each land starts to come in; the first one is there from before the start.
const COMES = [-0.8, 4.2, 7.1, 10.1, 13.2];
const SLIDE = 0.8;
const PACE = 130;
const STEP = 1.75; // seconds for a full step, a whole number of them in the clip
const FLOOR = 1190;

export function createWorld(kit) {
  const { print, moved, area, cluster, cut, inside, fade, shade, hatch, ground, curve, oval, box, rounded, limb, sway, hash, noise, clamp } = kit.style;

  // ---- Those who walk.
  // Where a foot is in its step: it stands and goes back as the body goes on, then it is lifted and brought forward.
  const REACH = PACE * STEP * 0.62;
  function foot(phase, high) {
    const p = ((phase % 1) + 1) % 1;
    if (p < 0.62) return [REACH * (0.5 - p / 0.62), 0];
    const q = (p - 0.62) / 0.38;
    return [REACH * (-0.5 + (1 - Math.cos(Math.PI * q)) / 2), -high * Math.sin(Math.PI * q)];
  }
  function joint(a, b, l1, l2, side) {
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1);
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
    const off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
    return [a[0] + (dx * along - dy * off) / d, a[1] + (dy * along + dx * off) / d];
  }
  // A leg of a camel or a horse: a thick thigh, a thin shank, and the foot.
  function leg(l, color, hip, phase, { l1, l2, side, r, hoof }, near = false) {
    const [fx, fy] = foot(phase, 34);
    const heel = [hip[0] + fx, -16 + fy];
    const knee = joint(hip, heel, l1, l2, side);
    area(l, color, limb([[...hip, r[0]], [...knee, r[1]], [heel[0], heel[1] - 4, r[2]]]), { key: 5 });
    area(l, hoof, curve([[heel[0] - r[2] - 3, 0, 0], [heel[0] - r[2] - 1, -18], [heel[0] + r[2] - 1, -20], [heel[0] + r[2] + 15, 0, 0]]), { key: 4 });
    // A near leg grows out of the body: the line over its thigh is painted away.
    if (near) area(l, color, oval(hip[0], hip[1] - r[0] * 0.42, r[0] + 7, r[0] * 0.78), { key: 0 });
  }

  // A chest of tea: boards, ropes, and a leaf on its side.
  function chest(l, x, y, w, h) {
    area(l, "ochre.0", box(x, y, w, h), { key: 5 });
    shade(l, "ochre.1", box(x, y, w, h), -14, -8);
    cut(l, [[x + 3, y + h * 0.5], [x + w - 3, y + h * 0.5]], { key: 3, line: "ochre.3", ends: [1, 1] });
    area(l, "leaf.2", curve([[x + w * 0.3, y + h * 0.66, 0], [x + w * 0.42, y + h * 0.3], [x + w * 0.7, y + h * 0.26, 0], [x + w * 0.6, y + h * 0.62]]), { key: 3 });
    for (const u of [0.16, 0.86]) cut(l, [[x + w * u, y], [x + w * u, y + h]], { key: 6, line: "umber.2", ends: [1, 1] });
  }

  // A camel with two humps, its foot line at zero, looking right.
  function camel(sheet, t, x, y, { scale = 1, late = 0, coat = "ochre" } = {}) {
    const beat = t / STEP + late;
    const bob = -5 * Math.cos(beat * Math.PI * 4);
    const nod = sway(beat, 7, 1, 0.1);
    const own = (n) => `${coat}.${n}`;
    moved(sheet, { x, y, scale, about: [0, 0] }, () => {
      const hind = { l1: 150, l2: 156, side: -1, r: [42, 21, 14], hoof: "umber.3" };
      const fore = { l1: 146, l2: 146, side: -1, r: [32, 21, 14], hoof: "umber.3" };
      // Both legs of a side go nearly together, as a camel's do.
      leg(sheet, own(3), [-138, -288 + bob], beat + 0.5, hind);
      leg(sheet, own(3), [142, -276 + bob], beat + 0.62, fore);
      moved(sheet, { y: bob }, () => {
        cut(sheet, [[-206, -390], [-236, -330], [-228, -268 + nod]], { key: 11, line: own(3), ends: [1, 0.6] });
        const body = curve([[-208, -316], [-206, -398], [-164, -446], [-128, -506], [-98, -556], [-66, -540], [-42, -462], [0, -444], [34, -470], [62, -560], [92, -566], [116, -500], [138, -438], [186, -398], [226, -404], [256, -456], [264, -540 + nod], [284, -596 + nod], [330, -612 + nod], [378, -590 + nod], [414, -562 + nod], [418, -536 + nod], [386, -522 + nod], [340, -524 + nod], [324, -496 + nod], [318, -420], [286, -336], [226, -280], [168, -238], [60, -214], [-80, -218], [-178, -244]]);
        area(sheet, coat, body, { key: 7 });
        inside(sheet, body, () => {
          shade(sheet, own(2), body, -10, -26);
          shade(sheet, own(0), body, 10, 12);
        }, { key: 7 });
        // Long hair on the humps and under the neck.
        for (const [hx, hy, n] of [[-104, -540, 4], [70, -552, 4]]) for (let i = 0; i < n; i++) cut(sheet, [[hx - 14 + i * 12, hy + 6 + Math.abs(i - 1.5) * 7], [hx - 16 + i * 14, hy + 52]], { key: 3.5, line: own(3) });
        for (let i = 0; i < 7; i++) {
          const [nx, ny] = [[322, -500 + nod], [321, -462], [314, -424], [302, -388], [286, -352], [262, -322], [234, -296]][i];
          cut(sheet, [[nx - 4, ny], [nx + 5, ny + 24], [nx - 2 + sway(t, 5, 1.4, i * 0.1), ny + 50]], { key: 7, line: own(3), ends: [1, 0] });
        }
        // The head: an ear, an eye, the nostril, the mouth, and the halter.
        area(sheet, own(2), curve([[288, -592 + nod, 0], [270, -628 + nod], [300, -622 + nod], [306, -600 + nod, 0]]), { key: 4 });
        cut(sheet, [[332, -578 + nod], [344, -584 + nod], [357, -578 + nod]], { key: 6 });
        cut(sheet, [[401, -556 + nod], [408, -551 + nod]], { key: 5 });
        cut(sheet, [[414, -540 + nod], [388, -542 + nod], [368, -534 + nod]], { key: 4 });
        cut(sheet, [[372, -590 + nod], [364, -558 + nod], [366, -526 + nod]], { key: 6, line: "red.2", ends: [1, 1] });
        cut(sheet, [[368, -556 + nod], [326, -560 + nod], [290, -570 + nod]], { key: 6, line: "red.2", ends: [1, 1] });
        // The cloth between the humps, with its fringe, and the chest of tea on it.
        const cloth = curve([[-72, -470, 0], [-10, -456], [52, -478, 0], [92, -300], [96, -262, 0], [0, -250], [-110, -262, 0], [-98, -320]]);
        area(sheet, "red", cloth, { key: 6 });
        inside(sheet, cloth, () => {
          shade(sheet, "red.2", cloth, -16, -6);
          cut(sheet, [[-120, -286], [0, -276], [110, -286]], { key: 9, line: "paper.0", ends: [1, 1] });
        }, { key: 6 });
        for (let i = 0; i < 9; i++) cut(sheet, [[-102 + i * 24, -258 + 8 * Math.sin((i / 8) * Math.PI)], [-104 + i * 24 + sway(t, 4, 0.9, i * 0.08), -232 + 8 * Math.sin((i / 8) * Math.PI)]], { key: 5, line: "red.2", ends: [1, 0.4] });
        chest(sheet, -74, -426, 148, 112);
        area(sheet, "umber.1", rounded(-44, -482, 92, 56, 22), { key: 5 });
        for (const u of [-14, 18]) cut(sheet, [[u, -480], [u, -428]], { key: 5, line: "ochre.0", ends: [1, 1] });
      });
      leg(sheet, coat, [-150, -292 + bob], beat, hind, true);
      leg(sheet, coat, [150, -282 + bob], beat + 0.12, fore, true);
    });
  }

  // The one who leads them, in a long robe and a round hat.
  function leader(sheet, t, x, y, robe, rope) {
    const beat = t / STEP * 1;
    const bob = -4 * Math.cos(beat * Math.PI * 4);
    moved(sheet, { x, y }, () => {
      for (const [phase, color] of [[0.5, "ink.2"], [0, "ink.1"]]) {
        const hip = [0, -190 + bob];
        const [fx, fy] = foot(beat + phase, 24);
        const heel = [fx * 0.62, -14 + fy];
        const knee = joint(hip, heel, 92, 92, -1);
        area(sheet, color, limb([[...hip, 26], [...knee, 20], [...heel, 14]]), { key: 4.5 });
        area(sheet, "umber.3", curve([[heel[0] - 17, 0, 0], [heel[0] - 15, -22], [heel[0] + 14, -22], [heel[0] + 40, 0, 0]].map(([a, b]) => [a, b + fy])), { key: 4 });
      }
      moved(sheet, { y: bob }, () => {
        // The far hand holds the rope that goes back to the first beast.
        cut(sheet, [[-22, -262], [(rope[0] - x) * 0.5, (rope[1] - y - 262) / 2 + 60], [rope[0] - x, rope[1] - y - bob]], { key: 5, line: "umber.2", ends: [1, 1] });
        const flow = sway(beat, 9, 0.5);
        const coat = curve([[-40, -372], [-8, -392], [30, -384], [48, -330], [52, -230], [74 + flow * 0.4, -92, 0], [0, -82], [-82 - flow, -96, 0], [-58, -230], [-52, -320]]);
        area(sheet, robe, coat, { key: 6 });
        inside(sheet, coat, () => {
          shade(sheet, `${robe}.2`, coat, -20, -4);
          for (const [a, b] of [[-26, -52], [4, 0], [30, 46]]) cut(sheet, [[a, -220], [(a + b) / 2, -150], [b - flow * 0.5, -84]], { key: 3.5, ends: [0, 1] });
        }, { key: 6 });
        area(sheet, "red", curve([[-54, -248], [0, -238], [52, -250], [53, -222], [0, -210], [-58, -220]]), { key: 4 });
        // The head in profile, the beard, and the hat with fur around it.
        area(sheet, "skin", curve([[-22, -458], [22, -462], [34, -440], [48, -424, 0], [36, -418], [34, -398], [10, -384], [-20, -396]]), { key: 4.5 });
        cut(sheet, [[16, -438], [28, -436]], { key: 4 });
        area(sheet, "ink.1", curve([[-6, -408], [18, -406], [36, -410], [30, -372], [12, -358, 0], [-4, -380]]), { key: 3 });
        area(sheet, "red", curve([[-34, -466, 0], [-24, -504], [4, -520], [30, -502], [36, -466, 0]]), { key: 4.5 });
        area(sheet, "umber", rounded(-44, -480, 90, 30, 15), { key: 4.5 });
        const arm = limb([[-14, -350, 24], [-30, -296, 20], [-22, -262, 15]]);
        area(sheet, robe, arm, { key: 5 });
        area(sheet, "skin", oval(-22, -254, 13), { key: 4 });
      });
    });
  }

  // A horse before a sled with the chests.
  function sled(sheet, t, x, y) {
    const beat = (t / STEP) * 1;
    const bob = -5 * Math.cos(beat * Math.PI * 4);
    // The sled and its load behind.
    moved(sheet, { x: x - 480, y: y + 6 }, () => {
      const jolt = sway(t, 2.5, 0.7);
      moved(sheet, { y: jolt }, () => {
        chest(sheet, -150, -214, 156, 112);
        chest(sheet, 10, -214, 156, 112);
        chest(sheet, -78, -322, 160, 108);
        for (const [a, b] of [[[-160, -104], [-60, -326]], [[172, -104], [66, -326]]]) cut(sheet, [a, [(a[0] + b[0]) / 2 - 4, (a[1] + b[1]) / 2 - 8], b], { key: 6, line: "umber.3", ends: [1, 1] });
        area(sheet, "umber.1", box(-176, -106, 360, 24), { key: 5 });
        for (const px of [-120, 0, 120]) area(sheet, "umber.2", box(px - 9, -84, 18, 60), { key: 4 });
        area(sheet, "umber", limb([[-190, -14, 11], [120, -14, 11], [206, -26, 11], [244, -78, 10], [232, -118, 9]]), { key: 5 });
      });
    });
    moved(sheet, { x, y }, () => {
      const hind = { l1: 146, l2: 146, side: -1, r: [44, 20, 12], hoof: "ink.2" };
      const fore = { l1: 142, l2: 140, side: 1, r: [32, 19, 12], hoof: "ink.2" };
      leg(sheet, "umber.3", [-132, -278 + bob], beat + 0.5, hind);
      leg(sheet, "umber.3", [128, -268 + bob], beat + 0.75, fore);
      // The far shaft.
      moved(sheet, { y: bob }, () => {
        const swish = sway(t, 12, 1.7);
        area(sheet, "ink.1", curve([[-190, -384], [-232, -360], [-252 + swish, -260], [-244 + swish, -170, 0], [-214 + swish * 0.5, -230], [-194, -320]]), { key: 5 });
        const nod = sway(beat, 8, 0.5, 0.1);
        const body = curve([[-196, -306], [-200, -380], [-150, -414], [-60, -396], [40, -390], [112, -416], [176, -492], [214, -556 + nod], [252, -584 + nod], [286, -572 + nod], [336, -508 + nod], [360, -468 + nod], [346, -444 + nod], [312, -448 + nod], [270, -482 + nod], [240, -466], [220, -380], [196, -296], [150, -246], [40, -224], [-90, -232], [-166, -254]]);
        area(sheet, "umber", body, { key: 7 });
        inside(sheet, body, () => {
          shade(sheet, "umber.2", body, -8, -26);
          shade(sheet, "umber.0", body, 10, 11);
        }, { key: 7 });
        // The mane, the ear, the eye, the nostril, the bridle.
        area(sheet, "ink.1", curve([[246, -590 + nod, 0], [214, -574 + nod], [172, -512], [118, -432], [104, -400, 0], [150, -424], [196, -478], [226, -530 + nod]]), { key: 4 });
        area(sheet, "umber.2", curve([[244, -576 + nod, 0], [246, -616 + nod], [270, -582 + nod, 0]]), { key: 4 });
        cut(sheet, [[278, -538 + nod], [288, -544 + nod], [298, -536 + nod]], { key: 6 });
        cut(sheet, [[342, -472 + nod], [349, -466 + nod]], { key: 5 });
        cut(sheet, [[320, -526 + nod], [306, -488 + nod], [310, -450 + nod]], { key: 6, line: "red.2", ends: [1, 1] });
        cut(sheet, [[308, -486 + nod], [262, -520 + nod], [252, -566 + nod]], { key: 6, line: "red.2", ends: [1, 1] });
        // The collar and its bow, and the shaft back to the sled.
        cut(sheet, [[160, -252], [40, -240], [-120, -226], [-272, -150 - bob]], { key: 13, line: "umber.3", ends: [1, 1] });
        area(sheet, "red", limb([[134, -430, 13], [170, -380, 15], [180, -310, 15], [160, -250, 13]]), { key: 5 });
        cut(sheet, curve([[120, -300], [104, -440], [130, -560], [176, -590], [218, -540], [206, -400], [186, -300]], false), { key: 15, line: "red.1", ends: [1, 1] });
        area(sheet, "ochre", oval(172, -566, 16), { key: 4 });
        // Its breath in the cold.
        const u = (t / 1.75) % 1;
        cluster(sheet, "paper.0", [oval(384 + 70 * u, -468 + nod - 22 * u, (8 + 26 * u) * clamp((1 - u) * 3)), oval(404 + 86 * u, -452 + nod - 14 * u, (6 + 20 * u) * clamp((1 - u) * 3))], { key: 3 });
      });
      leg(sheet, "umber", [-142, -282 + bob], beat, hind, true);
      leg(sheet, "umber", [136, -272 + bob], beat + 0.25, fore, true);
    });
  }

  // ---- The lands. gone: how far the caravan has gone in this one, in pixels.
  const FULL = box(-10, -10, 1100, 1940);
  // A row of land with a rough top, moved by its share of the way.
  const ridge = (gone, share, base, high, wide, seed, sharp = 0) => {
    const line = Array.from({ length: 93 }, (_, i) => {
      const x = i * 12 - 12;
      const u = (x + gone * share) / wide + 40;
      const peak = sharp ? 1 - Math.abs(((u % 1) * 2) - 1) : 0;
      return [x, base - high * (sharp * peak * (0.55 + 0.6 * hash(Math.floor(u), seed)) + (1 - sharp) * noise(u, seed)) - high * 0.12 * noise((x + gone * share) / 46 + 90, seed)];
    });
    return [...line, [1100, base + 700], [-20, base + 700]];
  };
  // The road and the ground before it, in the land's own colors.
  function road(sheet, gone, color, front, line) {
    area(sheet, color, box(-20, FLOOR - 44, 1120, 900), { key: 4 });
    hatch(sheet, box(-10, FLOOR - 26, 1100, 130), { gap: 25, length: 80, bare: 2.2, key: 3, line, run: -gone, seed: 7 });
    const field = Array.from({ length: 40 }, (_, i) => [i * 30 - 30, 1322 - 22 * noise((i * 30 + gone * 1.3) / 150 + 30, 8)]);
    area(sheet, front, [...field, [1120, 1940], [-30, 1940]], { key: 5 });
  }

  function mountains(sheet, gone, t) {
    area(sheet, "paper.0", FULL, { key: 0 });
    ground(sheet, { color: "indigo", hold: 110, to: 600 });
    fade(sheet, "rose", box(-10, 420, 1100, 520), [0, 940], [0, 420], { hold: 0.05, most: 0.9 });
    for (const [color, share, base, high, wide, seed] of [["mist.1", 0.06, 900, 460, 330, 1], ["mist.3", 0.14, 1010, 400, 250, 4]]) {
      const row = ridge(gone, share, base, high, wide, seed, 0.8);
      area(sheet, color, row, { key: 4 });
      inside(sheet, row, () => {
        hatch(sheet, box(-10, base - high * 1.2, 1100, high), { turn: 62, gap: 40, length: 90, bare: 1.5, key: 3, line: color === "mist.1" ? "mist.2" : "indigo.1", run: 0, seed });
        fade(sheet, "paper.0", box(-10, base - 170, 1100, 300), [0, base + 60], [0, base - 160]);
      }, { key: 4 });
    }
    // Rows of tea on the near hill, and pines.
    const hill = ridge(gone, 0.5, 1086, 130, 520, 6);
    area(sheet, "leaf", hill, { key: 4 });
    inside(sheet, hill, () => {
      for (let r = 0; r < 4; r++) for (let i = -1; i < 15; i++) {
        const x = i * 86 + r * 40 - ((gone * 0.5) % 86);
        area(sheet, r % 2 ? "leaf.2" : "leaf.1", oval(x, 1044 + r * 34, 48, 26), { key: 3.5 });
      }
    }, { key: 4 });
    for (const [at, size] of [[120, 1], [910, 0.86], [1560, 1.05]]) pine(sheet, at - gone * 0.72, 1158, size, t);
    road(sheet, gone, "ochre.0", "leaf.2", "ochre.2");
  }

  function pine(sheet, x, y, size, t, snow = false) {
    if (x < -260 || x > 1340) return;
    moved(sheet, { x, y, scale: size, turn: sway(t, 0.6, 3.5, x / 900), about: [0, 0] }, () => {
      area(sheet, "umber", curve([[-18, 10, 0], [-12, -160], [-6, -420, 0], [8, -420, 0], [14, -160], [22, 10, 0]]), { key: 5 });
      for (let i = 0; i < 5; i++) {
        const [top, w] = [-130 - i * 82, 132 - i * 22];
        const tier = curve([[-w, top, 0], [-w * 0.5, top - 42], [0, top - 122, 0], [w * 0.5, top - 42], [w, top, 0], [w * 0.4, top + 12], [0, top + 2], [-w * 0.4, top + 12]]);
        area(sheet, snow ? "pine.2" : "pine", tier, { key: 5 });
        if (snow) area(sheet, "paper.0", curve([[-w * 0.6, top - 34, 0], [-w * 0.3, top - 66], [0, top - 122, 0], [w * 0.3, top - 70], [w * 0.62, top - 30, 0], [w * 0.2, top - 48], [-w * 0.2, top - 40]]), { key: 3 });
        else shade(sheet, "pine.2", tier, -16, -8);
      }
    });
  }

  function desert(sheet, gone, t) {
    area(sheet, "ochre.0", FULL, { key: 0 });
    ground(sheet, { color: "sea", hold: 60, to: 560 });
    fade(sheet, "rose.0", box(-10, 400, 1100, 520), [0, 920], [0, 400]);
    area(sheet, "red.0", oval(770, 440, 120), { key: 0 });
    for (const [color, dark, share, base, high, wide, seed] of [["rose", "rose.2", 0.1, 900, 190, 520, 3], ["ochre", "ochre.2", 0.24, 1010, 230, 620, 9], ["ochre.1", "ochre.3", 0.5, 1130, 170, 740, 5]]) {
      const row = ridge(gone, share, base, high, wide, seed);
      area(sheet, color, row, { key: 4 });
      // The side of each dune that lies in shade falls from its crest.
      inside(sheet, row, () => {
        hatch(sheet, box(-10, base - high, 1100, high + 60), { turn: 8, gap: 30, length: 190, bare: 0.9, key: 3, line: dark, bend: 12, run: -gone * share, seed });
        fade(sheet, dark, box(-10, base - 90, 1100, 200), [0, base + 70], [0, base - 80], { most: 0.6 });
      }, { key: 4 });
    }
    // Sand goes with the wind.
    for (let i = 0; i < 9; i++) {
      const u = (t / 2.8 + hash(i, 21)) % 1;
      const [x, y] = [1240 - 1500 * u, 900 + 300 * hash(i, 22)];
      cut(sheet, [[x, y], [x + 60, y - 8], [x + 150, y + 4], [x + 230, y - 5]], { key: 4, line: "paper.0", ends: [0, 0] });
    }
    road(sheet, gone, "ochre.0", "ochre.2", "ochre.2");
  }

  function siberia(sheet, gone, t) {
    area(sheet, "paper.0", FULL, { key: 0 });
    ground(sheet, { color: "indigo", hold: 240, to: 900 });
    const far = ridge(gone, 0.08, 960, 170, 420, 2);
    area(sheet, "mist.1", far, { key: 4 });
    fade(sheet, "paper.0", box(-10, 820, 1100, 260), [0, 1040], [0, 830]);
    // A wall of firs, and larger ones nearer.
    for (let i = -1; i < 12; i++) {
      const x = i * 118 - ((gone * 0.3) % 118);
      const n = Math.round((x + gone * 0.3) / 118);
      pine(sheet, x, 1070, 0.5 + 0.16 * hash(n, 5), t, true);
    }
    area(sheet, "paper.0", ridge(gone, 0.5, 1120, 80, 520, 6), { key: 4 });
    for (const [at, size] of [[210, 1.02], [980, 0.9], [1500, 1]]) pine(sheet, at - gone * 0.72, 1156, size, t, true);
    road(sheet, gone, "paper.0", "mist.0", "mist.2");
  }

  function moscow(sheet, gone, t) {
    area(sheet, "paper.0", FULL, { key: 0 });
    ground(sheet, { color: "sea", hold: 60, to: 560 });
    fade(sheet, "rose", box(-10, 420, 1100, 560), [0, 980], [0, 420], { hold: 0.05 });
    // Towers with their domes, each one block on another, go by at a third of the pace.
    const tower = (x, top, w, dome, roof) => {
      area(sheet, "paper.0", box(x - w / 2, top, w, 1200 - top), { key: 5 });
      shade(sheet, "paper.2", box(x - w / 2, top, w, 1200 - top), -w * 0.24, 0);
      for (let k = 0; k < 3; k++) area(sheet, "indigo.1", curve([[x - 11, top + 78 + k * 120, 0], [x - 11, top + 44 + k * 120], [x, top + 30 + k * 120], [x + 11, top + 44 + k * 120], [x + 11, top + 78 + k * 120, 0]]), { key: 3 });
      area(sheet, roof, box(x - w / 2 - 8, top - 10, w + 16, 18), { key: 4 });
      area(sheet, "paper.1", box(x - w * 0.28, top - 62, w * 0.56, 54), { key: 4 });
      const r = w * 0.56;
      const bulb = curve([[x - w * 0.28, top - 60, 0], ...[[-0.92, 0.38], [-1.04, 0.82], [-0.82, 1.26], [-0.4, 1.62], [-0.12, 1.94]].map(([a, b]) => [x + a * r, top - 60 - b * r]), [x, top - 60 - r * 2.36, 0], ...[[0.12, 1.94], [0.4, 1.62], [0.82, 1.26], [1.04, 0.82], [0.92, 0.38]].map(([a, b]) => [x + a * r, top - 60 - b * r]), [x + w * 0.28, top - 60, 0]]);
      area(sheet, dome, bulb, { key: 5 });
      inside(sheet, bulb, () => {
        shade(sheet, `${dome}.2`, bulb, -r * 0.5, 0);
        for (const k of [-0.5, 0, 0.5]) cut(sheet, [[x + k * r * 0.8, top - 60], [x + k * r * 1.5, top - 60 - r], [x + k * 6, top - 60 - r * 2.2]], { key: 3, line: `${dome}.3` });
      }, { key: 5 });
      cut(sheet, [[x, top - 58 - r * 2.3], [x, top - 104 - r * 2.3]], { key: 6, line: "ochre.2", ends: [1, 1] });
      cut(sheet, [[x - 14, top - 88 - r * 2.3], [x + 14, top - 88 - r * 2.3]], { key: 5, line: "ochre.2", ends: [1, 1] });
    };
    const shift = 30 - gone * 0.3;
    for (const [x, top, w, dome] of [[90, 800, 96, "leaf"], [1130, 780, 100, "indigo"], [300, 730, 120, "ochre"], [880, 720, 124, "leaf"], [590, 610, 168, "red"]]) tower(x + shift, top, w, dome, dome);
    // The wall before them, with its teeth.
    const start = -(((gone * 0.42) % 72) + 72);
    area(sheet, "red.2", box(-20, 1010, 1120, 200), { key: 5 });
    for (let i = 0; i < 18; i++) area(sheet, "red.2", box(start + i * 72, 978, 42, 40), { key: 4 });
    area(sheet, "red.2", box(-20, 1014, 1120, 196), { key: 0 });
    hatch(sheet, box(-10, 1030, 1100, 120), { gap: 26, length: 52, bare: 0.7, key: 3, line: "red.3", run: -gone * 0.42, seed: 3 });
    road(sheet, gone, "paper.0", "mist.0", "mist.2");
  }

  function snowfall(sheet, t) {
    for (let i = 0; i < 46; i++) {
      const u = (t / (5 + 3 * hash(i, 31)) + hash(i, 32)) % 1;
      area(sheet, "paper.0", oval(1080 * hash(i, 33) + sway(t, 26, 3, hash(i, 34)) - 60 * u, -20 + 1380 * u, 5 + 6 * hash(i, 35)), { key: 2 });
    }
  }

  const LANDS = [mountains, desert, siberia, moscow];
  function caravan(sheet, t) {
    const y = FLOOR + 40;
    camel(sheet, t, -128, y, { late: 0.37, coat: "umber", scale: 0.98 });
    camel(sheet, t, 420, y + 6, { coat: "ochre" });
    leader(sheet, t, 948, y + 18, "indigo", [788, y - 520]);
  }
  const team = (sheet, t) => sled(sheet, t, 640, FLOOR + 44);

  function draw(sheet, t) {
    // Which land is there, and how far the next one has come.
    const n = COMES.findLastIndex((at) => t >= at);
    const p = clamp((t - COMES[n]) / SLIDE);
    const eased = p * p * (3 - 2 * p);
    const land = (k, late) => LANDS[k % 4](sheet, (t - late - 1.6) * PACE + 90, t);
    const start = (k) => (k === 4 ? COMES[0] + seconds : COMES[k]);
    const beasts = (k) => (k % 4 < 2 ? caravan : team)(sheet, t);
    const came = (k) => land(k, start(k));
    const before = n === 0 ? 3 : n - 1;
    const same = (before % 4 < 2) === (n % 4 < 2);
    if (p < 1) {
      came(before);
      if (!same) beasts(before);
      if (before >= 2) snowfall(sheet, t);
      moved(sheet, { x: (1 - eased) * 1084 }, () => {
        inside(sheet, box(0, -10, 1090, 1940), () => {
          came(n);
          if (!same) beasts(n);
          if (n % 4 >= 2) snowfall(sheet, t);
        });
        cut(sheet, [[-2, -10], [-2, 1930]], { key: 7, ends: [1, 1] });
      });
      if (same) beasts(n);
    } else {
      came(n);
      beasts(n);
      if (n % 4 >= 2) snowfall(sheet, t);
    }
  }

  return {
    elements: [
      { id: "picture", type: "custom", place: { row: 0, rows: 12 }, at: 0, until: seconds, enter: "none", exit: "none", draw: (node, t, place) => print(node, place, (sheet) => draw(sheet, t)) },
    ],
    claims: [],
    sounds: [],
  };
}
