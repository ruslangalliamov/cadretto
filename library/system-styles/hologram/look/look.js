// The look of Hologram: things of light in the dark. A thing is its edges, thin cold lines with a glow, and its faces,
// faint enough to see through, so what is inside shows behind its shell. The one thing that matters burns white, or in
// one warm color. The solid world calls dress() once for each video, and builders() once for the tools a scene finds in
// kit.style. How a frame is put together is in holo.js, the people are in people.js, the sculpting in sculpt.js.
import { RULE, createHolo } from "./holo.js";
import { PROPORTIONS, WEAR, people } from "./people.js";
import { cap, egg, hollow, noise, sculpt } from "./sculpt.js";

// The hues, in sRGB. Cold ones for things, white and one warm one for what matters, red for what is wrong.
export const HUES = {
  ice: "#5cc4f4", blue: "#3b7cff", teal: "#2fe3c4", violet: "#8f78ff", pale: "#93d2ff",
  white: "#ffffff", ember: "#ff8420", red: "#ff4452",
};

// How a material is drawn. Every one is a hue and these shares:
//   cover    how much of what is behind a face it hides, 0 to 1
//   fill     the face's even light; rim: more of it where the face turns away; scan: the level lines across it
//   line     the light of its edges; fold: of the lines where it bends, against its edges
//   heat     light of its own that spreads, for what burns
//   through  how far it shines through what stands in front of it, 0 to 1
//   both     the far side of its walls is drawn too, as in clear glass
const BASE = { cover: 0.55, fill: 0.055, rim: 0.34, scan: 0.1, line: 0.8, fold: 1, heat: 0, through: 0, both: false };
export const LOOK = {
  // The body of things. The world falls back on steel. The four differ only in hue, so two parts that touch are told apart.
  steel: { hue: "ice" },
  blue: { hue: "blue", fill: 0.09, rim: 0.5, line: 1 },
  teal: { hue: "teal", line: 0.72 },
  violet: { hue: "violet", fill: 0.07, rim: 0.42, line: 0.95 },
  // Quieter and louder than the body.
  dim: { hue: "ice", cover: 0.4, fill: 0.025, rim: 0.14, scan: 0.045, line: 0.3 },
  pale: { hue: "pale", cover: 0.7, fill: 0.16, rim: 0.4, scan: 0.08, line: 0.85 },
  // Hides what is behind it: a hole, a lens, a screen that is off.
  dark: { hue: "ice", cover: 0.93, fill: 0.012, rim: 0.2, scan: 0, line: 0.5 },
  // A skin or a wall seen through, for a part that shell() doesn't suit.
  clear: { hue: "ice", cover: 0.12, fill: 0.014, rim: 0.32, scan: 0.03, line: 0.55, both: true },
  // The one thing to look at: white heat, or the warm one.
  accent: { hue: "white", cover: 0.55, fill: 0.12, rim: 0.6, scan: 0.16, line: 1.4, heat: 0.14, through: 0.8 },
  ember: { hue: "ember", cover: 0.55, fill: 0.16, rim: 0.7, scan: 0.2, line: 1.6, heat: 0.3, through: 0.8 },
  // What is wrong, or stands in for the real part; and where a part was taken away.
  warn: { hue: "red", cover: 0.5, fill: 0.16, rim: 0.55, line: 1.2, heat: 0.18, through: 0.5 },
  ghost: { hue: "red", cover: 0.05, fill: 0.02, rim: 0.4, scan: 0.12, line: 0.7, through: 0.4 },
  // Soft things: no level lines, no hard folds.
  soft: { hue: "blue", cover: 0.7, fill: 0.09, rim: 0.6, scan: 0.05, line: 0.8, fold: 0.5 },
  cloth: { hue: "ice", cover: 0.72, fill: 0.05, rim: 0.42, scan: 0.09, line: 0.75, fold: 0.5 },
  clothBlue: { hue: "blue", cover: 0.72, fill: 0.1, rim: 0.6, scan: 0.1, line: 0.95, fold: 0.5 },
  clothTeal: { hue: "teal", cover: 0.72, fill: 0.045, rim: 0.36, scan: 0.08, line: 0.7, fold: 0.5 },
  clothViolet: { hue: "violet", cover: 0.72, fill: 0.08, rim: 0.5, scan: 0.1, line: 0.9, fold: 0.5 },
  clothPale: { hue: "pale", cover: 0.72, fill: 0.09, rim: 0.4, scan: 0.09, line: 0.8, fold: 0.5 },
  skin: { hue: "pale", cover: 0.74, fill: 0.09, rim: 0.42, scan: 0, line: 0.7, fold: 0.35 },
  hair: { hue: "blue", cover: 0.86, fill: 0.09, rim: 0.5, scan: 0, line: 0.8, fold: 0.4 },
  leaf: { hue: "teal", cover: 0.34, fill: 0.035, rim: 0.4, scan: 0.06, line: 0.55, fold: 0.35 },
  // Light itself: a lamp, a spark, a mark of a pull or a push.
  lit: { hue: "pale", cover: 0.3, fill: 0.5, rim: 0.3, scan: 0, line: 0.9, heat: 0.9, through: 0.7 },
  flow: { hue: "white", cover: 0.2, fill: 0.7, rim: 0, scan: 0, line: 0.6, heat: 0.5, through: 0.6 },
  // Liquid: a body of light with a bright line at its level.
  liquid: { hue: "blue", cover: 0.3, fill: 0.09, rim: 0.36, scan: 0.12, line: 0.85, fold: 0.8 },
  waterPale: { hue: "pale", cover: 0.34, fill: 0.07, rim: 0.3, scan: 0.1, line: 0.7, fold: 0.8 },
  waterTeal: { hue: "teal", cover: 0.32, fill: 0.055, rim: 0.32, scan: 0.1, line: 0.7, fold: 0.8 },
  waterViolet: { hue: "violet", cover: 0.32, fill: 0.09, rim: 0.36, scan: 0.12, line: 0.85, fold: 0.8 },
  // The glass of a screen: it hides what is behind it, and shows its window as light of its own.
  display: { hue: "ice", cover: 0.96, fill: 0.003, rim: 0.03, scan: 0, line: 0 },
};
const shares = (name, over = {}) => ({ ...BASE, ...LOOK[name], ...over });

export const SURFACE = { color: "#000000", glow: "#000000", shadow: 0, reach: 1, blur: 1, grain: 0, cast: true };
// The floor's grid, in units of the scene, or in ten centimetres when the scene gives its scale.
const GRID = { spacing: 34, fine: 0.016, bold: 0.045, pool: 0.014 };

// Screens and window cards. The window is six columns by six rows, edge to edge.
export const screen = { material: "display", glow: 1, grid: { columns: 6, rows: 6, gutter: 0 }, pane: { top: 92, side: 30, bottom: 30 } };

// What builders() needs of the scene dress() lit.
const dressed = new WeakMap();

export function dress(THREE, scene, { cover, patch, metre }) {
  scene.background = new THREE.Color("#000000");
  // Faces are a little brighter toward this light, high on the left in front. It casts no shadow.
  const key = new THREE.DirectionalLight("#ffffff", 1);
  key.position.set(-6, 9, 8);
  scene.add(key, key.target);

  const materials = {};
  for (const [name, { hue }] of Object.entries(LOOK)) {
    // The world draws only their depth; holo.js draws their light.
    const material = new THREE.MeshBasicMaterial({ color: HUES[hue], colorWrite: false });
    material.name = name;
    material.userData.holo = shares(name);
    // What hides nearly nothing doesn't hide a screen or words behind it either.
    if (LOOK[name].cover < 0.4) material.depthWrite = false;
    materials[name] = material;
  }
  for (const name of ["liquid", "waterPale", "waterTeal", "waterViolet"]) materials[name].transparent = true;
  Object.assign(materials.display, { colorWrite: true });
  patch(materials.display, "hologram display", (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <map_fragment>", `
        #ifdef USE_MAP
          vec3 window = texture2D(map, vMapUv).rgb;
          diffuseColor.rgb = window * smoothstep(0.004, 0.05, max(window.r, max(window.g, window.b)));
        #else
          diffuseColor.rgb = vec3(0.0);
        #endif`)
      .replace("#include <tonemapping_fragment>", "")
      .replace("#include <colorspace_fragment>", "");
  });
  // Light the world lays over: words printed on parts, and the running dashes of a liquid.
  const over = (color, strength, key) => patch(new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), key, (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <opaque_fragment>", `gl_FragColor = vec4(diffuseColor.rgb * ${strength.toFixed(2)}, diffuseColor.a);`)
      .replace("#include <tonemapping_fragment>", "")
      .replace("#include <colorspace_fragment>", "");
  });
  materials.print = over("#ffffff", 0.9, "hologram print");
  materials.current = over(HUES.pale, 1.0, "hologram current");
  materials.picture = over("#ffffff", 0.8, "hologram picture");
  // Steam, smoke, cloud, breath: light with no edge, brightest in the middle of a round shape. Lumps of it add up.
  materials.mist = patch(new THREE.MeshBasicMaterial({ color: HUES.pale, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), "hologram mist", (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 mistNormal, mistAt;\nvoid main() {")
      .replace("#include <project_vertex>", "#include <project_vertex>\n  mistNormal = normalMatrix * normal; mistAt = mvPosition.xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying vec3 mistNormal, mistAt;\nvoid main() {")
      .replace("#include <opaque_fragment>", `
        float mid = max(dot(normalize(mistNormal), -normalize(mistAt)), 0.0);
        gl_FragColor = vec4(diffuseColor.rgb * 0.11 * mid * mid * mid, diffuseColor.a);`)
      .replace("#include <tonemapping_fragment>", "")
      .replace("#include <colorspace_fragment>", "");
  });

  const floorShown = { value: 0 };
  const cell = { value: 1 };
  const floor = patch(new THREE.MeshBasicMaterial({ color: HUES.ice, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }), "hologram floor", (shader) => {
    Object.assign(shader.uniforms, { floorShown, cell });
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec3 floorAt;\nvoid main() {")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n  floorAt = (modelMatrix * vec4(position, 1.0)).xyz;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", `varying vec3 floorAt;\nuniform float floorShown, cell;\n${RULE}\nvoid main() {`)
      .replace("#include <opaque_fragment>", `
        vec2 c = floorAt.xz / cell, w = max(fwidth(c), vec2(1e-6));
        // One thinning for both ways, so the cells stay square.
        float wide = max(w.x, w.y);
        float k = log2(max(wide * ${GRID.spacing.toFixed(1)}, 1e-6));
        float gap = exp2(floor(k)), keep = 1.0 - fract(k);
        vec2 g1 = c / gap, g2 = c / (2.0 * gap), g8 = c / (8.0 * gap), g16 = c / (16.0 * gap);
        #define LINES(g, by) max(ruleLine(g.x, w.x / (by), 1.3), ruleLine(g.y, w.y / (by), 1.3))
        float fine = max(LINES(g2, 2.0 * gap), keep * LINES(g1, gap));
        float bold = max(LINES(g16, 16.0 * gap), keep * LINES(g8, 8.0 * gap));
        float light = ${GRID.fine.toFixed(3)} * fine + ${GRID.bold.toFixed(3)} * bold + ${GRID.pool.toFixed(3)} * diffuseColor.a * diffuseColor.a * diffuseColor.a;
        gl_FragColor = vec4(diffuseColor.rgb * light * floorShown, diffuseColor.a);`)
      .replace("#include <tonemapping_fragment>", "")
      .replace("#include <colorspace_fragment>", "");
  });

  // A clear housing: both its walls as faint light with bright edges; closed, a skin of the body's light that hides
  // most of what is inside. hue: one of HUES by its name, in place of the ice.
  function glass({ strength = 0.5, opacity = 0.14, hue = "ice" } = {}) {
    if (!HUES[hue]) throw new Error(`shell() has hue: "${hue}". The style's hues: ${Object.keys(HUES).join(", ")}.`);
    const more = opacity / 0.14;
    const body = new THREE.MeshBasicMaterial({ color: HUES[hue], transparent: true, opacity, depthWrite: false, colorWrite: false });
    body.userData.holo = shares("clear", { cover: Math.min(0.13 * more, 0.8), fill: 0.016 * more, line: 1.2 * strength, full: opacity });
    const edges = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, transparent: true });
    const skin = new THREE.MeshBasicMaterial({ color: HUES[hue], transparent: true, colorWrite: false });
    skin.userData.holo = shares("steel", { cover: 0.9 });
    return { body, edges, skin };
  }

  function webbing(name = "soft") {
    return { face: materials[name].clone(), selvage: materials.dim, across: 1, along: 1 };
  }

  const holo = createHolo(THREE, scene, key, floorShown);
  dressed.set(scene, { holo, hot: materials.accent });
  const { film } = holo;
  const begin = film.before;
  film.before = (tools) => {
    const draw = begin(tools);
    return () => {
      const units = metre();
      cell.value = units === null ? 1 : units / 10;
      draw();
    };
  };

  const m = materials;
  return {
    lights: { key },
    materials,
    glass,
    webbing,
    liquids: Object.fromEntries([["water", "liquid"], ["pale", "waterPale"], ["teal", "waterTeal"], ["violet", "waterViolet"]].map(([name, material]) => [name, { liquid: m[material], current: m.current }])),
    surface: { ...SURFACE, material: floor },
    figure: {
      ...PROPORTIONS,
      robotHead: 0.27,
      wear: WEAR,
      parts: people(THREE),
      person: { skin: [m.skin], top: [m.cloth, m.clothBlue, m.clothTeal, m.clothViolet, m.clothPale], legs: m.clothBlue, shoes: m.pale, hair: [m.hair, m.dark, m.pale] },
      robot: { body: [m.steel, m.pale, m.teal, m.violet], joint: m.blue, screen: m.dark, light: m.lit },
    },
    film,
  };
}

// The style's own tools: they hold no things.
export function builders(kit) {
  const { THREE, scene, materials, easeInOut } = kit;
  const { holo } = dressed.get(scene);
  holo.state.view = kit.view;

  // A thing of soft form, such as an animal, an organ, or a plant: shapes pressed together as clay is. See sculpt.js.
  const clay = (shapes, options) => sculpt(THREE, shapes, options);
  // A tube along points, round at both ends: a pipe, a wire, a branch, a tail. r1: its half thickness at the far end.
  // foot: true cuts its first end flat, for a trunk or a post that stands on something.
  function tube(points, r0, r1 = r0, { segments = 48, around = 20, foot = false } = {}) {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, "centripetal");
    const { normals, binormals, tangents } = curve.computeFrenetFrames(segments, false);
    const ROUND = 6;
    const rings = [];
    // Each ring: where on the curve, how far past its end, how wide, and how much its light faces along the tube.
    if (!foot) for (let i = 0; i < ROUND; i++) rings.push([0, -Math.cos((i / ROUND) * (Math.PI / 2)), Math.sin((i / ROUND) * (Math.PI / 2))]);
    for (let i = 0; i <= segments; i++) rings.push([i, 0, 1]);
    for (let i = ROUND - 1; i >= 0; i--) rings.push([segments, Math.cos((i / ROUND) * (Math.PI / 2)), Math.sin((i / ROUND) * (Math.PI / 2))]);
    const [position, normal, uv, index] = [[], [], [], []];
    const [centre, out] = [new THREE.Vector3(), new THREE.Vector3()];
    rings.forEach(([i, past, wide], row) => {
      curve.getPointAt(i / segments, centre);
      const r = r0 + ((r1 - r0) * i) / segments;
      for (let j = 0; j <= around; j++) {
        const a = (j / around) * Math.PI * 2;
        out.copy(normals[i]).multiplyScalar(-Math.cos(a) * wide).addScaledVector(binormals[i], Math.sin(a) * wide).addScaledVector(tangents[i], past);
        position.push(centre.x + out.x * r, centre.y + out.y * r, centre.z + out.z * r);
        normal.push(out.x, out.y, out.z);
        uv.push(row / (rings.length - 1), j / around);
        if (row && j) {
          const [p, q] = [(row - 1) * (around + 1) + j - 1, row * (around + 1) + j - 1];
          index.push(p, q, p + 1, q, q + 1, p + 1);
        }
      }
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(normal, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geometry.setIndex(index);
    geometry.userData.kit = true;
    return geometry;
  }
  // Makes a group of shapes one body, as a figure is: an animal of a trunk, legs, and a tail. The ends of its shapes
  // inside one another don't show, and shapes of one material run together with no line at a joint.
  function joined(group) {
    group.userData.joined = true;
    const firsts = new Map();
    group.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (firsts.has(mesh.material)) mesh.userData.partOf = firsts.get(mesh.material);
      else firsts.set(mesh.material, mesh);
    });
    return group;
  }
  // Opens a thing into its layers: each of the parts goes along the way by its place in the list, from where it stands
  // when this is first called. open: 0 together, 1 apart. gap: how far each stands from the one before.
  const homes = new WeakMap();
  function apart(parts, { along = [0, 1, 0], gap = 1, open = 1, from = 0 } = {}) {
    parts.forEach((part, i) => {
      if (!homes.has(part)) homes.set(part, part.position.clone());
      const by = (i - from) * gap * open;
      const home = homes.get(part);
      part.position.set(home.x + along[0] * by, home.y + along[1] * by, home.z + along[2] * by);
    });
  }
  // Brings a thing up out of nothing, from its foot to its top: its lines first, then its faces, then all its light.
  const appear = (what, t, at, over = 1.2) => kit.drawn(what, { lines: easeInOut(at, at + over * 0.7, t), shade: easeInOut(at + over * 0.25, at + over * 0.9, t), color: easeInOut(at + over * 0.6, at + over, t) });
  // Sets a part alight, or lets it cool: how, from 0, its own material, to 1, a hot one: "ember" or "accent". Every
  // mesh in the part gets a material of its own the first time.
  const cold = new WeakMap();
  const mixed = new THREE.Color();
  function burn(part, how, hot = "ember") {
    const to = materials[hot];
    part.traverse((mesh) => {
      if (!mesh.isMesh || !(mesh.material.userData.holo || cold.has(mesh))) return;
      if (!cold.has(mesh)) {
        cold.set(mesh, mesh.material);
        mesh.material = mesh.material.clone();
      }
      const from = cold.get(mesh);
      const now = mesh.material.userData.holo;
      for (const name of ["cover", "fill", "rim", "scan", "line", "heat", "through"]) now[name] = from.userData.holo[name] + (to.userData.holo[name] - from.userData.holo[name]) * how;
      mesh.material.color.copy(mixed.copy(from.color).lerp(to.color, how));
    });
  }
  // A material of the style with some of its shares changed, such as a cover: see LOOK above.
  function tuned(name, change) {
    if (!materials[name]?.userData.holo) throw new Error(`The style has no material "${name}" to tune.`);
    const { hue, ...rest } = change;
    const made = materials[name].clone();
    made.userData.holo = { ...materials[name].userData.holo, ...rest };
    if (hue) made.color.set(HUES[hue] ?? hue);
    return made;
  }
  return { HUES, clay, cap, egg, hollow, noise, tube, joined, apart, appear, burn, tuned };
}
