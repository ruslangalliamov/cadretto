// Puts the words of the frame on the pixels of a picture that is drawn in large ones, such as pixel art. A look asks
// for it with one line in look.js: export const pixel = 6, how many pixels of the frame one pixel of its picture takes.
//
// The stage and the world put a text where the scene says, to a fraction of a pixel of the frame. On a picture of
// large pixels such a text stands between them, and reads as pasted on. So after a frame is posed:
//   - every plate and every run of letters is moved to the nearest large pixel;
//   - a bar of a chart is cut down to whole large pixels, so it grows a pixel at a time;
//   - what was fading in or out is either there or not: a large pixel is one flat color;
//   - the lines from labels to their parts, and a measure's lines, are drawn again in large pixels, in the colors
//     and the width look.css gives them. With --leader-edge on .leaders, each gets an edge of that color, one large
//     pixel wide, so it reads over any picture.
// The letters themselves are the style's: a font drawn in pixels, in sizes that make a pixel of a letter one or
// several large pixels, and line heights, paddings, and gaps that are multiples of them. A text the stage shrinks to
// fit its place, a window that leans, and icons are not on the pixels: nothing moved by a whole pixel puts them there.
import { FRAME } from "./frame.js";

const PLATES = ".overlay :is(.tag, .step, .counter, .readout, .placed)";
const FADING = `${PLATES}, .flat .chart-bars .bar, .flat .chart-bars .amount, .flat .number .caption`;
// The places the world gave its elements. A drawing keeps its own, and a cursor goes where it points.
const ELEMENTS = ".flat .el:not(.custom):not(.cursor)";

// size: the look's pixel. root: the element that holds the picture and the text layer. Make it once both are in the
// page. Returns loosen() and settle(): call loosen() before a frame is posed, so nothing the stage measures is moved,
// and settle() after. issues: what is wrong with the size, for the scene checks.
export function createPixels(root, size) {
  if (!(Number.isInteger(size) && size >= 2 && FRAME.width % size === 0 && FRAME.height % size === 0)) {
    return { issues: [`pixel in the style's look.js is ${JSON.stringify(size)}. Give how many pixels of the frame one pixel of the picture takes: a whole number from 2 that divides ${FRAME.width} and ${FRAME.height}, such as 4, 5, 6, or 8.`], loosen() {}, settle() {} };
  }
  const doc = root.ownerDocument;
  const view = doc.defaultView;
  const near = (value) => Math.round(value / size) * size;
  const moved = new Set();
  const blocks = new WeakMap();

  for (const { style } of root.querySelectorAll(ELEMENTS)) {
    for (const side of ["left", "top", "width", "height"]) if (style[side].endsWith("px")) style[side] = `${near(parseFloat(style[side]))}px`;
  }

  // The nearest ancestor of a run of letters that can be moved: anything that isn't laid out in a line of text.
  function blockOf(text) {
    const parent = text.parentNode;
    if (blocks.has(parent)) return blocks.get(parent);
    let node = parent;
    while (node !== root && view.getComputedStyle(node).display === "inline") node = node.parentNode;
    const block = node === root || node.closest("script, style, svg, canvas") ? null : node;
    blocks.set(parent, block);
    return block;
  }

  function loosen() {
    for (const { style } of moved) style.translate = "";
    moved.clear();
  }

  function settle() {
    const frame = root.getBoundingClientRect();
    if (!frame.width) return;
    const scale = frame.width / FRAME.width;

    for (const { style } of root.querySelectorAll(FADING)) if (style.opacity !== "") style.opacity = Number(style.opacity) >= 0.5 ? "1" : "0";
    for (const fill of root.querySelectorAll(".flat .chart-bars .fill")) {
      if (!fill.style.width.endsWith("%")) continue;
      const width = (fill.parentNode.clientWidth * parseFloat(fill.style.width)) / 100;
      fill.style.width = `${Math.floor(width / size + 1e-6) * size}px`;
    }

    // Where every plate and every run of letters stands: one look at them all, before any is moved.
    const found = new Map();
    const look = (node, box) => found.set(node, { node, x: (box.left - frame.left) / scale, y: (box.top - frame.top) / scale });
    for (const node of root.querySelectorAll(PLATES)) {
      const box = node.getBoundingClientRect();
      if (box.width > 0 && box.height > 0) look(node, box);
    }
    const texts = doc.createTreeWalker(root, 4);
    const range = doc.createRange();
    for (let text = texts.nextNode(); text; text = texts.nextNode()) {
      if (!text.data.trim()) continue;
      const block = blockOf(text);
      if (!block || found.has(block)) continue;
      range.selectNodeContents(text);
      const box = [...range.getClientRects()].find((item) => item.width > 0 && item.height > 0);
      if (box) look(block, box);
    }
    // The outer ones first: what moves a plate moves the letters on it.
    const shifts = new Map();
    for (const { node, x, y } of [...found.values()].sort((a, b) => (a.node.compareDocumentPosition(b.node) & 4 ? -1 : 1))) {
      let [left, top] = [x, y];
      for (let up = node.parentNode; up !== root; up = up.parentNode) {
        const [dx, dy] = shifts.get(up) ?? [0, 0];
        left += dx;
        top += dy;
      }
      const [dx, dy] = [near(left) - left, near(top) - top];
      if (Math.abs(dx) < 0.01 && Math.abs(dy) < 0.01) continue;
      shifts.set(node, [dx, dy]);
      node.style.translate = `${dx.toFixed(2)}px ${dy.toFixed(2)}px`;
      moved.add(node);
    }
    drawLines();
  }

  // The lines of labels and measures: the stage's own, in the svg, are hidden, and a canvas of large pixels right over
  // them shows them instead.
  const svg = root.querySelector(".overlay .leaders");
  const canvas = doc.createElement("canvas");
  Object.assign(canvas, { width: FRAME.width / size, height: FRAME.height / size });
  Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", width: `${FRAME.width}px`, height: `${FRAME.height}px`, imageRendering: "pixelated", pointerEvents: "none" });
  svg.after(canvas);
  svg.style.visibility = "hidden";
  const ctx = canvas.getContext("2d");
  const cell = (value) => Math.floor(Number(value) / size);
  const pointsOf = (node) => (node.getAttribute("points") ?? "").trim().split(/\s+/).filter(Boolean).map((pair) => pair.split(",").map(cell));
  // A line has its own opacity, and a measure's lines have one of their group's.
  function shown(node) {
    for (let up = node; up !== svg; up = up.parentNode) if (up.style.opacity !== "" && Number(up.style.opacity) < 0.5) return false;
    return true;
  }

  // Each kind of line as blocks of large pixels: block(x, y, width, height) paints one.
  const SHAPES = {
    polyline(node, css, block) {
      const width = Math.max(1, Math.round(parseFloat(css.strokeWidth) / size));
      const half = Math.floor(width / 2);
      const points = pointsOf(node);
      for (let i = 1; i < points.length; i++) steps(points[i - 1], points[i], (x, y) => block(x - half, y - half, width, width));
    },
    circle(node, css, block) {
      const r = Number(node.getAttribute("r"));
      if (!(r > 0)) return;
      const half = Math.round(r / size);
      block(cell(node.getAttribute("cx")) - half, cell(node.getAttribute("cy")) - half, 2 * half + 1, 2 * half + 1);
    },
    // An arrowhead: every large pixel whose middle is inside, and its three edges, so a thin one stays whole.
    polygon(node, css, block) {
      const points = pointsOf(node);
      points.forEach((from, i) => steps(from, points[(i + 1) % points.length], (x, y) => block(x, y, 1, 1)));
      const rows = points.map(([, y]) => y);
      for (let y = Math.min(...rows); y <= Math.max(...rows); y++) {
        const cuts = points.flatMap(([ax, ay], i) => {
          const [bx, by] = points[(i + 1) % points.length];
          return ay <= y !== by <= y ? [ax + ((y - ay) / (by - ay)) * (bx - ax)] : [];
        }).sort((a, b) => a - b);
        for (let i = 0; i + 1 < cuts.length; i += 2) block(Math.round(cuts[i]), y, Math.round(cuts[i + 1]) - Math.round(cuts[i]) + 1, 1);
      }
    },
  };
  // The large pixels of a straight line, one after another.
  function steps([x, y], [ex, ey], visit) {
    const [dx, dy] = [Math.abs(ex - x), -Math.abs(ey - y)];
    const [sx, sy] = [x < ex ? 1 : -1, y < ey ? 1 : -1];
    for (let error = dx + dy; ;) {
      visit(x, y);
      if (x === ex && y === ey) return;
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x += sx; }
      if (twice <= dx) { error += dx; y += sy; }
    }
  }
  function drawLines() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const lines = [...svg.querySelectorAll(Object.keys(SHAPES).join(", "))].filter(shown).map((node) => ({ node, css: view.getComputedStyle(node) }));
    const draw = ({ node, css }, color, reach) => {
      ctx.fillStyle = color;
      SHAPES[node.localName](node, css, (x, y, width, height) => ctx.fillRect(x - reach, y - reach, width + 2 * reach, height + 2 * reach));
    };
    // The edges of all of them first, so no line is cut by the edge of another.
    const edge = view.getComputedStyle(svg).getPropertyValue("--leader-edge").trim();
    if (edge) for (const line of lines) draw(line, edge, 1);
    for (const line of lines) draw(line, line.node.localName === "polyline" ? line.css.stroke : line.css.fill, 0);
  }

  return { issues: [], loosen, settle };
}
