// Chalk: the grid, the pace, and the tools a scene draws with. The picture is a blackboard the size of the frame, in
// the frame's own pixels, on a canvas that a custom element holds. A stroke is first laid as pressure, how hard the
// stick goes over each place, and then the board's tooth decides where chalk stays: a hard stroke covers nearly all
// of it, a light one leaves specks. The tooth is fixed to the board, so a finished line holds still from frame to
// frame. The style keeps no things of its own: every scene draws what it shows with these tools, in the manner
// style.md describes. A scene finds them in kit.style.
export const grid = { columns: 6, rows: 12, gutter: 24 };
// Words are written where they stand: they hardly rise, and go as under a cloth.
export const motion = { enter: 0.3, exit: 0.25, rise: 8, mark: 0.4, carry: 0.5 };
export const pane = { top: 92, side: 24, bottom: 24 };
// Colored chalk is for the one thing that matters.
export const marker = { most: 0.2 };

const W = 1080;
const H = 1920;
// Soft things, dust and smears, are kept on a board this many times smaller.
const SOFT = 4;
// A stroke this wide or wider is laid with the side of the stick: even and light, with no firm middle.
const SIDE = 18;

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
// A steady number from 0 to 1 for any two whole numbers: the same on every frame.
function hash(a, b = 0) {
  let n = (Math.imul((a | 0) + 1013, 374761393) + Math.imul((b | 0) + 7919, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// A smooth steady curve from 0 to 1 that changes slowly as x goes, another one for each seed.
function drift(seed, x) {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(seed, i) * (1 - u) + hash(seed, i + 1) * u;
}
// The time a drawing that moves was last drawn again, at rate drawings a second: things on a board move in steps.
const step = (t, rate = 8) => Math.floor(t * rate + 1e-6) / rate;

// ---- Points. A shape is a list of [x, y]: the tools below make them, and stroke, side, form, and clear take them.

// A smooth line through points. closed: it comes back to its first point.
function curve(points, closed = false, steps = 10) {
  const n = points.length;
  const at = (i) => (closed ? points[((i % n) + n) % n] : points[clamp(i, 0, n - 1)]);
  const list = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < steps; k++) {
      const u = k / steps;
      // A third number of a point, the thickness tube() reads, runs smoothly with it.
      list.push(b.map((_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)));
    }
  }
  if (!closed) list.push([...points[n - 1]]);
  return list;
}
// A circle, an oval, or an arc of one: degrees clockwise from twelve o'clock.
function oval(cx, cy, rx, ry = rx, from = 0, to = 360) {
  const n = Math.max(10, Math.ceil((Math.abs(to - from) / 360) * 2 * Math.PI * Math.max(rx, ry) / 9));
  const list = [];
  for (let i = 0; i <= n; i++) {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    list.push([cx + rx * Math.sin(a), cy - ry * Math.cos(a)]);
  }
  if (Math.abs(to - from) >= 360) list.pop();
  return list;
}
// A block, with corners r round.
function block(x, y, w, h, r = 0) {
  if (!r) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const corner = (cx, cy, from) => oval(cx, cy, r, r, from, from + 90);
  return [...corner(x + w - r, y + r, 0), ...corner(x + w - r, y + h - r, 90), ...corner(x + r, y + h - r, 180), ...corner(x + r, y + r, 270)];
}
// The outline of a thick line with round ends, r to each side: a limb, a pipe, a branch. A point may carry its own r,
// [x, y, r], and the line narrows from one point to the next.
function tube(points, r = 20) {
  const left = [];
  const right = [];
  const n = points.length;
  points.forEach(([x, y, own = r], i) => {
    const [ax, ay] = points[Math.max(0, i - 1)];
    const [bx, by] = points[Math.min(n - 1, i + 1)];
    const a = Math.atan2(by - ay, bx - ax);
    left.push([x + own * Math.sin(a), y - own * Math.cos(a)]);
    right.push([x - own * Math.sin(a), y + own * Math.cos(a)]);
    if (i === 0 || i === n - 1) {
      const cap = [];
      for (let k = 1; k < 6; k++) {
        const c = a + Math.PI / 2 + (Math.PI * k) / 6;
        cap.push([x + own * Math.cos(c) * (i ? -1 : 1), y + own * Math.sin(c) * (i ? -1 : 1)]);
      }
      if (i === 0) right.cap = cap;
      else left.push(...cap);
    }
  });
  return [...left, ...right.slice().reverse(), ...right.cap];
}
// Points moved by x, y, after they are mirrored left to right, scaled, and turned clockwise about the point `about`.
function moved(points, { x = 0, y = 0, turn = 0, scale = 1, flip = false, about = [0, 0] } = {}) {
  const a = (turn * Math.PI) / 180;
  const [c, s] = [Math.cos(a) * scale, Math.sin(a) * scale];
  return points.map(([px, py, ...rest]) => {
    const [dx, dy] = [(px - about[0]) * (flip ? -1 : 1), py - about[1]];
    return [about[0] + dx * c - dy * s + x, about[1] + dx * s + dy * c + y, ...rest.map((r) => r * scale)];
  });
}
function lengthOf(points) {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
  return total;
}
// Points a steady step apart along a line, the first one `from` in: where a thing that runs along it is now.
function along(points, gap = 40, from = 0) {
  const list = [];
  let next = from;
  let gone = 0;
  for (let i = 1; i < points.length; i++) {
    const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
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
// Slanted lines across a closed shape, cut to it: angle 45 runs from the lower left to the upper right.
function across(shape, gap, angle) {
  const a = (-angle * Math.PI) / 180;
  const [c, s] = [Math.cos(a), Math.sin(a)];
  const turned = shape.map(([x, y]) => [x * c + y * s, -x * s + y * c]);
  const ys = turned.map(([, y]) => y);
  const lines = [];
  for (let y = Math.min(...ys) + gap * 0.45; y < Math.max(...ys); y += gap) {
    const cuts = [];
    for (let i = 0; i < turned.length; i++) {
      const [ax, ay] = turned[i];
      const [bx, by] = turned[(i + 1) % turned.length];
      if ((ay <= y) !== (by <= y)) cuts.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
    }
    cuts.sort((m, n) => m - n);
    for (let k = 0; k + 1 < cuts.length; k += 2) lines.push([[cuts[k] * c - y * s, cuts[k] * s + y * c], [cuts[k + 1] * c - y * s, cuts[k + 1] * s + y * c]]);
  }
  return lines;
}

// A hand that draws one stroke after another. Give it to the tools as `pen`: each stroke starts when the one before
// is done, so a thing is drawn stroke by stroke in the order the scene lists its strokes. at: the second it starts;
// speed: pixels a second. pen.end is when everything drawn with it so far is done.
function hand(t, at = 0, speed = 3600) {
  const pen = {
    end: at,
    take(length) {
      const over = Math.max(0.03, length / speed);
      const p = clamp((t - pen.end) / over);
      pen.end += over + 0.02;
      return p;
    },
  };
  return pen;
}

// ---- The board's tooth: how much pressure each place of the frame asks for before it takes chalk, 1 to 255, every
// value as often as any other. Made once: small grains, larger ones, and slow patches of a smoother board.
let TOOTH = null;
function tooth() {
  if (TOOTH) return TOOTH;
  const raw = new Uint16Array(W * H);
  const count = new Uint32Array(4096);
  const layers = [[2.3, 0.5], [5.5, 0.38], [70, 0.12]];
  const rows = layers.map(([size]) => new Float32Array(Math.ceil(W / size) + 2));
  const next = rows.map((row) => new Float32Array(row.length));
  const last = layers.map(() => -1);
  for (let y = 0; y < H; y++) {
    const mix = layers.map(([size], l) => {
      const j = Math.floor(y / size);
      if (j !== last[l]) {
        for (let i = 0; i < rows[l].length; i++) {
          rows[l][i] = hash(i + l * 9973, j);
          next[l][i] = hash(i + l * 9973, j + 1);
        }
        last[l] = j;
      }
      return y / size - j;
    });
    for (let x = 0; x < W; x++) {
      let sum = 0;
      for (let l = 0; l < layers.length; l++) {
        const at = x / layers[l][0];
        const i = at | 0;
        const u = at - i;
        const top = rows[l][i] + (rows[l][i + 1] - rows[l][i]) * u;
        const low = next[l][i] + (next[l][i + 1] - next[l][i]) * u;
        sum += layers[l][1] * (top + (low - top) * mix[l]);
      }
      const v = Math.min(4095, (sum * 4095) | 0);
      raw[y * W + x] = v;
      count[v]++;
    }
  }
  const rank = new Uint8Array(4096);
  let gone = 0;
  for (let v = 0; v < 4096; v++) {
    gone += count[v];
    rank[v] = Math.max(1, Math.round((gone / raw.length) * 255));
  }
  TOOTH = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) TOOTH[i] = rank[raw[i]];
  return TOOTH;
}

// What belongs to each board: its soft canvas, its colors, and the smears it keeps.
const BOARDS = new WeakMap();

export function builders(kit) {
  // Where the picture lives: under the apps' top bar, and above the captions, or, in a video without a voice, above
  // the apps' own text.
  const AREA = { left: 60, right: 1020, top: 130, bottom: kit.frame.captions ? 1340 : 1560 };

  function canvasOf(doc, w, h) {
    const canvas = doc.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }
  function wiped(canvas) {
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.filter = "none";
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return ctx;
  }

  // Draws on the board: draw(b) gets the board's drawing tools, wiped for a new frame, and when it is done the tooth of
  // the board turns pressure into chalk. The board is the whole frame, whatever the element's place.
  function board(node, box, draw) {
    let canvas = node.firstChild;
    if (!canvas) {
      const doc = node.ownerDocument;
      canvas = canvasOf(doc, W, H);
      Object.assign(canvas.style, { position: "absolute", left: `${-box.left}px`, top: `${-box.top}px`, width: `${W}px`, height: `${H}px`, maxWidth: "none" });
      node.appendChild(canvas);
      const css = doc.defaultView.getComputedStyle(doc.documentElement);
      const color = (name, fallback) => css.getPropertyValue(name).trim() || fallback;
      BOARDS.set(canvas, {
        colors: { chalk: color("--chalk", "#f1efe4"), accent: color("--accent", "#f5d35a") },
        soft: canvasOf(doc, W / SOFT, H / SOFT),
        under: canvasOf(doc, W / SOFT, H / SOFT),
        spare: [canvasOf(doc, W / SOFT, H / SOFT), canvasOf(doc, W / SOFT, H / SOFT)],
        layer: canvasOf(doc, W, H),
        smears: new Map(),
      });
    }
    const own = BOARDS.get(canvas);
    const b = wiped(canvas);
    b.colors = own.colors;
    b.own = own;
    b.small = false;
    wiped(own.soft);
    draw(b);
    settle(b, own);
  }
  function settle(b, own) {
    b.setTransform(1, 0, 0, 1, 0, 0);
    // The dust around every stroke.
    const dust = wiped(own.spare[0]);
    dust.drawImage(b.canvas, 0, 0, dust.canvas.width, dust.canvas.height);
    const soft = own.soft.getContext("2d");
    soft.setTransform(1, 0, 0, 1, 0, 0);
    soft.globalAlpha = 0.16;
    soft.filter = "blur(3px)";
    soft.drawImage(dust.canvas, 0, 0);
    soft.filter = "none";
    soft.globalAlpha = 1;

    const image = b.getImageData(0, 0, W, H);
    const data = image.data;
    const grain = tooth();
    for (let i = 0, k = 3; i < grain.length; i++, k += 4) {
      const a = data[k];
      if (a) data[k] = clamp((a - grain[i] * 0.94) * 3.2, 0, 244);
    }
    b.putImageData(image, 0, 0);
    b.globalCompositeOperation = "destination-over";
    b.globalAlpha = 1;
    b.imageSmoothingEnabled = true;
    b.imageSmoothingQuality = "high";
    b.drawImage(own.soft, 0, 0, W, H);
    b.globalCompositeOperation = "source-over";
  }

  // ---- Strokes.

  function path(b, points) {
    b.beginPath();
    points.forEach(([x, y], i) => (i ? b.lineTo(x, y) : b.moveTo(x, y)));
    b.closePath();
  }
  // A stroke's own seed comes from where it starts: a thing at rest keeps its grain, and one that has moved is drawn
  // anew, as by a hand.
  const seedOf = (points) => Math.round(points[0][0] * 3) * 31 + Math.round(points[0][1] * 3) * 17 + points.length;

  // One pass of the stick along points, up to share p of the way. The hand drifts off its way and presses harder and
  // lighter as it goes. levels: [how wide, how hard], the outer edge first, and, for a lane of the side, how far
  // off the middle it runs, from -1 to 1.
  function pass(b, color, points, { width, p, seed, wander, levels }) {
    if (p <= 0 || points.length < 2) return;
    const total = lengthOf(points);
    const reach = total * Math.min(1, p);
    const spots = [];
    const gap = Math.max(3, Math.min(7, width * 0.8));
    let gone = 0;
    let next = 0;
    for (let i = 1; i < points.length && next <= reach; i++) {
      const [[ax, ay], [bx, by]] = [points[i - 1], points[i]];
      const length = Math.hypot(bx - ax, by - ay);
      if (!length) continue;
      while (next <= gone + length && next <= reach) {
        const u = (next - gone) / length;
        spots.push([ax + (bx - ax) * u, ay + (by - ay) * u, next]);
        next += gap;
      }
      gone += length;
    }
    if (spots.length < 2) return;
    const lines = spots.map(([x, y, s], i) => {
      const [ax, ay] = spots[Math.max(0, i - 1)];
      const [bx, by] = spots[Math.min(spots.length - 1, i + 1)];
      const d = Math.hypot(bx - ax, by - ay) || 1;
      const [nx, ny] = [-(by - ay) / d, (bx - ax) / d];
      const off = wander * ((drift(seed + 1, s / 120) - 0.5) * 2 + (drift(seed + 2, s / 34) - 0.5) * 0.7);
      return [x + nx * off, y + ny * off, nx, ny, (width / 2) * (0.76 + 0.48 * drift(seed + 4, s / 70))];
    });
    b.fillStyle = b.colors?.[color] ?? color;
    const before = b.globalAlpha;
    for (const [wide, hard, lane = 0] of levels) {
      b.globalAlpha = before * hard;
      b.beginPath();
      lines.forEach(([x, y, nx, ny, half], i) => (i ? b.lineTo(x + nx * half * (lane + wide), y + ny * half * (lane + wide)) : b.moveTo(x + nx * half * (lane + wide), y + ny * half * (lane + wide))));
      for (let i = lines.length - 1; i >= 0; i--) {
        const [x, y, nx, ny, half] = lines[i];
        b.lineTo(x + nx * half * (lane - wide), y + ny * half * (lane - wide));
      }
      b.closePath();
      b.fill();
    }
    b.globalAlpha = before;
  }
  const FIRM = (press) => [[1.5, 0.2 * press], [1.05, 0.5 * press], [0.62, 0.66 * press]];
  // The side of the stick is never flat: it leaves lanes, some full, some nearly bare.
  const FLAT = (press, seed) => {
    const lanes = 5;
    const list = [[1.06, 0.3 * press]];
    for (let i = 0; i < lanes; i++) list.push([1 / lanes, press * (0.18 + 0.72 * hash(seed, i + 60)), ((i + 0.5) / lanes) * 2 - 1]);
    return list;
  };

  // A line of chalk. width: 9 for an outline, 5 to 6 for a detail; from 18 on it is the side of the stick, for steam,
  // a shadow, a ray. press: how hard, 1 by default; 0.4 stands back. closed: a shape's outline, whose end runs a
  // little past its start. dash: [on, off]. p: how much of it is drawn, or pen: a hand() that draws it in its turn.
  // steady: a ruler's line.
  function stroke(b, color, points, { width = 9, press = 1, closed = false, dash = null, p = 1, pen = null, seed = seedOf(points), steady = false, wander = null } = {}) {
    let way = points;
    if (closed) {
      way = [...points, points[0]];
      const [last] = along([points[0], points[1]], 1e6, Math.min(16, lengthOf(points.slice(0, 2))));
      if (last) way.push(last);
    }
    const share = pen ? pen.take(lengthOf(way)) : p;
    const how = { width, seed, wander: wander ?? (steady ? 0 : Math.min(3.4, 1.6 + width * 0.12)), levels: width >= SIDE ? FLAT(press, seed) : FIRM(press) };
    if (!dash) return pass(b, color, way, { ...how, p: share });
    const spots = along(way, 4);
    const [on, off] = dash.map((v) => Math.max(1, Math.round(v / 4)));
    const shown = spots.length * share;
    for (let i = 0; i < shown; i += on + off) pass(b, color, spots.slice(i, Math.min(i + on + 1, shown)), { ...how, p: 1, seed: seed + i });
  }

  // Fills a shape with the side of the stick, stroke beside stroke: never an even color. angle: how the strokes lean;
  // width and gap: of the strokes, 38 and 40 by default; press: 0.55 by default, 0.3 for what stands back, 0.8 for the
  // main thing. A width under 18 draws thin lines instead: a cut face, a shadow.
  function side(b, color, shape, { angle = 52, width = 38, gap = width >= SIDE ? width * 1.05 : width * 2.6, press = width >= SIDE ? 0.55 : 0.8, p = 1, pen = null, seed = seedOf(shape) } = {}) {
    const lines = across(shape, gap, angle);
    const total = lines.reduce((sum, line) => sum + lengthOf(line), 0);
    // The side goes fast: a filling takes a third of the time its strokes would.
    let left = total * (pen ? pen.take(total / 3) : p);
    if (left <= 0) return;
    b.save();
    path(b, shape);
    b.clip();
    lines.forEach((line, i) => {
      const length = lengthOf(line);
      if (left > 0 && length > 4) {
        const hard = press * (0.74 + 0.5 * hash(seed, i));
        pass(b, color, i % 2 ? [line[1], line[0]] : line, { width, p: left / length, seed: seed + i * 7, wander: width * 0.12, levels: width >= SIDE ? FLAT(hard, seed + i) : FIRM(hard) });
      }
      left -= length;
    });
    b.restore();
  }

  // Takes the chalk off inside a shape, so what is drawn next stands in front of what was there.
  // gap: how far past the shape's edge it reaches.
  function clear(b, shape, { p = 1, gap = 0 } = {}) {
    if (p <= 0) return;
    b.save();
    b.globalCompositeOperation = "destination-out";
    b.globalAlpha = 1;
    b.fillStyle = "#000";
    path(b, shape);
    b.fill();
    if (gap > 0) {
      b.lineWidth = 2 * gap;
      b.lineJoin = "round";
      b.stroke();
    }
    b.restore();
  }

  // A thing in front of what is behind it: the board cleared inside its shape, its outline, and, with fill, the side of
  // the stick inside. fill: a color, or null; press, angle: of the filling; line: the outline's color; width: its width;
  // gap: bare board around it, 8 to 14, which parts it from a thing of the same tone behind it.
  function form(b, shape, { line = "chalk", width = 9, fill = null, press = 0.55, angle = 52, gap = 0, pen = null, p = 1, hard = 1 } = {}) {
    const share = pen ? pen.take(lengthOf(shape)) : p;
    if (share <= 0) {
      if (fill && pen) side(b, fill, shape, { angle, press, pen });
      return;
    }
    clear(b, shape, { gap });
    if (fill) side(b, fill, shape, { angle, press, ...(pen ? { pen } : { p: share }) });
    stroke(b, line, shape, { width, closed: true, p: share, press: hard });
  }

  // A line with a head at its end. head: its length.
  function arrow(b, color, points, { head = 38, pen = null, p = 1, ...how } = {}) {
    const share = pen ? pen.take(lengthOf(points)) : p;
    stroke(b, color, points, { ...how, p: share });
    const tip = points.at(-1);
    const [back] = along([...points].reverse(), 1e6, Math.min(24, lengthOf(points)));
    const a = Math.atan2(tip[1] - back[1], tip[0] - back[0]);
    const wing = (turn) => [tip[0] - head * Math.cos(a + turn), tip[1] - head * Math.sin(a + turn)];
    const tips = [wing(0.55), tip, wing(-0.55)];
    if (pen) stroke(b, color, tips, { ...how, pen });
    else if (share >= 1) stroke(b, color, tips, how);
  }

  // ---- What is rubbed out.

  // A small canvas that takes the same drawing: the tools work on it as on the board.
  function small(b, i) {
    const ctx = wiped(b.own.spare[i]);
    const m = b.getTransform();
    ctx.setTransform(m.a / SOFT, m.b / SOFT, m.c / SOFT, m.d / SOFT, m.e / SOFT, m.f / SOFT);
    ctx.colors = b.colors;
    ctx.own = b.own;
    ctx.small = true;
    return ctx;
  }
  // What draw(b) paints, rubbed with a finger: a soft haze under the chalk. For the trace a moved thing leaves, for
  // steam, light, a shadow. press: how much of it stays; blur: how soft, in pixels.
  function smear(b, draw, { press = 0.3, blur = 14 } = {}) {
    // Inside what is being rubbed out already it is only drawn fainter: all of it goes soft together.
    if (b.small) {
      b.save();
      b.globalAlpha *= press;
      draw(b);
      b.restore();
      return;
    }
    const ctx = small(b, 0);
    draw(ctx);
    const soft = b.own.soft.getContext("2d");
    soft.setTransform(1, 0, 0, 1, 0, 0);
    soft.filter = `blur(${blur / SOFT}px)`;
    soft.globalAlpha = press;
    soft.drawImage(ctx.canvas, 0, 0);
    soft.filter = "none";
    soft.globalAlpha = 1;
  }

  // The way of the cloth over a block: to and fro, going down.
  function clothWay([x, y, w, h]) {
    const rows = Math.max(1, Math.round(h / 190));
    const points = [];
    for (let i = 0; i <= rows; i++) {
      const at = y + (h * i) / rows;
      const ends = i % 2 ? [x + w, x] : [x, x + w];
      points.push([ends[0], at + 26], [x + w / 2, at - 22], [ends[1], at + 6]);
    }
    return curve(points, false, 8);
  }
  // What draw(b) paints, share p of it rubbed out by a cloth that goes to and fro over box, [x, y, w, h]. At p 0 it is
  // only drawn; at p 1 only its smear is left, which stays on the board under what is drawn next. The board keeps the
  // smear under `key`, so from p 1 on what draw paints must no longer change.
  function rub(b, draw, p, { key, box = [AREA.left, AREA.top, AREA.right - AREA.left, AREA.bottom - AREA.top], stay = 0.2 } = {}) {
    if (!key) throw new Error("rub() needs a key: the name the board keeps the smear under.");
    if (p <= 0) return draw(b);
    // A cover is cut from a clean board.
    if (kit.timing?.cover && p >= 1) return undefined;
    const { own } = b;
    const soft = own.soft.getContext("2d");
    const spread = (from) => {
      const to = wiped(own.spare[1]);
      to.filter = "blur(4px)";
      to.globalAlpha = 0.3;
      for (const [x, y] of [[-16, 3], [-8, 1], [0, 0], [8, -1], [16, 2]]) to.drawImage(from, x, y);
      to.filter = "none";
      to.globalAlpha = 1;
      return to;
    };
    if (p >= 1) {
      let kept = own.smears.get(key);
      if (!kept) {
        const ctx = small(b, 0);
        draw(ctx);
        kept = canvasOf(b.canvas.ownerDocument, W / SOFT, H / SOFT);
        kept.getContext("2d").drawImage(spread(ctx.canvas).canvas, 0, 0);
        own.smears.set(key, kept);
      }
      soft.setTransform(1, 0, 0, 1, 0, 0);
      soft.globalAlpha = stay;
      soft.drawImage(kept, 0, 0);
      soft.globalAlpha = 1;
      return undefined;
    }
    const layer = wiped(own.layer);
    layer.setTransform(b.getTransform());
    layer.colors = b.colors;
    layer.own = own;
    // Its smears go under the cloth with it, on a soft canvas of their own.
    const under = wiped(own.under);
    own.soft = under.canvas;
    draw(layer);
    own.soft = soft.canvas;
    const way = clothWay(box);
    const gone = along(way, 12).slice(0, Math.ceil((lengthOf(way) / 12) * p) + 1);
    const wipe = (ctx, width) => {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.lineWidth = width;
      ctx.beginPath();
      gone.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
    };
    // The smear shows where the cloth has been.
    const ctx = wiped(own.spare[0]);
    ctx.drawImage(own.layer, 0, 0, W / SOFT, H / SOFT);
    const trace = spread(ctx.canvas);
    const m = b.getTransform();
    const place = (ctx) => ctx.setTransform(m.a / SOFT, m.b / SOFT, m.c / SOFT, m.d / SOFT, m.e / SOFT, m.f / SOFT);
    place(trace);
    trace.globalCompositeOperation = "destination-in";
    trace.strokeStyle = "#000";
    wipe(trace, 250);
    soft.setTransform(1, 0, 0, 1, 0, 0);
    soft.globalAlpha = stay;
    soft.drawImage(trace.canvas, 0, 0);
    soft.globalAlpha = 1;
    place(under);
    under.globalCompositeOperation = "destination-out";
    under.strokeStyle = "#000";
    wipe(under, 250);
    soft.drawImage(under.canvas, 0, 0);
    layer.globalCompositeOperation = "destination-out";
    layer.strokeStyle = "#000";
    layer.globalAlpha = 0.5;
    wipe(layer, 262);
    layer.globalAlpha = 1;
    wipe(layer, 226);
    b.save();
    b.setTransform(1, 0, 0, 1, 0, 0);
    b.globalAlpha = 1;
    b.drawImage(own.layer, 0, 0);
    b.restore();
    return undefined;
  }

  return { W, H, AREA, board, hand, step, stroke, side, form, clear, arrow, smear, rub, curve, oval, block, tube, moved, along, lengthOf, drift, hash, clamp };
}
