// Screens: a window of the ready elements on a face of a part, such as a laptop's or a phone's screen. The scene
// describes the window as data, as in the flat world: a chat, a program's window, a cursor, text, numbers, icons,
// timed by the voice. The screen is a sheet of the style's glass that shows the window as its own light, so it turns,
// blurs, and is hidden with the part. A label is different: the stage draws it over the picture.
//
// How it is drawn: the window's elements stand in a node of the page the size of the screen's page, unseen. Before
// each frame they are posed at its time, the node goes into an SVG picture (foreignObject) with the page's styles
// and fonts written into it, and the picture is drawn into the screen's texture. The texture changes once a frame,
// before the film's passes, and only when what the window shows has changed. Fonts outside the picture don't load in
// it, so every @font-face of the page goes in as data. The picture must be a data: address: from a blob: one the
// browser marks the texture as foreign, and it never reaches the screen.
import { READABLE, capOf, mountWindow, planWindow } from "../stage/windows.js";

// How wide a screen's page is, in pixels, when the scene doesn't say: about as wide as a window in the frame.
const PIXELS = 1000;
// The texture holds the page at up to this many times its size, and never larger than this many pixels a side.
const DETAIL = 2;
const LARGEST = 4096;
// A screen turned so far that the same length across it shows less than this share of its length up it, or the
// other way round, is too slanted to read.
const SLANT = 0.5;
const XHTML = "http://www.w3.org/1999/xhtml";

// The kit's side, outside the page too: screen() plans the window and gives the scene the screen to place.
// look: what the style's look.js gives as screen, or nothing. clock: { beat, mark, word }.
export function createScreens({ THREE, look, materials, timing, clock }) {
  const screens = [];
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  blank.needsUpdate = true;

  // elements: the window's ready elements, on the screen's grid. width, height: the screen's size in units.
  // pixels: how wide its page is; a larger page holds smaller words. grid: { columns, rows, gutter } of the page,
  // over the look's. glow: how bright the screen shines, over the look's. It faces +z, its middle at its origin:
  // set it just off the face it lies on.
  function screen(elements, { width, height, pixels = PIXELS, grid, glow } = {}) {
    const n = screens.length + 1;
    const name = `Screen ${n}`;
    if (!(width > 0) || !(height > 0)) throw new Error(`screen() needs width and height above 0, in units: the size of the glass.`);
    const page = [Math.round(pixels), Math.round((pixels * height) / width)];
    const plan = planWindow({ elements, page, look, grid, timing, clock, name });
    const base = materials[look.material ?? "ink"];
    if (!base) throw new Error(`The style's look for screens names material "${look.material}", which the style doesn't have.`);
    const glass = base.clone();
    const lit = "emissiveMap" in glass;
    if (lit) Object.assign(glass, { emissive: new THREE.Color("#ffffff"), emissiveMap: blank, emissiveIntensity: glow ?? look.glow ?? 1 });
    else glass.map = blank;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glass);
    mesh.receiveShadow = true;
    // Like printed words, it is no part of the object for the scene checks.
    mesh.userData.mark = true;
    mesh.userData.screen = n;
    screens.push({ n, name, mesh, width, height, lit, ...plan });
    return mesh;
  }
  return { screen, screens, blank };
}

// Bytes as base64, a piece at a time: btoa of one long string fails.
function base64(buffer) {
  const bytes = new Uint8Array(buffer);
  let text = "";
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

// The page's styles as one text for a picture: every rule as it is, and every @font-face with its file in it.
async function pageStyles() {
  const rules = [];
  for (const sheet of document.styleSheets) {
    let list;
    try {
      list = sheet.cssRules;
    } catch {
      continue;
    }
    const base = sheet.href ?? document.baseURI;
    for (const rule of list) {
      if (!(rule instanceof CSSFontFaceRule)) {
        rules.push(rule.cssText);
        continue;
      }
      let text = rule.cssText;
      for (const found of [...text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)]) {
        if (found[1].startsWith("data:")) continue;
        const href = new URL(found[1], base).href;
        const response = await fetch(href);
        if (!response.ok) throw new Error(`A screen needs the font ${href}, and it didn't load.`);
        const type = href.endsWith(".woff2") ? "font/woff2" : href.endsWith(".woff") ? "font/woff" : href.endsWith(".otf") ? "font/otf" : "font/ttf";
        text = text.replace(found[0], `url(data:${type};base64,${base64(await response.arrayBuffer())})`);
      }
      rules.push(text);
    }
  }
  return rules.join("\n").replaceAll("]]>", "]] >");
}

// Whether an object is drawn: it and everything it hangs from are visible, up to the scene.
function drawn(object) {
  for (let item = object; item; item = item.parent) if (!item.visible) return false;
  return true;
}

// The page's side: the screens' nodes, their textures, and how each one reads in the frame.
export function createScreenDisplay({ THREE, screens, camera, frame, renderer }) {
  const { width: FW, height: FH } = frame.FRAME;
  const anisotropy = renderer.capabilities.getMaxAnisotropy();
  const shown = screens.map((record) => {
    const [width, height] = record.page;
    const host = document.createElement("div");
    host.className = "flat screen";
    host.setAttribute("data-layout-ignore", "");
    // In the page, so the browser lays it out, but unseen: under the picture and clear.
    Object.assign(host.style, { position: "fixed", left: "0px", top: "0px", width: `${width}px`, height: `${height}px`, overflow: "hidden", opacity: "0", zIndex: "-1", pointerEvents: "none" });
    document.body.appendChild(host);
    const mounted = mountWindow(record, host);
    const scale = Math.min(DETAIL, LARGEST / Math.max(width, height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = anisotropy;
    if (record.lit) record.mesh.material.emissiveMap = texture;
    else record.mesh.material.map = texture;
    record.mesh.material.needsUpdate = true;
    return { record, host, mounted, canvas, context: canvas.getContext("2d"), texture, last: null, checked: false };
  });

  let styles = null;
  const ready = async () => {
    if (!shown.length) return;
    styles ??= await pageStyles();
  };
  const serializer = new XMLSerializer();

  // Draws every screen that is drawn now as it is at time t. The world is posed at t already.
  async function paint(t) {
    if (!shown.length) return;
    await ready();
    for (const item of shown) {
      if (!drawn(item.record.mesh)) continue;
      item.mounted.pose(t);
      const body = [...item.host.childNodes].map((node) => serializer.serializeToString(node)).join("");
      if (body === item.last) continue;
      const [width, height] = item.record.page;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${item.canvas.width}" height="${item.canvas.height}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="${width}" height="${height}"><div xmlns="${XHTML}" class="flat screen" style="position:relative;width:${width}px;height:${height}px;overflow:hidden"><style><![CDATA[${styles}]]></style>${body}</div></foreignObject></svg>`;
      const image = new Image();
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
      await image.decode();
      item.context.clearRect(0, 0, item.canvas.width, item.canvas.height);
      item.context.drawImage(image, 0, 0, item.canvas.width, item.canvas.height);
      // A picture the browser marks as foreign never reaches the screen: say so once, loudly.
      if (!item.checked) {
        item.checked = true;
        try {
          item.context.getImageData(0, 0, 1, 1);
        } catch (error) {
          throw new Error(`${item.record.name} can't show its window: the browser marked its picture as foreign (${error.message}).`);
        }
      }
      item.last = body;
      item.texture.needsUpdate = true;
    }
  }

  // A point of the scene in pixels of the frame, and whether it is in front of the camera.
  const toFrame = (point) => {
    const p = point.clone().project(camera);
    return { x: ((p.x + 1) / 2) * FW, y: ((1 - p.y) / 2) * FH, ahead: p.z > -1 && p.z < 1 };
  };

  // How screen n reads in the frame at time t, with the world posed at t: { on, ok, cap, kind, why }. on: it is
  // drawn, in the frame, and shows words. cap: how tall a capital letter of its words is, in pixels of the frame.
  // kind: why it can't be read, "away", "turned", or "small".
  function legibility(record, t) {
    const item = shown.find((one) => one.record === record);
    const { mesh, width, height, page } = record;
    if (!drawn(mesh)) return { on: false, ok: false, why: "it isn't in the picture" };
    camera.updateMatrixWorld();
    mesh.updateWorldMatrix(true, false);
    const middle = mesh.localToWorld(new THREE.Vector3());
    const seen = toFrame(middle);
    if (!seen.ahead || seen.x < 0 || seen.x > FW || seen.y < 0 || seen.y > FH) return { on: false, ok: false, why: "it is out of the frame" };
    item.mounted.pose(t);
    const capPage = capOf(item.host);
    if (capPage === null) return { on: false, ok: false, why: "it shows no words" };
    const facing = new THREE.Vector3(0, 0, 1).transformDirection(mesh.matrixWorld);
    const toCamera = camera.getWorldPosition(new THREE.Vector3()).sub(middle);
    if (facing.dot(toCamera) <= 0) return { on: true, ok: false, cap: 0, kind: "away", why: "it faces away from the camera" };
    // The letter's height, up the screen, and the same length across it, in pixels of the frame.
    const units = (capPage / page[1]) * height;
    const across = (capPage / page[0]) * width;
    const span = (local) => {
      const end = toFrame(mesh.localToWorld(local));
      return Math.hypot(end.x - seen.x, end.y - seen.y);
    };
    const up = span(new THREE.Vector3(0, units, 0));
    const side = span(new THREE.Vector3(across, 0, 0));
    const cap = Math.round(up * 10) / 10;
    if (Math.min(up, side) < SLANT * Math.max(up, side)) return { on: true, ok: false, cap, kind: "turned", why: `it is turned too far to read: its letters are squeezed to ${Math.round((100 * Math.min(up, side)) / Math.max(up, side))}% of their shape` };
    if (cap < READABLE) return { on: true, ok: false, cap, kind: "small", why: `its words are ${cap.toFixed(0)} px tall in the frame, a capital letter, under the ${READABLE} px a phone needs` };
    return { on: true, ok: true, cap };
  }

  return { paint, ready, legibility, hosts: shown.map((item) => item.host) };
}

// The checks of screens: what the scene asked of a window that can't be, and a screen whose words a phone can't
// read while it is on. Such a screen gets a warning, a stretch at a time: a screen may stand in a wide shot as part
// of the object. What the voice holds to a screen with claimShows is an error when it can't be read, in the claim.
export function checkScreens({ screens, legibility, pose, sample, at, duration }) {
  return (errors, warnings) => {
    for (const record of screens) errors.push(...record.issues);
    for (const record of screens) {
      let stretch = null;
      const close = () => {
        if (!stretch) return;
        const when = stretch.from === stretch.to ? `at ${at(stretch.from)}` : `from ${at(stretch.from)} to ${at(stretch.to)}`;
        warnings.push(`${record.name} can't be read ${when}: ${stretch.why}. On a phone its words are lost. Bring the camera closer or turn the screen to it, give the screen fewer pixels so its words are larger, or keep it out of the frame while the viewer should read it.`);
        stretch = null;
      };
      for (const t of sample(0, duration, 0.25)) {
        pose(t);
        const read = legibility(record, t);
        if (read.on && !read.ok) {
          if (stretch && stretch.kind === read.kind) {
            stretch.to = t;
            // A stretch of small words names the smallest they get.
            if (read.kind === "small" && read.cap < stretch.cap) Object.assign(stretch, { cap: read.cap, why: read.why });
          } else {
            close();
            stretch = { from: t, to: t, kind: read.kind, cap: read.cap, why: read.why };
          }
        } else close();
      }
      close();
    }
  };
}
