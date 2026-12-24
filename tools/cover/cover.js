// The system's cover layout: the hook on top, the object from the video below it, both inside the part of the
// picture that a profile grid shows. A channel can bring its own layout in its cover/ folder. tools/package.mjs
// fills data.js and frame.png, adds the style's look.css and fonts, then captures the page.
import { COVER } from "./data.js";

const WIDTH = 1080;
// A profile grid shows the middle 1080x1440 of the cover. Everything that matters stays inside it.
const GRID = { top: 240, bottom: 1680 };
const MARGIN = 64;
// The hook and the object form one group, centered in the grid's part. The hook never starts higher
// than this, so it stays below the app's top bar when the cover shows in full.
const HOOK_TOP = GRID.top + 70;
const GAP = 64;
const SIZES = { largest: 132, smallest: 84, step: 4 };
// The object is cut from the action area of the video, above the captions. A picture that reaches lower says where
// it ends.
const ACTION = { top: 60, bottom: COVER.bottom ?? 1360 };
// A point of the frame is the object's when its lightness, or any one of its colors, is at least this far from the
// ground's, of 255. The ground's own faint texture, such as a grid of dots or a darker corner, is nearer than that.
const OFF_GROUND = { light: 24.2, color: 90 };
// A frame is never enlarged more than this, so it stays sharp.
const MOST_ENLARGED = 1.3;

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

// {word} marks the words shown in the style's color for them.
function hookHtml(text) {
  return escape(text).replace(/\{([^{}]+)\}/g, "<em>$1</em>");
}

function fitHook(hook) {
  hook.innerHTML = hookHtml(COVER.text);
  hook.style.top = `${HOOK_TOP}px`;
  for (let size = SIZES.largest; size >= SIZES.smallest; size -= SIZES.step) {
    hook.style.fontSize = `${size}px`;
    if (linesOf(hook) <= 2) break;
  }
  const lines = linesOf(hook);
  if (lines > 2) console.error(`Cover: the hook takes ${lines} lines even at ${SIZES.smallest}px. Shorten it.`);
  return hook.getBoundingClientRect().height;
}

// How many lines the hook takes, whatever line height, rule, or room around the words the style gives it.
function linesOf(hook) {
  const look = getComputedStyle(hook);
  const around = ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((sum, side) => sum + parseFloat(look[side]), 0);
  return Math.round((hook.getBoundingClientRect().height - around) / parseFloat(look.lineHeight));
}

const lightOf = (data, i) => 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];

// The color of the empty ground the object stands on in the frame, as the style's cover.css names it in --ground.
function groundOf(ctx) {
  const named = getComputedStyle(document.documentElement).getPropertyValue("--ground").trim();
  if (!CSS.supports("color", named)) return null;
  ctx.fillStyle = named;
  ctx.fillRect(0, 0, 1, 1);
  return ctx.getImageData(0, 0, 1, 1).data;
}

// The box around everything in the action area that stands off the ground. Without a ground or an object, the
// whole area.
function findObject(image) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const whole = { left: 0, top: ACTION.top, right: canvas.width, bottom: ACTION.bottom };
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const ground = groundOf(ctx);
  if (!ground) {
    console.error("Cover: the style's cover.css doesn't name the color of the ground in --ground, so the object can't be found.");
    return whole;
  }
  const groundLight = lightOf(ground, 0);
  ctx.drawImage(image, 0, 0);
  const { data, width } = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const rows = new Uint32Array(canvas.height);
  const cols = new Uint32Array(width);
  for (let y = ACTION.top; y < Math.min(ACTION.bottom, canvas.height); y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const off =
        Math.abs(lightOf(data, i) - groundLight) > OFF_GROUND.light ||
        Math.max(Math.abs(data[i] - ground[0]), Math.abs(data[i + 1] - ground[1]), Math.abs(data[i + 2] - ground[2])) > OFF_GROUND.color;
      if (off) {
        rows[y] += 1;
        cols[x] += 1;
      }
    }
  }
  const first = (list, from, to, step) => {
    for (let i = from; i !== to; i += step) if (list[i] > 2) return i;
    return null;
  };
  const top = first(rows, ACTION.top, ACTION.bottom, 1);
  if (top === null) return whole;
  // Wider than the soft edge of the cut, so the object itself never fades.
  const pad = 64;
  return {
    left: Math.max(0, first(cols, 0, width, 1) - pad),
    right: Math.min(width, first(cols, width - 1, -1, -1) + 1 + pad),
    top: Math.max(0, top - pad),
    bottom: Math.min(canvas.height, first(rows, ACTION.bottom - 1, ACTION.top - 1, -1) + 1 + pad),
  };
}

// Sizes the object to the room left under the hook, then centers the hook and the object together.
function place(hook, hookHeight, image, box) {
  const bottom = GRID.bottom - MARGIN;
  const room = { width: WIDTH - 2 * MARGIN, height: bottom - (HOOK_TOP + hookHeight + GAP) };
  const boxWidth = box.right - box.left;
  const boxHeight = box.bottom - box.top;
  const scale = Math.min(room.width / boxWidth, room.height / boxHeight, MOST_ENLARGED);
  const width = boxWidth * scale;
  const height = boxHeight * scale;
  const group = hookHeight + GAP + height;
  const top = HOOK_TOP + (bottom - HOOK_TOP - group) / 2;
  hook.style.top = `${top}px`;
  const holder = document.getElementById("object");
  Object.assign(holder.style, {
    left: `${WIDTH / 2 - width / 2}px`,
    top: `${top + hookHeight + GAP}px`,
    width: `${width}px`,
    height: `${height}px`,
  });
  image.style.transform = `translate(${-box.left * scale}px, ${-box.top * scale}px) scale(${scale})`;
}

async function layout() {
  await Promise.all([...document.fonts].map((face) => face.load()));
  await document.fonts.ready;
  const hook = document.getElementById("hook");
  const hookHeight = fitHook(hook);
  const image = document.getElementById("frame");
  await image.decode();
  place(hook, hookHeight, image, findObject(image));
}

const ready = layout();
window.__hf = window.__hf || {};
window.__hf.buildReady = window.__hf.buildReady || {};
window.__hf.buildReady.cover = ready;
window.addEventListener("hf-seek", (event) => event.detail.waitUntil(ready));
