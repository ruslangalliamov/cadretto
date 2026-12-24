// Words printed on a part: a line on a card, a sign, a key, a screen. print() gives the scene a flat sheet of words to
// lay on a face of the part, and the words turn, blur, and stand in the part's light with it. A label is different: the
// stage draws it over the picture. The words come from "labels" in scenes.json, like every word on screen, and their
// font and color from .print in the style's look.css, or, without it, from the look's own text. A style can print in a
// material of its own, named print: one that draws its picture in another way, such as in ink, needs one.
//
// The kit is built before the page's fonts are ready, and outside the page too, so a print is empty until the display
// paints it.

// The words are drawn this many pixels tall for each letter's height, and at most this large a picture.
const DETAIL = 112;
const LARGEST = 4096;
const LINE = 1.16;

// cut: words are cut out of their sheet instead of
// laid over it, so they show through the style's glass: only a film's many passes smooth the cut edge.
export function createPrints({ THREE, materials, cut }) {
  const prints = [];
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;

  // key: the words in "labels". size: the height of a letter's line, in units, about 1.4 of a capital letter's height.
  // width: how wide the sheet is; a longer text goes on to the next line. lines: how many lines there is room for, 1 by
  // default. align: "left", "center", "right". color: in place of the style's. material: a name of the style's
  // materials to print in, such as one that glows. It faces +z, its middle at its origin: set it just off the face.
  function print(key, { size = 0.5, width = 4, lines = 1, align = "center", color, material } = {}) {
    if (!(size > 0) || !(width > 0) || !(lines >= 1)) throw new Error(`print("${key}") needs size and width above 0, in units, and lines of at least 1.`);
    if (!["left", "center", "right"].includes(align)) throw new Error(`print("${key}") has align: "${align}". Give "left", "center", or "right".`);
    const own = material === undefined ? materials.print ?? null : materials[material];
    if (material !== undefined && !own) throw new Error(`print("${key}") asks for materials.${material}, which this style doesn't have.`);
    const height = size * LINE * lines;
    const ink = own ? own.clone() : new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0 });
    ink.alphaMap = blank;
    if (cut) ink.alphaTest = 0.45;
    else Object.assign(ink, { transparent: true, depthWrite: false });
    Object.assign(ink, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), ink);
    mesh.receiveShadow = true;
    // Like a mark drawn over the picture, it is no part of the object for the scene checks.
    mesh.userData.mark = true;
    mesh.userData.print = key;
    prints.push({ key, mesh, size, width, height, lines, align, color, own: Boolean(own), fits: true });
    return mesh;
  }
  return { print, prints };
}

// Paints every print. host: the page's text layer, whose font the style sets. Call it once the fonts are ready.
export function paintPrints({ THREE, prints, host, timing, anisotropy }) {
  if (!prints.length) return;
  const probe = document.createElement("div");
  probe.className = "print";
  probe.style.position = "absolute";
  host.appendChild(probe);
  const look = getComputedStyle(probe);
  const { fontFamily, fontWeight, fontStyle, color } = look;
  const spacing = parseFloat(look.letterSpacing) / parseFloat(look.fontSize) || 0;
  const upper = look.textTransform === "uppercase";
  probe.remove();
  for (const item of prints) {
    const said = timing.labels?.[item.key];
    const text = upper ? (said ?? item.key).toLocaleUpperCase(timing.language ?? "en") : said ?? item.key;
    const detail = Math.min(DETAIL, (LARGEST * item.size) / Math.max(item.width, item.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(2, Math.round((item.width / item.size) * detail));
    canvas.height = Math.max(2, Math.round((item.height / item.size) * detail));
    // Drawn by the processor, not the graphics card: there the page keeps its letters, and painting a print would leave
    // the last bit of some of them, in the stage's texts, different.
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    const font = (px) => {
      ctx.font = `${fontStyle} ${fontWeight} ${px}px ${fontFamily}`;
      ctx.letterSpacing = `${spacing * px}px`;
    };
    // The words in lines no wider than the sheet. A text that needs more lines than there is room for, or has a word
    // wider than the sheet, is drawn smaller, and the scene checks say so.
    const wrap = (px) => {
      font(px);
      const rows = [];
      for (const word of text.split(/\s+/).filter(Boolean)) {
        const last = rows[rows.length - 1];
        if (last !== undefined && ctx.measureText(`${last} ${word}`).width <= canvas.width) rows[rows.length - 1] = `${last} ${word}`;
        else rows.push(word);
      }
      return { rows, ok: rows.length <= item.lines && rows.every((row) => ctx.measureText(row).width <= canvas.width) };
    };
    let px = detail;
    let set = wrap(px);
    item.fits = set.ok;
    while (!set.ok && px > detail * 0.3) set = wrap((px *= 0.94));
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#fff";
    ctx.textAlign = item.align;
    ctx.textBaseline = "middle";
    const x = { left: 0, center: canvas.width / 2, right: canvas.width }[item.align];
    const step = px * LINE;
    set.rows.forEach((row, i) => ctx.fillText(row, x, canvas.height / 2 + (i - (set.rows.length - 1) / 2) * step + px * 0.04));
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.NoColorSpace;
    texture.anisotropy = anisotropy;
    item.mesh.material.alphaMap = texture;
    // A material of the style keeps its own color unless the scene names one.
    if (item.color) item.mesh.material.color.set(item.color);
    else if (!item.own) item.mesh.material.color.set(color);
    item.mesh.material.needsUpdate = true;
  }
}
