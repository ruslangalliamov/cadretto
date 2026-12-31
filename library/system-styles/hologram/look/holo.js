// How Hologram draws a frame: the film of the look, see worlds/solid/film.js.
//
// A thing of light hides nothing whole. So the parts are drawn several layers deep: the faces nearest the eye first,
// then the faces behind them, and so on, LAYERS times. Each layer is a picture of what the faces are: which way they
// look, which part they belong to, and how deep they stand. From these the frame is put together:
//   lines     a thin line round every face's edge, where a surface folds, and where a part being drawn is cut. A part
//             behind another keeps its lines, dimmer the more what is in front of it covers
//   faces     a faint fill, brighter where a face turns away from the eye, and level scan lines across faces that
//             stand upright. How much of what is behind a face covers is the material's own
//   heat      a hot part shines through what is in front of it, and its light spreads
//   ground    near black, with a faint grid of light on the floor, which shows through the parts too
// What is light by its own nature, a screen's window, words printed on a part, the running dashes of a liquid, the
// world draws as it always does, and it is laid over.
//
// A material says how it is drawn in userData.holo, see LOOK in look.js. Nothing is random and nothing depends on the
// frame before, so every frame can be drawn on its own.

const LAYERS = 4;
// How large the layers are drawn, against the frame.
const SCALE = 1.5;
// How many parts one row of the table of parts holds, and how many numbers of four it keeps for each.
const ROW = 256;
const EACH = 5;

export const linear = (hex) => [1, 3, 5].map((i) => {
  const c = parseInt(hex.slice(i, i + 2), 16) / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
});
const vec3 = (values) => `vec3(${values.map((value) => value.toFixed(5)).join(", ")})`;

// The ground: behind the middle of the frame, at its edges, and the plain color a cover stands on.
export const GROUND = { middle: "#0a1626", edge: "#020509", cover: "#050b14" };

const K = Array.from({ length: LAYERS }, (_, i) => i);

// GLSL: a number from 0 to about 31,000 kept whole in a half-precision picture, and read back.
const NUMBER = `
  float keepNumber(float n) { return unpackHalf2x16(uint(n + 0.5) + 1024u).x; }
  float readNumber(float h) { return h == 0.0 ? 0.0 : float(packHalf2x16(vec2(h, 0.0)) & 65535u) - 1024.0; }`;
const NORMAL = `
  vec2 foldNormal(vec3 n) {
    n /= abs(n.x) + abs(n.y) + abs(n.z);
    return n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0);
  }
  vec3 openNormal(vec2 f) {
    vec3 n = vec3(f, 1.0 - abs(f.x) - abs(f.y));
    float back = max(-n.z, 0.0);
    n.xy += vec2(n.x >= 0.0 ? -back : back, n.y >= 0.0 ? -back : back);
    return normalize(n);
  }`;
const TABLE = `
  uniform sampler2D parts;
  vec4 partOf(float n, int k) { int i = int(n + 0.5); return texelFetch(parts, ivec2((i % ${ROW}) * ${EACH} + k, i / ${ROW}), 0); }`;

// GLSL: a rule of lines at every whole number of c, half as many wherever they would come closer than the gap asked,
// and so on, so near and far, large and small keep their lines about the same way apart on screen.
//   w: how far c goes in a pixel of the frame. spacing: the least gap between two lines, in pixels. thick: in pixels
export const RULE = `
  float ruleLine(float c, float w, float thick) { return 1.0 - smoothstep(thick * 0.5 - 0.35, thick * 0.5 + 0.55, abs(fract(c + 0.5) - 0.5) / max(w, 1e-6)); }
  float rule(float c, float w, float spacing, float thick) {
    float k = log2(max(w * spacing, 1e-6));
    float gap = exp2(floor(k)), keep = 1.0 - fract(k);
    return max(ruleLine(c / (2.0 * gap), w / (2.0 * gap), thick), keep * ruleLine(c / gap, w / gap, thick));
  }`;

// scene: the scene the look dresses. key: its light. Returns { film, state }; state.view is the kit's view, which says
// how far the floor is drawn, once the kit is made.
export function createHolo(THREE, scene, key, floorShown) {
  const state = { view: null };
  const none = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });

  function before(tools) {
    const { renderer, camera, target } = tools;
    const [W, H] = [Math.round(1080 * SCALE), Math.round(1920 * SCALE)];
    const layers = K.map(() => {
      const depthTexture = new THREE.DepthTexture(W, H, THREE.FloatType);
      return target(W, H, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, depthTexture });
    });
    state.layers = layers;
    state.size = [W, H];
    state.floor = target(1080, 1920);
    let table = null;

    // Each mesh is drawn into a layer in a material of its own, which knows its number and what the layer before holds.
    const shared = { last: { value: null }, lastDepth: { value: null }, first: { value: 1 }, parts: { value: null }, eyeSpan: { value: new THREE.Vector2(0.1, 300) } };
    const drawnAs = new Map();
    const numbers = new Map();
    const layerMaterial = (mesh, side) => {
      let made = drawnAs.get(mesh);
      if (!made) {
        const twin = mesh.userData.partOf ?? mesh;
        if (!numbers.has(twin)) numbers.set(twin, numbers.size + 1);
        const number = numbers.get(twin);
        made = new THREE.ShaderMaterial({
          glslVersion: THREE.GLSL3,
          uniforms: { ...shared, part: { value: number } },
          vertexShader: `
            #include <common>
            out vec3 holoN;
            out float holoY;
            void main() {
              #include <beginnormal_vertex>
              #include <defaultnormal_vertex>
              #include <begin_vertex>
              #include <project_vertex>
              holoN = transformedNormal;
              vec4 at = vec4(transformed, 1.0);
              #ifdef USE_INSTANCING
                at = instanceMatrix * at;
              #endif
              holoY = (modelMatrix * at).y;
            }`,
          fragmentShader: `
            uniform sampler2D last;
            uniform highp sampler2D lastDepth;
            uniform float first, part;
            uniform vec2 eyeSpan;
            in vec3 holoN;
            in float holoY;
            out vec4 told;
            ${NUMBER}${NORMAL}${TABLE}
            float along(float d) { return eyeSpan.x * eyeSpan.y / (eyeSpan.y - d * (eyeSpan.y - eyeSpan.x)); }
            void main() {
              vec4 way = partOf(part, 2), more = partOf(part, 3);
              // What is not drawn yet: above the height the drawing has come to.
              if (way.x < 1.0 && holoY > mix(way.w, more.x, way.x)) discard;
              if (first < 0.5) {
                ivec2 here = ivec2(gl_FragCoord.xy);
                float d = texelFetch(lastDepth, here, 0).r;
                if (d >= 1.0) discard;
                float z = along(gl_FragCoord.z);
                if (z <= along(d) + 0.0004 * z) discard;
                // The insides of one body, such as the end of an arm in a shoulder, are left out.
                float group = more.w;
                if (group > 0.5 && partOf(readNumber(texelFetch(last, here, 0).z), 3).w == group) discard;
              }
              vec3 n = normalize(gl_FrontFacing ? holoN : -holoN);
              n = normalize((vec4(n, 0.0) * viewMatrix).xyz);
              told = vec4(foldNormal(n), keepNumber(part), 1.0);
            }`,
        });
        drawnAs.set(mesh, made);
      }
      made.side = side;
      return made;
    };

    const box = new THREE.Box3();
    const boxes = new Map();
    const groups = new Map();
    const color = new THREE.Color();
    const WHOLE = { lines: 1, shade: 1, color: 1 };
    // The figure a mesh belongs to, if it does: the nearest thing above it that takes a pose, or that a scene has
    // joined with the style's joined().
    const bodyOf = (mesh) => {
      for (let node = mesh.parent; node; node = node.parent) if (typeof node.pose === "function" || node.userData.joined) return node;
      return null;
    };
    // How tall a figure stands, in units: how far apart two shapes of one light at a joint may lie and read as one.
    const tallOf = (body) => {
      box.setFromObject(body);
      return box.max.y - box.min.y;
    };
    function tell(mesh, material) {
      const look = material.userData.holo;
      const number = numbers.get(mesh.userData.partOf ?? mesh);
      let owner = mesh;
      while (owner && !owner.userData.drawn) owner = owner.parent;
      const shown = owner?.userData.drawn ?? WHOLE;
      let low = 0;
      let high = 1;
      if (shown.lines < 1 || shown.shade < 1 || shown.color < 1) {
        if (!boxes.has(owner)) {
          box.setFromObject(owner);
          boxes.set(owner, [box.min.y, box.max.y]);
        }
        [low, high] = boxes.get(owner);
        const slack = 0.002 * (high - low) + 1e-4;
        low -= slack;
        high += slack;
      }
      const body = bodyOf(mesh);
      if (body && !groups.has(body)) groups.set(body, groups.size + 1);
      const seen = material.transparent ? material.opacity / (look.full ?? 1) : 1;
      color.set(material.color ?? "#ffffff");
      const at = number * EACH * 4;
      table.image.data.set([
        color.r, color.g, color.b, look.cover * seen,
        look.fill * seen, look.rim * seen, look.scan * seen, look.line * seen,
        shown.lines, shown.shade, shown.color, low,
        high, look.heat * seen, look.through, body ? groups.get(body) : 0,
        look.fold * (body ? 0.3 : 1), body ? 0.022 * (body.userData.holoTall ??= tallOf(body)) : 0, 0, 0,
      ], at);
    }

    const materialOf = (node) => (Array.isArray(node.material) ? node.material[0] : node.material);
    return () => {
      boxes.clear();
      const swapped = [];
      const floors = [];
      const shown = [];
      scene.traverseVisible((node) => {
        if (!(node.isMesh || node.isLine || node.isPoints || node.isSprite)) return;
        const material = materialOf(node);
        if (node.userData.surface) floors.push(node);
        swapped.push([node, node.material]);
        const look = node.isMesh && !node.userData.air && !node.userData.surface ? material?.userData.holo : null;
        const seen = look && (!material.transparent || material.opacity > 0.004);
        node.material = seen ? layerMaterial(node, look.both ? THREE.DoubleSide : material.side) : none;
        if (seen) shown.push([node, material]);
      });
      const rows = Math.ceil((numbers.size + 2) / ROW);
      if (!table || table.image.height < rows) {
        table?.dispose();
        table = new THREE.DataTexture(new Float32Array(ROW * EACH * rows * 4), ROW * EACH, rows, THREE.RGBAFormat, THREE.FloatType);
        shared.parts.value = table;
        state.parts = table;
      }
      for (const [node, material] of shown) tell(node, material);
      table.needsUpdate = true;
      shared.eyeSpan.value.set(camera.near, camera.far);
      state.count = numbers.size;

      const { background } = scene;
      const { autoClear } = renderer;
      const shadows = renderer.shadowMap.autoUpdate;
      scene.background = null;
      renderer.shadowMap.autoUpdate = false;
      renderer.autoClear = false;
      renderer.setClearColor(0x000000, 0);
      layers.forEach((layer, k) => {
        shared.first.value = k === 0 ? 1 : 0;
        shared.last.value = k === 0 ? null : layers[k - 1].texture;
        shared.lastDepth.value = k === 0 ? null : layers[k - 1].depthTexture;
        renderer.setRenderTarget(layer);
        renderer.clear();
        renderer.render(scene, camera);
      });
      shared.last.value = shared.lastDepth.value = null;
      for (const [node, material] of swapped) node.material = material;
      // The floor, on its own: it shows through the parts.
      renderer.setRenderTarget(state.floor);
      renderer.clear();
      floorShown.value = state.view?.drawn.floor.lines ?? 1;
      for (const floor of floors) if (floor.receiveShadow) renderer.render(floor, camera);
      floorShown.value = 0;
      renderer.autoClear = autoClear;
      renderer.shadowMap.autoUpdate = shadows;
      scene.background = background;
    };
  }

  function finish({ renderer, shader, pass, target, shot, camera, sheet, backdrop, cover }) {
    const [W, H] = state.size;
    const glsl = { glslVersion: THREE.GLSL3 };
    const vertexShader = "out vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
    const over = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ ...glsl, vertexShader, fragmentShader: `in vec2 at;\nout vec4 made;\n${fragmentShader}`, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    const view = {
      ...Object.fromEntries(K.flatMap((k) => [[`L${k}`, { value: state.layers[k].texture }], [`D${k}`, { value: state.layers[k].depthTexture }]])),
      parts: { value: null }, eyeSpan: { value: new THREE.Vector2() }, zoom: { value: 1 }, perUnit: { value: 1 },
      unproject: { value: new THREE.Matrix4() }, eyeTurn: { value: new THREE.Matrix4() }, eye: { value: new THREE.Vector3() }, light: { value: new THREE.Vector3() },
    };
    const READ = `
      ${K.map((k) => `uniform sampler2D L${k}; uniform highp sampler2D D${k};`).join("\n")}
      uniform vec2 eyeSpan;
      uniform float zoom, perUnit;
      uniform mat4 unproject, eyeTurn;
      uniform vec3 eye, light;
      ${NUMBER}${NORMAL}${TABLE}
      const vec2 SIZE = vec2(${W}.0, ${H}.0);
      float along(float d) { return d >= 1.0 ? 1e5 : eyeSpan.x * eyeSpan.y / (eyeSpan.y - d * (eyeSpan.y - eyeSpan.x)); }
      struct Faces { vec4 id; vec4 z; ${K.map((k) => `vec3 n${k};`).join(" ")} };
      Faces facesAt(ivec2 p) {
        p = clamp(p, ivec2(0), ivec2(SIZE) - 1);
        ${K.map((k) => `vec4 l${k} = texelFetch(L${k}, p, 0);`).join("\n")}
        Faces f;
        f.id = vec4(${K.map((k) => `readNumber(l${k}.z)`).join(", ")});
        f.z = vec4(${K.map((k) => `f.id[${k}] > 0.5 ? along(texelFetch(D${k}, p, 0).r) : 1e5`).join(", ")});
        ${K.map((k) => `f.n${k} = openNormal(l${k}.xy);`).join("\n")}
        return f;
      }
      vec3 rayAt(vec2 uv) {
        vec4 v = unproject * vec4(uv * 2.0 - 1.0, 1.0, 1.0);
        return normalize((eyeTurn * vec4(v.xyz / v.w, 0.0)).xyz);
      }`;

    // ---- Lines. For each face near a point: does the same surface go on at the point? Where it does not, an edge
    // passes between the two. A surface that goes on but turns is a fold.
    const TAPS = 12;
    const lines = target(W, H);
    const drawLines = over(`${READ}
      // How the surface of layer k, seen at one place, goes on at another: x is 1 where it ends, y how sharply it folds.
      vec2 goesOn(float id, float z, vec3 n, float facing, Faces f, float far, float loose) {
        // How much deeper the same face may stand this far aside, by how it is turned.
        float room = far * z / perUnit * (1.5 + 3.0 * sqrt(1.0 - facing * facing) / max(facing, 0.06)) + 0.0012 * z + loose;
        float turn = -1.0;
        ${K.map((k) => `if (f.id[${k}] == id && abs(f.z[${k}] - z) < room) turn = max(turn, dot(n, f.n${k}));`).join("\n")}
        return turn < -0.5 ? vec2(1.0, 0.0) : vec2(0.0, smoothstep(0.965, 0.72, turn));
      }
      // A hot part doesn't shine through what hides nearly everything, such as the glass of a screen.
      vec4 shines(vec4 covers) { return 1.0 - smoothstep(vec4(0.84), vec4(0.92), covers); }
      // How much of the light of a place this deep comes through the faces before it, for a part that shines through.
      float comes(Faces f, vec4 covers, float z, float through) {
        vec4 before = step(f.z + 0.001 * z, vec4(z));
        vec4 left = mix(vec4(1.0), 1.0 - covers * (1.0 - through * shines(covers)), before);
        return left.x * left.y * left.z * left.w;
      }
      float coverOf(float id, float y) {
        if (id < 0.5) return 0.0;
        vec4 way = partOf(id, 2);
        if (way.y < 1.0 && y > mix(way.w, partOf(id, 3).x, way.y)) return 0.0;
        return partOf(id, 0).a;
      }
      void main() {
        ivec2 here = ivec2(gl_FragCoord.xy);
        Faces a = facesAt(here);
        vec3 ray = rayAt(at);
        vec3 ahead = -eyeTurn[2].xyz;
        float slant = dot(ray, ahead);
        vec4 height = eye.y + ray.y * a.z / slant;
        vec4 covers = vec4(${K.map((k) => `coverOf(a.id[${k}], height[${k}])`).join(", ")});
        vec4 facing = abs(vec4(${K.map((k) => `dot(a.n${k}, ray)`).join(", ")}));
        vec4 best = vec4(0.0);           // of the layers here
        vec4 out0 = vec4(0.0);           // of an edge that ends beside this place, by its layer there
        vec4 outId = vec4(0.0), outZ = vec4(0.0);
        float pixel = ${SCALE.toFixed(2)};
        for (int i = 0; i < ${TAPS}; i++) {
          float turn = float(i) * 2.39996, r = (0.55 + 1.55 * sqrt((float(i) + 0.5) / ${TAPS}.0) ) * zoom;
          ivec2 there = here + ivec2(round(vec2(cos(turn), sin(turn)) * r * pixel));
          float far = max(length(vec2(there - here)) / pixel, 0.3);
          Faces b = facesAt(there);
          ${K.map((k) => `{
            if (a.id[${k}] > 0.5) {
              vec2 own = partOf(a.id[${k}], 4).xy;
              vec2 g = goesOn(a.id[${k}], a.z[${k}], a.n${k}, facing[${k}], b, far, own.y);
              float fold = own.x;
              best[${k}] = max(best[${k}], max(g.x * smoothstep(1.75 * zoom, 0.45 * zoom, far), g.y * fold * 0.62 * smoothstep(2.2 * zoom, 0.8 * zoom, far)));
            }
            if (b.id[${k}] > 0.5) {
              float f = abs(dot(b.n${k}, ray));
              vec2 g = goesOn(b.id[${k}], b.z[${k}], b.n${k}, f, a, far, partOf(b.id[${k}], 4).y);
              float s = g.x * smoothstep(1.75 * zoom, 0.45 * zoom, far);
              if (s > out0[${k}]) { out0[${k}] = s; outId[${k}] = b.id[${k}]; outZ[${k}] = b.z[${k}]; }
            }
          }`).join("\n")}
        }
        vec3 sum = vec3(0.0);
        ${K.map((k) => `
        if (best[${k}] > 0.0) {
          vec4 hue = partOf(a.id[${k}], 0), how = partOf(a.id[${k}], 1), more = partOf(a.id[${k}], 3);
          float small = mix(0.55, 1.0, smoothstep(12.0, 70.0, perUnit / a.z[${k}]));
          sum = max(sum, hue.rgb * how.w * best[${k}] * small * comes(a, covers, a.z[${k}], more.z));
        }
        if (out0[${k}] > 0.0) {
          vec4 hue = partOf(outId[${k}], 0), how = partOf(outId[${k}], 1), more = partOf(outId[${k}], 3);
          sum = max(sum, hue.rgb * how.w * out0[${k}] * comes(a, covers, outZ[${k}], more.z));
        }`).join("\n")}
        made = vec4(sum, 1.0);
      }`, view);

    // ---- The picture: the ground, the faces from the farthest layer to the nearest, the lines, and the light the
    // world drew.
    const picture = target(W, H);
    const drawPicture = over(`${READ}${RULE}
      uniform sampler2D lines, shot, floorLight;
      uniform float cover, backShown;
      const vec3 MIDDLE = ${vec3(linear(GROUND.middle))}, EDGE = ${vec3(linear(GROUND.edge))}, PLAIN = ${vec3(linear(GROUND.cover))};
      void main() {
        Faces a = facesAt(ivec2(gl_FragCoord.xy));
        vec3 ray = rayAt(at);
        float slant = dot(ray, -eyeTurn[2].xyz);
        vec2 framePx = vec2(at.x, 1.0 - at.y) * vec2(1080.0, 1920.0);
        vec3 color = PLAIN;
        if (cover < 0.5) {
          float away = length((framePx - vec2(540.0, 760.0)) * vec2(1.0, 0.66)) / 880.0;
          color = mix(EDGE, MIDDLE, backShown * pow(1.0 - smoothstep(0.0, 1.0, away), 1.4));
          color += texture(floorLight, at).rgb;
        }
        vec3 heat = vec3(0.0);
        float burns = 0.0;
        ${[...K].reverse().map((k) => `
        if (a.id[${k}] > 0.5) {
          float id = a.id[${k}], z = a.z[${k}];
          vec4 hue = partOf(id, 0), how = partOf(id, 1), way = partOf(id, 2), more = partOf(id, 3);
          vec3 n = a.n${k};
          float y = eye.y + ray.y * z / slant;
          float shade = way.y >= 1.0 ? 1.0 : step(y, mix(way.w, more.x, way.y));
          float full = way.z >= 1.0 ? 1.0 : mix(0.45, 1.0, way.z);
          float facing = abs(dot(n, ray));
          float lit = 0.62 + 0.38 * dot(n, light);
          float side = sqrt(max(1.0 - n.y * n.y, 0.0));
          float step1 = z / perUnit * mix(1.0, side, 0.5);
          float scan = how.z > 0.0 ? rule(y * 8.0, step1 * 8.0, 9.0, 1.1) * smoothstep(0.35, 0.6, side) : 0.0;
          vec3 own = hue.rgb * full * (how.x * lit + how.y * pow(1.0 - facing, 2.6) + how.z * scan * (0.5 + 0.5 * lit));
          // The edge the drawing has come to glows.
          if (way.x < 1.0 || way.y < 1.0) {
            float front = mix(way.w, more.x, way.x);
            float near = exp(-max(front - y, 0.0) / (0.035 * (more.x - way.w)));
            own = own * shade + hue.rgb * 0.55 * near;
          }
          float covers = hue.a * shade;
          float dims = 1.0 - covers * (1.0 - 0.8 * (1.0 - smoothstep(0.84, 0.92, covers)));
          // Over a hot part the cold faces in front of it fade, so it keeps its color.
          color = color * mix(1.0 - covers, 1.0, burns * dims * 0.8) + own * (1.0 - 0.8 * burns * dims);
          burns = max(burns * dims, step(0.001, more.y) * min(more.y * 4.0, 1.0) * shade);
          heat = heat * dims + (more.y > 0.0 ? hue.rgb * more.y * shade * full * (0.55 + 0.45 * facing) : vec3(0.0));
        }`).join("\n")}
        color += heat + texture(lines, at).rgb * 1.25 + texture(shot, at).rgb;
        made = vec4(color, 1.0);
      }`, { ...view, lines: { value: lines.texture }, shot: { value: shot }, floorLight: { value: state.floor.texture }, cover: { value: cover ? 1 : 0 }, backShown: { value: 1 } });

    // ---- The light that spreads from what is bright: close and tight, then wide and faint.
    const half = [540, 960];
    const small = [270, 480];
    const tiny = [135, 240];
    const [a1, b1, a2, b2, a3, b3] = [half, half, small, small, tiny, tiny].map((size) => target(...size));
    const bright = over(`
      uniform sampler2D from;
      void main() {
        vec3 c = vec3(0.0);
        for (int x = -1; x <= 1; x += 2) for (int y = -1; y <= 1; y += 2) c += min(texture(from, at + vec2(x, y) * 0.5 / vec2(540.0, 960.0)).rgb, vec3(3.0));
        c *= 0.25;
        float l = max(c.r, max(c.g, c.b));
        made = vec4(c * smoothstep(0.05, 0.5, l), 1.0);
      }`, { from: { value: picture.texture } });
    const blur = over(`
      uniform sampler2D from;
      uniform vec2 stride;
      void main() {
        vec3 c = texture(from, at).rgb * 0.2270;
        c += (texture(from, at + stride * 1.3846).rgb + texture(from, at - stride * 1.3846).rgb) * 0.3162;
        c += (texture(from, at + stride * 3.2308).rgb + texture(from, at - stride * 3.2308).rgb) * 0.0703;
        made = vec4(c, 1.0);
      }`, { from: { value: null }, stride: { value: new THREE.Vector2() } });
    const spread = (source, [w, h], across, down, reach) => {
      blur.uniforms.from.value = source.texture;
      blur.uniforms.stride.value.set(reach / w, 0);
      pass(blur, across);
      blur.uniforms.from.value = across.texture;
      blur.uniforms.stride.value.set(0, reach / h);
      pass(blur, down);
    };
    const show = over(`
      uniform sampler2D from, near, middle, wide;
      uniform float cover;
      vec3 encode(vec3 c) { c = clamp(c, 0.0, 1.0); return mix(12.92 * c, 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
      float noise(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 c = texture(from, at).rgb;
        c += texture(near, at).rgb * 0.34 + texture(middle, at).rgb * 0.26 + texture(wide, at).rgb * 0.16;
        // Very bright light goes to white instead of clipping.
        float high = max(c.r, max(c.g, c.b));
        c = mix(c, vec3(high), smoothstep(0.7, 3.2, high) * 0.75);
        c = 1.0 - exp(-c * 1.12);
        c = encode(c);
        c += (noise(gl_FragCoord.xy) + noise(gl_FragCoord.xy + 17.3) - 1.0) * 1.4 / 255.0 * (1.0 - cover);
        made = vec4(c, 1.0);
      }`, { from: { value: picture.texture }, near: { value: b1.texture }, middle: { value: b2.texture }, wide: { value: b3.texture }, cover: { value: cover ? 1 : 0 } });

    return () => {
      const { zoom } = sheet();
      camera.updateMatrixWorld();
      view.parts.value = state.parts;
      view.eyeSpan.value.set(camera.near, camera.far);
      view.zoom.value = zoom;
      // How many pixels of the frame a unit of the scene takes, a unit away.
      view.perUnit.value = camera.projectionMatrix.elements[5] * 960;
      view.unproject.value.copy(camera.projectionMatrix).invert();
      view.eyeTurn.value.copy(camera.matrixWorld);
      camera.getWorldPosition(view.eye.value);
      view.light.value.copy(key.position).sub(key.target.position).normalize();
      drawPicture.uniforms.backShown.value = backdrop().color;
      pass(drawLines, lines);
      pass(drawPicture, picture);
      pass(bright, a1);
      spread(a1, half, b1, a1, 1.1);
      spread(a1, half, a2, b2, 1.6);
      spread(b2, small, a2, b2, 1.6);
      spread(b2, small, a3, b3, 2.0);
      spread(b3, tiny, a3, b3, 1.7);
      spread(a1, half, b1, a1, 1.0);
      show.uniforms.near.value = a1.texture;
      pass(show);
    };
  }

  return { state, film: { passes: 1, scale: SCALE, form: true, drawn: true, before, finish } };
}
