// Riso: the grid, the pace, the pairs of inks, and the tools a scene draws with. The picture is a sheet of paper
// printed in two transparent inks. A scene draws shapes on a canvas and says for each how much of either ink it
// takes; print() makes the sheet of it: tones become dots, solids get their grain, the second ink lands a little off
// the first, and where the inks lie on each other they mix. The style keeps no things of its own: every scene draws
// what it shows with these tools, in the manner style.md describes. A scene finds them in kit.style.
export const grid = { columns: 4, rows: 12, gutter: 20 };
// Words land as an ink does: quick, from a little way off.
export const motion = { enter: 0.16, exit: 0.1, rise: 20, mark: 0.3, carry: 0.45 };
export const pane = { top: 76, side: 18, bottom: 18 };
// The second ink is loud: as a solid behind words it covers at most a fifth of the frame at once.
export const marker = { most: 0.2 };

// The pairs of inks and the paper, for a scene to choose by name with palette: "<name>". ink-a is the darker ink,
// ink-b the bright one, both the color of the two on each other, which also sets plain words.
export const palettes = {
  "blue-pink": { "ink-a": "#0078bf", "ink-b": "#ff48b0", both: "#1a2a7c", paper: "#f4efe4" },
  "teal-yellow": { "ink-a": "#00838a", "ink-b": "#ffe800", both: "#005a3c", paper: "#f4efe4" },
  "blue-orange": { "ink-a": "#3255a4", "ink-b": "#ff6c2f", both: "#4a2430", paper: "#f1f2ee" },
  "green-red": { "ink-a": "#237a57", "ink-b": "#f15060", both: "#3a2622", paper: "#f4efe4" },
  "slate-aqua": { "ink-a": "#435060", "ink-b": "#5ec8e5", both: "#183f56", paper: "#f1f2ee" },
};

const W = 1080;
const H = 1920;
// The bare paper around the print, in pixels: a press can't print to the edge of its sheet.
const MARGIN = 26;
// How far the second ink lies off the first, right and down.
const OFF = [7, 5];
// The dots of a tone: how far apart they stand, and the angle of each ink's rows, so the two make rosettes and not
// a moire.
const CELL = 15;
const ANGLES = [45, 75];

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
// A steady number from 0 to 1 for any two whole numbers: the same on every frame.
function hash(a, b = 0) {
  let n = (Math.imul(a + 1013, 374761393) + Math.imul(b + 7919, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// Time held for a drawing: a print moves drawing by drawing, ten a second, each on three frames of the video.
const held = (t, rate = 10) => Math.floor(t * rate + 1e-4) / rate;
// Which drawing of a cycle of n is on now.
const cycle = (t, n, rate = 10) => ((Math.floor(t * rate + 1e-4) % n) + n) % n;

// ---- Swatches. On the canvas a scene draws on, red is how much of the first ink a point takes and green how much of
// the second, so every tool of the canvas works as it is, gradients too.
const JOBS = { paper: "", ink: "a+b", both: "a+b" };
const level = (share) => (share <= 0 ? 0 : share >= 1 ? 255 : Math.round(18 + 207 * share));
const READ = new Map();
// Reads "a", "b.4", "a.3+b", "both", "paper", and with a plus before it, "+a.4", an ink printed over what is there.
function read(swatch) {
  if (READ.has(swatch)) return READ.get(swatch);
  const over = swatch.startsWith("+");
  const name = over ? swatch.slice(1) : swatch;
  const shares = { a: 0, b: 0 };
  for (const part of (JOBS[name] ?? name).split("+").filter(Boolean)) {
    const found = part.match(/^([ab])(\.\d+)?$/);
    if (!found) throw new Error(`Unknown swatch "${swatch}". Write an ink, a or b, with a tone if it is not solid: "a", "b.4", "a.3+b", "both", "paper", or "+a.4" for an ink printed over.`);
    shares[found[1]] = found[2] === undefined ? 1 : Number(found[2]);
  }
  const made = { over, color: `rgb(${level(shares.a)},${level(shares.b)},0)` };
  READ.set(swatch, made);
  return made;
}

// What each page keeps between frames: the sheet's own canvases, the screens of dots, and the grain.
const PAGES = new WeakMap();
// What each sheet shows now, so the same moment isn't printed twice.
const PRINTED = new WeakMap();

export function builders(kit) {
  const FRAME = kit.frame.FRAME;
  const cover = Boolean(kit.timing?.cover);

  function blank(doc) {
    const canvas = doc.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    return canvas;
  }
  const open = (canvas) => canvas.getContext("2d", { willReadFrequently: true });
  function fresh(ctx) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.clearRect(0, 0, W, H);
    return ctx;
  }
  function pageOf(doc) {
    let page = PAGES.get(doc);
    if (!page) {
      page = { art: open(blank(doc)), layers: [], used: 0, scratch: [], screens: ANGLES.map(screenOf), grain: [grainOf(11), grainOf(29)], inks: null };
      PAGES.set(doc, page);
    }
    return page;
  }

  // ---- The sheet.
  // Prints a sheet over the whole frame in a custom element's node, whatever the element's place: draw(ctx, now) draws
  // on clean paper, in pixels of the frame, 1080 by 1920. now is t held for a drawing, so what draw() makes must come
  // from now and from nothing else that changes: a sheet already drawn for this moment isn't drawn again.
  //   rate     drawings a second, 10 by default.
  //   lay      { a, b }: how much of each ink has been laid, 0 to 1. The roller goes down the sheet, so an ink at 0.5
  //            covers its upper half. Without it both inks are there.
  //   shake    false: the second ink stands still. By default each pull, four a second, lands a hair elsewhere.
  function print(node, box, t, draw, { lay = {}, shake = true, rate = 10 } = {}) {
    const doc = node.ownerDocument;
    const page = pageOf(doc);
    let canvas = node.firstChild;
    if (!canvas) {
      canvas = blank(doc);
      Object.assign(canvas.style, { position: "absolute", left: `${-box.left}px`, top: `${-box.top}px`, width: `${FRAME.width}px`, height: `${FRAME.height}px`, maxWidth: "none" });
      node.appendChild(canvas);
    }
    const pull = shake && !cover ? Math.floor(t * 4 + 1e-4) : 0;
    const slip = (k) => (shake && !cover ? Math.round((hash(pull, k) - 0.5) * 4) : 0);
    const off = [OFF[0] + slip(1), OFF[1] + slip(2)];
    const first = shake && !cover ? [Math.round((hash(pull, 3) - 0.5) * 2), Math.round((hash(pull, 4) - 0.5) * 2)] : [0, 0];
    words(doc, off);
    const now = held(t, rate);
    const laid = [lay.a ?? 1, lay.b ?? 1].map((share) => clamp(share));
    const key = [now, ...first, ...off, ...laid].join();
    if (PRINTED.get(canvas) === key) return;
    if (page.drawn?.canvas !== canvas || page.drawn.now !== now) {
      const art = fresh(page.art);
      page.used = 0;
      art.fillStyle = "#000";
      art.fillRect(0, 0, W, H);
      page.drawn = null;
      draw(art, now);
      page.from = new Uint32Array(page.art.getImageData(0, 0, W, H).data.buffer);
      page.drawn = { canvas, now };
    }
    press(canvas, page, first, off, laid);
    PRINTED.set(canvas, key);
  }

  // Turns the art into ink on paper, point by point.
  function press(canvas, page, first, second, laid) {
    const view = canvas.getContext("2d");
    const from = page.from;
    page.out ??= view.createImageData(W, H);
    const to = new Uint32Array(page.out.data.buffer);
    const inks = mixed(canvas, page);
    const [ta, tb] = page.screens;
    const [ga, gb] = page.grain;
    const bare = inks[0];
    const m = cover ? 0 : MARGIN;
    // How far down the roller has come, and a short edge where the ink thins out.
    const roll = (share, y) => (share >= 1 ? 256 : share <= 0 ? 0 : Math.round(256 * clamp((share * (H + 260) - y) / 260)));
    for (let y = 0; y < H; y++) {
      const ya = y - first[1];
      const yb = y - second[1];
      const ra = ya >= m && ya < H - m ? roll(laid[0], y) : 0;
      const rb = yb >= m && yb < H - m ? roll(laid[1], y) : 0;
      let i = y * W;
      if (!ra && !rb) {
        to.fill(bare, i, i + W);
        continue;
      }
      const rowA = ya * W - first[0];
      const rowB = yb * W - second[0];
      for (let x = 0; x < W; x++, i++) {
        let a = 0;
        let b = 0;
        const xa = x - first[0];
        if (ra && xa >= m && xa < W - m) {
          a = ((from[rowA + x] & 255) * ra) >> 8;
          if (a) {
            a = (a - ta[i]) * 7 + 128;
            a = a <= 0 ? 0 : ((a > 255 ? 255 : a) * ga[i]) >> 8;
          }
        }
        const xb = x - second[0];
        if (rb && xb >= m && xb < W - m) {
          b = (((from[rowB + x] >>> 8) & 255) * rb) >> 8;
          if (b) {
            b = (b - tb[i]) * 7 + 128;
            b = b <= 0 ? 0 : ((b > 255 ? 255 : b) * gb[i]) >> 8;
          }
        }
        to[i] = a | b ? inks[((a >> 3) << 5) | (b >> 3)] : bare;
      }
    }
    view.putImageData(page.out, 0, 0);
  }

  // The color of every amount of the two inks on the paper, 32 steps of each. Transparent inks multiply; where both
  // are full the color is the one look.css names, `--both`.
  function mixed(canvas, page) {
    const style = canvas.ownerDocument.defaultView.getComputedStyle(canvas.ownerDocument.documentElement);
    const names = ["--ink-a", "--ink-b", "--both", "--paper"].map((name) => style.getPropertyValue(name).trim());
    if (page.inks?.names === names.join()) return page.inks.table;
    const [a, b, both, paper] = names.map(rgb);
    const table = new Uint32Array(1024);
    for (let i = 0; i < 32; i++) {
      for (let j = 0; j < 32; j++) {
        const [u, v] = [i / 31, j / 31];
        const c = [0, 1, 2].map((k) => {
          const plain = paper[k] * (1 - u * (1 - Math.min(1, a[k] / paper[k]))) * (1 - v * (1 - Math.min(1, b[k] / paper[k])));
          const full = (Math.min(a[k], paper[k]) * Math.min(b[k], paper[k])) / paper[k];
          return Math.round(clamp(plain + u * v * (both[k] - full), 0, 255));
        });
        table[(i << 5) | j] = (255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0];
      }
    }
    page.inks = { names: names.join(), table };
    return table;
  }

  // Big words and numbers are printed too: a filter of the page lays the second ink's copy of them off the first,
  // mixes the two, and gives both the grain. look.css names which words take it, under the class riso.
  function words(doc, off) {
    const page = pageOf(doc);
    if (!page.filters) {
      const holder = doc.createElement("div");
      const flood = (name, result) => `<feFlood style="flood-color:var(${name})" result="${result}"/>`;
      const printed = (id, share, halo) => `<filter id="${id}" x="-0.2" y="-0.2" width="1.4" height="1.4" color-interpolation-filters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency="0.32" numOctaves="2" seed="7" result="noise"/>
        <feColorMatrix in="noise" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 -14 0 0 10.1" result="grain"/>
        <feOffset in="SourceAlpha" data-share="${share}" result="moved"/>
        ${flood("--ink-b", "b")}<feComposite in="b" in2="moved" operator="in" result="bright"/>
        <feBlend in="SourceGraphic" in2="bright" mode="multiply" result="both"/>
        <feComposite in="both" in2="grain" operator="in" result="ink"/>
        ${halo ? `<feMorphology in="SourceAlpha" operator="dilate" radius="11" result="wide"/>${flood("--paper", "p")}<feComposite in="p" in2="wide" operator="in" result="plate"/><feMerge><feMergeNode in="plate"/><feMergeNode in="ink"/></feMerge>` : ""}
      </filter>`;
      holder.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" aria-hidden="true" style="position:absolute;left:0;top:0">${printed("riso-words", 1)}${printed("riso-over", 1, true)}${printed("riso-small", 0.55)}</svg>`;
      doc.body.appendChild(holder.firstElementChild);
      const sheet = doc.createElement("style");
      sheet.textContent = `.riso .flat .number:not([class*="fill-"]) .value, .riso .flat .text:not([class*="fill-"], [class*="kind-"], .face-code, :has(.hl)):is(.size-display, .size-title) > .body, .riso .flat .chart-line .amount { filter: url(#riso-words); text-shadow: none; }
        .riso .flat .bar .amount, .riso .flat .number:is(.size-body, .size-note):not([class*="fill-"]) .value { filter: url(#riso-small); text-shadow: none; }
        .riso .placed.number .figure, .riso .placed.title .words { filter: url(#riso-over); text-shadow: none; -webkit-text-stroke: 0; }`;
      doc.head.appendChild(sheet);
      doc.documentElement.classList.add("riso");
      page.filters = [...doc.querySelectorAll("#riso-words feOffset, #riso-over feOffset, #riso-small feOffset")];
    }
    for (const node of page.filters) {
      node.setAttribute("dx", String(off[0] * node.dataset.share));
      node.setAttribute("dy", String(off[1] * node.dataset.share));
    }
  }

  // ---- Layers.
  // A clear layer the size of the sheet, to draw one thing on.
  function layer(ctx) {
    const page = pageOf(ctx.canvas.ownerDocument);
    if (page.used === page.layers.length) page.layers.push(open(blank(ctx.canvas.ownerDocument)));
    return fresh(page.layers[page.used++]);
  }
  // The tools' own canvases, apart from a scene's layers.
  function scratch(ctx, i) {
    const page = pageOf(ctx.canvas.ownerDocument);
    while (page.scratch.length <= i) page.scratch.push(open(blank(ctx.canvas.ownerDocument)));
    return fresh(page.scratch[i]);
  }
  // Lays a layer, or the part of it in the box [x, y, w, h], on a canvas.
  function put(ctx, from, mode, matrix = null, [x, y, w, h] = [0, 0, W, H]) {
    ctx.save();
    ctx.setTransform(matrix ?? new DOMMatrix());
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = mode;
    ctx.drawImage(from.canvas, x, y, w, h, x, y, w, h);
    ctx.restore();
  }
  // The box everything on a layer lies in, so a small thing costs little. null for an empty layer.
  function extent(from) {
    const data = new Uint32Array(from.getImageData(0, 0, W, H).data.buffer);
    let [left, right, top, bottom] = [W, -1, -1, -1];
    for (let y = 0; y < H; y++) {
      const row = y * W;
      let x = 0;
      while (x < W && !data[row + x]) x += 1;
      if (x === W) continue;
      if (top < 0) top = y;
      bottom = y;
      if (x < left) left = x;
      x = W - 1;
      while (x > right && !data[row + x]) x -= 1;
      if (x > right) right = x;
    }
    return top < 0 ? null : [left, top, right - left + 1, bottom - top + 1];
  }
  // Every point of a layer in one color, its shape kept.
  function flat(to, from, color, box = [0, 0, W, H]) {
    to.save();
    to.beginPath();
    to.rect(...box);
    to.clip();
    put(to, from, "source-over", null, box);
    to.globalCompositeOperation = "source-in";
    to.fillStyle = color;
    to.fillRect(...box);
    to.restore();
    return to;
  }

  // Puts a layer on the sheet. The thing takes the paper under it for itself: what lay there is knocked out.
  //   x, y, turn, scale, flip, about   moved, turned in degrees clockwise, sized, or mirrored about a point
  //   rim      a line of bare paper around the thing, that many pixels wide, which parts it from what lies behind
  //   over     true: its inks are printed over what is there, which shows through and mixes
  //   ink      [first, second], 0 to 1: how much of each ink has come. Less than 1 is a tone, so a thing comes in as
  //            dots that grow until they close
  //   slip     [x, y]: the second ink of this thing alone lies that much further off, for a thing in quick movement
  function stamp(ctx, from, { x = 0, y = 0, turn = 0, scale = 1, flip = false, about = [W / 2, H / 2], rim = 0, over = false, ink = null, slip = null } = {}) {
    const matrix = new DOMMatrix().translate(about[0] + x, about[1] + y).rotate(turn).scale(flip ? -scale : scale, scale).translate(-about[0], -about[1]);
    const outer = ctx.getTransform();
    const placed = outer.multiply(matrix);
    const box = extent(from);
    if (!box) return;
    if (rim && !over) {
      const shape = flat(scratch(from, 0), from, "#000", box);
      for (let k = 0; k < 16; k++) {
        const angle = (k / 16) * Math.PI * 2;
        put(ctx, shape, "source-over", new DOMMatrix().translate(Math.cos(angle) * rim, Math.sin(angle) * rim).multiply(placed), box);
      }
    }
    if (!ink && !slip) return put(ctx, from, over ? "lighten" : "source-over", placed, box);
    if (!over) put(ctx, flat(scratch(from, 0), from, "#000", box), "source-over", placed, box);
    [0, 1].forEach((k) => {
      const one = scratch(from, 1);
      put(one, from, "source-over");
      one.globalCompositeOperation = "multiply";
      const v = Math.round(255 * clamp(ink?.[k] ?? 1));
      one.fillStyle = k ? `rgb(0,${v},0)` : `rgb(${v},0,0)`;
      one.fillRect(0, 0, W, H);
      put(one, from, "destination-in");
      const [dx, dy] = k && slip ? slip : [0, 0];
      put(ctx, one, "lighten", new DOMMatrix().translate(dx, dy).multiply(placed), box);
    });
  }
  // Whatever draw(layer) paints lands only where the layer is already painted: a shade, a stripe, the inside of a
  // shell.
  let nested = 0;
  function inside(on, draw) {
    nested += 1;
    const before = scratch(on, 4 + nested);
    put(before, on, "source-over");
    draw(on);
    put(on, before, "destination-in");
    on.globalCompositeOperation = "source-over";
    nested -= 1;
  }
  // Whatever draw(mask) paints is cut out of the layer: a window in a housing, a hole, a gap.
  function carve(on, draw) {
    const hole = scratch(on, 4);
    draw(hole);
    put(on, hole, "destination-out");
  }
  // Paints one side of everything on a layer: the part its own shape, moved by dx, dy, leaves bare.
  // edge(thing, "+a.4", -24, -18) is a shade low and to the right.
  function edge(on, swatch, dx, dy) {
    const { over, color } = swatchOf(swatch);
    const side = flat(scratch(on, 0), on, color);
    put(side, on, "destination-out", new DOMMatrix().translate(dx, dy));
    const before = scratch(on, 2);
    put(before, on, "source-over");
    put(on, side, over ? "lighten" : "source-over");
    put(on, before, "destination-in");
  }

  // ---- Inks and shapes. A swatch is a name, as above, or what fade() and glow() return.
  const swatchOf = (swatch) => (typeof swatch === "string" ? read(swatch) : swatch);
  // Sets the canvas to a swatch, for any drawing of the canvas's own: ink(ctx, "a.4"); ctx.beginPath(); ...
  function ink(ctx, swatch) {
    const { over, color } = swatchOf(swatch);
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.globalCompositeOperation = over ? "lighten" : "source-over";
    return ctx;
  }
  // One tone going to another: along a line from x0, y0 to x1, y1, or from a point out to a radius. Both name the same
  // way of printing: "+a.6" to "+a.0" prints over.
  function between(gradient, from, to) {
    const [a, b] = [read(from), read(to)];
    gradient.addColorStop(0, a.color);
    gradient.addColorStop(1, b.color);
    return { over: a.over, color: gradient };
  }
  const fade = (ctx, from, to, x0, y0, x1, y1) => between(ctx.createLinearGradient(x0, y0, x1, y1), from, to);
  const glow = (ctx, from, to, x, y, r) => between(ctx.createRadialGradient(x, y, 0, x, y, r), from, to);

  function rect(ctx, swatch, x, y, w, h, r = 0) {
    ink(ctx, swatch);
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    ctx.fill();
  }
  function disc(ctx, swatch, cx, cy, rx, ry = rx) {
    ink(ctx, swatch);
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2);
    ctx.fill();
  }
  function ring(ctx, swatch, cx, cy, r, width = 12) {
    ink(ctx, swatch);
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  function trace(ctx, points) {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  }
  function poly(ctx, swatch, points) {
    ink(ctx, swatch);
    trace(ctx, points);
    ctx.closePath();
    ctx.fill();
  }
  function line(ctx, swatch, points, width = 12) {
    ink(ctx, swatch);
    ctx.lineWidth = width;
    trace(ctx, points);
    ctx.stroke();
  }
  // A smooth line through points, as many short straight ones: for poly a round shape, for line and tube a bent one.
  function curve(points, closed = true, steps = 14) {
    const n = points.length;
    const at = (i) => (closed ? points[((i % n) + n) % n] : points[Math.min(n - 1, Math.max(0, i))]);
    const list = [];
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      for (let k = 0; k < steps; k++) {
        const u = k / steps;
        list.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)));
      }
    }
    if (!closed) list.push(points[n - 1]);
    return list;
  }
  // Points a steady step apart along a line, the first one `from` pixels in: where a thing that runs along it is now.
  function along(points, gap = 40, from = 0) {
    const list = [];
    let next = from;
    let gone = 0;
    for (let i = 0; i + 1 < points.length; i++) {
      const [[ax, ay], [bx, by]] = [points[i], points[i + 1]];
      const length = Math.hypot(bx - ax, by - ay);
      while (length > 0 && next <= gone + length) {
        const u = (next - gone) / length;
        list.push([ax + (bx - ax) * u, ay + (by - ay) * u]);
        next += gap;
      }
      gone += length;
    }
    return list;
  }
  // A limb, a branch, a hose: a thick line with round ends whose half thickness goes from point to point, [x, y, r].
  function tube(ctx, swatch, points) {
    ink(ctx, swatch);
    ctx.beginPath();
    for (let i = 0; i < points.length; i++) {
      const [x, y, r] = points[i];
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
      if (!i) continue;
      const [px, py, pr] = points[i - 1];
      const d = Math.hypot(x - px, y - py);
      if (d <= Math.abs(pr - r)) continue;
      // The two lines that touch both circles.
      const base = Math.atan2(y - py, x - px);
      const lean = Math.acos((pr - r) / d);
      const [p, q] = [base + lean, base - lean];
      ctx.moveTo(px + Math.cos(q) * pr, py + Math.sin(q) * pr);
      ctx.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r);
      ctx.lineTo(x + Math.cos(p) * r, y + Math.sin(p) * r);
      ctx.lineTo(px + Math.cos(p) * pr, py + Math.sin(p) * pr);
      ctx.closePath();
    }
    ctx.fill();
  }

  return { W, H, MARGIN, print, layer, stamp, inside, carve, edge, ink, fade, glow, rect, disc, ring, poly, line, curve, along, tube, held, cycle, hash, clamp };
}

// The threshold of a screen of round dots at every point of the sheet: an ink prints where its tone is above it. The
// steps are evened out, so a tone of 0.3 covers three tenths of the paper.
function screenOf(angle) {
  const [cos, sin] = [Math.cos((angle * Math.PI) / 180), Math.sin((angle * Math.PI) / 180)];
  const spot = (u, v) => (Math.cos(u * Math.PI * 2) + Math.cos(v * Math.PI * 2)) / 4 + 0.5;
  const N = 96;
  const counts = new Uint32Array(1025);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) counts[Math.floor(spot(i / N, j / N) * 1024)] += 1;
  const above = new Float32Array(1025);
  for (let k = 1024, sum = 0; k >= 0; k--) {
    sum += counts[k];
    above[k] = sum / (N * N);
  }
  const list = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) list[y * W + x] = 18 + Math.round(207 * above[Math.floor(spot((x * cos + y * sin) / CELL, (y * cos - x * sin) / CELL) * 1024)]);
  }
  return list;
}

// How well the ink took at every point of the sheet: whole but for fine specks of paper, and a little uneven over
// wide patches, as a drum lays it.
function grainOf(seed) {
  // Smooth noise on a slanted net, so its specks don't line up with the page.
  const noise = (size, slant) => {
    const [cos, sin] = [Math.cos(slant) / size, Math.sin(slant) / size];
    const soft = (p) => p * p * (3 - 2 * p);
    return (x, y) => {
      const [p, q] = [x * cos + y * sin, y * cos - x * sin];
      const [i, j] = [Math.floor(p), Math.floor(q)];
      const [u, v] = [soft(p - i), soft(q - j)];
      const at = (a, b) => hash(a + b * 4099, seed + size * 100);
      const top = at(i, j) * (1 - u) + at(i + 1, j) * u;
      const low = at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u;
      return top * (1 - v) + low * v;
    };
  };
  const [fine, coarse, patch] = [noise(3.4, 0.5), noise(8, 1.1), noise(170, 0.8)];
  const list = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const spread = patch(x, y);
      const speck = fine(x, y) * 0.68 + coarse(x, y) * 0.32 + (spread - 0.5) * 0.12;
      list[y * W + x] = Math.round(255 * (1 - 0.08 * spread) * (1 - 0.85 * clamp((speck - 0.75) * 11)));
    }
  }
  return list;
}

function rgb(color) {
  const hex = color.replace("#", "");
  const n = parseInt(hex.length === 3 ? [...hex].map((c) => c + c).join("") : hex, 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
