// Pixel: the grid, the pace, the colors, and the tools a scene draws with. The picture is a screen of 180 by 320
// large pixels, 6 px of the frame each, on a canvas that a custom element holds. The style keeps no things of its
// own: every scene draws what it shows with these tools, in the manner style.md describes. A scene finds them in
// kit.style.
export const grid = { columns: 6, rows: 12, gutter: 24 };
// Words come and go at once, as a new drawing does: one frame, not a glide.
export const motion = { enter: 0.034, exit: 0.034, rise: 48, mark: 0.3 };
export const pane = { top: 96, side: 30, bottom: 30 };

// How many pixels of the frame one large pixel takes: the stage puts every text, bar, and label's line on them.
export const pixel = 6;
// The same for the tools, the size of the screen in large pixels, and the row the dark band of the captions starts at:
// the picture lives above it.
const PX = pixel;
const W = 180;
const H = 320;
const GROUND = 228;

// Every color has four tones: light, base, shade, deep. A thing is one or two colors, each in two or three tones.
const RAMPS = {
  steel: ["#e6ecff", "#a9b4d6", "#6b7699", "#3b4263"],
  cream: ["#ffffff", "#fff6dc", "#d9cfb0", "#8f876e"],
  red: ["#ff9d8f", "#ff5a4d", "#c2332b", "#7a1c22"],
  orange: ["#ffc08a", "#ff8a3d", "#d05f1c", "#85380f"],
  gold: ["#fff0a8", "#ffcf3a", "#d98a00", "#8a5a00"],
  green: ["#9df0b8", "#3fd17a", "#1f8a4c", "#125230"],
  teal: ["#a6fbf5", "#4ff0e6", "#1f9f98", "#135f5c"],
  blue: ["#a5d4ff", "#45a6ff", "#2768b8", "#173f73"],
  violet: ["#c9bff0", "#8f7fe0", "#6f5fc4", "#3a3260"],
  pink: ["#ffa6c4", "#ff4f8b", "#b02560", "#6b1238"],
  rose: ["#ffb9b3", "#e8706e", "#a83f4a", "#6b2233"],
  brown: ["#d9a877", "#a8703f", "#6e4525", "#3f2614"],
  skin: ["#ffd2ad", "#f2b48a", "#c9855c", "#8a5534"],
  night: ["#3a3260", "#241b4a", "#17122f", "#0b0819"],
};
// Colors with a job of their own.
const COLORS = { outline: "#0b0819", ink: "#fff6dc", accent: "#ffcf3a", muted: "#b3a6e0", imagined: "#ff6b7f", line: "#6f5fc4" };

// A color by its name: "blue" is the base tone, "blue.0" the light one, "blue.3" the deep one; a job, such as
// "outline"; or any CSS color as it is.
function paint(color) {
  if (COLORS[color]) return COLORS[color];
  const [name, tone] = String(color).split(".");
  if (RAMPS[name]) return RAMPS[name][tone === undefined ? 1 : Math.min(3, Math.max(0, Number(tone)))];
  return color;
}
const tone = (name, k = 1) => paint(`${name}.${k}`);

// The order dots fill in as a shade grows: a four by four pattern.
const DITHER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
// A steady number from 0 to 1 for any two whole numbers: the same on every frame.
function hash(a, b = 0) {
  let n = (Math.imul(a + 1013, 374761393) + Math.imul(b + 7919, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// Which drawing of a cycle of n is on now, at rate drawings a second: things move in steps, not smoothly.
const cycle = (t, n, rate = 6) => ((Math.floor(t * rate) % n) + n) % n;

// The layers each screen has made, to use again on the next frame.
const LAYERS = new WeakMap();
// Canvases the tools themselves work on, apart from a scene's layers.
const SCRATCH = new WeakMap();

export function builders(kit) {
  const FRAME = kit.frame.FRAME;

  function blank(doc) {
    const canvas = doc.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    return canvas;
  }
  function fresh(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, W, H);
    return ctx;
  }

  // The screen in a custom element's node: one canvas over the whole frame, whatever the element's place. Give the
  // element every cell of the grid. Returns the canvas's drawing tools, wiped for a new frame.
  function screen(node, box) {
    let canvas = node.firstChild;
    if (!canvas) {
      canvas = blank(node.ownerDocument);
      Object.assign(canvas.style, { position: "absolute", left: `${-box.left}px`, top: `${-box.top}px`, width: `${FRAME.width}px`, height: `${FRAME.height}px`, maxWidth: "none", imageRendering: "pixelated" });
      node.appendChild(canvas);
      LAYERS.set(canvas, { list: [], used: 0 });
    }
    LAYERS.get(canvas).used = 0;
    return fresh(canvas.getContext("2d", { willReadFrequently: true }));
  }

  // A clear layer the size of the screen, to draw one thing on: it gets its outline and its place when it is stamped.
  function layer(ctx) {
    const pool = LAYERS.get(ctx.canvas);
    if (!pool) throw new Error("layer() needs the tools screen() returned.");
    if (pool.used === pool.list.length) pool.list.push(blank(ctx.canvas.ownerDocument));
    return fresh(pool.list[pool.used++].getContext("2d", { willReadFrequently: true }));
  }

  // One of the tools' own canvases, wiped.
  function scratch(ctx, i) {
    const doc = ctx.canvas.ownerDocument;
    if (!SCRATCH.has(doc)) SCRATCH.set(doc, []);
    const list = SCRATCH.get(doc);
    while (list.length <= i) list.push(blank(doc));
    return fresh(list[i].getContext("2d", { willReadFrequently: true }));
  }
  // A line one pixel wide around everything drawn on a layer.
  function rim(from, color) {
    const image = from.getImageData(0, 0, W, H);
    const data = new Uint32Array(image.data.buffer);
    const solid = new Uint8Array(W * H);
    for (let i = 0; i < data.length; i++) solid[i] = data[i] >>> 24 ? 1 : 0;
    const [r, g, b] = rgb(paint(color));
    const edge = (255 << 24) | (b << 16) | (g << 8) | r;
    for (let j = 0; j < H; j++) {
      for (let i = 0; i < W; i++) {
        const at = j * W + i;
        if (solid[at]) continue;
        if ((i > 0 && solid[at - 1]) || (i < W - 1 && solid[at + 1]) || (j > 0 && solid[at - W]) || (j < H - 1 && solid[at + W])) data[at] = edge;
      }
    }
    from.putImageData(image, 0, 0);
  }
  // Turns a layer about a point, or mirrors it there, pixel for pixel: no pixel comes out blended.
  function turned(from, turn, flip, [ax, ay]) {
    const moved = scratch(from, 2);
    moved.translate(ax, ay);
    moved.rotate((turn * Math.PI) / 180);
    if (flip) moved.scale(flip === "y" ? 1 : -1, flip === "y" ? -1 : 1);
    moved.translate(-ax, -ay);
    moved.drawImage(from.canvas, 0, 0);
    moved.setTransform(1, 0, 0, 1, 0, 0);
    const image = moved.getImageData(0, 0, W, H);
    for (let i = 3; i < image.data.length; i += 4) image.data[i] = image.data[i] >= 128 ? 255 : 0;
    from.globalCompositeOperation = "source-over";
    from.clearRect(0, 0, W, H);
    from.putImageData(image, 0, 0);
  }

  // Puts a layer on the screen, moved by whole pixels. outline: the color of a line one pixel wide around everything
  // drawn on the layer, or false for none. turn: degrees clockwise about the point `about`, for a thing that turns,
  // swings, or leans; flip: true mirrors it left to right there, "y" top to bottom. The outline comes after the
  // turn, so it stays one pixel. A layer is stamped once: stamping changes it.
  function stamp(ctx, from, { x = 0, y = 0, outline = "outline", turn = 0, flip = false, about = [W / 2, H / 2] } = {}) {
    if (turn || flip) turned(from, turn, flip, about);
    if (outline) rim(from, outline);
    ctx.drawImage(from.canvas, Math.round(x), Math.round(y));
  }

  // Whatever draw() paints lands only where the layer is already painted: a shade, a highlight, a pattern on a body.
  function inside(ctx, draw) {
    ctx.globalCompositeOperation = "source-atop";
    draw();
    ctx.globalCompositeOperation = "source-over";
  }
  // Whatever draw() paints is cut out of the layer: a window in a housing, a hole, a gap.
  function carve(ctx, draw) {
    ctx.globalCompositeOperation = "destination-out";
    draw();
    ctx.globalCompositeOperation = "source-over";
  }

  const rect = (ctx, color, x, y, w, h) => {
    ctx.fillStyle = paint(color);
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  // A straight line of whole pixels, width pixels thick.
  function line(ctx, color, x0, y0, x1, y1, width = 1) {
    ctx.fillStyle = paint(color);
    let [x, y] = [Math.round(x0), Math.round(y0)];
    const [ex, ey] = [Math.round(x1), Math.round(y1)];
    const [dx, dy] = [Math.abs(ex - x), -Math.abs(ey - y)];
    const [sx, sy] = [x < ex ? 1 : -1, y < ey ? 1 : -1];
    const half = Math.floor(width / 2);
    let error = dx + dy;
    for (let n = 0; n < 2000; n++) {
      ctx.fillRect(x - half, y - half, width, width);
      if (x === ex && y === ey) break;
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x += sx; }
      if (twice <= dx) { error += dx; y += sy; }
    }
  }

  // The rows a round shape covers: for each row, from which pixel to which.
  function spans(cx, cy, rx, ry) {
    const list = [];
    if (rx <= 0 || ry <= 0) return list;
    for (let j = Math.floor(cy - ry); j <= Math.ceil(cy + ry); j++) {
      const v = (j + 0.5 - cy) / ry;
      if (Math.abs(v) >= 1) continue;
      const reach = rx * Math.sqrt(1 - v * v);
      const [a, b] = [Math.round(cx - reach), Math.round(cx + reach)];
      if (b > a) list.push([j, a, b]);
    }
    return list;
  }
  // A filled circle, or an oval when ry is given, with hard edges.
  function disc(ctx, color, cx, cy, rx, ry = rx) {
    ctx.fillStyle = paint(color);
    for (const [j, a, b] of spans(cx, cy, rx, ry)) ctx.fillRect(a, j, b - a, 1);
  }
  // A ring: the edge of a circle or an oval, width pixels thick.
  function ring(ctx, color, cx, cy, rx, ry = rx, width = 1) {
    ctx.fillStyle = paint(color);
    const inner = new Map(spans(cx, cy, rx - width, ry - width).map(([j, a, b]) => [j, [a, b]]));
    for (const [j, a, b] of spans(cx, cy, rx, ry)) {
      const hole = inner.get(j);
      if (!hole) ctx.fillRect(a, j, b - a, 1);
      else {
        ctx.fillRect(a, j, hole[0] - a, 1);
        ctx.fillRect(hole[1], j, b - hole[1], 1);
      }
    }
  }

  // A filled shape with straight sides and hard edges. points: [[x, y], ...], in order around it.
  function poly(ctx, color, points) {
    ctx.fillStyle = paint(color);
    const ys = points.map(([, y]) => y);
    for (let j = Math.floor(Math.min(...ys)); j <= Math.ceil(Math.max(...ys)); j++) {
      const y = j + 0.5;
      const cuts = [];
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i];
        const [bx, by] = points[(i + 1) % points.length];
        if ((ay <= y && by > y) || (by <= y && ay > y)) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const [a, b] = [Math.round(cuts[i]), Math.round(cuts[i + 1])];
        if (b > a) ctx.fillRect(a, j, b - a, 1);
      }
    }
  }

  // A drawing given as rows of letters, its top left corner at x, y. A dot is empty; colors names the color of each
  // letter. flip: mirrored; scale: a whole number of times larger.
  function sprite(ctx, rows, x, y, { colors = {}, flip = false, scale = 1 } = {}) {
    const [left, top] = [Math.round(x), Math.round(y)];
    const key = { k: "outline", w: "cream.0", i: "ink", ...colors };
    rows.forEach((row, j) => {
      const width = row.length;
      for (let i = 0; i < width; i++) {
        const letter = row[flip ? width - 1 - i : i];
        if (letter === "." || letter === " ") continue;
        ctx.fillStyle = paint(key[letter] ?? "#ff00ff");
        ctx.fillRect(left + i * scale, top + j * scale, scale, scale);
      }
    });
  }

  // Dots of a color over a block, in the pattern old screens used: share 0 is none of them, 1 all of them.
  function dither(ctx, color, x, y, w, h, share = 0.5) {
    ctx.fillStyle = paint(color);
    const [left, top] = [Math.round(x), Math.round(y)];
    for (let j = top; j < top + Math.round(h); j++) {
      for (let i = left; i < left + Math.round(w); i++) if (share * 16 > DITHER[(j & 3) * 4 + (i & 3)]) ctx.fillRect(i, j, 1, 1);
    }
  }
  // A block that goes from one color at row y0 to another at row y1 in dots, with no smooth blend.
  function fade(ctx, from, to, y0, y1, x0 = 0, x1 = W) {
    rect(ctx, from, x0, y0, x1 - x0, y1 - y0);
    ctx.fillStyle = paint(to);
    for (let j = Math.round(y0); j < Math.round(y1); j++) {
      const depth = (j - y0) / Math.max(1, y1 - y0);
      for (let i = Math.round(x0); i < Math.round(x1); i++) if (depth * 16 > DITHER[(j & 3) * 4 + (i & 3)]) ctx.fillRect(i, j, 1, 1);
    }
  }

  // A smooth line through points, as many short straight ones: give it to poly for a round shape, to tube for a
  // bent one. closed: it comes back to its first point.
  function curve(points, closed = true, steps = 8) {
    const n = points.length;
    const at = (i) => (closed ? points[((i % n) + n) % n] : points[Math.min(n - 1, Math.max(0, i))]);
    const list = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let k = 0; k < steps; k++) {
        const u = k / steps;
        list.push([0, 1].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)));
      }
    }
    if (!closed) list.push(points[n - 1]);
    return list;
  }
  // Points a steady step apart along a line, the first one `from` pixels in: where a thing that runs along it is
  // now, where its dashes or beads stand. Each place is a whole pixel, so a thing drawn there keeps its shape.
  function along(points, gap = 1, from = 0) {
    const list = [];
    let next = from;
    let gone = 0;
    for (let i = 0; i + 1 < points.length; i++) {
      const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
      const length = Math.hypot(bx - ax, by - ay);
      while (length > 0 && next <= gone + length) {
        const u = (next - gone) / length;
        list.push([Math.round(ax + (bx - ax) * u), Math.round(ay + (by - ay) * u)]);
        next += gap;
      }
      gone += length;
    }
    return list;
  }
  // A line with round ends through points, r pixels to each side. A point may carry its own r, [x, y, r]: then
  // the line narrows or widens from one point to the next.
  function tube(ctx, color, points, r = 1) {
    ctx.fillStyle = paint(color);
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, ay, ar = r] = points[i];
      const [bx, by, br = r] = points[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay)));
      for (let k = 0; k <= n; k++) {
        const [x, y, here] = [ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n, ar + ((br - ar) * k) / n];
        if (here < 1) ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
        else disc(ctx, color, Math.round(x) + 0.5, Math.round(y) + 0.5, here);
      }
    }
  }
  // A block with round corners, r pixels deep.
  function rounded(ctx, color, x, y, w, h, r) {
    const most = Math.min(r, Math.floor(Math.min(w, h) / 2));
    for (let j = 0; j < h; j++) {
      const d = Math.min(j, h - 1 - j);
      const inset = d < most ? Math.round(most - Math.sqrt(most * most - (most - d - 0.5) ** 2)) : 0;
      rect(ctx, color, x + inset, y + j, w - 2 * inset, 1);
    }
  }
  // Dots of a color in any shape: draw(mask) paints the shape, and the dots land where it is. Under inside() they
  // land only on the thing.
  function dots(ctx, color, share, draw) {
    const shape = scratch(ctx, 0);
    draw(shape);
    const net = scratch(ctx, 1);
    dither(net, color, 0, 0, W, H, share);
    net.globalCompositeOperation = "destination-in";
    net.drawImage(shape.canvas, 0, 0);
    net.globalCompositeOperation = "source-over";
    ctx.drawImage(net.canvas, 0, 0);
  }
  // Paints the pixels along one side of everything on a layer: those its own shape, moved by dx, dy, leaves bare.
  // edge(layer, "blue.2", -2, -2) is a shade low and to the right, edge(layer, "blue.0", 1, 1) a light high and
  // to the left.
  function edge(layer, color, dx, dy) {
    const side = scratch(layer, 0);
    side.drawImage(layer.canvas, 0, 0);
    side.globalCompositeOperation = "source-in";
    rect(side, color, 0, 0, W, H);
    side.globalCompositeOperation = "destination-out";
    side.drawImage(layer.canvas, Math.round(dx), Math.round(dy));
    side.globalCompositeOperation = "source-over";
    const before = layer.globalCompositeOperation;
    layer.globalCompositeOperation = "source-atop";
    layer.drawImage(side.canvas, 0, 0);
    layer.globalCompositeOperation = before;
  }
  // Puts a part, drawn on its own layer, onto a thing: the line of color around the part shows only where the part
  // lies on the thing, so a part that reaches past the thing gets the thing's outline there.
  function join(thing, part, color) {
    const clean = scratch(thing, 0);
    clean.drawImage(part.canvas, 0, 0);
    rim(part, color);
    thing.globalCompositeOperation = "source-atop";
    thing.drawImage(part.canvas, 0, 0);
    thing.globalCompositeOperation = "source-over";
    thing.drawImage(clean.canvas, 0, 0);
  }
  // The style's empty dark ground over the whole screen. With captions it darkens down to their band; without, the
  // picture has the frame to itself and the ground runs lower. On the frame a cover is cut from it is one plain
  // color, the cover's own, so only the thing shows there.
  function ground(ctx) {
    const [from, to] = kit.frame.captions ? [96, GROUND] : [110, 250];
    rect(ctx, "night.2", 0, 0, W, H);
    if (kit.timing?.cover) return;
    fade(ctx, "night.2", "night.1", from, to);
    rect(ctx, "night.1", 0, to, W, H - to);
  }

  // Enlarges a part of the screen in whole steps, as an old game zooms: the point x, y comes to the middle at cx, cy.
  function magnify(ctx, { x, y, cx = W / 2, cy = GROUND / 2, scale }) {
    if (scale <= 1) return;
    const copy = blank(ctx.canvas.ownerDocument);
    copy.getContext("2d").drawImage(ctx.canvas, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(copy, Math.round(cx - (x + 0.5) * scale), Math.round(cy - (y + 0.5) * scale), W * scale, H * scale);
  }

  return { PX, W, H, GROUND, COLORS, RAMPS, tone, screen, layer, stamp, inside, carve, rect, line, disc, ring, poly, curve, along, tube, rounded, sprite, dither, dots, edge, join, fade, ground, magnify, cycle, hash, clamp };
}

function rgb(color) {
  const hex = color.startsWith("#") ? color.slice(1) : "0b0819";
  const n = parseInt(hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex, 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
