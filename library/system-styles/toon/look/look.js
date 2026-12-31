// The look of Toon: anything drawn as a cartoon with volume, as in a picture book about how things work. Round simple
// shapes, flat color in two or three tones with a hard edge between them, a dark ink line round every thing, pale clean
// cut faces, and a calm light ground.
//
// How it works: every material takes the light in steps, so a form is flat patches of tone and never a blend. The film
// draws the frame at twice its size, and the finish below finds where one thing ends and another begins, by the world's
// form, and draws the ink line there. Cut faces are flat and take no light: they come from the builders (builders.js).
// The solid world calls dress() once for each video. Nothing is random, so every frame can be drawn on its own.
import { PEOPLE, peopleParts } from "./people.js";
export { builders } from "./builders.js";

// The ink of every line, and half its width, in pixels of the frame: round a thing, between two things or where a part
// of a thing stands well in front of the rest, and at a sharp fold. Far things get thinner lines.
export const LINE = { ink: "#2b2440", outline: 2.7, between: 2.0, fold: 1.25 };

// The light, in shares of a color: what reaches the side in shade, a cool violet, and what the sun adds to it. The two
// make 1, so the lit side of a part is exactly its color. half: how much of the sun the middle tone gets. at: how far
// a face is turned to the sun, as a cosine, where the middle tone and the full light begin.
export const TONES = { shade: [0.5, 0.48, 0.66], half: 0.56, at: [0.19, 0.5] };
const SUN = [-7, 12, 11];

// The grounds: calm light fields, from the top of the frame to the bottom, and the floor on each. The first is the
// style's own; kit.style.ground(name) takes another. cover: the plain color of a cover's frame.
export const GROUNDS = {
  sky: { top: "#cfe9f3", low: "#eef5ee", floor: "#e6eddf" },
  cream: { top: "#fbeed3", low: "#fdf7e9", floor: "#f6e7c6" },
  mint: { top: "#cdeee0", low: "#eef8ee", floor: "#d9eedd" },
  blush: { top: "#fbdcd6", low: "#fdf1ea", floor: "#f6ddd2" },
  lilac: { top: "#ddd8f5", low: "#f3f0fb", floor: "#e2dcf2" },
};
export const COVER = "#d9edf3";

// The paints, sRGB: clear, a little warm, and far enough apart that two parts side by side read as two.
export const COLORS = {
  accent: "#ff5a3c",
  // Plain paint.
  red: "#d9364f", orange: "#f8913a", yellow: "#ffcb3d", lime: "#a9d653", green: "#4db36b", teal: "#2fb3a6",
  sky: "#73c9f0", blue: "#3f7fdb", navy: "#3b4c8c", violet: "#8a6fd8", pink: "#f78fb0", white: "#fffdf8",
  cream: "#ffefcf", sand: "#efcf98", wood: "#d2935a", brown: "#94603f", grey: "#b3bdcb", slate: "#66738c", ink: "#3d3557",
  // Growing things and the ground.
  leaf: "#6cc067", grass: "#93d063", soil: "#b07a52", clay: "#db9f68", rock: "#a5a3b8",
  // A body.
  flesh: "#f2857f", bone: "#fbf1dc",
  skin: "#fbcfa8", tan: "#e0a272", umber: "#a86c48", cocoa: "#74473a",
  hair: "#54393a", ginger: "#dc7436", blond: "#f3c761",
  // Cloth.
  soft: "#5f93e3", cloth: "#46598f",
  // What is wrong, or stands in for the real part.
  warn: "#e0223f",
};
// Smooth hard stuff: it takes one crisp patch of light on top of its tones.
export const SHINY = { steel: "#c5d0de", brass: "#f0bb4d", copper: "#e08a5f", enamel: "#fffdf8", rubber: "#4a4463" };

// The liquids a scene can name: the cut face, the surface seen from above, and the line of light along it.
export const LIQUIDS = {
  water: { color: "#6fcaf2", top: "#b4e6fa", opacity: 0.86 },
  oil: { color: "#f2b234", top: "#ffd97a", opacity: 0.92 },
  blood: { color: "#d93a4e", top: "#f07a80", opacity: 0.96 },
  milk: { color: "#fff6e4", top: "#fffdf6", opacity: 1 },
  coffee: { color: "#8a5a3e", top: "#b98660", opacity: 1 },
  slime: { color: "#8fd45a", top: "#c4ee94", opacity: 0.92 },
};

// A live screen: its glass, how bright it shines, and its page in cells, edge to edge. Its look is .screen in look.css.
export const screen = { material: "display", glow: 1, grid: { columns: 6, rows: 6, gutter: 0 }, pane: { top: 96, side: 34, bottom: 34 } };

const linear = (THREE, hex) => new THREE.Color(hex);
const vec3 = (color) => `vec3(${[color.r, color.g, color.b].map((value) => value.toFixed(5)).join(", ")})`;
const num = (value) => value.toFixed(4);

// A ground as a strip from the bottom of the frame to the top, smooth enough to leave no bands.
function field(THREE, { top, low }) {
  const rows = 128;
  const pixels = new Float32Array(rows * 4);
  const [a, b] = [linear(THREE, low), linear(THREE, top)];
  for (let y = 0; y < rows; y++) {
    const p = Math.min(Math.max((y / (rows - 1) - 0.2) / 0.7, 0), 1);
    const color = a.clone().lerp(b, p * p * (3 - 2 * p));
    pixels.set([color.r, color.g, color.b, 1], y * 4);
  }
  const texture = new THREE.DataTexture(pixels, 1, rows, THREE.RGBAFormat, THREE.FloatType);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

// The steps the sun's light falls in.
function steps(THREE) {
  const size = 256;
  const pixels = new Uint8Array(size * 4);
  for (let i = 0; i < size; i++) {
    const facing = ((i + 0.5) / size) * 2 - 1;
    const value = facing < TONES.at[0] ? 0 : facing < TONES.at[1] ? TONES.half : 1;
    pixels.fill(Math.round(value * 255), i * 4, i * 4 + 4);
  }
  const texture = new THREE.DataTexture(pixels, size, 1, THREE.RGBAFormat);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

// Two tones in wide slanted stripes, for a strap.
function stripes(THREE) {
  const size = 32;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const value = (x + y) % 32 < 16 ? 255 : 214;
    pixels.set([value, value, value, 255], (y * size + x) * 4);
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// The patch of light on smooth stuff: one flat lighter shape with a hard edge, where the sun would mirror.
const GLINT = (size) => (shader) => {
  shader.fragmentShader = shader.fragmentShader.replace("#include <opaque_fragment>", `
    #if NUM_DIR_LIGHTS > 0
      vec3 glintWay = normalize(directionalLights[0].direction + normalize(vViewPosition));
      float glint = step(${num(size)}, dot(normal, glintWay)) * step(0.001, reflectedLight.directDiffuse.r + reflectedLight.directDiffuse.b);
      outgoingLight = mix(outgoingLight, vec3(1.0), 0.72 * glint);
    #endif
    #include <opaque_fragment>`);
};

// Clear plastic or glass: the ink line where it turns away from the eye, and a slanted band of white light on it.
function rim(THREE, strength, reflection) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { strength: { value: strength }, reflection: { value: reflection }, ink: { value: new THREE.Color(LINE.ink) } },
    vertexShader: `
      varying vec3 turn, view;
      void main() {
        vec4 p = modelViewMatrix * vec4(position, 1.0);
        turn = normalize(normalMatrix * normal);
        view = -p.xyz;
        gl_Position = projectionMatrix * p;
      }`,
    fragmentShader: `
      uniform float strength, reflection;
      uniform vec3 ink;
      varying vec3 turn, view;
      void main() {
        vec3 n = normalize(turn);
        float away = 1.0 - abs(dot(n, normalize(view)));
        // A flat wall seen at a slant has no edge of its own in it: it is a paler pane.
        bool flatWall = length(fwidth(n)) < 1e-4;
        float line = flatWall ? 0.0 : smoothstep(0.8, 0.86, away) * min(1.0, strength * 1.8);
        float side = dot(n, normalize(vec3(-0.75, 0.25, 0.62)));
        float band = (step(0.93, side) - step(0.985, side) + step(0.992, side)) * float(gl_FrontFacing) * reflection;
        gl_FragColor = vec4(mix(vec3(1.0), ink, line), clamp(max(line, max(0.6 * band, flatWall ? 0.35 * reflection : 0.0)), 0.0, 1.0));
      }`,
  });
}

// The finish: the ink lines over the frame, and the colors as they are.
function createFilm(THREE, key) {
  const scale = 2;
  return {
    passes: 16,
    scale,
    form: true,
    // The sun moves a hair between passes: a shadow's edge is clean, never stair-stepped.
    light([u, v]) {
      key.position.set(SUN[0] + 0.12 * (u - 0.5), SUN[1] + 0.12 * (v - 0.5), SUN[2]).add(key.target.position);
    },
    finish({ shader, pass, shot, form, FORM_GLSL, width, height, cover, sheet }) {
      const RINGS = 6;
      const widest = scale * LINE.outline + 0.8;
      const out = shader(`${FORM_GLSL}
        uniform sampler2D shot, form;
        uniform vec2 size;
        uniform float cover, zoom;
        const vec3 INK = ${vec3(linear(THREE, LINE.ink))};
        vec3 encode(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
        float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
        void main() {
          vec3 c = texture2D(shot, at).rgb;
          vec4 a = texture2D(form, at);
          bool bareA = formDepth(a) <= 0.0;
          float line = 0.0;
          for (int k = 0; k < ${RINGS}; k++) for (int i = 0; i < 16; i++) {
            float turn = (float(i) + 0.5 * float(k)) * 0.392699;
            float r = (float(k) + 1.0) * ${num(widest / RINGS)};
            vec4 b = texture2D(form, at + vec2(cos(turn), sin(turn)) * r / size);
            bool bareB = formDepth(b) <= 0.0;
            if (bareA && bareB) continue;
            float th = 0.0;
            float z = bareA ? formDepth(b) : bareB ? formDepth(a) : min(formDepth(a), formDepth(b));
            if (bareA != bareB) th = ${num(LINE.outline)};
            else {
              float apart = abs(formDepth(a) - formDepth(b)) / z;
              float bend = dot(formNormal(a), formNormal(b));
              if (abs(formPart(a) - formPart(b)) > 0.5) th = apart > 0.03 ? ${num(LINE.outline)} : ${num(LINE.between)};
              else if (apart > 0.018 + 0.08 * (1.0 - max(bend, 0.0))) th = ${num(LINE.between)};
              else if (bend < 0.45) th = ${num(LINE.fold)};
            }
            if (th <= 0.0) continue;
            // Far things get thinner lines, by how many pixels a unit of the scene takes there.
            th *= ${num(scale)} * mix(0.55, 1.0, smoothstep(22.0, 90.0, ${num(height / scale / (2 * Math.tan((13 * Math.PI) / 180)))} * zoom / z));
            line = max(line, smoothstep(th + 0.7, th - 0.7, r));
          }
          vec3 o = encode(mix(c, INK, line));
          o += (noise(gl_FragCoord.xy) + noise(gl_FragCoord.xy + 17.3) - 1.0) * (1.0 - cover) * 1.6 / 255.0;
          gl_FragColor = vec4(o, 1.0);
        }`, { shot: { value: shot }, form: { value: form }, size: { value: new THREE.Vector2(width, height) }, cover: { value: cover ? 1 : 0 }, zoom: { value: 1 } });
      return () => {
        out.uniforms.zoom.value = sheet()?.zoom ?? 1;
        pass(out);
      };
    },
  };
}

// Gives a scene this style's ground, light, and materials.
// frame: the frame's size and the middle of its action area. cover: true for the frame a cover is cut from.
export function dress(THREE, scene, { cover, patch }) {
  const [own] = Object.values(GROUNDS);
  scene.background = cover ? new THREE.Color(COVER) : field(THREE, own);

  // One sun, high on the left and in front, and an even violet light that fills what it doesn't reach.
  const key = new THREE.DirectionalLight(new THREE.Color().setRGB(...TONES.shade.map((value) => 1 - value)), Math.PI);
  key.position.set(...SUN);
  key.castShadow = true;
  key.shadow.mapSize.set(4096, 4096);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 0.1, far: 80 });
  key.shadow.bias = -0.0005;
  key.shadow.normalBias = 0.06;
  scene.add(key, key.target);
  const fill = new THREE.AmbientLight(new THREE.Color().setRGB(...TONES.shade), Math.PI);
  scene.add(fill);

  const gradientMap = steps(THREE);
  const toon = (color, options) => new THREE.MeshToonMaterial({ color, gradientMap, ...options });
  const shiny = (color, options, size = 0.975) => patch(toon(color, options), `toon-glint-${size}`, GLINT(size));
  const flat = (color, options) => new THREE.MeshBasicMaterial({ color, ...options });
  const materials = {};
  for (const [name, color] of Object.entries(COLORS)) materials[name] = toon(color);
  for (const [name, color] of Object.entries(SHINY)) materials[name] = shiny(color);
  const pour = ({ color, opacity }) => ({
    liquid: flat(color, { transparent: true, opacity, depthWrite: false }),
    current: flat("#ffffff", { transparent: true, depthWrite: false }),
  });
  const liquids = Object.fromEntries(Object.entries(LIQUIDS).map(([name, spec]) => [name, pour(spec)]));
  Object.assign(materials, {
    // The part to look at takes the light patch too: it is the crispest thing in the frame.
    accent: shiny(COLORS.accent),
    // Light itself: a lamp, a flame, a glow. No tones, no shade.
    lit: flat("#fff0a3"),
    hot: flat("#ff8a2b"),
    // Steam, smoke, a cloud: white with one pale shade.
    steam: toon("#ffffff", { emissive: "#ffffff", emissiveIntensity: 0.3 }),
    ghost: flat(COLORS.warn, { transparent: true, opacity: 0.36, depthWrite: false }),
    flow: flat("#7a3ff2", { side: THREE.DoubleSide }),
    liquid: liquids.water.liquid,
    current: liquids.water.current,
    print: flat(LINE.ink, { transparent: true, depthWrite: false }),
    display: flat("#ffffff"),
  });

  function webbing(name = "soft") {
    const cloth = materials[name];
    if (!cloth?.isMeshToonMaterial) throw new Error(`Toon has no cloth "${name}". Take any of its paints: ${Object.keys(COLORS).join(", ")}.`);
    const face = cloth.clone();
    face.map = stripes(THREE);
    const selvage = cloth.clone();
    selvage.color.multiplyScalar(0.62);
    return { face, selvage, across: 0.9, along: 0.9 };
  }

  // Clear plastic or glass; closed, before the reveal, a plain pale body.
  function glass({ strength = 0.55, opacity = 0.1, reflection = 1, tint = "#e6f6ff" } = {}) {
    return {
      body: flat(tint, { transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
      edges: rim(THREE, strength, reflection),
      skin: shiny(SHINY.steel, { transparent: true }),
    };
  }

  // People: round and simple, in shapes and with faces of the style's own. See people.js.
  const m = materials;
  const figure = {
    ...PEOPLE,
    parts: peopleParts(THREE, materials),
    person: {
      skin: [m.skin, m.tan, m.umber, m.cocoa],
      top: [m.yellow, m.teal, m.violet, m.pink, m.sky, m.green, m.white, m.red],
      legs: m.navy, shoes: m.ink, hair: [m.hair, m.ginger, m.blond, m.ink, m.grey],
    },
    robot: { body: [m.steel, m.teal, m.yellow, m.enamel], joint: m.slate, screen: m.ink, light: m.lit },
  };
  const surface = { color: own.floor, glow: "#000000", shadow: 0, reach: 2.6, blur: 7, grain: 0, cast: "all", material: toon(own.floor) };
  return { lights: { key, fill }, sun: { light: key }, materials, liquids, glass, webbing, surface, figure, film: createFilm(THREE, key) };
}

// What the builders need of the look: a ground's colors, a texture for its field, and the glint of smooth stuff.
export const grounds = { field, GLINT };
