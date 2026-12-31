// The starter scene of Pixel: plain solids in the style's manner, a ball, a block, a capsule cut open, a pipe, and
// a bar that swings. It shows the outline, the three tones of a color, dots, a part joined to a thing, a turn, and
// movement in whole pixels.
export function createWorld(kit) {
  const { layer, screen, stamp, inside, rect, line, disc, ring, poly, curve, along, tube, rounded, dots, edge, join, ground, cycle } = kit.style;
  const { duration } = kit.timing;
  return {
    elements: [
      {
        id: "picture", type: "custom", place: { row: 0, rows: 12 }, at: 0, until: duration, enter: "none",
        draw(node, t, place) {
          const ctx = screen(node, place);
          ground(ctx);
          // Shadows on the ground: dots in the shape of an oval.
          for (const [x, y, rx] of [[42, 184, 22], [134, 188, 26], [91, 122, 34]]) dots(ctx, "night.3", 0.6, (mask) => disc(mask, "night.3", x, y, rx, 3));

          // A pipe behind the capsule: a smooth line, and a bead that runs along it.
          const way = curve([[18, 60], [40, 40], [91, 52], [140, 38], [164, 62]], false);
          const pipe = layer(ctx);
          tube(pipe, "teal.2", way, 3);
          edge(pipe, "teal", 1, 1);
          stamp(ctx, pipe);
          const beads = along(way, 4);
          const [bx, by] = beads[cycle(t, beads.length, 8)];
          rect(ctx, "accent", Math.round(bx) - 1, Math.round(by) - 1, 3, 3);

          // A ball: one disc, a shade low on the right, a light high on the left, and dots where the form turns.
          const ball = layer(ctx);
          disc(ball, "red", 42, 152, 22);
          edge(ball, "red.2", -4, -4);
          edge(ball, "red.0", 2, 2);
          inside(ball, () => dots(ball, "red.2", 0.3, (mask) => disc(mask, "red.2", 48, 158, 18)));
          stamp(ctx, ball, { y: [0, -1, -2, -1][cycle(t, 4, 3)] });

          // A block: three faces, each one tone, and a round knob joined to its front.
          const block = layer(ctx);
          poly(block, "blue.0", [[112, 146], [134, 138], [158, 146], [136, 154]]);
          poly(block, "blue", [[112, 146], [136, 154], [136, 184], [112, 176]]);
          poly(block, "blue.2", [[136, 154], [158, 146], [158, 176], [136, 184]]);
          const knob = layer(ctx);
          rounded(knob, "cream", 117, 158, 12, 12, 4);
          edge(knob, "cream.2", -1, -1);
          join(block, knob, "blue.3");
          stamp(ctx, block);

          // A bar that swings about its pin: drawn upright once, turned as it is stamped.
          const bar = layer(ctx);
          rounded(bar, "orange", 147, 100, 6, 40, 2);
          edge(bar, "orange.2", -1, -1);
          disc(bar, "steel.0", 150, 104, 2);
          stamp(ctx, bar, { turn: [-30, 0, 30, 0][cycle(t, 4, 3)], about: [150, 104] });

          // A capsule cut open: the shell keeps its outline, the inside is deep, the parts in it are bright.
          const shell = layer(ctx);
          rounded(shell, "steel", 50, 70, 82, 44, 20);
          inside(shell, () => {
            rect(shell, "steel.0", 54, 72, 74, 3);
            rect(shell, "steel.2", 52, 108, 78, 6);
            rect(shell, "night.3", 62, 78, 58, 28);
            const turn = cycle(t, 4, 8);
            disc(shell, "gold.2", 78, 92, 11);
            disc(shell, "gold", 77, 91, 10);
            ring(shell, "gold.3", 77, 91, 4, 4, 1);
            line(shell, "gold.3", 77, 91, 77 + [9, 0, -9, 0][turn], 91 + [0, 9, 0, -9][turn]);
            rect(shell, "teal", 90, 89, 26, 5);
            rect(shell, "teal.0", 90, 89, 26, 1);
            rect(shell, "teal.2", 90, 93, 26, 1);
            rect(shell, "accent", 104 + [0, 2, 4, 2][cycle(t, 4, 4)], 86, 4, 11);
          });
          stamp(ctx, shell);
        },
      },
    ],
    claims: [],
    sounds: [],
  };
}
