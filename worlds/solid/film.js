// The film: how a frame is made when the style's look asks for more than one sharp pass. The look says it in the
// film field of what dress() returns. A look without one is drawn in one pass straight to the screen.
//
// With a film the world draws each frame many times and averages the passes. Each pass looks through another point
// of the lens, at another moment while the shutter is open, under lights the look may move a little: the average is
// depth of field, motion blur, soft shadows, and smooth edges. Then the frame is finished: graded by the world, or
// by the look itself. The film's fields, all optional:
//   passes     how many times a frame is drawn, 1 to 256. 64 by default
//   aperture   the radius of the lens, in units of the scene. 0, the default, keeps everything sharp. A shot can
//              name its own. What is in focus: the camera's target, unless the scene names another point
//   shutter    how much of a frame's time the shutter is open, 0 to 1. 0, the default, is no motion blur. A pass
//              never reaches over a cut
//   light(u)   called before each pass with four numbers from 0 to 1 that cover their ranges evenly: move a light by
//              them, and its shadows come out soft
//   scale      how many times the frame's size the picture is drawn at: 1, or 2, the default for one pass
//   form       true: the world also draws what the parts' shapes are, for outlines and shade in corners: a texture
//              with each point's normal, its part, and how far it is from the camera
//   drawn      true: the world also says how far each part is drawn, when a scene draws its parts stroke by stroke with
//              drawn(): a texture a look's materials and its finish read. It asks for the form too
//   grade      { exposure, tone, contrast, bloom, vignette, grain }, how the world finishes the frame: tone is "film",
//              "neutral", or "none", bloom and vignette are from 0 to 1, grain is in color levels
//   before     before(tools) returns draw(), called once the form is drawn and before the passes, and before the
//              world draws what a mirroring floor mirrors
//   finish     finish(tools) returns draw(), called after the passes in place of the grade: it draws tools.shot to the
//              screen. tools are listed at createFilm's end
// On the frame a cover is cut from the grade leaves out the vignette and the grain, so the ground stays one color.
// A finish of the look's own does the same when tools.cover is true.

const FRAMES_PER_SECOND = 30;
const DEFAULTS = { passes: 64, aperture: 0, shutter: 0, form: false, drawn: false };
const GRADE = { exposure: 1, tone: "film", contrast: 0, bloom: 0, vignette: 0, grain: 0 };
const TONES = { none: 0, film: 1, neutral: 2 };
// No single pass counts for more than this: a speck of light far brighter than white would stay as a dot.
const BRIGHTEST = 12;
// How many passes the scene checks look through: enough for the light, cheap enough for a whole video.
export const CHECK_PASSES = 8;

// The film's fields, checked and filled in. null for a look without a film.
export function readFilm(film) {
  if (!film) return null;
  const number = (name, value, least, most) => {
    if (typeof value !== "number" || !(value >= least && value <= most)) throw new Error(`The look's film has ${name}: ${value}. Give a number from ${least} to ${most}.`);
    return value;
  };
  const read = { ...DEFAULTS, ...film };
  read.passes = Math.round(number("passes", read.passes, 1, 256));
  read.form = Boolean(read.form || read.drawn);
  number("aperture", read.aperture, 0, 100);
  number("shutter", read.shutter, 0, 1);
  read.scale = number("scale", film.scale ?? (read.passes > 1 ? 1 : 2), 1, 2);
  read.grade = { ...GRADE, ...film.grade };
  for (const [name, most] of [["exposure", 100], ["contrast", 1], ["bloom", 1], ["vignette", 1], ["grain", 20]]) number(`grade.${name}`, read.grade[name], 0, most);
  if (!(read.grade.tone in TONES)) throw new Error(`The look's film has grade.tone: "${read.grade.tone}". Give ${Object.keys(TONES).map((tone) => `"${tone}"`).join(", ")}.`);
  for (const name of ["light", "before", "finish"]) if (film[name] !== undefined && typeof film[name] !== "function") throw new Error(`The look's film has ${name}, which is not a function.`);
  return read;
}

// Numbers that cover 0 to 1 evenly, however many are taken: the same for the same pass of any frame.
const halton = (index, base) => {
  let share = 1;
  let sum = 0;
  for (let i = index; i > 0; i = Math.floor(i / base)) {
    share /= base;
    sum += share * (i % base);
  }
  return sum;
};
// A point of a disk of radius 1, evenly over its area.
const disk = (u, v) => [Math.sqrt(u) * Math.cos(2 * Math.PI * v), Math.sqrt(u) * Math.sin(2 * Math.PI * v)];

// GLSL that reads the form: formNormal() is the point's normal in the world, formPart() the number of its part, and
// formDepth() how far in front of the camera it is. Where nothing solid stands, formDepth() is 0.
export const FORM_GLSL = `
vec3 formNormal(vec4 form) {
  vec3 n = vec3(form.xy, 1.0 - abs(form.x) - abs(form.y));
  float back = max(-n.z, 0.0);
  n.xy += vec2(n.x >= 0.0 ? -back : back, n.y >= 0.0 ? -back : back);
  return normalize(n);
}
float formPart(vec4 form) { return form.z; }
float formDepth(vec4 form) { return form.w; }
`;

// GLSL that reads what is drawn: how far a part's lines, its shade, and its color are, from 0 to 1, and drawnWay(),
// how far along the strokes' way the point stands, from 0 at the part's top left to 1 at its bottom right. Strokes
// that grow show a point once they are past it.
export const DRAWN_GLSL = `
float drawnLines(vec4 drawn) { return drawn.r; }
float drawnShade(vec4 drawn) { return drawn.g; }
float drawnColor(vec4 drawn) { return drawn.b; }
float drawnWay(vec4 drawn) { return drawn.a; }
`;

// What the form leaves out, as the scene checks do: clear glass, liquid, force marks, words printed on parts, the
// floor, the air, and everything see-through. A housing's solid skin counts while it hides what is inside.
function inForm(THREE, node) {
  if (node.userData.mark || node.userData.liquid || node.userData.surface) return false;
  const material = Array.isArray(node.material) ? node.material[0] : node.material;
  if (!material || material.visible === false) return false;
  if (node.userData.shell) return Boolean(node.userData.skin) && material.opacity > 0.5;
  if (material.blending === THREE.AdditiveBlending || material.transmission > 0) return false;
  return !material.transparent || material.opacity >= 0.9 || Boolean(node.userData.throughLiquid);
}

// Draws frames on film. poseWorld(t) poses the scene and its camera.
export function createFilm({ THREE, renderer, kit, film, frame, timing, poseWorld }) {
  const { scene, camera, view } = kit;
  const cover = Boolean(timing.cover);
  const scale = film.scale;
  const width = Math.round(frame.FRAME.width * scale);
  const height = Math.round(frame.FRAME.height * scale);
  const gl = renderer.getContext();
  for (const name of ["EXT_color_buffer_float", "EXT_color_buffer_half_float", "OES_texture_float_linear"]) gl.getExtension(name);
  // Averaging in full precision needs blending of it: where the machine has none, half is enough.
  const FINE = gl.getExtension("EXT_float_blend") && gl.getExtension("OES_texture_float_linear") ? THREE.FloatType : THREE.HalfFloatType;

  const target = (w, h, options = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, ...options });
  // One pass is drawn straight into the shot, with its edges smoothed by the graphics card.
  const single = film.passes === 1;
  const one = target(width, height, { depthBuffer: true, samples: single ? 4 : 0 });
  const sum = single ? null : target(width, height, { type: FINE });
  const shot = (single ? one : sum).texture;
  const form = film.form ? target(width, height, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, ...(film.drawn ? { count: 2 } : {}) }) : null;

  const sheet = new THREE.Scene();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  sheet.add(quad);
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  // A material that draws over the whole frame. Its fragment shader reads vec2 at, 0 to 1 over the frame.
  const shader = (fragmentShader, uniforms = {}, options = {}) =>
    new THREE.ShaderMaterial({ vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: `varying vec2 at;\n${fragmentShader}`, uniforms, depthTest: false, depthWrite: false, toneMapped: false, ...options });
  const pass = (material, to = null) => {
    quad.material = material;
    renderer.setRenderTarget(to);
    renderer.render(sheet, flat);
  };

  const add = shader(`uniform sampler2D shot; uniform float share; void main() { gl_FragColor = vec4(clamp(texture2D(shot, at).rgb, 0.0, ${BRIGHTEST.toFixed(1)}) * share, 1.0); }`, { shot: { value: one.texture }, share: { value: 1 } },
    { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor });

  // ---- The form: every solid mesh in a material of its own that writes its normal, its number, and its depth. The
  // numbers follow the order the scene was built in, so every worker gives a part the same one.
  const formMaterials = new Map();
  const nothing = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const FORM_VERTEX = `
    #include <common>
    varying vec3 formN;
    varying float formZ;
    void main() {
      #include <beginnormal_vertex>
      #include <defaultnormal_vertex>
      #include <begin_vertex>
      #include <project_vertex>
      formN = transformedNormal;
      formZ = -mvPosition.z;
    }`;
  const FORM_FRAGMENT = `
    uniform float part;
    varying vec3 formN;
    varying float formZ;
    void main() {
      vec3 n = normalize(gl_FrontFacing ? formN : -formN);
      n = normalize((vec4(n, 0.0) * viewMatrix).xyz);
      n /= abs(n.x) + abs(n.y) + abs(n.z);
      vec2 folded = n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
      gl_FragColor = vec4(folded, part, formZ);
    }`;
  // With drawn, the same picture holds a second one: how far each part is drawn, and where a point stands along the
  // way its strokes go.
  const DRAWN_FRAGMENT = (body) => `
    layout(location = 0) out vec4 formOut;
    layout(location = 1) out vec4 drawnOut;
    uniform vec3 drawn;
    uniform vec4 box;
    uniform vec2 size;
    float way() { return clamp(dot(clamp((gl_FragCoord.xy / size - box.xy) / box.zw, 0.0, 1.0) * vec2(1.0, -1.0) + vec2(0.0, 1.0), vec2(0.6, 0.4)), 0.0, 1.0); }
    ${body}`;
  const drawnUniforms = () => ({ drawn: { value: new THREE.Vector3(1, 1, 1) }, box: { value: new THREE.Vector4(0, 0, 1, 1) }, size: { value: new THREE.Vector2(width, height) } });
  function formMaterial(mesh, side) {
    const known = formMaterials.get(mesh);
    if (known) {
      known.side = side;
      return known;
    }
    // Meshes that are one thing to the eye, such as the two halves of a sleeve, count as one part.
    const twin = mesh.userData.partOf ? formMaterials.get(mesh.userData.partOf) : null;
    const part = { value: twin ? twin.uniforms.part.value : formMaterials.size + 1 };
    const made = film.drawn
      ? new THREE.ShaderMaterial({
        glslVersion: THREE.GLSL3, uniforms: { part, ...drawnUniforms() }, vertexShader: FORM_VERTEX, side,
        fragmentShader: DRAWN_FRAGMENT(FORM_FRAGMENT.replace("gl_FragColor = vec4(folded, part, formZ);", "formOut = vec4(folded, part, formZ); drawnOut = vec4(drawn, way());")),
      })
      : new THREE.ShaderMaterial({ uniforms: { part }, vertexShader: FORM_VERTEX, fragmentShader: FORM_FRAGMENT, side });
    formMaterials.set(mesh, made);
    return made;
  }
  // The floor is no part of the form, but a floor that takes shadows is drawn stroke by stroke as the parts are.
  const floorMaterials = new Map();
  function floorMaterial(mesh) {
    if (!floorMaterials.has(mesh)) floorMaterials.set(mesh, new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3, uniforms: drawnUniforms(), side: mesh.material.side, transparent: true, blending: THREE.NoBlending, depthWrite: false,
      vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: DRAWN_FRAGMENT("void main() { formOut = vec4(0.0); drawnOut = vec4(drawn, way()); }"),
    }));
    return floorMaterials.get(mesh);
  }
  // Writing nothing must still name both pictures.
  const nothingDrawn = film.drawn && new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3, colorWrite: false, depthWrite: false, vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "layout(location = 0) out vec4 formOut; layout(location = 1) out vec4 drawnOut; void main() { formOut = vec4(0.0); drawnOut = vec4(0.0); }",
  });
  const bounds = new THREE.Box3();
  const corner = new THREE.Vector3();
  // Where a thing stands in the picture, as [x, y, width, height] from 0 to 1, from the bottom left: never past it.
  function boxOf(object) {
    bounds.setFromObject(object);
    let [left, low, right, high] = [1, 1, 0, 0];
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? bounds.max.x : bounds.min.x, i & 2 ? bounds.max.y : bounds.min.y, i & 4 ? bounds.max.z : bounds.min.z).applyMatrix4(camera.matrixWorldInverse);
      // Part of it is behind the camera: it fills the picture.
      if (corner.z > -camera.near) return [0, 0, 1, 1];
      corner.applyMatrix4(camera.projectionMatrix);
      left = Math.min(left, corner.x / 2 + 0.5);
      right = Math.max(right, corner.x / 2 + 0.5);
      low = Math.min(low, corner.y / 2 + 0.5);
      high = Math.max(high, corner.y / 2 + 0.5);
    }
    [left, low, right, high] = [left, low, right, high].map((value) => Math.min(Math.max(value, 0), 1));
    return [left, low, Math.max(right - left, 1e-3), Math.max(high - low, 1e-3)];
  }
  const whole = { lines: 1, shade: 1, color: 1 };
  // Tells a mesh's material how far the thing it belongs to is drawn: the nearest one above it that the scene draws.
  const boxes = new Map();
  function tellDrawn(node, material) {
    let owner = node;
    while (owner && !owner.userData.drawn) owner = owner.parent;
    const state = node.userData.surface ? view.drawn.floor : owner?.userData.drawn ?? whole;
    const object = owner ?? node;
    material.uniforms.drawn.value.set(state.lines, state.shade, state.color);
    if (state.lines >= 1 && state.shade >= 1 && state.color >= 1) return;
    if (!boxes.has(object)) boxes.set(object, node.userData.surface ? [0, 0, 1, 1] : boxOf(object));
    material.uniforms.box.value.fromArray(boxes.get(object));
  }
  function drawForm() {
    if (!formMaterials.size) scene.traverse((node) => node.isMesh && formMaterial(node, THREE.FrontSide));
    const swapped = [];
    boxes.clear();
    scene.traverseVisible((node) => {
      if (!(node.isMesh || node.isLine || node.isPoints || node.isSprite)) return;
      swapped.push([node, node.material]);
      const material = Array.isArray(node.material) ? node.material[0] : node.material;
      const inside = node.isMesh && !kit.inAir(node) && inForm(THREE, node);
      if (!film.drawn) {
        node.material = inside ? formMaterial(node, material.side) : nothing;
        return;
      }
      const floor = node.userData.surface && node.receiveShadow;
      const own = inside ? formMaterial(node, material.side) : floor ? floorMaterial(node) : nothingDrawn;
      if (own !== nothingDrawn) tellDrawn(node, own);
      node.material = own;
    });
    const { background } = scene;
    const shadows = renderer.shadowMap.autoUpdate;
    scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(form);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.shadowMap.autoUpdate = shadows;
    scene.background = background;
    for (const [node, material] of swapped) node.material = material;
  }

  // ---- The light that spreads around bright things: the shot shrunk step by step, then grown back.
  const levels = [];
  function makeLevels() {
    for (let i = 1; i <= 7; i++) {
      const [w, h] = [Math.max(2, frame.FRAME.width >> i), Math.max(2, frame.FRAME.height >> i)];
      levels.push({ down: target(w, h), up: target(w, h) });
    }
  }
  const TENT = "vec3 c = vec3(0.0); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0) * texture2D(from, at + vec2(x, y) * texel).rgb; c /= 16.0;";
  const shrink = shader(`uniform sampler2D from; uniform vec2 texel; void main() { ${TENT} gl_FragColor = vec4(c, 1.0); }`, { from: { value: null }, texel: { value: new THREE.Vector2() } });
  const grow = shader(`uniform sampler2D from, base; uniform vec2 texel; uniform float share; void main() { ${TENT} gl_FragColor = vec4((texture2D(base, at).rgb + 1.15 * c) * share, 1.0); }`, { from: { value: null }, base: { value: null }, texel: { value: new THREE.Vector2() }, share: { value: 1 } });
  // Returns a texture of the shot's light spread around: as bright as the shot on the whole.
  function spread() {
    if (!levels.length) makeLevels();
    let from = { texture: shot, width, height };
    for (const { down } of levels) {
      shrink.uniforms.from.value = from.texture;
      shrink.uniforms.texel.value.set(1.25 / from.width, 1.25 / from.height);
      pass(shrink, down);
      from = down;
    }
    let whole = 1;
    for (let i = levels.length - 2; i >= 0; i--) {
      whole = 1 + 1.15 * whole;
      grow.uniforms.from.value = from.texture;
      grow.uniforms.base.value = levels[i].down.texture;
      grow.uniforms.texel.value.set(1 / from.width, 1 / from.height);
      grow.uniforms.share.value = i === 0 ? 1 / whole : 1;
      pass(grow, levels[i].up);
      from = levels[i].up;
    }
    return from.texture;
  }

  // ---- The world's grade: exposure, spread light, vignette, the tone curve, and a fixed grain against banding.
  function makeGrade() {
    const { grade } = film;
    const out = shader(`
      uniform sampler2D shot, glow;
      uniform float exposure, bloom, vignette, grain, contrast;
      uniform int tone;
      vec3 filmTone(vec3 c) {
        const mat3 into = mat3(0.59719, 0.07600, 0.02840, 0.35458, 0.90834, 0.13383, 0.04823, 0.01566, 0.83777);
        const mat3 back = mat3(1.60475, -0.10208, -0.00327, -0.53108, 1.10813, -0.07276, -0.07367, -0.00605, 1.07602);
        c = into * (c / 0.6);
        c = (c * (c + 0.0245786) - 0.000090537) / (c * (0.983729 * c + 0.4329510) + 0.238081);
        return back * c;
      }
      vec3 neutralTone(vec3 c) {
        float low = min(c.r, min(c.g, c.b));
        c -= low < 0.08 ? low - 6.25 * low * low : 0.04;
        float high = max(c.r, max(c.g, c.b));
        if (high < 0.76) return c;
        float rolled = 1.0 - 0.0576 / (high + 0.24 - 0.76);
        c *= rolled / high;
        return mix(c, vec3(rolled), 1.0 - 1.0 / (0.15 * (high - rolled) + 1.0));
      }
      float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = mix(texture2D(shot, at).rgb, texture2D(glow, at).rgb, bloom) * exposure;
        c *= 1.0 - vignette * smoothstep(0.15, 0.85, length((at - 0.5) * vec2(1.0, 1.15)));
        if (tone == 1) c = filmTone(c);
        if (tone == 2) c = neutralTone(c);
        c = clamp(c, 0.0, 1.0);
        c = mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c));
        c = mix(c, c * c * (3.0 - 2.0 * c), contrast);
        c += (noise(gl_FragCoord.xy) + noise(gl_FragCoord.xy + 17.3) - 1.0) * grain / 255.0;
        gl_FragColor = vec4(c, 1.0);
      }`, {
      shot: { value: shot }, glow: { value: shot }, exposure: { value: grade.exposure }, bloom: { value: grade.bloom }, contrast: { value: grade.contrast }, tone: { value: TONES[grade.tone] },
      // A picture drawn at twice its size is shrunk after the grain is on it.
      vignette: { value: cover ? 0 : grade.vignette }, grain: { value: cover ? 0 : grade.grain * scale },
    });
    return () => {
      if (grade.bloom > 0) out.uniforms.glow.value = spread();
      pass(out);
    };
  }

  // What a look's before() and finish() work with:
  //   THREE, renderer
  //   shader(fragmentShader, uniforms, options)   a material over the whole frame; the shader reads vec2 at
  //   pass(material, target)                      draws one, into a target or, without it, to the screen
  //   target(width, height, options)              a place to draw into, in half precision
  //   width, height, scale                        the size the picture is drawn at
  //   camera                                      the scene's camera, posed for the frame
  //   shot                                        the averaged passes, in linear light, before any tone curve
  //   form, FORM_GLSL                             the form's texture, when the film asks for it, and GLSL to read it
  //   drawn, DRAWN_GLSL                           how far the parts are drawn, when the film asks, and GLSL to read it
  //   backdrop()                                  how far the backdrop is drawn: { lines, shade, color }
  //   sheet()                                     what of the picture the frame shows: { x, y }, the picture's point
  //                                               at the frame's top left, in pixels, and zoom. A look that draws a
  //                                               paper's grain, or lines of a set width, draws them by it
  //   spread()                                    draws the shot's light spread around, and returns its texture
  //   cover                                       true on the frame a cover is cut from
  const tools = { THREE, renderer, shader, pass, target, width, height, scale, camera, shot, form: form?.texture ?? null, FORM_GLSL, spread, cover, drawn: film.drawn ? form.textures[1] : null, DRAWN_GLSL, backdrop: () => view.drawn.backdrop, sheet: () => view.sheet };
  const before = film.before?.(tools) ?? null;
  const finish = film.finish ? film.finish(tools) : makeGrade();

  // Looks through one point of the lens: the camera steps aside, and its picture is shifted so that what is in focus
  // stays where it was. jitter: a shift within a pixel, so edges come out smooth.
  const forward = new THREE.Vector3();
  const toFocus = new THREE.Vector3();
  function lens(x, y, jitterX, jitterY) {
    const projection = camera.projectionMatrix.elements;
    const matrix = camera.matrixWorld.elements;
    if (x || y) {
      camera.getWorldDirection(forward);
      const distance = Math.max(toFocus.copy(view.focus).sub(camera.position).dot(forward), 0.1);
      camera.position.set(camera.position.x + matrix[0] * x + matrix[4] * y, camera.position.y + matrix[1] * x + matrix[5] * y, camera.position.z + matrix[2] * x + matrix[6] * y);
      camera.updateMatrixWorld();
      projection[8] -= (projection[0] * x) / distance;
      projection[9] -= (projection[5] * y) / distance;
    }
    projection[8] += (2 * jitterX) / width;
    projection[9] += (2 * jitterY) / height;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  // The stretch between two cuts that a moment belongs to: a shutter never reaches over a cut, or past the video.
  function shotAround(t) {
    let from = 0;
    let to = timing.duration + 1e-4;
    for (const { at } of view.cuts) {
      if (at <= t + 1e-6) from = Math.max(from, at);
      else to = Math.min(to, at);
    }
    return [from, Math.max(from, to - 1e-4)];
  }

  // Draws the frame at time t to the screen. sharp: with the lens and the shutter closed, as the scene is posed now:
  // the scene checks look at the finished picture that way. passes: fewer of them than the film's.
  return function draw(t, { passes = film.passes, sharp = false } = {}) {
    const clear = renderer.getClearColor(new THREE.Color());
    const clearAlpha = renderer.getClearAlpha();
    const { autoClear } = renderer;
    const count = single ? 1 : passes;
    const moves = !sharp && film.shutter > 0 && count > 1;
    const aperture = sharp ? 0 : view.aperture ?? film.aperture;
    kit.beforeRender(renderer);
    if (form) drawForm();
    before?.();
    kit.reflect(renderer);
    if (sum) {
      renderer.setRenderTarget(sum);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
    }
    const [from, to] = moves ? shotAround(t) : [];
    for (let i = 1; i <= count; i++) {
      if (moves) poseWorld(Math.min(Math.max(t + ((halton(i, 19) - 0.5) * film.shutter) / FRAMES_PER_SECOND, from), to));
      const put = !single && { position: camera.position.clone(), matrix: camera.matrixWorld.clone(), projection: camera.projectionMatrix.clone() };
      if (put) {
        const [x, y] = disk(halton(i, 2), halton(i, 3));
        lens(x * aperture, y * aperture, 1.1 * (halton(i, 11) - 0.5), 1.1 * (halton(i, 13) - 0.5));
        film.light?.([halton(i, 5), halton(i, 7), halton(i, 17), halton(i, 23)]);
      }
      renderer.setRenderTarget(one);
      renderer.setClearColor(clear, clearAlpha);
      renderer.autoClear = true;
      renderer.clear();
      renderer.render(scene, camera);
      if (put) {
        camera.position.copy(put.position);
        camera.matrixWorld.copy(put.matrix);
        camera.matrixWorldInverse.copy(put.matrix).invert();
        camera.projectionMatrix.copy(put.projection);
        camera.projectionMatrixInverse.copy(put.projection).invert();
        add.uniforms.share.value = 1 / count;
        renderer.autoClear = false;
        pass(add, sum);
        // Long work is handed to the graphics card in pieces, so it is never taken for a hang.
        if (i % 16 === 0) gl.flush();
      }
    }
    renderer.autoClear = true;
    if (moves) poseWorld(t);
    finish();
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear, clearAlpha);
    renderer.autoClear = autoClear;
  };
}
