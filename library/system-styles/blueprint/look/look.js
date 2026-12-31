// Blueprint: the grid, the pace, and the tools a scene draws with. The picture is a drawing in thin ruled lines on a
// blue sheet. The sheet itself, its pale grid, and every kind of text are in look.css. The style keeps no things of its
// own: every scene draws what it shows with these tools, in the manner style.md describes. A scene finds them in
// kit.style.
export const grid = { columns: 6, rows: 12, gutter: 20 };
// Words are set down where they stand, rising a little, in under half a second.
export const motion = { enter: 0.4, exit: 0.25, rise: 14, mark: 0.45, carry: 0.55 };
export const pane = { top: 84, side: 20, bottom: 20 };
// The warm color marks one thing: at most an eighth of the frame at once.
export const marker = { most: 0.12 };

// The colors of a drawing, the same as in look.css. "sheet" is for a patch of clean sheet.
const COLORS = { ink: "#f4f8ff", accent: "#ff9147", muted: "#a9c7ee", faint: "#4a78b6", sheet: "#1a4c90", deep: "#123a73" };

// Lines by their job: how wide, in pixels of the frame, and how broken. A line keeps its weight at any scale.
const WEIGHTS = {
  main: { width: 7 },
  part: { width: 4.5 },
  fine: { width: 2.6 },
  hair: { width: 1.7 },
  center: { width: 2.4, dash: [34, 9, 7, 9] },
  hidden: { width: 3, dash: [15, 10] },
  phantom: { width: 2.8, dash: [36, 8, 7, 8, 7, 8] },
};
// An arrowhead of a dimension: its length and half its width.
const HEAD = [26, 8];

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const lerp = (a, b, p) => a + (b - a) * p;
const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);
const RAD = Math.PI / 180;

// A steady number from 0 to 1 for any two whole numbers: the same on every frame.
function hash(a, b = 0) {
  let n = (Math.imul(a + 1013, 374761393) + Math.imul(b + 7919, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
// How much of a thing is drawn at t, from 0 to 1, when the pen starts at `at` and takes `over` seconds. Give it as p.
const pen = (t, at = 0, over = 0.6) => ease(clamp((t - at) / over));
// To and fro without a stop: from a to b and back in `period` seconds.
const swing = (t, a, b, period = 2) => lerp(a, b, 0.5 - 0.5 * Math.cos((t / period) * Math.PI * 2));

// ---- Shapes. Each is a list of points, [[x, y], …], y down, to give to line(), solid(), section(), or hatch().

// A block, with its corners rounded by r: one number, or four, from the top left clockwise.
function block(x, y, w, h, r = 0) {
  const [a, b, c, d] = (Array.isArray(r) ? r : [r, r, r, r]).map((v) => Math.min(v, w / 2, h / 2));
  const corner = (cx, cy, radius, from) => (radius > 0 ? arc(cx, cy, radius, from, from + 90) : [[cx, cy]]);
  return [...corner(x + a, y + a, a, 270), ...corner(x + w - b, y + b, b, 0), ...corner(x + w - c, y + h - c, c, 90), ...corner(x + d, y + h - d, d, 180)];
}
// A part of a circle, in degrees clockwise from twelve o'clock.
function arc(cx, cy, r, from = 0, to = 360, ry = r) {
  // Steps short enough to look round at any size.
  const turn = Math.abs(to - from);
  const n = Math.max(3, Math.ceil(turn / 5), Math.ceil((turn * RAD * Math.max(r, ry)) / 9));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = lerp(from, to, i / n) * RAD;
    return [cx + r * Math.sin(a), cy - ry * Math.cos(a)];
  });
}
// A circle, or an oval when ry is given.
const oval = (cx, cy, rx, ry = rx) => arc(cx, cy, rx, 0, 360, ry).slice(0, -1);
// A smooth line through points. closed: it comes back to its first point.
function curve(points, closed = false, steps = 10) {
  const n = points.length;
  const at = (i) => (closed ? points[((i % n) + n) % n] : points[Math.min(n - 1, Math.max(0, i))]);
  const list = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const size = Math.max(b.length, c.length);
    for (let k = 0; k < steps; k++) {
      const u = k / steps;
      list.push(Array.from({ length: size }, (_, q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * u + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * u * u + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * u ** 3)));
    }
  }
  if (!closed) list.push(points[n - 1]);
  return list;
}
// The outline of a bar with round ends that follows points, r to each side: a pipe, a wire, a limb, a handle. A point
// may carry its own r, [x, y, r], and the bar narrows or widens to the next one.
function limb(points, r = 10) {
  const left = [];
  const right = [];
  const n = points.length;
  const way = (i, j) => Math.atan2(points[j][1] - points[i][1], points[j][0] - points[i][0]);
  points.forEach(([x, y, own = r], i) => {
    const before = i > 0 ? way(i - 1, i) : way(0, 1);
    const after = i < n - 1 ? way(i, i + 1) : before;
    const mid = Math.atan2(Math.sin(before) + Math.sin(after), Math.cos(before) + Math.cos(after));
    left.push([x + own * Math.sin(mid), y - own * Math.cos(mid)]);
    right.push([x - own * Math.sin(mid), y + own * Math.cos(mid)]);
  });
  const cap = (i, from) => {
    const [x, y, own = r] = points[i];
    const steps = Math.max(10, Math.ceil(own / 2.5));
    return Array.from({ length: steps + 1 }, (_, k) => [x + own * Math.cos(from + (k / steps) * Math.PI), y + own * Math.sin(from + (k / steps) * Math.PI)]);
  };
  return [...left, ...cap(n - 1, way(n - 2, n - 1) - Math.PI / 2), ...right.reverse(), ...cap(0, way(0, 1) + Math.PI / 2)];
}
// Where two links joined in the middle, l1 and l2 long, have their joint when they reach from a to b: a knee, an elbow,
// a crank and its rod. side: 1 or -1, the way it bends.
function joint(a, b, l1, l2, side = 1) {
  const d = clamp(Math.hypot(b[0] - a[0], b[1] - a[1]), Math.abs(l1 - l2) + 0.01, l1 + l2 - 0.01);
  const along = Math.atan2(b[1] - a[1], b[0] - a[0]);
  const open = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1));
  return [a[0] + l1 * Math.cos(along + side * open), a[1] + l1 * Math.sin(along + side * open)];
}

const lengthOf = (points) => points.reduce((sum, [x, y], i) => (i ? sum + Math.hypot(x - points[i - 1][0], y - points[i - 1][1]) : 0), 0);
// The point of a line this far along it, and the way the line goes there: [x, y, angle in degrees].
function spot(points, far) {
  let left = Math.max(0, far);
  for (let i = 1; i < points.length; i++) {
    const [ax, ay] = points[i - 1];
    const [bx, by] = points[i];
    const step = Math.hypot(bx - ax, by - ay);
    if ((step >= left && step > 0) || i === points.length - 1) {
      const u = step ? Math.min(1, left / step) : 0;
      return [lerp(ax, bx, u), lerp(ay, by, u), Math.atan2(by - ay, bx - ax) / RAD];
    }
    left -= step;
  }
  return [...points[0].slice(0, 2), 0];
}
// The part of a line between two shares of its length, each from 0 to 1.
function cut(points, from = 0, to = 1) {
  const whole = lengthOf(points);
  const [a, b] = [from * whole, to * whole];
  if (!(b > a)) return [];
  const list = [spot(points, a).slice(0, 2)];
  let gone = 0;
  for (let i = 1; i < points.length; i++) {
    gone += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]);
    if (gone > a + 1e-6 && gone < b - 1e-6) list.push(points[i]);
  }
  list.push(spot(points, b).slice(0, 2));
  return list;
}
// Places a steady step apart along a line, the first one `from` along it: [x, y, angle] each.
function along(points, gap, from = 0) {
  const list = [];
  const whole = lengthOf(points);
  for (let far = from; far <= whole; far += gap) if (far >= 0) list.push(spot(points, far));
  return list;
}

// One shape or a list of shapes, always as a list.
const many = (shapes) => (shapes.length && Array.isArray(shapes[0][0]) ? shapes : [shapes]).filter((shape) => shape.length > 1);
const paint = (color) => COLORS[color] ?? color;

export function builders(kit) {
  const { width: W, height: H } = kit.frame.FRAME;
  // What each drawing keeps from frame to frame: its canvas, its figures, and the place it draws in now.
  const DRAWINGS = new WeakMap();
  const of = (ctx) => {
    const state = DRAWINGS.get(ctx);
    if (!state) throw new Error("Draw on what sheet() returned.");
    return state;
  };

  // The drawing of a custom element: a clear canvas over the whole frame, whatever the element's place, wiped for a new
  // frame. Every point is in pixels of the frame. What isn't drawn on stays the sheet, with its grid.
  function sheet(node, box) {
    let canvas = node.firstChild;
    if (!canvas) {
      const doc = node.ownerDocument;
      canvas = doc.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      Object.assign(canvas.style, { position: "absolute", left: `${-box.left}px`, top: `${-box.top}px`, width: `${W}px`, height: `${H}px`, maxWidth: "none" });
      node.appendChild(canvas);
      const spare = doc.createElement("canvas");
      spare.width = W;
      spare.height = H;
      const ctx = canvas.getContext("2d");
      DRAWINGS.set(ctx, { node, box, spare: spare.getContext("2d"), figures: [], used: 0, view: [1, 0, 0, 1, 0, 0] });
    }
    const ctx = canvas.getContext("2d");
    const state = of(ctx);
    for (const figure of state.figures) figure.style.display = "none";
    state.used = 0;
    state.view = [1, 0, 0, 1, 0, 0];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W, H);
    return ctx;
  }

  // Whatever draw() makes is moved by x, y, turned by `turn` degrees clockwise and sized by `scale` about the point
  // `about`, and mirrored there with flip. Lines keep their weight and hatching its spacing. Places nest.
  function place(ctx, { x = 0, y = 0, scale = 1, turn = 0, flip = false, about = [0, 0] }, draw) {
    const state = of(ctx);
    const before = state.view;
    const [c, s] = [Math.cos(turn * RAD) * scale, Math.sin(turn * RAD) * scale];
    const m = [flip ? -c : c, flip ? -s : s, -s, c];
    const own = [...m, about[0] + x - m[0] * about[0] - m[2] * about[1], about[1] + y - m[1] * about[0] - m[3] * about[1]];
    const [a, b, d, e, f, g] = before;
    state.view = [a * own[0] + d * own[1], b * own[0] + e * own[1], a * own[2] + d * own[3], b * own[2] + e * own[3], a * own[4] + d * own[5] + f, b * own[4] + e * own[5] + g];
    draw();
    state.view = before;
  }
  // Points of the place a drawing is in now, as points of the frame.
  const seen = (ctx, points) => {
    const [a, b, c, d, e, f] = of(ctx).view;
    return points.map(([x, y]) => [a * x + c * y + e, b * x + d * y + f]);
  };

  function trace(ctx, points, closed = false) {
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    if (closed) ctx.closePath();
  }
  function fill(ctx, shapes, rule = "nonzero") {
    ctx.beginPath();
    for (const shape of shapes) trace(ctx, shape, true);
    ctx.fill(rule);
  }
  // Strokes points of the frame: p of the way along them, in a weight's width and dashes.
  function stroke(ctx, points, { weight = "part", color = "ink", p = 1, closed = false, run = 0, alpha = 1, wide = 0 } = {}) {
    if (p <= 0 || points.length < 2 || alpha <= 0) return;
    const { width, dash } = WEIGHTS[weight] ?? { width: weight };
    const whole = p >= 1;
    const way = whole ? points : cut(closed ? [...points, points[0]] : points, 0, p);
    if (way.length < 2) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = paint(color);
    ctx.lineWidth = wide || width;
    ctx.lineJoin = "round";
    ctx.lineCap = dash ? "butt" : "round";
    if (dash) {
      ctx.setLineDash(dash);
      ctx.lineDashOffset = -run;
    }
    ctx.beginPath();
    trace(ctx, way, closed && whole);
    ctx.stroke();
    ctx.restore();
  }

  // A line through points. weight: a name in WEIGHTS, or a width; p: how much of it is drawn, from 0 to 1; closed: it
  // comes back to its start; run: how far its dashes have run along it, in pixels.
  const line = (ctx, points, options) => stroke(ctx, seen(ctx, points), options);

  // Wipes a shape back to the clean sheet, grid and all, `gap` pixels wider than it is.
  function wipe(ctx, shapes, { gap = 0, p = 1 } = {}) {
    const list = many(shapes).map((shape) => seen(ctx, shape));
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha *= clamp(p);
    fill(ctx, list);
    if (gap > 0) {
      ctx.lineWidth = gap * 2;
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (const shape of list) trace(ctx, shape, true);
      ctx.stroke();
    }
    ctx.restore();
  }
  // A flat tint over a shape: water, glass, a shadow side. share: how strong, from 0 to 1.
  function wash(ctx, shapes, { color = "muted", share = 0.18 } = {}) {
    ctx.save();
    ctx.globalAlpha *= share;
    ctx.fillStyle = paint(color);
    fill(ctx, many(shapes).map((shape) => seen(ctx, shape)));
    ctx.restore();
  }

  // A thing seen from outside: it hides what is behind it and has one outline. Give one shape, or several that make one
  // body: the outline goes around all of them together. wash: a tint inside, from 0 to 1; gap: clean sheet around it,
  // so it stands off the lines behind.
  function solid(ctx, shapes, { weight = "part", color = "ink", p = 1, wash: share = 0, tint = "muted", gap = 0, alpha = 1 } = {}) {
    if (p <= 0) return;
    const list = many(shapes);
    const { width } = WEIGHTS[weight] ?? { width: weight };
    wipe(ctx, list, { gap: gap ? width + gap : 0, p: clamp((p - 0.4) / 0.4) * alpha });
    if (share) wash(ctx, list, { color: tint, share: share * clamp((p - 0.6) / 0.4) * alpha });
    // Every shape's line, twice as wide, on a spare canvas, and then the inside of all of them cut out.
    const { spare } = of(ctx);
    spare.clearRect(0, 0, W, H);
    const flat = list.map((shape) => seen(ctx, shape));
    for (const shape of flat) stroke(spare, shape, { color, p, closed: true, wide: width * 2 });
    spare.save();
    spare.globalCompositeOperation = "destination-out";
    fill(spare, flat);
    spare.restore();
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.drawImage(spare.canvas, 0, 0);
    ctx.restore();
  }

  // Ruled lines inside a shape, `gap` pixels apart, leaning by `turn` degrees: 45 for a cut face, -45 for the part next
  // to it, wide and thin for a shade. A shape inside another is a hole. They are laid across from left to right as p
  // grows, and move and turn with the part.
  function hatch(ctx, shapes, { gap = 15, turn = 45, color = "ink", weight = "hair", p = 1, alpha = 0.9 } = {}) {
    if (p <= 0) return;
    const list = many(shapes).map((shape) => seen(ctx, shape));
    const points = list.flat();
    if (!points.length) return;
    const [a, b, , , e, f] = of(ctx).view;
    const lean = (Math.atan2(b, a) / RAD - turn) * RAD;
    const [ux, uy] = [Math.cos(lean), Math.sin(lean)];
    // The distance of every point across the lines and along them, from the part's own zero.
    const across = points.map(([x, y]) => -(x - e) * uy + (y - f) * ux);
    const down = points.map(([x, y]) => (x - e) * ux + (y - f) * uy);
    const [low, high] = [Math.min(...across), Math.max(...across)];
    const [near, far] = [Math.min(...down), Math.max(...down)];
    ctx.save();
    ctx.beginPath();
    for (const shape of list) trace(ctx, shape, true);
    ctx.clip("evenodd");
    ctx.globalAlpha *= alpha;
    ctx.strokeStyle = paint(color);
    ctx.lineWidth = (WEIGHTS[weight] ?? { width: weight }).width;
    ctx.beginPath();
    const first = Math.ceil(low / gap);
    const last = Math.floor(high / gap);
    const count = (last - first + 1) * clamp(p);
    for (let i = 0; i < count; i++) {
      const c = (uy > 0 ? last - i : first + i) * gap;
      const [x, y] = [e - uy * c, f + ux * c];
      ctx.moveTo(x + ux * near, y + uy * near);
      ctx.lineTo(x + ux * far, y + uy * far);
    }
    ctx.stroke();
    ctx.restore();
  }

  // A face that is cut through: hatched, inside a heavy outline. A shape inside another is a hole. The outline is drawn
  // first, then the hatching.
  function section(ctx, shapes, { weight = "part", color = "ink", p = 1, gap = 15, turn = 45 } = {}) {
    if (p <= 0) return;
    const list = many(shapes);
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.globalAlpha *= clamp((p - 0.4) / 0.3);
    fill(ctx, list.map((shape) => seen(ctx, shape)), "evenodd");
    ctx.restore();
    hatch(ctx, list, { gap, turn, color, p: (p - 0.45) / 0.55 });
    for (const shape of list) line(ctx, shape, { weight, color, p: p / 0.6, closed: true });
  }

  // Whatever draw() makes shows only inside the shapes: water in a tank, a picture on a screen, a sight through a hole.
  function inside(ctx, shapes, draw) {
    ctx.save();
    ctx.beginPath();
    for (const shape of many(shapes)) trace(ctx, seen(ctx, shape), true);
    ctx.clip();
    draw();
    ctx.restore();
  }

  // A liquid cut through: a pale tint and short level strokes. drift: how far the strokes have moved, in pixels.
  function liquid(ctx, shapes, { p = 1, color = "muted", drift = 0, gap = 30 } = {}) {
    if (p <= 0) return;
    const list = many(shapes);
    wash(ctx, list, { color, share: 0.2 * clamp(p) });
    const points = list.flatMap((shape) => seen(ctx, shape));
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    const { view } = of(ctx);
    ctx.save();
    ctx.beginPath();
    for (const shape of list) trace(ctx, seen(ctx, shape), true);
    ctx.clip();
    ctx.globalAlpha *= 0.75 * clamp(p);
    ctx.strokeStyle = paint(color);
    ctx.lineWidth = WEIGHTS.fine.width;
    ctx.beginPath();
    const [x0, y0] = [view[4], view[5]];
    for (let j = Math.floor((Math.min(...ys) - y0) / gap); y0 + j * gap <= Math.max(...ys); j++) {
      const step = gap * 2.4;
      const shift = (((hash(j) * step + (j % 2 ? drift : -drift)) % step) + step) % step;
      for (let x = x0 + Math.floor((Math.min(...xs) - x0) / step) * step - step + shift; x <= Math.max(...xs); x += step) {
        ctx.moveTo(x, y0 + j * gap);
        ctx.lineTo(x + gap * (0.7 + 0.5 * hash(j, 3)), y0 + j * gap);
      }
    }
    ctx.stroke();
    ctx.restore();
  }

  // A solid arrowhead with its tip at a point of the frame, pointing along an angle in degrees.
  function head(ctx, [x, y], angle, [long, half], color, alpha = 1) {
    const [ux, uy] = [Math.cos(angle * RAD), Math.sin(angle * RAD)];
    const [bx, by] = [x - ux * long, y - uy * long];
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = paint(color);
    fill(ctx, [[[x, y], [bx - uy * half, by + ux * half], [bx + uy * half, by - ux * half]]]);
    ctx.restore();
  }
  // An arrow along points, with a solid head at its end: a force, a turn, a way something goes. It grows with p. both: a
  // head at its start too.
  function arrow(ctx, points, { weight = "main", color = "accent", p = 1, both = false, alpha = 1 } = {}) {
    if (p <= 0) return;
    const { width } = WEIGHTS[weight] ?? { width: weight };
    const size = [Math.max(HEAD[0], width * 4.6), Math.max(HEAD[1], width * 1.9)];
    const way = cut(seen(ctx, points), 0, clamp(p));
    const whole = lengthOf(way);
    if (whole < size[0]) return;
    const back = 0.8 * (size[0] / whole);
    stroke(ctx, cut(way, both ? back : 0, 1 - back), { weight, color, alpha });
    // The head looks from where the line meets it to the tip, so it sits well on a bend.
    const facing = (tip, from) => Math.atan2(tip[1] - from[1], tip[0] - from[0]) / RAD;
    const tip = way[way.length - 1];
    head(ctx, tip, facing(tip, spot(way, whole - size[0])), size, color, alpha);
    if (both) head(ctx, way[0], facing(way[0], spot(way, size[0])), size, color, alpha);
  }
  // Open arrowheads that run along a line, `gap` pixels apart, the first one `from` along it: a flow, a current, heat.
  // They fade in and out at the ends of the line.
  function marks(ctx, points, { gap = 60, from = 0, size = 13, color = "accent", weight = "part", alpha = 1 } = {}) {
    const way = seen(ctx, points);
    const whole = lengthOf(way);
    for (let far = ((from % gap) + gap) % gap; far <= whole; far += gap) {
      const [x, y, angle] = spot(way, far);
      const [ux, uy] = [Math.cos(angle * RAD), Math.sin(angle * RAD)];
      const shown = clamp(Math.min(far, whole - far) / (gap * 0.6));
      stroke(ctx, [[x - (ux + uy) * size, y - (uy - ux) * size], [x, y], [x - (ux - uy) * size, y - (uy + ux) * size]], { weight, color, alpha: alpha * shown });
    }
  }

  // The center lines of a round thing or a joint, crossing at a point and reaching r to each side.
  function center(ctx, x, y, r, { ry = r, color = "ink", p = 1, alpha = 0.85 } = {}) {
    const small = Math.max(r, ry) < 60;
    for (const way of [[[x - r, y], [x + r, y]], [[x, y - ry], [x, y + ry]]]) line(ctx, way, { weight: small ? "hair" : "center", color, p, alpha });
  }
  // A surface that doesn't move, from one point to another: a line with short strokes on its right side, seen the way
  // it goes: for a floor, go from left to right. from: how far the strokes have moved along it.
  function ground(ctx, a, b, { p = 1, depth = 26, gap = 26, weight = "part", color = "ink", from = 0 } = {}) {
    if (p <= 0) return;
    const [s, e] = seen(ctx, [a, b]);
    stroke(ctx, [s, e], { weight, color, p });
    const whole = Math.hypot(e[0] - s[0], e[1] - s[1]);
    const [ux, uy] = [(e[0] - s[0]) / whole, (e[1] - s[1]) / whole];
    for (let far = ((from % gap) + gap) % gap; far < whole * clamp(p); far += gap) {
      const [x, y] = [s[0] + ux * far, s[1] + uy * far];
      stroke(ctx, [[x, y], [x - (ux + uy) * depth, y - (uy - ux) * depth]], { weight: "hair", color, alpha: 0.9 });
    }
  }

  // A size or a sign set beside a line of the drawing, as words of the page, so it is sharp and the checks see it.
  function figure(ctx, text, x, y, { angle = 0, align = "center", size = 44, color = "ink", alpha = 1 } = {}) {
    const state = of(ctx);
    if (alpha <= 0 || !text) return;
    let node = state.figures[state.used];
    if (!node) {
      node = state.node.ownerDocument.createElement("div");
      node.setAttribute("data-words", "");
      state.node.appendChild(node);
      state.figures.push(node);
    }
    state.used += 1;
    node.className = `figure on-${color}`;
    if (node.textContent !== text) node.textContent = text;
    const shift = { left: "0", center: "-50%", right: "-100%" }[align];
    Object.assign(node.style, { display: "", left: `${(x - state.box.left).toFixed(1)}px`, top: `${(y - state.box.top).toFixed(1)}px`, fontSize: `${size}px`, opacity: alpha.toFixed(3), transformOrigin: `${{ left: 0, center: 50, right: 100 }[align]}% 50%`, transform: `translate(${shift}, -46%) rotate(${angle.toFixed(2)}deg)` });
  }
  // The size of a thing between two of its points: extension lines out from them, a line with arrowheads `off` pixels
  // away, on the left of the way from a to b, and the size over it. along: "x" or "y" measures only across or only down,
  // for points that don't stand in line; without it, straight from one to the other. text is a number and its unit,
  // never words.
  function dim(ctx, a, b, { off = 60, along: axis = "", text = "", p = 1, color = "ink", size = 44 } = {}) {
    if (p <= 0) return;
    const [s, e] = seen(ctx, [a, b]);
    const [gx, gy] = [axis === "y" ? 0 : e[0] - s[0], axis === "x" ? 0 : e[1] - s[1]];
    const long = Math.hypot(gx, gy) || 0.001;
    const [ux, uy] = [gx / long, gy / long];
    const [nx, ny] = [uy, -ux];
    const side = Math.sign(off) || 1;
    // How far out each point stands: the line goes `off` past the farther one.
    const out = ([x, y]) => (x * nx + y * ny) * side;
    const line = Math.max(out(s), out(e)) + Math.abs(off);
    const at = (point, far) => [point[0] + nx * far * side, point[1] + ny * far * side];
    for (const point of [s, e]) stroke(ctx, [at(point, 12), at(point, line - out(point) + 14)], { weight: "hair", color, p: p / 0.4 });
    const grown = clamp((p - 0.3) / 0.5);
    if (!grown) return;
    const [from, to] = [at(s, line - out(s)), at(e, line - out(e))];
    const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
    const angle = Math.atan2(uy, ux) / RAD;
    // With no room between the points for two heads, they stand outside and point in.
    const room = long > HEAD[0] * 2 + 12;
    const reach = (room ? long / 2 - 6 : long / 2 + 64) * grown;
    stroke(ctx, [[mid[0] - ux * reach, mid[1] - uy * reach], [mid[0] + ux * reach, mid[1] + uy * reach]], { weight: "fine", color });
    if (grown >= 1) {
      head(ctx, from, room ? angle + 180 : angle, HEAD, color);
      head(ctx, to, room ? angle : angle + 180, HEAD, color);
    }
    let lean = angle;
    // Read from the bottom or from the right side of the sheet, never upside down.
    if (lean > 89.5) lean -= 180;
    if (lean < -90.5) lean += 180;
    const lift = size * 0.5 + 12;
    figure(ctx, text, mid[0] + nx * side * lift, mid[1] + ny * side * lift, { angle: lean, size, color, alpha: clamp((p - 0.6) / 0.3) });
  }
  // A size or a sign on a leader: a dot on the point it is about, a thin line to `to`, and the text on its shoulder.
  function leader(ctx, point, to, { text = "", p = 1, color = "ink", size = 44 } = {}) {
    if (p <= 0) return;
    const [s, e] = seen(ctx, [point, to]);
    const right = e[0] >= s[0] ? 1 : -1;
    const shoulder = [e[0] + right * 34, e[1]];
    ctx.save();
    ctx.fillStyle = paint(color);
    fill(ctx, [oval(s[0], s[1], 7 * clamp(p * 4))]);
    ctx.restore();
    stroke(ctx, [s, e, shoulder], { weight: "fine", color, p: p / 0.8 });
    figure(ctx, text, shoulder[0] + right * 12, shoulder[1], { align: right > 0 ? "left" : "right", size, color, alpha: clamp((p - 0.7) / 0.3) });
  }

  return {
    W, H, COLORS, WEIGHTS,
    sheet, place, inside, wipe, wash,
    line, solid, section, hatch, liquid, arrow, marks, center, ground, dim, leader,
    block, arc, oval, curve, limb, joint, spot, cut, along,
    pen, swing, hash, clamp, lerp,
  };
}
