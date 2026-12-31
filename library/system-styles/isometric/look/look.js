// Isometric: the grid, the pace, the colors, and the tools a scene draws with. The picture is a space seen from above
// at an angle with no perspective, drawn flat: x runs down to the right, y down to the left, z up, and one unit is
// as long on all three. The style keeps no things of its own: every scene builds what it shows with these tools, in
// the manner style.md describes. A scene finds them in kit.style.
export const grid = { columns: 6, rows: 12, gutter: 24 };
export const motion = { enter: 0.35, exit: 0.2, rise: 46, mark: 0.4 };
export const pane = { top: 112, side: 34, bottom: 34 };

// Every color has four tones: the top of a thing, its left side, its right side, and the lines on it.
const RAMPS = {
  white: ["#ffffff", "#dde4f1", "#b4c0d9", "#7d8bad"],
  grey: ["#ccd4e4", "#a2aec8", "#7a87a8", "#4f5b7e"],
  ink: ["#59649a", "#3d4674", "#2b3258", "#191e3b"],
  cream: ["#fff3d6", "#efd8a8", "#cbab77", "#8c6c40"],
  yellow: ["#ffe680", "#fcc738", "#d79712", "#915f04"],
  orange: ["#ffad73", "#ff7f32", "#d6581b", "#8f340d"],
  red: ["#ff968c", "#ee5650", "#ba3537", "#7a1d26"],
  pink: ["#ffbcd4", "#f27fa6", "#c4537f", "#7f2d50"],
  violet: ["#c5b1ff", "#9476f0", "#6b4ec6", "#432e88"],
  blue: ["#8fc0ff", "#5290f2", "#3568c8", "#214592"],
  water: ["#bcebff", "#74ccf7", "#439fd6", "#24699a"],
  teal: ["#8ee8da", "#48c5b5", "#29978e", "#166761"],
  green: ["#b3e58a", "#7cc956", "#53993b", "#336826"],
  brown: ["#dcae86", "#b58254", "#875a37", "#573820"],
  skin: ["#ffdcbd", "#f3b993", "#cd8b67", "#8c573b"],
};
// Colors with a job of their own.
const COLORS = { outline: "#1c2145", field: "#e9eef7", floor: "#d2dbeb", accent: "#ff7f32", shadow: "#c3cde1" };

// How wide the dark contour around a thing is, and the lines inside it, in pixels of the frame.
const CONTOUR = 6;
const INNER = 3;

const clamp = (v, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const mix = (a, b, p) => a + (b - a) * p;
const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;
// A circle that lies flat in the space is an oval on the page, this much wider and lower than its own radius.
const WIDE = COS * Math.SQRT2;
const LOW = SIN * Math.SQRT2;
const RAD = Math.PI / 180;

// The tone of a color: "blue" is its left side, "blue.0" its top, "blue.2" its right side, "blue.3" its lines; or a
// color with a job, such as "accent"; or any CSS color as it is.
function paint(color, k = 1) {
  if (COLORS[color]) return COLORS[color];
  const [name, own] = String(color).split(".");
  return RAMPS[name] ? RAMPS[name][own === undefined ? k : clamp(Number(own), 0, 3)] : color;
}
const tone = (name, k = 1) => paint(`${name}.${k}`);
// The tone of a side by the way it looks: up, to the left, or to the right.
const facing = ([nx, ny, nz]) => (nz > 0.6 ? 0 : ny >= nx ? 1 : 2);

// ---- Outlines: shapes on a plane as lists of points, for extrude(), lay(), and shadow().
// A block's outline with round corners, r deep.
function rounded(x, y, w, h, r = 0) {
  const most = Math.min(r, w / 2, h / 2);
  if (most <= 0) return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  const list = [];
  for (const [cx, cy, from] of [[x + w - most, y + most, -90], [x + w - most, y + h - most, 0], [x + most, y + h - most, 90], [x + most, y + most, 180]]) {
    for (let k = 0; k <= 8; k++) list.push([cx + most * Math.cos((from + k * 11.25) * RAD), cy + most * Math.sin((from + k * 11.25) * RAD)]);
  }
  return list;
}
// A circle, or an oval when ry is given.
const oval = (cx, cy, rx, ry = rx, n = 72) => Array.from({ length: n }, (_, i) => [cx + rx * Math.cos((i / n) * 2 * Math.PI), cy + ry * Math.sin((i / n) * 2 * Math.PI)]);
// A smooth line through points of a plane or of the space. closed: it comes back to its first point.
function curve(points, closed = true, steps = 8) {
  const n = points.length;
  const at = (i) => (closed ? points[((i % n) + n) % n] : points[clamp(i, 0, n - 1)]);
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
// The point a share of the way along a line, 0 to 1: where a thing that travels along it is now.
function along(points, share) {
  const parts = points.slice(1).map((point, i) => Math.hypot(...point.map((v, q) => v - points[i][q])));
  let left = clamp(share) * parts.reduce((sum, part) => sum + part, 0);
  for (let i = 0; i < parts.length; i++) {
    if (left <= parts[i] || i === parts.length - 1) return points[i].map((v, q) => mix(v, points[i + 1][q], parts[i] ? clamp(left / parts[i]) : 0));
    left -= parts[i];
  }
  return points[0];
}
// Points of a plane as points of the space. "top": u is x and v is y, on a floor or a top. "left": u is x and v is z,
// on a side that looks to the left. "right": u is y and v is z, on a side that looks to the right. at: where 0, 0 is.
const PLANES = { top: ([u, v], [x, y, z]) => [x + u, y + v, z], left: ([u, v], [x, y, z]) => [x + u, y, z + v], right: ([u, v], [x, y, z]) => [x, y + u, z + v] };
const lay = (plane, at, outline) => outline.map((point) => PLANES[plane](point, at));

// ---- Movement: shares from 0 to 1.
// A slide from a to b, in seconds, that starts and stops softly.
function ease(t, a, b) {
  const p = clamp((t - a) / (b - a || 1e-6));
  return p * p * (3 - 2 * p);
}
// The same, past its end a little and back: a thing that lands.
function land(t, a, b) {
  const p = clamp((t - a) / (b - a || 1e-6)) - 1;
  return 1 + 2.4 * p ** 3 + 1.4 * p ** 2;
}
// How far a cycle of so many seconds has got.
const cycle = (t, seconds, from = 0) => (((t / seconds + from) % 1) + 1) % 1;
// A steady number from 0 to 1 for any two whole numbers: the same on every frame.
function hash(a, b = 0) {
  let n = (Math.imul(a + 1013, 374761393) + Math.imul(b + 7919, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

// A path on the page through points of the page.
function path(points, closed = true) {
  const made = new Path2D();
  points.forEach(([x, y], i) => (i ? made.lineTo(x, y) : made.moveTo(x, y)));
  if (closed) made.closePath();
  return made;
}
// The outer edge of a set of points of the page.
function hull(points) {
  const list = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (items) => {
    const edge = [];
    for (const point of items) {
      while (edge.length > 1 && turn(edge.at(-2), edge.at(-1), point) <= 0) edge.pop();
      edge.push(point);
    }
    return edge.slice(0, -1);
  };
  return [...half(list), ...half(list.reverse())];
}

export function builders(kit) {
  const { FRAME } = kit.frame;

  // The page in a custom element's node: one canvas over the whole frame, whatever the element's place, wiped for a new
  // frame. unit: how many pixels of the frame one unit is; look: the point of the space that stands at `at`, a point
  // of the frame, the middle of the picture's area by default. Returns the view everything is drawn in.
  function page(node, box, { unit = 80, look = [0, 0, 0], at = [FRAME.width / 2, kit.frame.ACTION_CENTER], field = "field" } = {}) {
    let canvas = node.firstChild;
    if (!canvas) {
      canvas = node.ownerDocument.createElement("canvas");
      canvas.width = FRAME.width;
      canvas.height = FRAME.height;
      Object.assign(canvas.style, { position: "absolute", left: `${-box.left}px`, top: `${-box.top}px`, width: `${FRAME.width}px`, height: `${FRAME.height}px`, maxWidth: "none" });
      node.appendChild(canvas);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, FRAME.width, FRAME.height);
    if (field) {
      ctx.fillStyle = paint(field);
      ctx.fillRect(0, 0, FRAME.width, FRAME.height);
    }
    const spot = ([x, y, z = 0]) => [at[0] + (x - look[0] - (y - look[1])) * COS * unit, at[1] + (x - look[0] + (y - look[1])) * SIN * unit - (z - look[2]) * unit];
    return { ctx, unit, look, at, spot };
  }

  // The floor: thin lines along x and y over the whole frame, a square every `step` units, at the height z. On the
  // frame a cover is cut from the field stays plain.
  function floor(view, { step = 1, z = 0, color = "floor", width = 2 } = {}) {
    if (kit.timing?.cover) return;
    const { ctx, unit, look } = view;
    const reach = Math.ceil((FRAME.height + FRAME.width) / unit / step) * step;
    const [cx, cy] = [Math.round(look[0] / step) * step, Math.round(look[1] / step) * step];
    ctx.strokeStyle = paint(color);
    ctx.lineWidth = width;
    ctx.beginPath();
    for (let k = -reach; k <= reach; k += step) {
      for (const ends of [[[cx + k, cy - reach, z], [cx + k, cy + reach, z]], [[cx - reach, cy + k, z], [cx + reach, cy + k, z]]]) {
        const [a, b] = ends.map(view.spot);
        ctx.moveTo(...a);
        ctx.lineTo(...b);
      }
    }
    ctx.stroke();
  }

  // The flat shadow of things that stand at the height z: outline is one, or a list of them, of points x, y; the
  // shadow runs to the right as far as reach units. One tone, no blur, no line.
  function shadow(view, outline, reach = 0.6, z = 0, color = "shadow") {
    const all = Array.isArray(outline[0][0]) ? outline : [outline];
    const joined = new Path2D();
    for (const one of all) {
      const near = one.map(([x, y]) => view.spot([x, y, z]));
      const far = one.map(([x, y]) => view.spot([x + reach, y - reach * 0.6, z]));
      joined.addPath(path(hull([...near, ...far])));
    }
    view.ctx.fillStyle = paint(color);
    view.ctx.fill(joined);
  }

  // One thing: what the tools below draw on it gets one dark contour around it when it is put on the page. at: where
  // its own 0, 0, 0 stands; turn: degrees about its upright axis there. contour: a color for things without a hard
  // edge, or false for none; width: thinner for a small thing. sort: true puts its parts back to front by their
  // middles, for a thing of small parts that turns; without it parts lie in the order they are drawn.
  function thing(view, { at = [0, 0, 0], turn = 0, contour = "outline", width = CONTOUR, line = INNER, sort = false, depth = 0 } = {}) {
    const [cos, sin] = [Math.cos(turn * RAD), Math.sin(turn * RAD)];
    const way = ([x, y, z]) => [x * cos - y * sin, x * sin + y * cos, z];
    const world = (point) => {
      const [x, y, z] = way([point[0], point[1], point[2] ?? 0]);
      return [x + at[0], y + at[1], z + (at[2] ?? 0)];
    };
    return { view, at, parts: [], contour, width, line, sort, way, world, spot: (point) => view.spot(world(point)), depth: at[0] + at[1] + (at[2] ?? 0) + depth };
  }
  // One part of a thing: marks on the page, and how near it is.
  const part = (g, middle, marks) => {
    const [x, y, z] = g.world(middle);
    g.parts.push({ depth: x + y + z, marks });
  };

  // Puts things on the page, the far ones first: by where they stand, x + y + z, and by a thing's own `depth` added.
  function put(view, ...things) {
    const { ctx } = view;
    ctx.lineJoin = "round";
    for (const g of [...things].sort((a, b) => a.depth - b.depth)) {
      const parts = g.sort ? [...g.parts].sort((a, b) => a.depth - b.depth) : g.parts;
      const marks = parts.flatMap((item) => item.marks);
      if (g.contour) {
        ctx.strokeStyle = paint(g.contour);
        for (const mark of marks) {
          if (mark.bare) continue;
          ctx.lineCap = "round";
          ctx.lineWidth = (mark.stroke ? mark.width : 0) + 2 * g.width;
          ctx.stroke(mark.path);
        }
      }
      for (const mark of marks) {
        ctx.save();
        if (mark.clip) ctx.clip(mark.clip);
        if (mark.alpha !== undefined) ctx.globalAlpha = mark.alpha;
        if (mark.fill) {
          ctx.fillStyle = mark.fill;
          ctx.fill(mark.path);
        }
        ctx.globalAlpha = 1;
        const edge = mark.stroke ?? mark.line;
        if (edge) {
          ctx.strokeStyle = edge;
          ctx.lineWidth = mark.stroke ? mark.width : g.line;
          ctx.lineCap = mark.cap ?? "round";
          if (mark.dash) {
            ctx.setLineDash(mark.dash);
            ctx.lineDashOffset = mark.offset ?? 0;
          }
          ctx.stroke(mark.path);
        }
        ctx.restore();
      }
    }
  }

  // A flat shape anywhere in the space: a picture on a side, a window, a leaf. points: [[x, y, z], ...]; see lay().
  // line: the color of its edge, or false. alpha: how solid it is, for glass.
  function flat(g, color, points, { line = false, alpha, bare = false } = {}) {
    const middle = [0, 1, 2].map((q) => points.reduce((sum, point) => sum + (point[q] ?? 0), 0) / points.length);
    part(g, middle, [{ path: path(points.map(g.spot)), fill: paint(color), line: line && paint(line === true ? "outline" : line), alpha, bare }]);
  }

  // Any outline pushed out into a solid. plane: "top", the outline lies flat and the solid rises; "left" or "right", it
  // stands and looks that way, and the solid runs from at towards it. depth: how thick it is. Its sides take the
  // tone of the way they look, and a round side has no lines across it.
  function extrude(g, color, plane, at, outline, depth, { line = true, alpha, cap = color } = {}) {
    const area = outline.reduce((sum, [x, y], i) => sum + x * outline[(i + 1) % outline.length][1] - outline[(i + 1) % outline.length][0] * y, 0);
    const ring = area < 0 ? [...outline].reverse() : outline;
    const out = { top: [0, 0, 1], left: [0, 1, 0], right: [1, 0, 0] }[plane];
    const base = lay(plane, at, ring);
    const front = base.map((point) => point.map((v, q) => v + out[q] * depth));
    const n = ring.length;
    const looks = (normal) => {
      const [x, y, z] = g.way(normal);
      return x + y + z;
    };
    // The sides that can be seen, each a run of edges of one tone without a corner between them.
    const sides = ring.map(([u, v], i) => {
      const [u1, v1] = ring[(i + 1) % n];
      const size = Math.hypot(u1 - u, v1 - v) || 1;
      const normal = PLANES[plane]([(v1 - v) / size, (u - u1) / size], [0, 0, 0]);
      return { seen: looks(normal) > 1e-6, tone: facing(g.way(normal)), flat: [(v1 - v) / size, (u - u1) / size] };
    });
    const same = (a, b) => a.seen && b.seen && a.tone === b.tone && a.flat[0] * b.flat[0] + a.flat[1] * b.flat[1] > 0.8;
    let start = sides.findIndex((side, i) => !same(sides[(i + n - 1) % n], side));
    if (start < 0) start = 0;
    const runs = [];
    for (let k = 0; k < n; k++) {
      const i = (start + k) % n;
      if (!sides[i].seen) continue;
      if (k && same(sides[(i + n - 1) % n], sides[i])) runs.at(-1).edges.push(i);
      else runs.push({ tone: sides[i].tone, edges: [i] });
    }
    const edge = line === true ? paint(color, 3) : line && paint(line);
    const far = (points) => points.reduce((sum, point) => sum + g.world(point).reduce((a, b) => a + b, 0), 0) / points.length;
    const marks = runs.map(({ tone: k, edges }) => {
      const walk = [...edges, (edges.at(-1) + 1) % n];
      const points = [...walk.map((i) => base[i]), ...walk.reverse().map((i) => front[i])];
      return { far: far(points), path: path(points.map(g.spot)), fill: paint(color, k), line: edge, alpha };
    }).sort((a, b) => a.far - b.far);
    const shown = looks(out) >= 0 ? front : base;
    const normal = g.way(looks(out) >= 0 ? out : out.map((v) => -v));
    marks.push({ path: path(shown.map(g.spot)), fill: paint(cap, facing(normal)), line: edge, alpha });
    const middle = [0, 1, 2].map((q) => (base.reduce((sum, point) => sum + point[q], 0) / n) + (out[q] * depth) / 2);
    part(g, middle, marks);
  }
  // A block: at is its far lower corner, size its length along x, along y, and its height. r rounds its upright edges.
  const block = (g, color, at, [w, d, h], { r = 0, ...options } = {}) => extrude(g, color, "top", at, rounded(0, 0, w, d, r), h, options);

  // A point of a round body's surface on the page: at the angle a on the page, 0 on the right, 90 in front, 180 on the
  // left, at the radius r and the height z over the middle of its foot.
  const around = (g, [x, y, z], r, h, a) => {
    const [px, py] = g.spot([x, y, z + h]);
    return [px + r * g.view.unit * WIDE * Math.cos(a * RAD), py + r * g.view.unit * LOW * Math.sin(a * RAD)];
  };
  const arc = (g, at, r, h, from, to) => {
    const steps = Math.max(8, Math.ceil(Math.abs(to - from) / 3));
    return Array.from({ length: steps + 1 }, (_, i) => around(g, at, r, h, mix(from, to, i / steps)));
  };

  // A round body that stands upright: profile is a list of [r, z], its radius at each height from the foot up. at: the
  // middle of its foot; for a rounded body smooth the list with curve(profile, false). In three tones: a light band at the left, the left side, and the right side from the angle
  // `turnsAt` on. cut: true takes away the quarter that looks at the viewer, along x and y, and shows the inside; wall:
  // how thick the shell is, or nothing for a solid body; inside(g): draws what stands in the shell, before its front;
  // section: the color of the cut itself.
  function lathe(g, color, at, profile, { cut = false, wall = 0, inside, section = color, lining = color, line = true, alpha, turnsAt = 62, band = true } = {}) {
    const edge = line === true ? paint(color, 3) : line && paint(line);
    const strip = (from, to, set = profile) => path([...set.map(([r, z]) => around(g, at, r, z, from)), ...arc(g, at, set.at(-1)[0], set.at(-1)[1], from, to), ...[...set].reverse().map(([r, z]) => around(g, at, r, z, to)), ...arc(g, at, set[0][0], set[0][1], to, from)]);
    const [low, high] = [profile[0], profile.at(-1)];
    const middle = [at[0], at[1], at[2] + (low[1] + high[1]) / 2];
    const lid = (r, z) => path(arc(g, at, r, z, 0, 360));
    if (!cut) {
      // The body's edge on the page is that of all its rings together.
      const body = new Path2D();
      profile.forEach(([r, z], i) => {
        const [r1, z1] = profile[Math.min(i + 1, profile.length - 1)];
        body.addPath(lid(r, z));
        if (i < profile.length - 1) body.addPath(path(hull([...arc(g, at, r, z, 0, 360), ...arc(g, at, r1, z1, 0, 360)])));
      });
      const marks = [{ path: body, fill: paint(color, 1), line: edge, alpha }, { path: body, fill: paint(color, 1), alpha }];
      const [right] = g.spot([at[0], at[1], at[2]]);
      const wide = Math.max(...profile.map(([r]) => r)) * g.view.unit * WIDE + 40;
      const beside = (a, side) => {
        const line = profile.map(([r, z]) => around(g, at, r, z, a));
        return path([...line, [side, line.at(-1)[1] - 400], [side, line[0][1] + 400], [line[0][0], line[0][1] + 400]]);
      };
      marks.push({ path: beside(turnsAt, right + wide), clip: body, fill: paint(color, 2), alpha, bare: true });
      if (band) marks.push({ path: strip(140, 158), clip: body, fill: paint(color, 0), alpha, bare: true });
      if (high[0] > 0) marks.push({ path: lid(...high), fill: paint(color, 0), line: edge, alpha });
      part(g, middle, marks);
      return;
    }
    const seam = paint(section, 3);
    if (!wall) {
      // A solid with its front quarter gone: two flat cuts that meet at its axis, the sides that are left, the top.
      const foot = g.spot([at[0], at[1], at[2] + low[1]]);
      const top = g.spot([at[0], at[1], at[2] + high[1]]);
      const face = (a) => path([foot, ...profile.map(([r, z]) => around(g, at, r, z, a)), top]);
      part(g, middle, [
        { path: face(45), fill: paint(section, 1), line: seam, alpha },
        { path: face(135), fill: paint(section, 2), line: seam, alpha },
        { path: strip(0, 45), fill: paint(color, 2), line: edge, alpha },
        { path: strip(135, 180), fill: paint(color, 1), line: edge, alpha },
        { path: path([top, ...arc(g, at, high[0], high[1], 135, 405)]), fill: paint(color, 0), line: edge, alpha },
      ]);
      return;
    }
    const inner = profile.map(([r, z]) => [Math.max(0, r - wall), z]);
    // The far half of the inside: its right part looks to the left, its left part to the right.
    part(g, [middle[0], middle[1], middle[2] - 50], [
      { path: strip(270, 360, inner), fill: paint(lining, 1), line: paint(lining, 1) },
      { path: strip(180, 270, inner), fill: paint(lining, 2), line: paint(lining, 2) },
      { path: lid(...inner[0]), fill: paint(lining, 0), line: edge },
    ]);
    inside?.(g);
    const cutFace = (a) => path([...profile.map(([r, z]) => around(g, at, r, z, a)), ...[...inner].reverse().map(([r, z]) => around(g, at, r, z, a))]);
    part(g, middle, [
      { path: strip(0, 45), fill: paint(color, 2), line: edge },
      { path: strip(135, 180), fill: paint(color, 1), line: edge },
      { path: strip(154, 167), fill: paint(color, 0), bare: true },
      { path: cutFace(45), fill: paint(section, 1), line: seam },
      { path: cutFace(135), fill: paint(section, 2), line: seam },
      { path: path([...arc(g, at, high[0], high[1], 135, 405), ...arc(g, at, inner.at(-1)[0], high[1], 405, 135)]), fill: paint(color, 0), line: edge },
    ]);
  }
  // A cylinder, or a cone when top, its radius there, is given.
  const cylinder = (g, color, at, r, h, { top = r, ...options } = {}) => lathe(g, color, at, [[r, 0], [top, h]], options);

  // A ball: at is its middle. A light spot high on the left, a shade low on the right, hard edges.
  function ball(g, color, at, r, { alpha, line = false } = {}) {
    const [x, y] = g.spot(at);
    const size = r * g.view.unit * WIDE;
    const disc = (dx, dy, k) => {
      const made = new Path2D();
      made.arc(x + dx * size, y + dy * size, size * k, 0, 2 * Math.PI);
      return made;
    };
    const whole = disc(0, 0, 1);
    part(g, at, [
      { path: whole, fill: paint(color, 2), line: line && paint(line === true ? "outline" : line), alpha },
      { path: disc(-0.2, -0.2, 0.96), clip: whole, fill: paint(color, 1), alpha, bare: true },
      { path: disc(-0.32, -0.38, 0.52), clip: whole, fill: paint(color, 0), alpha, bare: true },
    ]);
  }

  // A round bar with round ends through points of the space: a pipe, a wire, a limb. r: half its thickness, in units.
  function tube(g, color, points, r = 0.1, { closed = false } = {}) {
    const spots = points.map(g.spot);
    const width = 2 * r * g.view.unit * 1.12;
    const shift = width * 0.13;
    const marks = [{ path: path(spots, closed), stroke: paint(color, width > 9 ? 2 : 1), width }];
    if (width > 9) marks.push({ path: path(spots.map(([x, y]) => [x - shift, y - shift]), closed), stroke: paint(color, 1), width: width - 2 * shift * 1.2, bare: true });
    if (width > 44) marks.push({ path: path(spots.map(([x, y]) => [x - width * 0.22, y - width * 0.22]), closed), stroke: paint(color, 0), width: width * 0.16, bare: true });
    part(g, points[Math.floor(points.length / 2)], marks);
  }

  // A thin line on a side or in the air: a seam, a road's marks, the way a thing goes, a flow. width in pixels of the
  // frame. dash: [on, off] in pixels, and offset moves them along. contour: true gives it the thing's dark edge.
  function line(g, color, points, width = 4, { dash, offset = 0, closed = false, contour = false, cap } = {}) {
    part(g, points[Math.floor(points.length / 2)], [{ path: path(points.map(g.spot), closed), stroke: paint(color), width, dash, offset, cap: cap ?? (dash ? "butt" : "round"), bare: !contour }]);
  }

  return { RAMPS, COLORS, tone, page, floor, shadow, thing, put, flat, extrude, block, lathe, cylinder, ball, tube, line, lay, rounded, oval, curve, along, ease, land, cycle, hash, clamp, mix };
}
