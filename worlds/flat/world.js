// The flat world: a picture drawn on a page, with no camera, no depth, and no floor. The scene describes what is
// on screen as data: text, numbers, charts, and icons, which the world draws, and drawings of anything, which the
// scene draws with the style's tools. Each stands in cells of the grid and comes in and goes out at its moment.
// Everything is computed from time, so every frame can be drawn on its own.
//
// The picture is drawn with the page itself: HTML for words and numbers, SVG for charts and icons. The render
// engine captures the page as it is, so text is set by the browser in the style's font, sharp at any size, and
// lines and shapes stay vector.
//
// scene.js returns from createWorld(kit):
//   elements   the list of what is on screen; elements.js of the stage describes each kind and its fields
//   anchors    optional points for labels: { name: { element, x, y } }, x and y from 0 to 1 across the
//              element's place. A label may also name an element's id: it points at the element's middle.
//   palette    optional: the name of one of the style's palettes, for the whole video. Without it, the colors
//              of look.css.
//   callouts, claims, sounds   as in every world: labels, what the narration says is true, and sound events
// The kit gives scene.js the stage's beat(), mark(), and word() for timing, grid for the size of the grid,
// timing, and shows() and claimShows() to hold the numbers on screen to the voice. An element of type "custom"
// draws itself into its own node with draw(node, t, box): the whole picture, in a style that draws, or what the
// ready elements can't make.
//
// How to write a scene for this world, and how to check it, is in scenes.md next to this file.
//
// A look for this world is two files. look.js exports grid: { columns, rows, gutter }, how the safe area of the
// frame is cut, and motion: { enter, exit, rise, mark, carry }, the seconds an element takes to come in and to go,
// how far it rises, the seconds a marker takes to be drawn under words, and to fly from words to a window's line.
// A look may also export:
//   ruler    { width, ticks, every }: a time ruler on the left margin, outside the grid, from the top of the grid
//            to its bottom. A tick every 1/ticks of its height, a long one every `every`, and a line that grows
//            down it as the video plays, to the bottom at the end. Classes: ruler, spine, tick, major, reach, head.
//   paper    { shift, lead, over }: the page moves up by shift pixels at each new scene, starting lead seconds
//            before the scene and taking over seconds: the look's background reads the CSS variable --paper-shift.
//   pane     { top, side, bottom }: how far inside a window's edges the things it holds stand, in pixels. top leaves
//            room for the window's bar.
//   marker   { most }: the largest share of the frame the marker color may cover as a solid at once. The checks
//            warn past it.
//   palettes { name: { variable: color } }: other colors of the style for a scene to choose from by name. Each sets
//            the variables of look.css it names, without their "--", over the whole page: the elements, the
//            labels, the captions, and the cover. What a palette leaves out keeps the color of look.css.
//   builders (kit) => { name: function }: the style's own drawings and shapes, such as a picture in the style's own
//            print for a custom element. The world calls it once, with the kit, and scene.js finds what it returns
//            in kit.style, so no scene keeps a copy. The builders must not use document or window until they draw.
// look.css gives the page its background and the elements their font, sizes, and colors. On the frame a cover is
// cut from, the world's node has the class "cover".
import { createChecks } from "./checks.js";
import { MOTION, PANE, changing, createGrid, leaned, mountElements, planElements, restingBox } from "../stage/elements.js";
import { windowClaims } from "../stage/windows.js";

// The look of each kit: the display reads its ruler, paper, and marker.
const LOOKS = new WeakMap();
const SVG = "http://www.w3.org/2000/svg";
// The planned elements of each kit's scene, once the display has read them: kit.shows() answers from them.
const PLANS = new WeakMap();

// The kit that scene.js builds a video from. It runs outside the page too, so it must not use document or window.
//   shows(id, t), claimShows(id, expected, at, { until, within, says })
//                   what an element shows a viewer at a time, and a claim that it shows what the voice says: see
//                   windowClaims() in windows.js of the stage. They answer once the picture is drawn, so use them
//                   in claims. Use claimShows for every number the voice says.
export function createKit({ timing, look, frame, time }) {
  const { beat, mark, word } = time.createClock(timing);
  const grid = createGrid(frame, look.grid);
  const motion = { ...MOTION, ...(look.motion ?? {}) };
  const { lerp, smooth, easeInOut } = time;
  const pane = { ...PANE, ...(look.pane ?? {}) };
  const kit = { beat, mark, word, grid, pane, motion, frame, timing, lerp, smooth, easeInOut };
  LOOKS.set(kit, look);

  function find(id) {
    const plan = PLANS.get(kit);
    if (!plan) throw new Error("kit.shows() answers once the picture is drawn. Call it inside a claim's holds(t), not while building the scene.");
    const element = plan.get(id);
    if (!element) throw new Error(`kit.shows() names "${id}", and no element has that id.`);
    return { element, motion };
  }
  const { shows, claimShows, claimed } = windowClaims({ find, timing });
  Object.assign(kit, { shows, claimShows, claimed });
  // The style's own builders, made once from the kit: scene.js finds them in kit.style. See builders above.
  kit.style = look.builders ? look.builders(kit) : {};
  return kit;
}

// Draws the world into the page and measures it for the scene checks.
// root: the element of the page that holds the picture.
export function createDisplay({ kit, world, timing, root }) {
  const host = root.querySelector(".flat") ?? root;
  // The frame a cover is cut from: the look can leave out what doesn't belong on a cover, such as the captions.
  if (timing.cover) host.classList.add("cover");
  const look = LOOKS.get(kit) ?? {};
  if (world.palette !== undefined) paint(world.palette, look, document);
  const { elements, issues } = planElements(world, kit);
  PLANS.set(kit, new Map(elements.map((element) => [element.id, element])));
  const mounted = mountElements(elements, host, document, kit.motion);
  const byId = new Map(elements.map((element) => [element.id, element]));
  const ruler = look.ruler ? mountRuler(host, look.ruler, kit.frame, timing) : null;
  const paper = look.paper ? paperShift(look.paper, timing) : null;
  const flights = mountCarries(mounted, host, kit.motion, byId);

  // Where a label points: an anchor of the scene, or the middle of an element.
  function project(name) {
    const anchor = world.anchors?.[name] ?? (byId.has(name) ? { element: name } : null);
    const element = anchor && byId.get(anchor.element);
    if (!element) throw new Error(`Unknown anchor: ${name}. Name an element's id, or add it to anchors.`);
    const { box } = element;
    return { x: box.left + (anchor.x ?? 0.5) * box.width, y: box.top + (anchor.y ?? 0.5) * box.height, behind: false };
  }

  // Whether something comes in or changes in the opening seconds.
  function openingMoves(OPENING) {
    for (let t = 0; t <= Math.min(OPENING, timing.duration) + 1e-6; t += 0.05) {
      if (elements.some((element) => changing(element, t))) return true;
    }
    return false;
  }

  return {
    pose(t) {
      for (const item of mounted) item.pose(t);
      ruler?.pose(t);
      if (paper) host.style.setProperty("--paper-shift", `${paper(t).toFixed(2)}px`);
      for (const flight of flights) flight.pose(t);
    },
    // The page is the picture: posing it is drawing it. Reading its layout makes sure the browser has laid it out.
    draw() {
      void host.offsetHeight;
    },
    async warmUp() {},
    project,
    // A flat picture has no camera, so nothing to frame, no parts in motion to follow, and no cuts.
    extent: () => null,
    partFrame: () => null,
    mainParts: () => [],
    openingMoves,
    motionTrack: () => ({ times: [], tracks: [], camera: [] }),
    stop: () => null,
    cuts: () => [],
    // The checks only a flat world needs. tools: the stage's pose(), sample(), and at().
    check(errors, warnings, tools) {
      createChecks({ mounted, issues, timing, grid: kit.grid, claimed: kit.claimed, marker: look.marker, frame: kit.frame, ...tools })(errors, warnings);
    },
  };
}

// Sets the colors of the style's palette the scene names over the whole page, as variables of look.css.
function paint(name, look, document) {
  const palette = look.palettes?.[name];
  if (!palette) {
    const names = Object.keys(look.palettes ?? {});
    throw new Error(names.length ? `The style has no palette "${name}". Its palettes: ${names.join(", ")}.` : `The style has one palette, its own: leave out palette: "${name}".`);
  }
  for (const [variable, color] of Object.entries(palette)) document.documentElement.style.setProperty(`--${variable.replace(/^--/, "")}`, color);
}

// The time ruler on the left margin: ticks down the height of the grid, and a line that grows down them as the
// video plays. It stands outside the grid, in the margin no text uses, and carries no words.
function mountRuler(host, settings, frame, timing) {
  const { SAFE } = frame;
  const width = settings.width ?? 44;
  const height = SAFE.bottom - SAFE.top;
  const ticks = settings.ticks ?? 50;
  const every = settings.every ?? 5;
  const add = (tag, attrs, parent) => {
    const made = document.createElementNS(SVG, tag);
    for (const [key, value] of Object.entries(attrs)) made.setAttribute(key, String(value));
    parent.appendChild(made);
    return made;
  };
  const svg = add("svg", { class: "ruler", width, height, viewBox: `0 0 ${width} ${height}` }, host);
  Object.assign(svg.style, { position: "absolute", left: "0px", top: `${SAFE.top}px`, overflow: "visible" });
  const spine = width - 4;
  add("line", { class: "spine", x1: spine, x2: spine, y1: 0, y2: height }, svg);
  for (let i = 0; i <= ticks; i++) {
    const y = (i * height) / ticks + 1;
    const major = i % every === 0;
    add("line", { class: major ? "tick major" : "tick", x1: major ? width / 2 : width - 13, x2: spine, y1: y, y2: y }, svg);
  }
  const reach = add("rect", { class: "reach", x: spine - 3, y: 0, width: 6, height: 0 }, svg);
  const head = add("path", { class: "head", d: "" }, svg);
  return {
    pose(t) {
      const y = height * Math.min(Math.max(t / timing.duration, 0), 1);
      reach.setAttribute("height", y.toFixed(1));
      head.setAttribute("d", `M ${width / 2} ${(y - 9).toFixed(1)} L ${width / 2 + 12} ${y.toFixed(1)} L ${width / 2} ${(y + 9).toFixed(1)} Z`);
    },
  };
}

// How far the page has moved up at a time: shift pixels at each new scene, easing in and out.
function paperShift({ shift = 0, lead = 0.18, over = 0.64 }, timing) {
  const starts = timing.scenes.slice(1).map((scene) => scene.start - lead);
  const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
  return (t) => -shift * starts.reduce((sum, start) => sum + ease(Math.min(Math.max((t - start) / over, 0), 1)), 0);
}

// Measures a node of an element that may be off screen at the moment: shown for the measure, unseen, then put back.
// Every frame is drawn on its own, so the flight can't rely on a frame where both ends were on screen.
function measured(el, measure) {
  if (el.style.display !== "none") return measure();
  const { visibility } = el.style;
  el.style.visibility = "hidden";
  el.style.display = "";
  const box = measure();
  el.style.display = "none";
  el.style.visibility = visibility;
  return box;
}

// Markers carried from a text's marked phrase to a window's line: a bar that leaves the phrase's place, carrying
// its words for a moment, and lands on the line, taking the line's size, as the line becomes marked.
function mountCarries(mounted, host, motion, byId) {
  const flights = [];
  for (const item of mounted) {
    if (item.element.holds !== "lines") continue;
    for (const row of item.parts.rows) {
      const mark = row.line.mark;
      if (!mark?.from || !mark.source) continue;
      const source = mounted.find((other) => other.element === mark.source);
      const phrase = source?.parts.marks?.[mark.span];
      if (!phrase) continue;
      const bar = document.createElement("div");
      bar.className = "carry";
      Object.assign(bar.style, { position: "absolute", overflow: "hidden", whiteSpace: "nowrap", display: "none", background: "var(--marker, var(--accent))", color: "var(--on-marker, var(--paper))" });
      const words = document.createElement("span");
      words.textContent = phrase.ink.textContent;
      // A copy of words already read, in flight for a moment: the engine's layout checks leave it out.
      words.setAttribute("data-layout-ignore", "");
      bar.appendChild(words);
      host.appendChild(bar);
      const leaves = mark.at - motion.carry;
      flights.push({
        pose(t) {
          if (t < leaves || t >= mark.at) {
            bar.style.display = "none";
            return;
          }
          // Where the phrase and the line stand at rest: the text may be moving out as the bar leaves it.
          const from = measured(source.el, () => restingBox(phrase.hl, host));
          const to = measured(item.el, () => restingBox(row.row, host));
          const p = Math.min(Math.max((t - leaves) / motion.carry, 0), 1);
          const f = p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
          const lerp = (a, b) => a + (b - a) * f;
          // The bar leans as the words it leaves, and then as the line it lands on.
          const lean = [source.element, item.element].map((element) => element.tilt + (byId.get(element.on)?.tilt ?? 0));
          if (lean.some(Boolean)) {
            [[from, source], [to, item]].forEach(([box, { element }]) => {
              const middle = leaned(element, { x: box.left + box.width / 2, y: box.top + box.height / 2 }, byId);
              Object.assign(box, { left: middle.x - box.width / 2, top: middle.y - box.height / 2 });
            });
            bar.style.transform = `rotate(${lerp(lean[0], lean[1]).toFixed(2)}deg)`;
          }
          const style = getComputedStyle(phrase.ink);
          Object.assign(bar.style, {
            display: "block",
            left: `${lerp(from.left, to.left).toFixed(1)}px`,
            top: `${lerp(from.top, to.top).toFixed(1)}px`,
            width: `${lerp(from.width, to.width).toFixed(1)}px`,
            height: `${lerp(from.height, to.height).toFixed(1)}px`,
            font: style.font,
            letterSpacing: style.letterSpacing,
            padding: style.padding,
          });
          // The words ride the bar only as it lifts off; the line has words of its own.
          words.style.opacity = Math.max(0, 1 - p * 4.5).toFixed(3);
        },
      });
    }
  }
  return flights;
}
