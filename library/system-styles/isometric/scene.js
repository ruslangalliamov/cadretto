// The starter scene of Isometric, in three parts: a thing cut open at work, a kettle that boils; a place with someone in
// it, a walk with a dog past a tree; and a gadget with a number, a phone, its charge, and a chart. It shows the
// style's tools at work. All of it is drawn here, for this scene: a video draws its own things.
// The words of the last part, for a project whose scenes.json has none yet. A video keeps its words in scenes.json.
export const labels = { charge: "charged by noon", mon: "Mon", tue: "Tue", wed: "Wed" };

export function createWorld(kit) {
  const { duration } = kit.timing;
  kit.timing.labels = { ...labels, ...kit.timing.labels };
  const part = duration / 3;
  const whole = { row: 0, rows: 12 };
  const third = (i, end) => ({ at: part * i, until: end ? duration : part * (i + 1), enter: "none", exit: "none" });
  const last = part * 2;
  return {
    elements: [
      { id: "kettle", type: "custom", place: whole, ...third(0), draw: (node, t, box) => kettle(kit, node, box, t) },
      { id: "walk", type: "custom", place: whole, ...third(1), draw: (node, t, box) => walk(kit, node, box, t - part, part) },
      { id: "phone", type: "custom", place: { row: 0, rows: 7, cols: 3 }, ...third(2, true), draw: (node, t, box) => phone(kit, node, box, t - last) },
      { id: "share", type: "number", from: 0, to: 73, suffix: "%", caption: "charge", place: { row: 1, rows: 4, col: 3, cols: 3 }, at: last + 0.15, until: duration, count: [last + 0.25, last + 0.95] },
      { id: "days", type: "chart", kind: "bars", suffix: "%", place: { row: 7, rows: 5, col: 0, cols: 6 }, at: last + 0.1, until: duration, grow: [last + 0.1, last + 0.7],
        bars: [{ label: "mon", value: 38 }, { label: "tue", value: 55 }, { label: "wed", value: 73 }], max: 73, accent: [2] },
    ],
    claims: [kit.claimShows("share", 73, last + 1, { until: duration - 0.1 })],
    sounds: [],
  };
}

// A kettle on its stand, a quarter of it cut away: the heater under the floor, the water over it, steam at the spout.
function kettle(kit, node, box, t) {
  const { page, floor, shadow, thing, put, flat, lathe, cylinder, ball, tube, lay, oval, curve, land, cycle, hash, mix } = kit.style;
  const view = page(node, box, { unit: 128, look: [0, 0, 2.45] });
  floor(view, { step: 2 });
  shadow(view, oval(0, 0, 2.1), 1.5);

  const stand = thing(view);
  tube(stand, "ink", curve([[0.6, -1.6, 0.1], [2, -2.6, 0.1], [2.6, -4, 0.1], [4.4, -4.6, 0.1]], false), 0.09);
  cylinder(stand, "ink", [0, 0, 0], 2.05, 0.34);
  put(view, stand);

  // The pot comes down onto its stand.
  const pot = thing(view, { at: [0, 0, 0.36 + 1.2 * (1 - land(t, 0, 0.5))] });
  const wall = 0.15;
  const radius = (z) => mix(1.95, 1.5, z / 4);
  const side = (r, z, across = 0) => [-r * 0.7071 + across * 0.7071, r * 0.7071 + across * 0.7071, z];
  const back = (r, z) => [r * 0.7071, -r * 0.7071, z];
  tube(pot, "ink", curve([back(1.4, 3.75), back(2.3, 3.8), back(2.75, 3.3), back(2.7, 1.9), back(2.3, 1.1), back(1.8, 1.05)], false), 0.2);
  flat(pot, "yellow.0", [side(1.35, 3.95, -0.45), side(1.35, 3.95, 0.45), side(2.35, 4.1)], { line: "yellow.3" });
  flat(pot, "yellow", [side(1.35, 3.95, 0.45), side(2.35, 4.1), side(1.6, 2.7, 0.1)], { line: "yellow.3" });

  const level = 2.75 + 0.03 * Math.sin(t * 9);
  const hot = ["orange", "orange.0", "yellow", "orange.0"][Math.floor(t * 6) % 4];
  lathe(pot, "yellow", [0, 0, 0], [[1.95, 0], [radius(2), 2], [1.5, 4]], {
    cut: true, wall, section: "white", lining: "white",
    inside(g) {
      // The heater's room: dark, with the coil cut through, then the hot floor, then the water.
      flat(g, "grey.0", lay("top", [0, 0, 0], oval(0, 0, radius(0) - wall)));
      lathe(g, "ink", [0, 0, 0], [[radius(0) - wall, 0], [radius(0.6) - wall, 0.6]], { cut: true });
      for (const u of [0.45, 0.95, 1.45]) for (const plane of ["left", "right"]) flat(g, hot, lay(plane, [0, 0, 0], oval(u, 0.3, 0.16)), { line: "ink.3" });
      lathe(g, "orange", [0, 0, 0], [[radius(0.6) - wall, 0.6], [radius(0.78) - wall, 0.78]], { cut: true });
      lathe(g, "water", [0, 0, 0], [[radius(0.78) - wall, 0.78], [radius(level) - wall, level]], { cut: true });
      // Bubbles start on the hot floor, grow as they rise, and open at the top.
      for (let i = 0; i < 22; i++) {
        const p = cycle(t, 0.9 + hash(i, 1) * 0.6, hash(i, 2));
        const u = 0.15 + hash(i, 3) * 1.35;
        const v = mix(0.86, level - 0.06, p);
        const r = mix(0.04, 0.09 + 0.07 * hash(i, 4), p);
        flat(g, "white.0", lay(i % 2 ? "left" : "right", [0, 0, 0], oval(u, v, r)), { line: "water.3" });
      }
      for (let i = 0; i < 7; i++) {
        const p = cycle(t, 0.5, hash(i, 5));
        const a = Math.PI * (0.62 + 1.3 * hash(i, 6));
        flat(g, "white.0", lay("top", [0, 0, level], oval(Math.cos(a) * 1.05, Math.sin(a) * 1.05, 0.05 + 0.13 * p)), { line: "water.2" });
      }
    },
  });
  lathe(pot, "ink", [0, 0, 4], [[1.5, 0], [1.4, 0.26]], { cut: true, section: "grey" });
  lathe(pot, "ink", [0, 0, 4.26], [[0.34, 0], [0.4, 0.3]], { cut: true, section: "grey" });
  put(view, pot);

  // Steam is one flat white shape with a soft edge of its own tone, not the dark contour.
  const steam = thing(view, { at: pot.at, contour: "white.2", width: 5 });
  for (let i = 0; i < 7; i++) {
    const p = cycle(t, 2.1, i / 7);
    const r = 0.06 + 0.42 * Math.sin(Math.PI * Math.min(1, 0.08 + p * 0.92)) * (0.75 + 0.25 * hash(i, 7));
    if (t > 0.35) ball(steam, "#ffffff", side(2.38 + 0.2 * p, 4.3 + 2.1 * p, 0.34 * Math.sin(p * 7 + i * 2) * p), r * (0.55 + 0.45 * p));
  }
  put(view, steam);
}

// Someone walks a dog along a path past a tree, on a piece of ground.
function walk(kit, node, box, t, length) {
  const { page, floor, shadow, thing, put, flat, extrude, block, lathe, cylinder, ball, tube, line, lay, rounded, oval, curve, land, cycle, hash } = kit.style;
  const view = page(node, box, { unit: 112, look: [2.9, 2.2, 1.2] });
  floor(view, { step: 2 });
  const ground = thing(view);
  block(ground, "brown", [0, 0, -0.55], [5.8, 4.4, 0.4]);
  block(ground, "green", [0, 0, -0.15], [5.8, 4.4, 0.15]);
  flat(ground, "cream.0", lay("top", [0, 2.35, 0], rounded(0, 0, 5.8, 1.35)), { line: "green.2" });
  put(view, ground);

  const x = 1.95 + (t - length / 2);
  const step = (from) => {
    // A foot on the ground goes back as the body goes on; then it is lifted and brought forward.
    const p = cycle(t, 1, from);
    return p < 0.5 ? [0.25 - p, 0] : [-0.25 + 0.5 * (1 - Math.cos((p - 0.5) * 2 * Math.PI)) / 2, 0.2 * Math.sin((p - 0.5) * 2 * Math.PI)];
  };
  const y = 2.95;
  shadow(view, [oval(1.5, 1.15, 0.75)], 0.85, 0, "green.2");
  shadow(view, [rounded(x - 0.3, y - 0.25, 0.6, 0.5, 0.2), rounded(x + 1.05, y - 0.1, 0.9, 0.4, 0.1)], 0.3, 0, "cream.1");

  const grown = land(t, -0.1, 0.45);
  const sway = 0.05 * Math.sin(t * 2.4);
  const tree = thing(view, { at: [1.5, 1.15, 0] });
  cylinder(tree, "brown", [0, 0, 0], 0.24, 1.6 * grown, { top: 0.17 });
  for (const [dx, dy, z, r] of [[-0.55, 0.25, 2, 0.72], [0.5, -0.45, 2.05, 0.74], [0.35, 0.45, 1.95, 0.66], [0, 0, 2.75, 0.86]]) ball(tree, "green", [dx + sway * z * 0.4, dy - sway * z * 0.4, z * grown], r * grown, { line: "green.3" });
  put(view, tree);

  const bob = 0.05 * Math.abs(Math.sin(t * 2 * Math.PI));
  const person = thing(view, { at: [x, y, 0], sort: true, width: 5 });
  const leg = (from, across) => {
    const [fx, up] = step(from);
    tube(person, "blue", [[0, across, 1.12 + bob], [fx * 0.5 + 0.1 + up * 0.5, across, 0.62 + up * 0.6], [fx, across, 0.18 + up]], 0.14);
    block(person, "white", [fx - 0.14, across - 0.12, up], [0.42, 0.24, 0.16], { r: 0.08 });
    return fx;
  };
  leg(0, -0.17);
  const near = leg(0.5, 0.17);
  lathe(person, "red", [0, 0, 1.02 + bob], [[0.36, 0], [0.4, 0.45], [0.3, 0.92], [0.14, 1.02]]);
  const hand = [0.72, 0.42, 1.42 + bob];
  const swing = [0.55 * near, -0.46, 1.16 + bob];
  tube(person, "red", [[0, -0.36, 1.84 + bob], [swing[0] * 0.3 - 0.06, -0.46, 1.5 + bob], swing], 0.115);
  ball(person, "skin", swing, 0.1);
  tube(person, "red", [[0, 0.36, 1.84 + bob], [0.22, 0.46, 1.42 + bob], hand], 0.115);
  ball(person, "skin", hand, 0.11);
  // The hair lies behind the face and over it; the face is two dots.
  const top = 2.34 + bob;
  ball(person, "brown", [-0.12, -0.03, top + 0.05], 0.31);
  ball(person, "skin", [0.04, 0.02, top - 0.02], 0.285);
  lathe(person, "brown", [-0.05, -0.03, top + 0.13], curve([[0.33, 0], [0.28, 0.13], [0.16, 0.22], [0, 0.25]], false), { band: false });
  for (const a of [-0.1, 0.62]) flat(person, "ink.3", lay("right", [0.04 + 0.29 * Math.cos(a), 0.02 + 0.29 * Math.sin(a), top - 0.03], oval(0, 0, 0.034, 0.05, 16)), { bare: true });

  const dog = thing(view, { at: [x + 1.45, y + 0.05, 0], sort: true, width: 5 });
  const trot = 0.03 * Math.abs(Math.sin(t * 4 * Math.PI));
  for (const [lx, ly, from] of [[-0.32, -0.13, 0], [0.3, -0.13, 0.5], [-0.32, 0.13, 0.5], [0.3, 0.13, 0]]) {
    const swingOf = 0.15 * Math.sin((t * 2 + from) * 2 * Math.PI);
    tube(dog, "brown", [[lx, ly, 0.42 + trot], [lx + swingOf, ly, 0.09]], 0.075);
  }
  extrude(dog, "brown", "left", [-0.48, -0.19, 0.34 + trot], rounded(0, 0, 0.96, 0.42, 0.18), 0.38);
  tube(dog, "brown", [[-0.44, 0, 0.66 + trot], [-0.68, 0.16 * Math.sin(t * 22), 0.98 + trot]], 0.06);
  extrude(dog, "brown", "left", [0.32, -0.18, 0.66 + trot], rounded(0, 0, 0.42, 0.4, 0.1), 0.36);
  extrude(dog, "cream", "left", [0.68, -0.11, 0.68 + trot], rounded(0, 0, 0.24, 0.2, 0.06), 0.22);
  extrude(dog, "brown.2", "left", [0.36, 0.18, 0.76 + trot], rounded(0, 0, 0.15, 0.32, 0.07), 0.05, { line: "brown.3" });
  flat(dog, "ink.3", lay("left", [0.62, 0.185, 0.92 + trot], oval(0, 0, 0.035, 0.05, 16)), { bare: true });
  flat(dog, "ink.3", lay("right", [0.925, 0.03, 0.8 + trot], oval(0, 0, 0.05)));

  // The leash hangs a little between the hand and the collar.
  const leash = thing(view, { at: [x, y, 0], contour: false, depth: 3 });
  line(leash, "ink", curve([hand, [1.2, 0.36, 0.98], [1.76, 0.24, 0.72 + trot]], false), 6);
  // Leaves come down from the tree, behind whoever walks past it.
  const leaves = thing(view, { at: [1.5, 1.15, 0], width: 3, depth: 0.5 });
  for (let i = 0; i < 4; i++) {
    const p = cycle(t, 2.6, i / 4);
    const [lx, ly, z] = [0.9 * (hash(i, 1) - 0.2) + 0.25 * Math.sin(p * 9), 0.9 * (hash(i, 2) + 0.1), 1.7 * (1 - p)];
    if (t > 0.5) flat(leaves, "yellow", lay("top", [lx, ly, z], oval(0, 0, 0.12, 0.07, 16)));
  }
  put(view, person, dog, leash, leaves);
}

// A phone that stands up and shows its charge.
function phone(kit, node, box, t) {
  const { page, floor, shadow, thing, put, flat, extrude, lay, rounded, oval, ease, land } = kit.style;
  const view = page(node, box, { unit: 124, look: [1.15, 0, 2.2], at: [box.left + box.width / 2, box.top + box.height / 2] });
  floor(view, { step: 2 });
  shadow(view, rounded(0, -0.35, 2.3, 0.35), 1.3);
  const body = thing(view, { at: [-3 * (1 - land(t, 0, 0.45)), 0, 0] });
  extrude(body, "violet", "left", [0, -0.35, 0], rounded(0, 0, 2.3, 4.5, 0.34), 0.35);
  const at = [0, 0, 0];
  flat(body, "ink.2", lay("left", at, rounded(0.13, 0.13, 2.04, 4.24, 0.22)), { line: "violet.3" });
  flat(body, "ink.0", lay("left", at, rounded(0.8, 4.05, 0.7, 0.14, 0.07)));
  // The charge: ten blocks that light up from the foot.
  const share = 7.3 * ease(t, 0.25, 0.95);
  // Once it stands, a light runs up the blocks: it is still charging.
  const lit = t > 1.1 ? Math.floor((t - 1.1) * 9) % 12 : -1;
  for (let i = 0; i < 10; i++) {
    const full = Math.min(1, Math.max(0, share - i));
    const row = 0.42 + i * 0.345;
    flat(body, "ink.1", lay("left", at, rounded(0.4, row, 1.5, 0.26, 0.04)));
    if (full > 0.15) extrude(body, i === lit ? "yellow" : "orange", "left", [0.4, 0, row], rounded(0, 0, 1.5 * full, 0.26, 0.04), 0.12);
  }
  flat(body, "grey", lay("right", [2.3, -0.24, 2.7], rounded(0, 0, 0.13, 0.8, 0.05)), { line: "violet.3" });
  put(view, body);
}
