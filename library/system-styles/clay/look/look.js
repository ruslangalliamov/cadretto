// The look of Clay: things modelled by hand from plasticine, on an animator's table under a warm lamp. Every piece keeps
// the marks of the hands that made it: soft lumps, smears of a thumb, and fingerprints pressed into its skin.
// The light is soft and warm, the lens close, as on a tabletop set. sculpt.js models shapes, people.js the people, and
// builders() gives a scene the tools for its own things.
// The solid world calls dress() once for each video. Everything is seeded, so every frame can be drawn on its own.
import { PROPORTIONS, WEAR, people } from "./people.js";
import { block, cap, comb, curve, dents, egg, folds, half, hollow, lathe, noise, own, put, ring, roll, sculpt, slab, wedge } from "./sculpt.js";

// The wall behind the set: one sheet of grey-green clay smeared flat by thumbs, warmed by the lamp where it is lit.
// light: around the subject. edge: toward the frame's edges. cover: the plain ground of a cover's frame; its color
// after the film is --ground in cover.css. sRGB, 0 to 255. smears: how many thumb strokes, and how deep they read.
// table: the oat clay low in the frame, where the slab fades into the backdrop; seam: where the wall gives way to it,
// as a share of the frame's height from the top, and how soft the change is.
export const BACKDROP = { light: [116, 146, 138], edge: [56, 84, 86], table: [224, 186, 148], tableEdge: [142, 106, 82], seam: [0.6, 0.22], cover: [84, 128, 120], smears: 900, depth: 1 };

// The slab of clay the set stands on: warm oat against the green wall. It fades at its edge into the low part of the
// backdrop, which is the same clay.
export const SLAB = { color: "#d9b793" };

// Screens of parts and window cards: a sheet of pale clay pressed flat, its window lit softly from behind.
export const screen = { material: "display", glow: 0.72, grid: { columns: 6, rows: 6, gutter: 14 }, pane: { top: 100, side: 30, bottom: 30 } };

// The film. spread: how far the lamp is moved between passes, in units: the softness of the shadows.
export const FILM = { passes: 64, aperture: 0.13, shutter: 0, spread: 2.6, grade: { exposure: 1.12, tone: "neutral", contrast: 0.1, bloom: 0.04, vignette: 0.3, grain: 1.2 } };

// How the hands marked the clay, in units of the scene. print: a fingertip's size, the spacing of its ridges, and how
// many of the places it could be pressed it was. lumps: the soft unevenness of a piece shaped by hand.
// thumb: the broad press of a thumb that reads from a wide shot: its size, the cell it is pressed in, how deep, how
// much darker, and how much smoother the pressed clay is.
export const MARKS = {
  print: { radius: 0.32, pitch: 0.036, share: 0.78, dent: 0.05, ridge: 0.0042 },
  thumb: { radius: 0.62, size: 2.4, dent: 0.1, tint: 0.1, gloss: 0.22 },
  lumps: 0.05,
  hand: 0.04,
  smear: 0.014,
};
// A thing that was touched between two frames carries its marks a little elsewhere, as in a clay film; one that stands
// still keeps them. step: how far it goes before its marks change, in units. shift: how far they go.
const TOUCH = { step: 0.1, shift: 0.07 };

// The room the clay reflects: a warm lamp and a window. Clay has a waxy sheen, so each lump shows one soft highlight.
// at: the direction to the box's middle. width, height: half sizes, as tangents of the angle. soft: edge softness.
export const BOXES = [
  // The lamp, high on the left.
  { at: [-0.7, 0.68, 0.32], width: 0.4, height: 0.34, power: 4.2, color: [1, 0.88, 0.72], soft: 0.45 },
  // A cool window on the right, low: the thin line on the shaded side of a lump.
  { at: [0.9, 0.3, -0.2], width: 0.22, height: 0.45, power: 1.6, color: [0.62, 0.74, 0.92], soft: 0.4 },
  // A broad low fill from the camera's side.
  { at: [0.3, 0.2, 0.95], width: 0.7, height: 0.3, power: 0.9, color: [1, 0.9, 0.8], soft: 0.7 },
];
const ROOM = [0.06, 0.035, 0.025];

const ramp = (p) => {
  const x = Math.min(Math.max(p, 0), 1);
  return x * x * (3 - 2 * x);
};
const linear = (value) => {
  const c = value / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

// Radiance of the room in a direction, as [r, g, b].
export function roomLight(dir, boxes = BOXES, base = ROOM) {
  const out = [...base];
  for (const box of boxes) {
    const length = Math.hypot(...box.at);
    const a = box.at.map((value) => value / length);
    const facing = dir[0] * a[0] + dir[1] * a[1] + dir[2] * a[2];
    if (facing <= 0.05) continue;
    let right = [a[2], 0, -a[0]];
    const size = Math.hypot(...right);
    right = size < 1e-3 ? [1, 0, 0] : right.map((value) => value / size);
    const above = [right[1] * a[2] - right[2] * a[1], right[2] * a[0] - right[0] * a[2], right[0] * a[1] - right[1] * a[0]];
    const x = (dir[0] * right[0] + dir[1] * right[1] + dir[2] * right[2]) / facing / box.width;
    const y = (dir[0] * above[0] + dir[1] * above[1] + dir[2] * above[2]) / facing / box.height;
    const mask = ramp((1 - Math.abs(x)) / box.soft) * ramp((1 - Math.abs(y)) / box.soft);
    for (let c = 0; c < 3; c++) out[c] += box.power * mask * box.color[c];
  }
  return out;
}

// The room as an equirectangular picture. Rows run from the floor to the ceiling, as three.js reads them.
function equirect(width, height, write) {
  for (let y = 0; y < height; y++) {
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const lon = ((x + 0.5) / width - 0.5) * Math.PI * 2;
      write((y * width + x) * 4, [Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)]);
    }
  }
}

function room(THREE) {
  const pixels = new Float32Array(512 * 256 * 4);
  equirect(512, 256, (i, dir) => pixels.set([...roomLight(dir), 1], i));
  const texture = new THREE.DataTexture(pixels, 512, 256, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

// The lamp and the window alone, for clear housings to reflect. Stored as 8-bit color divided by BOX_SCALE.
const BOX_SCALE = 5;
function boxes(THREE) {
  const pixels = new Uint8Array(512 * 256 * 4);
  equirect(512, 256, (i, dir) => pixels.set([...roomLight(dir, BOXES, [0, 0, 0]).map((v) => Math.round(Math.min(v / BOX_SCALE, 1) * 255)), 255], i));
  const texture = new THREE.DataTexture(pixels, 512, 256);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

// Numbers from 0 to 1, the same in every run.
function seeded(seed) {
  let state = seed;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

// The wall: clay smeared flat by many strokes of a thumb, each a shallow dent with a soft ridge where the thumb
// stopped, lit from the lamp's side. Drawn at half the frame's size, in linear color, so it has no bands.
function backdrop(THREE, frame) {
  const { width, height } = frame.FRAME;
  const [w, h] = [Math.round(width / 2), Math.round(height / 2)];
  const field = new Float32Array(w * h);
  const random = seeded(51871);
  for (let s = 0; s < BACKDROP.smears; s++) {
    const cx = random() * w;
    const cy = random() * h;
    // Strokes run mostly across the wall, a little tilted, as a hand smears it.
    const angle = (random() - 0.5) * 1.3 + (random() < 0.3 ? Math.PI / 2 : 0);
    const long = 26 + random() * 46;
    const wide = 14 + random() * 16;
    const depth = (0.6 + 0.4 * random()) * BACKDROP.depth;
    const [ca, sa] = [Math.cos(angle), Math.sin(angle)];
    const reach = long * 0.75 + wide;
    for (let y = Math.max(0, Math.floor(cy - reach)); y < Math.min(h, cy + reach); y++) {
      for (let x = Math.max(0, Math.floor(cx - reach)); x < Math.min(w, cx + reach); x++) {
        const u = ((x - cx) * ca + (y - cy) * sa) / (long / 2);
        const v = (-(x - cx) * sa + (y - cy) * ca) / (wide / 2);
        const e = Math.sqrt(u * u + v * v);
        if (e > 1.45) continue;
        const i = y * w + x;
        const inside = e < 1 ? (1 - e * e) ** 1.4 * (0.55 + 0.45 * (u + 1) / 2) : 0;
        const ridge = Math.exp(-(((e - 1) / 0.2) ** 2)) * (u > 0 ? 0.55 : 0.25);
        const cover = ramp((1.25 - e) / 0.4);
        field[i] = field[i] * (1 - 0.6 * cover) + depth * (ridge - inside);
      }
    }
  }
  const pixels = new Float32Array(w * h * 4);
  const grain = seeded(9127);
  // The lamp is high on the left: a slope that faces it is lighter.
  const [lx, ly] = [-0.62, -0.78];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const dx = field[y * w + Math.min(w - 1, x + 1)] - field[y * w + Math.max(0, x - 1)];
      const dy = field[Math.min(h - 1, y + 1) * w + x] - field[Math.max(0, y - 1) * w + x];
      const shade = 1 + 0.16 * (dx * -lx + dy * -ly) * -1 + 0.05 * field[i];
      const lit = 1 - ramp(Math.hypot((x * 2 - width / 2) / 980, (y * 2 - frame.ACTION_CENTER - 60) / 1180));
      const speck = (grain() + grain() - 1) * 0.012;
      const o = ((h - 1 - y) * w + x) * 4;
      const low = ramp(((y * 2) / height - BACKDROP.seam[0]) / BACKDROP.seam[1] + 0.5);
      for (let c = 0; c < 3; c++) {
        const wall = BACKDROP.edge[c] + (BACKDROP.light[c] - BACKDROP.edge[c]) * lit;
        const table = BACKDROP.tableEdge[c] + (BACKDROP.table[c] - BACKDROP.tableEdge[c]) * lit;
        const base = linear(wall + (table - wall) * low);
        pixels[o + c] = Math.max(0, base * (shade + speck));
      }
      pixels[o + 3] = 1;
    }
  }
  const texture = new THREE.DataTexture(pixels, w, h, THREE.RGBAFormat, THREE.FloatType);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

// A cube of smooth noise that repeats: lumps, smears, and where a finger was pressed are read from it by place, so no
// part needs texture coordinates.
const CUBE = 48;
function noiseCube(THREE) {
  const random = seeded(77003);
  const data = new Uint8Array(CUBE ** 3);
  for (let i = 0; i < data.length; i++) data[i] = Math.floor(random() * 256);
  const texture = new THREE.Data3DTexture(data, CUBE, CUBE, CUBE);
  texture.format = THREE.RedFormat;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.wrapR = THREE.RepeatWrapping;
  texture.unpackAlignment = 1;
  texture.needsUpdate = true;
  return texture;
}

// A clay ribbon pressed with a check. It tints the soft material.
function weave(THREE) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const over = (x % 16 < 8) === (y % 16 < 8);
      const round = Math.sin((((over ? x : y) % 8) / 8) * Math.PI);
      const value = Math.round(255 * (0.8 + 0.2 * round));
      pixels.set([value, value, value, 255], (y * size + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

const f = (value) => value.toFixed(4);

// GLSL shared by every clay material. noise(p) reads the cube; fingerprint(p, size, seed, radius) is the mark of a
// fingertip pressed into the clay near p: how deep the dent is (below 0 on the lip round it), and its ridges.
const MARKING = `
  // Eased between the cube's cells, so the hollows are round and no seam of a cell shows in the light.
  float noise(vec3 p) {
    vec3 q = p * ${CUBE}.0 - 0.5;
    vec3 i = floor(q);
    vec3 e = q - i;
    e = e * e * e * (e * (e * 6.0 - 15.0) + 10.0);
    return texture(grainCube, (i + e + 0.5) / ${CUBE}.0).r;
  }
  float cell(vec3 c, float k) { return texture(grainCube, (mod(c + vec3(k * 7.0, k * 13.0, k * 3.0), ${CUBE}.0) + 0.5) / ${CUBE}.0).r; }
  // Fingertips pressed at places of a grid of cells of the given size, one at most in each cell, kept far enough
  // from its walls that a print never crosses one: so a point needs to ask only its own cell.
  vec2 fingerprint(vec3 p, float size, float seed, float radius) {
    vec3 c = floor(p / size);
    if (cell(c, seed) > ${f(MARKS.print.share)}) return vec2(0.0);
    float room = 1.0 - 2.5 * radius / size;
    vec3 centre = (c + 1.25 * radius / size + room * vec3(cell(c, seed + 1.0), cell(c, seed + 2.0), cell(c, seed + 3.0))) * size;
    vec3 d = p - centre;
    vec3 axis = normalize(vec3(cell(c, seed + 4.0), cell(c, seed + 5.0), cell(c, seed + 6.0)) - 0.5 + 0.0001);
    float along = dot(d, axis);
    vec3 across = d - along * axis;
    // A fingertip is longer than it is wide; its ridges loop round a point off its middle.
    float r = length(vec2(length(across), along / 1.3));
    float inside = 1.0 - smoothstep(0.6 * radius, radius, r);
    if (r > 1.25 * radius) return vec2(0.0);
    float phase = (length(vec2(length(across + 0.22 * radius * axis.yzx), 0.72 * along)) + 0.3 * along + 0.05 * noise(p * 0.075 + 0.4)) / ${f(MARKS.print.pitch)};
    // Ridges finer than a few pixels can't be drawn: they fade into the dent.
    float sharp = 1.0 - smoothstep(0.22, 0.45, fwidth(phase));
    float ridge = (0.5 + 0.5 * cos(6.2832 * phase)) * sharp;
    // The dent, and the soft lip of clay the finger pushed up round it.
    float lip = smoothstep(0.55 * radius, 0.9 * radius, r) * (1.0 - smoothstep(0.9 * radius, 1.25 * radius, r));
    return vec2(inside * (1.0 - r * r / (radius * radius)) - 0.45 * lip, inside * ridge);
  }
`;

// What the shaders add to a material. Each is GLSL that reads vec3 at, the point in the part's own space in units,
// and changes the color (diffuseColor), the roughness (wear), and the height of the surface (rise).
const FINISH = {
  // Plasticine shaped by hand: soft lumps, a thumb's smears, fingerprints, a little dust. prints: how many of them.
  clay: ({ prints = 1, shade = 0.07, lumps = 1 } = {}) => `
    float big = noise(at * 0.055) * 0.65 + noise(at * 0.14 + 0.37) * 0.35;
    float smear = noise(vec3(at.x * 0.16, at.y * 0.035, at.z * 0.16) + 0.61);
    float dust = noise(at * 0.9);
    // The unevenness of a piece rolled and pressed by hand, about a fingertip's span: it shows even from afar.
    float hand = noise(at * 0.09 + 0.19) * 0.75 + noise(at * 0.2 + 0.83) * 0.25;
    vec2 one = fingerprint(at, 1.15, 0.0, ${f(MARKS.print.radius)});
    vec2 two = fingerprint(at + vec3(0.41, 0.23, 0.57), 1.6, 9.0, ${f(MARKS.print.radius)});
    // The broad press of a thumb: large enough to read from across the table.
    vec2 thumb = fingerprint(at + vec3(1.3, 0.7, 0.2), ${f(MARKS.thumb.size)}, 17.0, ${f(MARKS.thumb.radius)});
    vec2 print = (one + two) * ${f(prints)};
    float press = (print.x + thumb.x) * ${f(prints)};
    // Where a finger pressed, the clay is a little darker and smoother, so it holds a soft gleam of the lamp; the lip
    // pushed up round it catches the light.
    diffuseColor.rgb *= 1.0 + ${f(shade)} * (big - 0.5) * 2.0 - 0.12 * print.y - ${f(MARKS.thumb.tint)} * max(press, 0.0) + 0.05 * max(-press, 0.0);
    wear = 0.08 * print.y - ${f(MARKS.thumb.gloss)} * max(press, 0.0) - 0.05 * (big - 0.5);
    rise = ${f(MARKS.lumps * lumps)} * big + ${f(MARKS.hand)} * hand + ${f(MARKS.smear)} * smear + 0.0006 * dust
      - ${f(MARKS.print.dent)} * print.x + ${f(MARKS.print.ridge)} * (print.y + 0.3 * thumb.y * ${f(prints)}) - ${f(MARKS.thumb.dent)} * thumb.x * ${f(prints)};`,
  // A smooth piece: lumps only, for what must stay clean, such as a screen's glass or words.
  smooth: () => `
    float big = noise(at * 0.028) * 0.6 + noise(at * 0.071 + 0.37) * 0.4;
    rise = ${f(MARKS.lumps * 0.5)} * big;`,
};

// The edges of a clear housing, as a boiled sweet: warm where the glass turns away, with a soft streak of the lamp.
function rim(THREE, color, strength, power, map, reflection) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      tint: { value: new THREE.Color(color) },
      strength: { value: strength },
      power: { value: power },
      studio: { value: map },
      reflection: { value: reflection },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-view.xyz);
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float strength;
      uniform float power;
      uniform sampler2D studio;
      uniform float reflection;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vView);
        float edge = clamp(pow(1.0 - abs(dot(n, v)), power) * strength, 0.0, 1.0);
        float shine = 0.0;
        if (gl_FrontFacing && reflection > 0.0) {
          vec3 bounce = normalize((vec4(reflect(-v, n), 0.0) * viewMatrix).xyz);
          vec2 uv = vec2(atan(bounce.z, bounce.x) * 0.15915494 + 0.5, asin(clamp(bounce.y, -1.0, 1.0)) * 0.31830989 + 0.5);
          shine = clamp(texture2D(studio, uv).g * reflection, 0.0, 0.4);
        }
        float alpha = edge + shine * (1.0 - edge);
        gl_FragColor = vec4(mix(tint, vec3(1.0, 0.96, 0.88), alpha > 0.0 ? shine / max(alpha, 0.001) : 0.0), alpha);
      }
    `,
  });
}

// Gives a scene this style's backdrop, light, and materials.
// frame: the frame's size and the middle of its action area. cover: true for the frame a cover is cut from.
export function dress(THREE, scene, { frame, cover, patch }) {
  scene.background = cover ? new THREE.Color().setRGB(...BACKDROP.cover.map(linear)) : backdrop(THREE, frame);
  scene.environment = room(THREE);
  scene.environmentIntensity = 0.7;

  // The lamp: high on the left and a little in front, warm. It keeps its place from its target, so a scene that
  // moves the target takes the whole light along. The film moves it a little between passes.
  const KEY = [-9.5, 13, 9];
  const middle = { value: new THREE.Vector3() };
  const key = new THREE.SpotLight("#ffe3c4", 1420, 0, 0.7, 1);
  key.target.position.set(0, 1, 0);
  key.position.set(...KEY).add(key.target.position);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.near = 4;
  key.shadow.camera.far = 60;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.05;
  scene.add(key, key.target);
  // The room's light, from one direction of the sky in each pass: their average is soft light with shade where
  // pieces meet, as under a lamp in a small room.
  const sky = new THREE.DirectionalLight("#ffffff", 1);
  sky.castShadow = true;
  sky.shadow.mapSize.set(1536, 1536);
  Object.assign(sky.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 0.1, far: 60 });
  sky.shadow.bias = -0.0008;
  sky.shadow.normalBias = 0.06;
  sky.position.set(-6, 20, 8);
  scene.add(sky, sky.target);

  const side = new THREE.Vector3();
  const above = new THREE.Vector3();
  const way = new THREE.Vector3();
  // Moves the lights for a pass of the film, by four numbers from 0 to 1.
  function light([a, b, c, d]) {
    way.set(...KEY).normalize();
    side.set(way.z, 0, -way.x).normalize();
    above.crossVectors(way, side);
    const r = FILM.spread * Math.sqrt(a);
    middle.value.copy(key.target.position);
    key.position.set(...KEY).add(middle.value).addScaledVector(side, r * Math.cos(2 * Math.PI * b)).addScaledVector(above, r * Math.sin(2 * Math.PI * b));
    const y = 0.03 + 0.97 * c;
    const flat = Math.sqrt(1 - y * y);
    const x = flat * Math.cos(2 * Math.PI * d);
    const z = flat * Math.sin(2 * Math.PI * d);
    sky.target.position.copy(key.target.position);
    sky.position.set(x, y, z).multiplyScalar(26).add(sky.target.position);
    // Warm from the lamp's side and from the clay all round, a little cool from the window on the right.
    const warm = Math.max(0, -0.7 * x + 0.6 * y + 0.2 * z) ** 2;
    const cool = Math.max(0, 0.7 * x + 0.3 * y) ** 2;
    sky.color.setRGB(0.22 + 0.46 * warm + 0.1 * cool, 0.19 + 0.37 * warm + 0.13 * cool, 0.17 + 0.28 * warm + 0.17 * cool);
    sky.intensity = 2 * Math.PI;
  }
  light([0, 0, 0.75, 0.42]);

  const cube = noiseCube(THREE);
  // Two changes every material of the style takes. The sky's light comes as a few directions, so its glints would be
  // dots: they are left out, and the room's picture gives the sheen. And the room's picture gives hardly any soft
  // light, since the sky gives that with its shadows.
  const lightBegin = THREE.ShaderChunk.lights_fragment_begin;
  const opens = lightBegin.indexOf("\n", lightBegin.indexOf("( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )")) + 1;
  const ends = lightBegin.indexOf("#pragma unroll_loop_end", opens);
  const closes = lightBegin.indexOf("\n", ends) + 1;
  const LIGHTS = `${lightBegin.slice(0, opens)}
    vec3 keptSpecular = reflectedLight.directSpecular;
    #ifdef USE_CLEARCOAT
      vec3 keptCoat = clearcoatSpecularDirect;
    #endif
    ${lightBegin.slice(opens, closes)}
    reflectedLight.directSpecular = keptSpecular;
    #ifdef USE_CLEARCOAT
      clearcoatSpecularDirect = keptCoat;
    #endif
    ${lightBegin.slice(closes)}`;
  const MAPS = THREE.ShaderChunk.lights_fragment_maps.replace("iblIrradiance += getIBLIrradiance( geometryNormal );", "iblIrradiance += 0.12 * getIBLIrradiance( geometryNormal );");

  // finish: GLSL of FINISH. world: read by the place in the scene, for the slab, not by the place on the part. A
  // part's own place is taken at the size it is drawn, so a scaled part keeps prints the size of a fingertip.
  function surfaced(material, key, finish = "", { world = false } = {}) {
    material.shadowSide = THREE.DoubleSide;
    return patch(material, `clay ${key}`, (shader) => {
      shader.uniforms.grainCube = { value: cube };
      shader.vertexShader = shader.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vClayAt;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>\nvClayAt = ${world ? "(modelMatrix * vec4(position, 1.0)).xyz" : `position * vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz))
            + ${f(TOUCH.shift)} * (fract(sin(dot(floor((modelMatrix[3].xyz + 0.013) / ${f(TOUCH.step)}), vec3(12.9898, 78.233, 37.719)) * vec3(1.0, 1.7, 2.3)) * 43.5453) - 0.5)`};`);
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>
          varying vec3 vClayAt;
          uniform sampler3D grainCube;
          float wear = 0.0;
          float rise = 0.0;
          ${MARKING}`)
        .replace("#include <map_fragment>", `#include <map_fragment>\n{ vec3 at = vClayAt; ${finish} }`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + wear, 0.04, 1.0);")
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
          {
            vec3 stepX = dFdx(-vViewPosition), stepY = dFdy(-vViewPosition);
            vec3 crossX = cross(stepY, normal), crossY = cross(normal, stepX);
            float area = dot(stepX, crossX);
            vec3 slope = sign(area) * (dFdx(rise) * crossX + dFdy(rise) * crossY);
            normal = normalize(abs(area) * normal - slope);
          }`)
        .replace("#include <lights_fragment_begin>", LIGHTS)
        .replace("#include <lights_fragment_maps>", MAPS);
    });
  }

  // Plasticine: matte, with a waxy sheen that is broad and soft, never a sharp glint. Its sheen is its own color,
  // paled, and is set for every clay below.
  const CLAY = { metalness: 0, roughness: 0.5, specularIntensity: 0.38, sheen: 0.25, sheenRoughness: 0.55 };
  const clay = (color, more = {}) => new THREE.MeshPhysicalMaterial({ color, ...CLAY, ...more });
  // Clay with metal dust in it: a satin gleam, the nearest this style has to metal.
  const mica = (color) => clay(color, { metalness: 0.55, roughness: 0.4, specularIntensity: 0.8 });
  // What flows: smooth, wet, glossy, a little see-through, against the matte clay round it.
  const wet = (color, { glow = 0.12, opacity = 0.88 } = {}) => new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.14, clearcoat: 0.8, clearcoatRoughness: 0.1, emissive: color, emissiveIntensity: glow, transparent: true, opacity, depthWrite: false });
  const dashes = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false });
  const materials = {
    // The quiet body of things: oat-colored clay. The world falls back on it.
    steel: clay("#dfcaa4"),
    // The piece to look at.
    accent: clay("#eaa821", { roughness: 0.46 }),
    white: clay("#efe7d8"), cream: clay("#ecd7a0"), red: clay("#a93c30"), coral: clay("#cf7560"), orange: clay("#c8702f"),
    leaf: clay("#71934f"), moss: clay("#456a3b"), mint: clay("#9fc6a8"), teal: clay("#3b7f79"), sky: clay("#84b0c6"), ice: clay("#cfe2e8"),
    blue: clay("#3c74a8"), denim: clay("#3d5480"), lilac: clay("#9d89bc"), plum: clay("#74456e"), pink: clay("#dd98a2"),
    brown: clay("#7f5335"), wine: clay("#6d2b32"), sand: clay("#c39a68"), ink: clay("#30292f", { roughness: 0.42 }),
    // Spent, switched off, or out of the story: clay that has gone grey from handling.
    off: clay("#a0968c", { roughness: 0.62, sheen: 0.1 }),
    // Clay with metal dust.
    silver: mica("#b9bcc0"), gold: mica("#d6a24a"), copper: mica("#c27a54"),
    // Skin and hair.
    fair: clay("#eec4a0"), tan: clay("#cf9468"), umber: clay("#94593a"), dark: clay("#583827"), ginger: clay("#a45a33"), grey: clay("#cbc4bb"),
    // Trouble, or an imagined part that stands in for a real one: red clay that glows a little.
    warn: clay("#f04a2c", { roughness: 0.45, sheen: 0.2, emissive: "#c62400", emissiveIntensity: 0.45 }),
    // What is hot: a heater, an ember, a flame, lava. A scene that heats a part up copies it and changes the glow.
    hot: clay("#cf5f1a", { emissive: "#ff6a0c", emissiveIntensity: 0.42 }),
    // A cloth ribbon of flattened clay.
    soft: clay("#b9604a", { roughness: 0.7, sheen: 0.4 }),
    rubber: clay("#413a3b", { roughness: 0.66, sheen: 0.1 }),
    // What is lit: a lamp, a window at night. Unlit, so it is as bright from every side.
    lit: new THREE.MeshBasicMaterial({ color: "#fff0c0" }),
    // The sheet of a screen.
    display: clay("#1b181c", { roughness: 0.5, sheen: 0, specularIntensity: 0.25 }),
    // Where a part was taken away.
    ghost: new THREE.MeshBasicMaterial({ color: "#ff5a2a", transparent: true, opacity: 0.42, depthWrite: false }),
    // The marks of a force. Unlit, so they are the same from every side.
    flow: new THREE.MeshBasicMaterial({ color: "#fff1d2", side: THREE.DoubleSide }),
    // Liquids. The first is the style's own.
    liquid: wet("#4594b8"), current: dashes("#e6f6ff"),
    milk: wet("#f4ecdc", { opacity: 0.97 }), oil: wet("#c98412", { opacity: 0.84 }), blood: wet("#a81e22", { opacity: 0.95 }), slime: wet("#6fae3a"), dirty: wet("#74573a", { opacity: 0.94 }),
    paleDash: dashes("#ffffff"), darkDash: dashes("#8a6f52"), warmDash: dashes("#ffe6a8"), redDash: dashes("#f0a090"),
    // Words printed on parts: letters of dark clay laid on.
    print: new THREE.MeshStandardMaterial({ color: "#3a2a26", metalness: 0, roughness: 0.6 }),
  };
  const liquids = {
    water: { liquid: materials.liquid, current: materials.current },
    milk: { liquid: materials.milk, current: materials.darkDash },
    oil: { liquid: materials.oil, current: materials.warmDash },
    blood: { liquid: materials.blood, current: materials.redDash },
    slime: { liquid: materials.slime, current: materials.paleDash },
    dirty: { liquid: materials.dirty, current: materials.warmDash },
  };

  for (const material of Object.values(materials)) if (material.sheen > 0) material.sheenColor.copy(material.color).lerp(new THREE.Color("#fff2e0"), 0.5);

  const { clay: hand, smooth } = FINISH;
  const FINISHES = {
    white: hand({ shade: 0.05 }), ink: hand({ shade: 0.12 }), off: hand({ shade: 0.1 }), ginger: hand({ lumps: 1.4 }), grey: hand({ lumps: 1.4 }),
    fair: hand({ prints: 0.8 }), tan: hand({ prints: 0.8 }), umber: hand({ prints: 0.8 }), dark: hand({ prints: 0.8 }),
    warn: hand({ prints: 0.6 }), hot: hand({ prints: 0.5 }), soft: hand({ prints: 0.5 }), display: hand({ prints: 0.25, lumps: 0.5 }), print: "",
  };
  for (const { liquid } of Object.values(liquids)) surfaced(liquid, "liquid", smooth());
  for (const [name, material] of Object.entries(materials)) {
    const plain = material.isMeshBasicMaterial || Object.values(liquids).some(({ liquid }) => liquid === material);
    if (!plain) surfaced(material, name, FINISHES[name] ?? hand());
  }

  // The slab under the set: its marks are read by the place in the scene, so it lies still under what moves.
  const slabClay = surfaced(new THREE.MeshPhysicalMaterial({ color: SLAB.color, ...CLAY, roughness: 0.58, sheen: 0.2, sheenColor: "#f2c4a4" }), "slab", hand({ prints: 0.7, shade: 0.06 }), { world: true });

  // A ribbon: clay of any of the style's colors pressed with a check, and a darker shade of it along each edge. Each
  // strap gets its own, because the check travels with it.
  function webbing(name = "soft") {
    const cloth = materials[name];
    if (!cloth?.isMeshPhysicalMaterial) throw new Error(`Clay has no cloth "${name}". Name one of its clays, such as "soft", "denim", or "ink".`);
    const face = cloth.clone();
    face.map = weave(THREE);
    const selvage = cloth.clone();
    selvage.color.multiplyScalar(0.66);
    return { face, selvage, across: 1.6, along: 1.6 };
  }

  // A clear housing, as a boiled sweet or a jar: a faint warm body, warm edges, a streak of the lamp. Closed, it is
  // oat clay.
  let streaks = null;
  function glass({ edge = "#ffd9b0", strength = 0.75, tint = "#ffe6cc", power = 2.6, opacity = 0.06, reflection = 1 } = {}) {
    streaks ??= boxes(THREE);
    return {
      body: new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
      edges: rim(THREE, edge, strength, power, streaks, 0.4 * reflection),
      skin: surfaced(new THREE.MeshPhysicalMaterial({ color: "#dfcaa4", ...CLAY, transparent: true }), "skin", hand()),
    };
  }

  // People modelled from clay, with a face a scene can change. Robots of round lumps.
  const figure = {
    ...PROPORTIONS,
    robotHead: 0.3,
    round: 1,
    parts: people(THREE, materials),
    wear: WEAR,
    person: {
      skin: [materials.fair, materials.tan, materials.umber, materials.dark],
      top: [materials.teal, materials.red, materials.blue, materials.leaf, materials.cream, materials.plum, materials.sky, materials.coral, materials.orange, materials.lilac, materials.white],
      legs: materials.denim, shoes: materials.brown, hair: [materials.dark, materials.ginger, materials.grey, materials.sand, materials.ink],
    },
    robot: { body: [materials.white, materials.sky, materials.accent], joint: materials.ink, screen: materials.ink, light: materials.lit },
  };
  return {
    lights: { key, sky }, materials, liquids, glass, webbing, figure,
    surface: { color: SLAB.color, glow: "#000000", shadow: 0.5, reach: 2.4, blur: 5, grain: 0, cast: "all", material: slabClay },
    film: { passes: FILM.passes, aperture: FILM.aperture, shutter: FILM.shutter, light, grade: FILM.grade },
  };
}

// The tools a scene models its own things with: in kit.style. style.md lists them.
export function builders({ THREE, materials }) {
  const clayOf = (name) => {
    const found = name?.isMaterial ? name : materials[name];
    if (!found) throw new Error(`Clay has no material "${name}". It has ${Object.keys(materials).join(", ")}.`);
    return found;
  };
  // A piece of clay: shapes pressed together in one color. size: the marks and joints are in units of the scene.
  function clay(material, shapes, { soft = 0.12, cells = 72, dent = 0.03, folds: skin = null, cut = null } = {}) {
    const list = [shapes].flat();
    const hand = dent ? dents(dent) : null;
    const pushed = hand && skin ? folds(hand, skin) : hand ?? skin;
    return new THREE.Mesh(sculpt(THREE, list, { soft, cells, folds: pushed, cut }), clayOf(material));
  }
  // The time a pose is held at: a clay film moves its things a few times a second and holds them between.
  const step = (t, rate = 10) => Math.floor(t * rate + 1e-4) / rate;
  // Clay keeps its volume: k above 0 presses a thing down and out, below 0 pulls it up and in. It acts from the thing's
  // own zero: build a thing standing on y = 0.
  function squash(thing, k, size = 1) {
    const tall = Math.max(0.2, 1 - k);
    const wide = 1 / Math.sqrt(tall);
    thing.scale.set(size * wide, size * tall, size * wide);
  }
  // How much a thing is pressed at t while it goes from rest at from to rest at to: down before it starts, long on the
  // way, down again as it lands, and one small swing after.
  function knead(t, from, to, much = 0.14) {
    const bump = (a, b) => (t <= a || t >= b ? 0 : Math.sin((Math.PI * (t - a)) / (b - a)));
    return much * (bump(from - 0.24, from + 0.06) - 0.6 * bump(from, to) + 0.9 * bump(to - 0.02, to + 0.24) - 0.3 * bump(to + 0.24, to + 0.46));
  }
  // The outline a puff of steam, smoke, foam, a cloud, or a crown of leaves has: balls pressed together. seed: another
  // number, another puff. It is about 1 unit to each side; r makes it another size.
  function puff(seed = 0, { r = 1, balls = 9, flat = 1, at = [0, 0, 0] } = {}) {
    const list = [egg(at, [0.72 * r, 0.72 * r * flat, 0.72 * r])];
    for (let i = 0; i < balls; i++) {
      const y = 1 - (2 * i + 1) / balls;
      const a = i * 2.399963 + seed * 1.7;
      const out = 0.62 * r * (0.85 + 0.3 * noise(i * 3.1, seed + 0.5, 2));
      const size = r * (0.34 + 0.2 * noise(i * 1.7 + 9, seed + 0.5, 5));
      const flatness = Math.sqrt(1 - y * y);
      list.push(egg([at[0] + out * flatness * Math.cos(a), at[1] + out * y * flat, at[2] + out * flatness * Math.sin(a)], [size, size * (0.5 + 0.5 * flat), size]));
    }
    return list;
  }
  return {
    clay, sculpt: (shapes, options) => sculpt(THREE, [shapes].flat(), options), step, squash, knead, puff,
    ball: egg, limb: cap, roll, block, slab, lathe, curve, ring, own, hollow, put, half, wedge, dents, comb, folds, noise,
  };
}
