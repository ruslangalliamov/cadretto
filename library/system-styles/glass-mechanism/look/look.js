// The look of Glass Mechanism: the studio light, the backdrop, the metals, and the glass.
// The solid world calls dress() once for each video. Everything is seeded, so every frame can be drawn on its own.

// The studio that the metal reflects. Metal shows only what it reflects: the broad light below
// gives large curved surfaces their gradient, and these panels add crisp lines along shafts, springs,
// and edges. The camera usually looks from +z, a little above.
// at: the direction to the panel's middle. width, height: half sizes, as tangents of the angle.
// soft: how soft the edges are. fade: brightness at the bottom and at the top of the panel.
export const STUDIO = [
  // A wide soft box behind the object, low above the horizon. Top faces and upper edges reflect it,
  // so they get a gradient from bright at the back to dark at the front.
  { at: [0, 0.45, -1], width: 1.1, height: 0.38, power: 1.4, color: [1, 0.97, 0.93], soft: 0.45, fade: [0.25, 1] },
  // A cool strip right and behind: a bright edge that lifts the object off the background.
  { at: [0.92, 0.15, -0.4], width: 0.14, height: 1.0, power: 3, color: [0.76, 0.87, 1], soft: 0.3, fade: [0.5, 1] },
  // A warm strip left and behind, weaker, for the other edge.
  { at: [-0.92, 0.08, -0.38], width: 0.12, height: 0.85, power: 1.6, color: [1, 0.85, 0.66], soft: 0.3, fade: [0.5, 1] },
  // A narrow strip front right: a highlight line along shafts, springs, and other round parts.
  { at: [0.78, 0.12, 0.62], width: 0.07, height: 0.8, power: 1.6, color: [1, 1, 1], soft: 0.35, fade: [0.6, 1] },
];

// The broad light under the panels: a bright floor and two large warm and cool areas below the horizon.
// It gives large curved surfaces their gradient from light to dark and keeps flat steel readable.
function broadLight(dir) {
  const u = Math.atan2(dir[2], dir[0]) / (Math.PI * 2) + 0.5;
  const v = Math.asin(Math.min(Math.max(dir[1], -1), 1)) / Math.PI + 0.5;
  const warm = Math.exp(-(((u - 0.16) / 0.07) ** 4) - ((v - 0.3) / 0.14) ** 4) * 6;
  const cool = Math.exp(-(((u - 0.66) / 0.05) ** 4) - ((v - 0.36) / 0.2) ** 4) * 3.4;
  const top = Math.exp(-(((v - 0.1) / 0.09) ** 2)) * 1.1;
  const base = 0.14 + 0.16 * Math.max(0, Math.cos(v * Math.PI));
  return [base + warm + cool * 0.62 + top, base + warm * 0.84 + cool * 0.82 + top, base + warm * 0.62 + cool + top];
}

const soften = (value, soft) => {
  const p = Math.min(Math.max((1 - value) / soft, 0), 1);
  return p * p * (3 - 2 * p);
};

// Radiance of the studio in a direction, as [r, g, b].
export function studioLight(dir, panels = STUDIO, { broad = true } = {}) {
  const out = broad ? broadLight(dir) : [0, 0, 0];
  for (const panel of panels) {
    const length = Math.hypot(...panel.at);
    const a = panel.at.map((value) => value / length);
    const facing = dir[0] * a[0] + dir[1] * a[1] + dir[2] * a[2];
    if (facing <= 0.05) continue;
    // Axes on the panel: right is level, up is as close to world up as the panel allows.
    let right = [a[2], 0, -a[0]];
    const size = Math.hypot(...right);
    if (size < 1e-3) right = [1, 0, 0];
    else right = right.map((value) => value / size);
    const up = [right[1] * a[2] - right[2] * a[1], right[2] * a[0] - right[0] * a[2], right[0] * a[1] - right[1] * a[0]];
    const x = (dir[0] * right[0] + dir[1] * right[1] + dir[2] * right[2]) / facing / panel.width;
    const y = (dir[0] * up[0] + dir[1] * up[1] + dir[2] * up[2]) / facing / panel.height;
    const mask = soften(Math.abs(x), panel.soft) * soften(Math.abs(y), panel.soft);
    if (!mask) continue;
    const [bottom, top] = panel.fade ?? [1, 1];
    const level = panel.power * mask * (bottom + (top - bottom) * Math.min(Math.max((y + 1) / 2, 0), 1));
    for (let c = 0; c < 3; c++) out[c] += level * panel.color[c];
  }
  return out;
}

function studio(THREE) {
  const width = 1024;
  const height = 512;
  const pixels = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    // Rows run from the floor (first row) to the ceiling, as three.js reads equirectangular maps.
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const lon = ((x + 0.5) / width - 0.5) * Math.PI * 2;
      const dir = [Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)];
      const [r, g, b] = studioLight(dir);
      const i = (y * width + x) * 4;
      pixels[i] = r;
      pixels[i + 1] = g;
      pixels[i + 2] = b;
      pixels[i + 3] = 1;
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

// The backdrop behind the scene: dark graphite with a wide soft light behind the action area,
// so wide shots sit in a studio instead of in empty black. It stays fixed to the frame, so the light
// is always behind the camera's target. Its colors match the cover's, so the cover blends with it.
// stops: [distance from the middle of the light, sRGB color]. noise: the grain, in color levels.
export const BACKDROP = {
  radius: [720, 920],
  stops: [
    [0, [34, 43, 58]],
    [0.55, [15, 20, 28]],
    [1, [6, 8, 12]],
  ],
  noise: 1.2,
};

// The surface under the object: its color, its own light, how dark its contact shadow is, how far above
// the floor a part still casts it, and how soft it is, in texels of the shadow's 512 x 512 picture.
// glow is the floor's own soft light, brightest under the object, like the light on the backdrop.
export const SURFACE = { color: "#1c222c", glow: "#1b222d", shadow: 0.9, reach: 2.5, blur: 3.5 };

// One texel for each pixel of the video, with a faint fixed grain. Without the grain, the dark
// gradient breaks into visible bands, and the apps' compression makes the bands worse.
function backdrop(THREE, frame, { radius, stops, noise } = BACKDROP) {
  const { width, height } = frame.FRAME;
  const pixels = new Uint8Array(width * height * 4);
  let state = 2463534242;
  const random = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
  for (let y = 0; y < height; y++) {
    // Texture rows run from the bottom of the frame up.
    const row = (height - 1 - y) * width;
    for (let x = 0; x < width; x++) {
      const distance = Math.min(Math.hypot((x - width / 2) / radius[0], (y - frame.ACTION_CENTER) / radius[1]), 1);
      const k = distance < stops[1][0] ? 0 : 1;
      const [from, low] = stops[k];
      const [to, high] = stops[k + 1];
      const p = (distance - from) / (to - from);
      const eased = p * p * (3 - 2 * p);
      // Two random numbers make a triangular spread, the usual grain against banding.
      const grain = (random() + random() - 1) * noise;
      const i = (row + x) * 4;
      for (let c = 0; c < 3; c++) pixels[i + c] = Math.round(low[c] + (high[c] - low[c]) * eased + grain);
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  return texture;
}

// The brushing lines of brushed metal: each row of the map makes the surface a little rougher or smoother.
// The rows are fine and differ only slightly, so a large flat face, such as a door, reads as satin lines.
// Wide rows that differ a lot read as smudges there.
function brushed(THREE) {
  const width = 512;
  const height = 256;
  const pixels = new Uint8Array(width * height * 4);
  let state = 12345;
  const random = () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let y = 0; y < height; y++) {
    const row = random();
    for (let x = 0; x < width; x++) {
      const value = Math.round(172 + 22 * row + 12 * random());
      const i = (y * width + x) * 4;
      pixels[i] = value;
      pixels[i + 1] = value;
      pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(0.3, 1.6);
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

// The weave of webbing: herringbone ribs, mirrored about the middle of each repeat, with fine threads
// along them. It tints the soft material, so the darker ribs are a shade of the same color.
function herringbone(THREE, contrast) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const half = x < size / 2 ? x : size - 1 - x;
      const rib = (y + half) % 16 < 8 ? 1 : contrast;
      const thread = 0.96 + 0.04 * (x % 4 < 2 ? 1 : 0);
      const value = Math.round(255 * rib * thread);
      const i = (y * size + x) * 4;
      pixels[i] = value;
      pixels[i + 1] = value;
      pixels[i + 2] = value;
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, size, size, THREE.RGBAFormat);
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

// The studio's narrow light strips alone, on black, for glass to reflect. A clear housing seen at a glancing
// angle would otherwise mirror the bright floor into a white haze over the mechanism, and the wide soft box
// into a white band across a flat top. Stored as 8-bit color divided by STRIPS_SCALE, small and soft enough
// to read in one lookup.
const STRIPS_SCALE = 4;
const GLASS_PANELS = STUDIO.slice(1);
// The brightest a reflection on glass gets, in output brightness from 0 to 1. A strip mirrored along a whole
// flat face, such as a door's edge in a close shot, stays a pale line and never outshines the gold accent.
const GLASS_PEAK = 0.4;
function strips(THREE) {
  const width = 512;
  const height = 256;
  const pixels = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    // Rows run from the floor (first row) to the ceiling, as in studio().
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const lon = ((x + 0.5) / width - 0.5) * Math.PI * 2;
      const dir = [Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)];
      const light = studioLight(dir, GLASS_PANELS, { broad: false });
      const i = (y * width + x) * 4;
      for (let c = 0; c < 3; c++) pixels[i + c] = Math.round(Math.min(light[c] / STRIPS_SCALE, 1) * 255);
      pixels[i + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.UnsignedByteType);
  texture.colorSpace = THREE.NoColorSpace;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

// The glass of a clear housing. Its bright edges glow where the surface turns away from the camera, so the
// outline reads against the dark backdrop. Its front faces also reflect the studio's light strips, faint
// where they face the camera and strong at a glancing angle, as real glass does. Both only add light, so
// the mechanism inside stays clear.
function rim(THREE, color, strength, power, map, reflection) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      tint: { value: new THREE.Color(color) },
      strength: { value: strength },
      power: { value: power },
      studio: { value: map },
      reflection: { value: reflection * STRIPS_SCALE },
      peak: { value: GLASS_PEAK },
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
      uniform float peak;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vec3 n = normalize(vNormal);
        vec3 v = normalize(vView);
        float facing = abs(dot(n, v));
        float fresnel = pow(1.0 - facing, power);
        vec3 shine = vec3(0.0);
        if (gl_FrontFacing && reflection > 0.0) {
          // The view ray bounced off the surface, turned from view space into world space.
          vec3 bounce = normalize((vec4(reflect(-v, n), 0.0) * viewMatrix).xyz);
          vec2 uv = vec2(atan(bounce.z, bounce.x) * 0.15915494 + 0.5, asin(clamp(bounce.y, -1.0, 1.0)) * 0.31830989 + 0.5);
          float glass = 0.04 + 0.96 * pow(1.0 - facing, 5.0);
          gl_FragColor = vec4(texture2D(studio, uv).rgb * glass * reflection, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          shine = min(gl_FragColor.rgb, vec3(peak));
        }
        gl_FragColor = vec4(tint * fresnel * fresnel * strength + shine, 1.0);
      }
    `,
  });
}

// The solid skin of a housing, shown until the video goes inside the object.
export const CASE = { color: "#8f99a6", roughness: 0.4 };

// Cloth and webbing. Webbing carries a herringbone weave and a darker selvage along each edge.
// across: how many times the weave repeats over each unit of a strap's width. along: over each unit of its length.
// contrast: how dark the weave's darker ribs are. selvage: how dark the edges are. Both as a share of the color.
export const SOFT = { color: "#c2a878", across: 1.7, along: 0.56, contrast: 0.87, selvage: 0.38 };

// Liquid: a deep violet, a little see-through, with a soft sheen and a faint glow in its own color, so a thin
// column reads on a phone. opacity: how see-through. reflect: how strongly it reflects the studio. glow: how
// much it lights itself. flow: how much lighter than the liquid the running dashes of its flow are.
export const LIQUID = { color: "#7f45ff", opacity: 0.8, roughness: 0.3, clearcoat: 0.2, reflect: 0.35, glow: 0.08, flow: 0.55 };

// The liquids a scene can name, as in life: what flows in its object. Each is drawn as LIQUID is, in its own color,
// and none takes a color that shows a role. A scene that names none gets LIQUID, a liquid of no kind in particular.
export const LIQUIDS = {
  // Water: a clear cool blue with a strong reflection of the studio. Paler, it reads as an empty vessel on the dark.
  water: { color: "#5f9fe0", opacity: 0.55, roughness: 0.05, clearcoat: 0.6, reflect: 0.9, glow: 0.06, flow: 0.6 },
  // Oil: a deep amber, darker and browner than the gold accent, with a glossy sheen.
  oil: { color: "#b8650e", opacity: 0.84, roughness: 0.1, clearcoat: 0.5, reflect: 0.6, glow: 0.1, flow: 0.5 },
  // Blood: a deep red, darker than the red of a warning and not glowing as it does, nearly opaque.
  blood: { color: "#8e0c1c", opacity: 0.92, roughness: 0.2, clearcoat: 0.4, reflect: 0.45, glow: 0.1, flow: 0.45 },
};

// The cloths a scene can name, besides soft: webbing and fabric in the colors they have in life, each matte and
// never a metal, in tones that keep the gold the one saturated warm color. strap() weaves them as it weaves soft.
// roughness: below soft's for a synthetic sheen. contrast and selvage: as in SOFT.
export const CLOTHS = {
  clothBlack: { color: "#2b2e33", roughness: 0.7, contrast: 0.72, selvage: 0.6 },
  clothGrey: { color: "#7b8089", roughness: 0.8, contrast: 0.82, selvage: 0.5 },
  clothNavy: { color: "#2e4370", roughness: 0.78, contrast: 0.78, selvage: 0.55 },
  clothOrange: { color: "#c4622a", roughness: 0.8, contrast: 0.84, selvage: 0.5 },
  clothWhite: { color: "#e2ded4", roughness: 0.88, contrast: 0.86, selvage: 0.72 },
  clothOlive: { color: "#66653f", roughness: 0.85, contrast: 0.8, selvage: 0.5 },
};

// Plastics: molded parts and cases, satin with a soft coat. Paints: enamel over metal, under a glossy coat.
// Deep, slightly quiet colors, and none of red, gold, or turquoise, which show a role.
export const PLASTICS = {
  plasticWhite: "#e4e1da",
  plasticBlack: "#1f2227",
  plasticGrey: "#7d848e",
  plasticBlue: "#2c5aa0",
  plasticGreen: "#2f6a4e",
};
export const PAINTS = {
  paintBlue: "#22487f",
  paintGreen: "#2b5a3d",
  paintBlack: "#1c1e22",
  paintCream: "#d8cdb4",
};

// Gives a scene this style's backdrop, light, and materials.
// frame: the frame's size and the middle of its action area. cover: true for the frame a cover is cut from.
export function dress(THREE, scene, { frame, cover }) {
  // The frame a cover is cut from keeps a plain dark background, so the cover shows only the object.
  scene.background = cover ? new THREE.Color("#090c12") : backdrop(THREE, frame);
  scene.environment = studio(THREE);
  scene.environmentIntensity = 0.9;

  const key = new THREE.SpotLight("#ffe6c6", 620, 0, 0.42, 0.6);
  key.position.set(-6, 9, 11);
  key.target.position.set(0, 1, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0002;
  scene.add(key, key.target);
  const back = new THREE.DirectionalLight("#a9c8ff", 2.2);
  back.position.set(7, 5, -8);
  scene.add(back);

  // Liquid: never a metal, and none of the colors that show a role. Its running dashes are its own color, lighter,
  // unlit, so they read the same from every side, and never turquoise, which is the color of a force.
  function pour(spec) {
    return {
      liquid: new THREE.MeshPhysicalMaterial({
        color: spec.color, metalness: 0, roughness: spec.roughness, clearcoat: spec.clearcoat, clearcoatRoughness: 0.05,
        envMapIntensity: spec.reflect, emissive: spec.color, emissiveIntensity: spec.glow,
        transparent: true, opacity: spec.opacity, depthWrite: false,
      }),
      current: new THREE.MeshBasicMaterial({ color: new THREE.Color(spec.color).lerp(new THREE.Color("#ffffff"), spec.flow), toneMapped: false, transparent: true, depthWrite: false }),
    };
  }
  const own = pour(LIQUID);

  const materials = {
    // Brass: a paler, cooler yellow than the gold accent, with a satin sheen, so gold stays the one
    // saturated warm color in the frame.
    brass: new THREE.MeshStandardMaterial({ color: "#d8b86e", metalness: 1, roughness: 0.32 }),
    // Copper: a second warm metal, redder than brass, with the same finish. Two brass parts that touch or
    // overlap in the frame read as one part; in copper the one behind reads apart, on a phone as well.
    copper: new THREE.MeshStandardMaterial({ color: "#c88a5c", metalness: 1, roughness: 0.32 }),
    // Polished steel: the brightest metal, with no clear coat and a finish soft enough that the studio's
    // strips show as one broad highlight. A mirror finish or a clear coat draws bright rings and a pale
    // outline on balls and thick pins, and they read as glass.
    nickel: new THREE.MeshStandardMaterial({ color: "#d2d8df", metalness: 1, roughness: 0.22 }),
    steel: new THREE.MeshStandardMaterial({ color: "#8e98a6", metalness: 1, roughness: 0.34 }),
    brushed: new THREE.MeshStandardMaterial({ color: "#d3d8df", metalness: 1, roughness: 0.62, roughnessMap: brushed(THREE) }),
    // The warm accent: a saturated gold that glows a little, so it reads as gold from every side,
    // polished under a clear coat, so its highlights are the crispest in the frame.
    accent: new THREE.MeshPhysicalMaterial({ color: "#ffbf45", metalness: 1, roughness: 0.22, emissive: "#a8650f", emissiveIntensity: 0.45, clearcoat: 1, clearcoatRoughness: 0.03 }),
    // A darker, duller brass for the body around an accented part, so the accent stands out.
    bronze: new THREE.MeshStandardMaterial({ color: "#8c7444", metalness: 1, roughness: 0.34 }),
    // Blued steel: a quiet dark blue for the main moving part, so the parts that ride on it read apart
    // from it while none of them is gold.
    blued: new THREE.MeshStandardMaterial({ color: "#48608a", metalness: 0.9, roughness: 0.4 }),
    // Cloth and webbing: matte and warm, with no metal shine.
    soft: new THREE.MeshStandardMaterial({ color: SOFT.color, metalness: 0, roughness: 0.92 }),
    // Rubber: dark graphite, never a metal, with a sheen soft enough to show a round shape without turning
    // glossy. In the warm color of cloth a tyre or a hose reads as brass, and a seal on brass disappears.
    rubber: new THREE.MeshStandardMaterial({ color: "#2c2f34", metalness: 0, roughness: 0.55 }),
    // What would go wrong: an imagined part that stands in for a real one. A red that glows a little, as
    // the gold accent does, so it reads as red from every side.
    warn: new THREE.MeshPhysicalMaterial({ color: "#ff5a3c", metalness: 1, roughness: 0.26, emissive: "#b3200c", emissiveIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.05 }),
    // What is missing: a see-through red shape where a part was taken away. Unlit, so it is the same red
    // from every side.
    ghost: new THREE.MeshBasicMaterial({ color: "#ff5a3c", toneMapped: false, transparent: true, opacity: 0.62, depthWrite: false }),
    // What pulls or pushes: the marks of a force. Unlit, so they are the same turquoise from every side.
    flow: new THREE.MeshBasicMaterial({ color: "#43e0d4", toneMapped: false, side: THREE.DoubleSide }),
    // Liquid in a clear vessel, a channel, or a pipe, and the running dashes that show it flowing.
    liquid: own.liquid,
    current: own.current,
  };
  // The cloths, plastics, and paints a scene can name.
  for (const [name, cloth] of Object.entries(CLOTHS)) materials[name] = new THREE.MeshStandardMaterial({ color: cloth.color, metalness: 0, roughness: cloth.roughness });
  for (const [name, color] of Object.entries(PLASTICS)) materials[name] = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.3 });
  for (const [name, color] of Object.entries(PAINTS)) materials[name] = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.06 });
  const liquids = Object.fromEntries(Object.entries(LIQUIDS).map(([name, spec]) => [name, pour(spec)]));

  // Webbing: the soft material, or the cloth a scene names, with its weave, and a darker shade of it for the selvage
  // along each edge. Each strap gets its own, because the weave travels with it.
  function webbing(name) {
    const cloth = name === undefined || name === "soft" ? SOFT : CLOTHS[name];
    if (!cloth) throw new Error(`Glass Mechanism has no cloth "${name}". Its cloths: soft, ${Object.keys(CLOTHS).join(", ")}.`);
    const base = materials[name ?? "soft"];
    const face = base.clone();
    face.map = herringbone(THREE, cloth.contrast);
    const selvage = base.clone();
    selvage.color.multiplyScalar(cloth.selvage);
    return { face, selvage, across: SOFT.across, along: SOFT.along };
  }

  // Clear housing: a faint body with bright edges, so the mechanism stays readable. Its front faces reflect
  // the studio's light strips, as glass does; reflection scales that, and 0 turns it off.
  let panels = null;
  function glass({ edge = "#c4d8f2", strength = 0.62, tint = "#8fa6c2", power = 3.6, opacity = 0.035, reflection = 1 } = {}) {
    panels ??= strips(THREE);
    return {
      body: new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }),
      edges: rim(THREE, edge, strength, power, panels, 2 * reflection),
      // The housing before the video goes inside: satin machined metal, a shade darker than the parts.
      skin: new THREE.MeshStandardMaterial({ color: CASE.color, metalness: 1, roughness: CASE.roughness, transparent: true }),
    };
  }

  return { lights: { key, back }, materials, glass, webbing, liquids, surface: { ...SURFACE, grain: BACKDROP.noise } };
}
