// Pictures on parts: a label on a box, an emblem on a sign, a picture on a phone's screen, a painting on a wall.
// picture() gives the scene a flat sheet to lay on a face of a part, as print() does with words: the picture turns,
// blurs, and stands in the part's light with it. It comes from a file in the video's composition/assets/ folder (PNG,
// JPG, or SVG), or the scene makes it in code: its pixels, or a drawing on a canvas.
//
// The kit is built outside the page too, where no file is read and nothing is drawn: there a file's or a drawing's
// sheet stays blank. In the page every picture is loaded before the scene checks and the first frame, each frame being
// drawn on its own, and one that can't be loaded stops the video with an error instead of a blank sheet.

// A picture is kept at most this many pixels a side, and an SVG is drawn this many pixels along its longer side.
const LARGEST = 4096;
const VECTOR = 2048;
const FITS = ["contain", "cover", "fill"];
const FILE = /\.(png|jpe?g|svg)$/i;

// cut: a picture with see-through pixels is cut out of its sheet instead of laid over it, as printed words are, so it
// shows through the style's glass: only a film's many passes smooth the cut edge.
export function createPictures({ THREE, materials, cut }) {
  const pictures = [];
  const blank = new THREE.DataTexture(new Uint8Array([255, 255, 255, 0]), 1, 1);
  blank.needsUpdate = true;

  // source: a file's name in composition/assets/, such as "label.png"; { size: [w, h], pixels } with its RGBA bytes,
  // rows from the top; or { size: [w, h], draw(ctx, w, h) }, drawn on a canvas that big when the page loads.
  // width, height: the sheet's size in units. fit: how the picture fills it. glow: how bright it shines as its own
  // light, as a screen does. material: a name of the style's materials to lay it in. It faces +z, its middle at its
  // origin: set it just off the face.
  function picture(source, { width, height, fit = "contain", glow = 0, material } = {}) {
    const name = typeof source === "string" ? source : source?.draw ? "a drawn picture" : "a picture of pixels";
    const say = `picture(${typeof source === "string" ? `"${source}"` : source?.draw ? "{ draw }" : "{ pixels }"})`;
    if (!(width > 0) || !(height > 0)) throw new Error(`${say} needs width and height above 0, in units: the size of its sheet.`);
    if (!FITS.includes(fit)) throw new Error(`${say} has fit: "${fit}". Give "contain", "cover", or "fill".`);
    if (!(glow >= 0)) throw new Error(`${say} has glow: ${glow}. Give 0 or more.`);
    let kind;
    if (typeof source === "string") {
      if (!FILE.test(source)) throw new Error(`${say}: give a PNG, JPG, or SVG file in the video's composition/assets/ folder, such as "label.png".`);
      if (source.startsWith("/") || source.split("/").includes("..") || /^\w+:/.test(source)) throw new Error(`${say}: name a file inside the video's composition/assets/ folder, as a path from it, such as "label.png" or "pictures/label.png".`);
      kind = "file";
    } else {
      const [w, h] = source?.size ?? [];
      if (!(Number.isInteger(w) && Number.isInteger(h) && w > 0 && h > 0)) throw new Error(`${say} needs size: [width, height] in whole pixels.`);
      if (Math.max(w, h) > LARGEST) throw new Error(`${say} is ${w} by ${h} pixels. Keep it within ${LARGEST} pixels a side.`);
      if (source.draw) {
        if (typeof source.draw !== "function") throw new Error(`${say} has draw that isn't a function. Give draw(ctx, width, height).`);
        kind = "draw";
      } else if (source.pixels?.length === w * h * 4) kind = "pixels";
      else throw new Error(`${say} needs pixels: ${w * h * 4} bytes, red, green, blue, and alpha for each pixel, rows from the top, or draw(ctx, width, height).`);
    }
    const own = material === undefined ? materials.picture ?? null : materials[material];
    if (material !== undefined && !own) throw new Error(`${say} asks for materials.${material}, which this style doesn't have.`);
    const skin = own ? own.clone() : new THREE.MeshPhysicalMaterial({ roughness: 0.7, metalness: 0 });
    skin.map = blank;
    if (glow > 0) {
      if (!("emissiveMap" in skin)) throw new Error(`${say} glows, but materials.${material ?? "picture"} can't shine. Give glow: 0, or another material.`);
      Object.assign(skin, { emissive: new THREE.Color("#ffffff"), emissiveMap: blank, emissiveIntensity: glow });
    }
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), skin);
    mesh.receiveShadow = true;
    // Like printed words, it is no part of the object for the scene checks.
    mesh.userData.mark = true;
    mesh.userData.picture = name;
    const item = { kind, source, name, say, mesh, width, height, fit, glow, cut };
    pictures.push(item);
    // Pixels need no page: they are ready now.
    if (kind === "pixels") {
      const [w, h] = source.size;
      const bytes = new Uint8Array(w * h * 4);
      // The rows from the top, as a picture is read; the texture holds them from the bottom.
      for (let row = 0; row < h; row++) bytes.set(source.pixels.subarray?.(row * w * 4, (row + 1) * w * 4) ?? source.pixels.slice(row * w * 4, (row + 1) * w * 4), (h - 1 - row) * w * 4);
      const texture = new THREE.DataTexture(bytes, w, h);
      let clear = false;
      for (let i = 3; i < bytes.length; i += 4) if (bytes[i] < 255) { clear = true; break; }
      lay(THREE, item, texture, w, h, clear);
    }
    return mesh;
  }
  return { picture, pictures };
}

// Lays a picture's texture on its sheet: fitted, mipmapped, and cut out or laid over where it is see-through.
function lay(THREE, item, texture, w, h, clear, anisotropy = 1) {
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = anisotropy;
  const own = w / h;
  const sheet = item.width / item.height;
  if (item.fit === "cover") {
    // The middle of the picture, cut to the sheet's shape.
    if (own > sheet) Object.assign(texture.repeat, { x: sheet / own }), (texture.offset.x = (1 - sheet / own) / 2);
    else Object.assign(texture.repeat, { y: own / sheet }), (texture.offset.y = (1 - own / sheet) / 2);
  } else if (item.fit === "contain") {
    // The whole picture, as large as the sheet holds it: the sheet takes the picture's shape.
    const [x, y] = own > sheet ? [item.width, item.width / own] : [item.height * own, item.height];
    item.mesh.geometry.dispose();
    item.mesh.geometry = new THREE.PlaneGeometry(x, y);
  }
  texture.needsUpdate = true;
  const skin = item.mesh.material;
  skin.map = texture;
  if (item.glow > 0) skin.emissiveMap = texture;
  if (clear && item.cut) skin.alphaTest = 0.5;
  else if (clear) Object.assign(skin, { transparent: true, depthWrite: false });
  Object.assign(skin, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  skin.needsUpdate = true;
  item.shape = [w, h];
}

// Bytes of a text as base64.
function base64(text) {
  const bytes = new TextEncoder().encode(text);
  let out = "";
  for (let i = 0; i < bytes.length; i += 0x8000) out += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(out);
}

// An SVG's own shape: its width and height, or its viewBox.
function vectorShape(text, say) {
  const head = text.match(/<svg\b[^>]*>/i)?.[0];
  if (!head) throw new Error(`${say}: the file isn't an SVG picture.`);
  const field = (key) => head.match(new RegExp(`\\s${key}\\s*=\\s*["']([^"']*)["']`, "i"))?.[1];
  const box = field("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const w = parseFloat(field("width"));
  const h = parseFloat(field("height"));
  if (w > 0 && h > 0 && !/%/.test(field("width") + field("height"))) return [w, h];
  if (box?.length === 4 && box[2] > 0 && box[3] > 0) return [box[2], box[3]];
  throw new Error(`${say}: the SVG has no size. Give its <svg> a viewBox.`);
}

// Loads every picture of the page that isn't ready yet: files from composition/assets/, and drawings. Gives the
// messages of those that couldn't be loaded, for the scene checks and the first frame.
export async function loadPictures({ THREE, pictures, anisotropy }) {
  const folder = new URL("../", import.meta.url);
  const failed = [];
  await Promise.all(pictures.map(async (item) => {
    if (item.kind === "pixels") {
      item.mesh.material.map.anisotropy = anisotropy;
      return;
    }
    try {
      let image;
      let [w, h] = item.kind === "draw" ? item.source.size : [0, 0];
      if (item.kind === "file") {
        const where = `composition/assets/${item.source}`;
        let response;
        try {
          response = await fetch(new URL(item.source, folder));
        } catch {
          response = null;
        }
        if (!response?.ok) throw new Error(`${item.say}: there is no file ${where}, or it can't be read. Put the picture there, or give the name it has.`);
        if (/\.svg$/i.test(item.source)) {
          const text = await response.text();
          const [x, y] = vectorShape(text, item.say);
          const k = VECTOR / Math.max(x, y);
          [w, h] = [Math.max(1, Math.round(x * k)), Math.max(1, Math.round(y * k))];
          // As a data: address: from a blob: one the browser may mark the texture as foreign.
          image = new Image();
          image.src = `data:image/svg+xml;base64,${base64(text)}`;
          try {
            await image.decode();
          } catch {
            throw new Error(`${item.say}: ${where} is an SVG the page can't draw.`);
          }
        } else {
          try {
            image = await createImageBitmap(await response.blob());
          } catch {
            throw new Error(`${item.say}: ${where} isn't a PNG or JPG picture the page can read.`);
          }
          const k = Math.min(1, LARGEST / Math.max(image.width, image.height));
          [w, h] = [Math.max(1, Math.round(image.width * k)), Math.max(1, Math.round(image.height * k))];
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      // Drawn by the processor, as printed words are, so the picture is the same on any graphics card.
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (image) ctx.drawImage(image, 0, 0, w, h);
      else await item.source.draw(ctx, w, h);
      const data = ctx.getImageData(0, 0, w, h).data;
      let clear = false;
      for (let i = 3; i < data.length; i += 4) if (data[i] < 255) { clear = true; break; }
      lay(THREE, item, new THREE.CanvasTexture(canvas), w, h, clear, anisotropy);
    } catch (error) {
      failed.push(error.message.startsWith(item.say) ? error.message : `${item.say} couldn't be drawn: ${error.message}`);
    }
  }));
  return failed;
}
