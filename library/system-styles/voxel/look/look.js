// The look of Voxel: warm sun over light air, and matte cubes of one size. cubes.js draws things on the grid; this file
// lights them, colors them, and dresses what the world builds by itself: plain shapes of the kit, people, liquid, and
// screens. The solid world calls dress() once for each video. Everything is seeded, so every frame can be drawn alone.
import { CUBE, createDrawing, faced, hash, heapCells, looseCube, packed, pour } from "./cubes.js";

// ---- Colors

// Every color has three tones: "teal" itself, "teal.0" lighter, "teal.2" darker.
export const COLORS = {
  chalk: "#f3f1ec", stone: "#b7bbbb", steel: "#8da0ae", ink: "#2c3549",
  tomato: "#e8553f", tangerine: "#f5902f", sun: "#fac83f", leaf: "#71b54a", teal: "#1eab9b", sky: "#6fc3ea",
  accent: "#2f62ec", lilac: "#9c86ea", rose: "#f391a8",
  sand: "#efc49b", honey: "#c98e60", cocoa: "#8b5d43", umber: "#5a3c2e",
};
// Cubes that are light themselves: how much of their color they give off.
export const GLOWS = { hot: ["#ff4a10", 0.55], lamp: ["#ffd564", 0.55], cool: ["#3fbcff", 0.5] };
// Cubes one sees through: their color and how solid they are.
export const CLEAR = {
  water: ["#2ba6e8", 0.72], juice: ["#ffa726", 0.8], oil: ["#c98a12", 0.84], wine: ["#a31f3f", 0.88],
  glass: ["#cfe9f2", 0.34], steam: ["#ffffff", 0.8],
};

// How two cubes side by side differ: how dark the seam between them is, how far a cube's edge turns to the light, on
// its free side and beside a level neighbor, how wide that edge is, and what an inner corner's shade does to a color.
export const CUT = { seam: 0.13, free: 0.75, level: 0.42, edge: 0.17, shade: [0.5, 0.53, 0.64] };

// ---- Light and air

// The air: cream light behind the action area, a pale sky at the frame's edges. stops: [distance, sRGB color].
export const BACKDROP = {
  radius: [900, 1200],
  stops: [
    [0, [250, 246, 236]],
    [0.5, [240, 241, 236]],
    [1, [212, 226, 230]],
  ],
  noise: 1.0,
};
export const COVER_GROUND = "#eef0ea";
export const SURFACE = { color: "#d6d5d0", glow: "#4c4c4a", shadow: 0.4, reach: 2.2, blur: 5, cast: "all" };
// The sun: warm, from the upper left. spread: how far it moves between the passes of a frame, as a share of its
// distance: a shadow has a clear edge by its thing and a soft one far from it.
export const SUN = { color: "#ffeaca", power: 2.7, at: [-9, 14, 10], spread: 0.045 };
export const FILM = { passes: 16, shutter: 0, grade: { exposure: 1, tone: "none", bloom: 0.05, grain: 0.8 } };

// What comes from all around: a bright pale sky, cream walls, and the floor's warm light from below.
export function air(dir) {
  const up = dir[1] * 0.5 + 0.5;
  const walls = [0.86, 0.87, 0.88];
  const sky = [1.0, 1.06, 1.14];
  const floor = [0.8, 0.74, 0.66];
  const high = Math.min(Math.max((up - 0.5) * 2, 0), 1);
  const low = Math.min(Math.max((0.5 - up) * 2, 0), 1);
  return walls.map((value, c) => value + (sky[c] - value) * high + (floor[c] - value) * low);
}

function surroundings(THREE) {
  const width = 128;
  const height = 64;
  const pixels = new Float32Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    // Rows run from the floor (first row) to the sky, as three.js reads equirectangular maps.
    const lat = ((y + 0.5) / height - 0.5) * Math.PI;
    for (let x = 0; x < width; x++) {
      const lon = ((x + 0.5) / width - 0.5) * Math.PI * 2;
      pixels.set([...air([Math.cos(lon) * Math.cos(lat), Math.sin(lat), Math.sin(lon) * Math.cos(lat)]), 1], (y * width + x) * 4);
    }
  }
  const texture = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat, THREE.FloatType);
  texture.mapping = THREE.EquirectangularReflectionMapping;
  texture.needsUpdate = true;
  return texture;
}

// One texel for each pixel of the video, with a faint fixed grain, so the pale gradient doesn't break into bands.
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
      const grain = (random() + random() - 1) * noise;
      const i = (row + x) * 4;
      for (let c = 0; c < 3; c++) pixels[i + c] = Math.min(255, Math.round(low[c] + (high[c] - low[c]) * eased + grain));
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

// ---- The cube material

// One matte material draws two things. A thing made on the grid by cubes.js brings its cubes' faces with it, and here
// they get their edges, seams, and shade. A plain shape of the kit has no cubes of its own: they are worked out from its
// box, point by point, so that anything the world builds stands in the same cubes.
// Whether a shape was turned around its own y axis, as a lathe makes it: every normal then looks straight away from
// the axis. Blocks of such a part follow the true circle.
const turned = new WeakMap();
function isTurned(geometry) {
  if (!turned.has(geometry)) {
    const { position, normal } = geometry.attributes;
    let round = Boolean(normal) && geometry.type !== "BoxGeometry" && !geometry.parameters?.width;
    for (let i = 0; round && i < position.count; i += 3) {
      const [x, z, nx, nz] = [position.getX(i), position.getZ(i), normal.getX(i), normal.getZ(i)];
      const r = Math.hypot(x, z);
      if (r > 1e-3 && Math.hypot(nx, nz) > 0.05 && Math.abs(x * nz - z * nx) / r > 0.05) round = false;
    }
    turned.set(geometry, round);
  }
  return turned.get(geometry);
}

// How a part is cut into blocks: its box in its own space, how many blocks fit along each side, whether the part is
// turned, and whether it is drawn in steps. A wire or a hose too thin for that keeps its round shape and gets only
// the seams. A liquid (fit: false) keeps the block's size, whatever its level is.
function cutOf(THREE, geometry, cut, { size, fit }) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  const { min, max } = geometry.boundingBox;
  cut.min.copy(min);
  for (const axis of ["x", "y", "z"]) {
    const span = Math.max(max[axis] - min[axis], 1e-4);
    const count = fit ? Math.max(1, Math.round(span / size)) : Math.ceil(span / size - 1e-6);
    cut.count[axis] = count;
    cut.cell[axis] = fit ? span / count : size;
  }
  cut.round = isTurned(geometry) ? 1 : 0;
  const bent = geometry.parameters?.tube ?? (geometry.type === "TubeGeometry" ? geometry.parameters?.radius : undefined);
  const thin = bent !== undefined ? 2 * bent : geometry.userData?.thickness ?? Infinity;
  // A plate cut from a drawn outline, such as a gear, and a wound strip keep their own outline too: in steps the
  // teeth and the turns would break up.
  const drawn = geometry.userData?.wedges !== undefined || !geometry.attributes.uv;
  cut.stepped = drawn || thin < (cut.round ? 1.5 : 3) * size ? 0 : 1;
}

// Gives the values to the program at once when it is the one drawing: three.js sends a material's values only when
// the material changes, and two parts of one material follow each other with different boxes.
function send(renderer, material, values) {
  const program = renderer.properties.get(material)?.currentProgram;
  const gl = renderer.getContext();
  if (!program || gl.getParameter(gl.CURRENT_PROGRAM) !== program.program) return;
  const uniforms = program.getUniforms();
  for (const [name, uniform] of Object.entries(values)) uniforms.setValue(gl, name, uniform.value);
}

const VERTEX_HEAD = `
  attribute vec3 cubeFace;
  attribute vec4 cubeEdge;
  attribute vec4 cubeCorner;
  attribute vec4 cubeTint;
  varying vec3 vCubeFace;
  varying vec4 vCubeEdge;
  varying vec4 vCubeCorner;
  varying vec4 vCubeTint;
  varying vec3 vBlockPoint;
  varying vec3 vBlockNormal;
  varying vec3 vBlockRay;
  varying vec3 vBlockX;
  varying vec3 vBlockY;
  varying vec3 vBlockZ;
  void blockVaryings(vec3 point, vec3 turned) {
    mat4 pose = modelViewMatrix;
    #ifdef USE_INSTANCING
      pose = modelViewMatrix * instanceMatrix;
    #endif
    vCubeFace = cubeFace;
    vCubeEdge = cubeEdge;
    vCubeCorner = cubeCorner;
    vCubeTint = cubeTint;
    vBlockPoint = point;
    vBlockNormal = turned;
    vBlockRay = point - (inverse(pose) * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
    vBlockX = normalize(mat3(pose) * vec3(1.0, 0.0, 0.0));
    vBlockY = normalize(mat3(pose) * vec3(0.0, 1.0, 0.0));
    vBlockZ = normalize(mat3(pose) * vec3(0.0, 0.0, 1.0));
  }
`;

const FRAGMENT_HEAD = `
  varying vec3 vCubeFace;
  varying vec4 vCubeEdge;
  varying vec4 vCubeCorner;
  varying vec4 vCubeTint;
  varying vec3 vBlockPoint;
  varying vec3 vBlockNormal;
  varying vec3 vBlockRay;
  varying vec3 vBlockX;
  varying vec3 vBlockY;
  varying vec3 vBlockZ;
  uniform vec4 cubeCut;
  uniform vec3 cubeShade;
  uniform vec3 blockMin;
  uniform vec3 blockCell;
  uniform vec3 blockCount;
  uniform float blockStepped;
  uniform float blockRound;
  uniform vec4 blockCut;
  float blockHash(vec3 p) {
    p = fract(p * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.x + p.y) * p.z);
  }
  // Whether a block is filled: its middle lies under the part's surface here, inside the part's box.
  bool blockFilled(vec3 id, vec3 at, vec3 n) {
    if (any(lessThan(id, vec3(-0.5))) || any(greaterThan(id, blockCount - 0.5))) return false;
    if (blockRound > 0.5) {
      // Around the axis of a turned part: how far out and how high the block's middle lies, against this point.
      vec3 middle = (id + 0.5) * blockCell + blockMin;
      vec3 here = at * blockCell + blockMin;
      vec3 own = normalize(n / blockCell);
      float out_ = dot(own.xz, normalize(here.xz + 1e-6));
      return out_ * (length(middle.xz) - length(here.xz)) + own.y * (middle.y - here.y) <= 0.005;
    }
    return dot(n, id + 0.5 - at) <= 0.02;
  }
  // The block the view ray meets first near this point of the surface: where (hit), which (id), and by which face (face).
  bool blockMeet(vec3 at, vec3 n, vec3 dir, out vec3 hit, out vec3 id, out vec3 face) {
    vec3 from = at - dir * 2.6;
    id = floor(from);
    vec3 way = sign(dir);
    vec3 inverse_ = 1.0 / max(abs(dir), vec3(1e-5));
    vec3 next = (way * (id - from) + way * 0.5 + 0.5) * inverse_;
    face = vec3(0.0);
    float t = 0.0;
    if (blockFilled(id, at, n)) return false;
    for (int i = 0; i < 18; i++) {
      vec3 pick = step(next.xyz, next.yzx) * step(next.xyz, next.zxy);
      if (pick.x > 0.5) { pick = vec3(1.0, 0.0, 0.0); } else if (pick.y > 0.5) { pick = vec3(0.0, 1.0, 0.0); } else { pick = vec3(0.0, 0.0, 1.0); }
      t = dot(next, pick);
      if (t > 5.4) return false;
      next += pick * inverse_;
      id += pick * way;
      if (blockFilled(id, at, n)) {
        face = -way * pick;
        hit = from + dir * t;
        return true;
      }
    }
    return false;
  }
  vec3 blockFace(vec3 n) {
    vec3 a = abs(n);
    if (a.x > a.y && a.x > a.z) return vec3(sign(n.x), 0.0, 0.0);
    return a.y > a.z ? vec3(0.0, sign(n.y), 0.0) : vec3(0.0, 0.0, sign(n.z));
  }
  // The shade of this point, and the way its face looks, in the part's own space.
  float blockShade(out vec3 looks) {
    vec3 n = normalize(vBlockNormal);
    vec3 ray = normalize(vBlockRay);
    if (dot(n, ray) > 0.0) n = -n;
    vec3 lean = normalize(n * blockCell);
    vec3 at = (vBlockPoint - blockMin) / blockCell;
    float pixel = max(length(fwidth(at)), 1e-4);
    // Blocks too small to see blend into their tone instead of flickering.
    float seen = 1.0 - smoothstep(0.18, 0.42, pixel);
    vec3 hit = at;
    vec3 inside = at - lean * 0.02;
    vec3 id = clamp(floor(inside), vec3(0.0), blockCount - 1.0);
    vec3 face = blockFace(n);
    bool met = false;
    if (blockStepped > 0.5) {
      vec3 toId;
      vec3 toFace;
      vec3 toHit;
      met = blockMeet(inside, lean, normalize(vBlockRay / blockCell), toHit, toId, toFace);
      if (met) {
        hit = toHit;
        id = toId;
        face = toFace;
      }
    }
    looks = met ? face : n;
    float shade = 1.0 + blockCut.x * (blockHash(id + 7.0) - 0.5) * 2.0 * seen;
    vec3 f = clamp(hit - id, 0.0, 1.0);
    for (int a = 0; a < 3; a++) {
      vec3 axis = vec3(a == 0 ? 1.0 : 0.0, a == 1 ? 1.0 : 0.0, a == 2 ? 1.0 : 0.0);
      float across = 1.0 - smoothstep(0.35, 0.75, abs(dot(met ? face : n, axis)));
      if (across <= 0.0) continue;
      float v = dot(f, axis);
      for (int e = 0; e < 2; e++) {
        float s = e == 0 ? -1.0 : 1.0;
        float d = e == 0 ? v : 1.0 - v;
        vec3 side = axis * s;
        bool beside = blockFilled(id + side, inside, lean);
        bool above = met && blockFilled(id + side + face, inside, lean);
        if (above) {
          shade -= blockCut.w * pow(1.0 - clamp(d / 0.6, 0.0, 1.0), 2.0) * seen;
        } else {
          float turn = 1.0 - smoothstep(0.0, 0.13 + pixel, d);
          looks += side * turn * blockCut.z * across * seen * (beside ? 0.55 : 1.0);
          if (beside || !met) shade -= blockCut.y * (1.0 - smoothstep(0.018, 0.03 + 1.2 * pixel, d)) * across * seen;
        }
      }
    }
    looks = normalize(looks);
    return shade;
  }
  // The two ways along a cube's face, as cubes.js lays them.
  vec3 cubeU(vec3 n) {
    if (abs(n.x) > 0.5) return n.x > 0.0 ? vec3(0.0, 1.0, 0.0) : vec3(0.0, 0.0, 1.0);
    if (abs(n.y) > 0.5) return n.y > 0.0 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0);
    return n.z > 0.0 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
  }
  vec3 cubeV(vec3 n) {
    if (abs(n.x) > 0.5) return n.x > 0.0 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
    if (abs(n.y) > 0.5) return n.y > 0.0 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0);
    return n.z > 0.0 ? vec3(0.0, 1.0, 0.0) : vec3(1.0, 0.0, 0.0);
  }
  // A face of a cube of the grid: its color's share, and the way it looks, in the thing's own space.
  vec3 cubeOwn(out vec3 looks) {
    vec3 n = normalize(vBlockNormal);
    vec3 u = cubeU(n);
    vec3 v = cubeV(n);
    vec2 at = vCubeFace.xy;
    float pixel = max(length(fwidth(at)), 1e-4);
    // Cubes too small to see melt into their color instead of flickering.
    float seen = 1.0 - smoothstep(0.35, 0.9, pixel);
    float near = cubeCut.w * 2.0;
    vec4 d = vec4(1.0 + at.x, 1.0 - at.x, 1.0 + at.y, 1.0 - at.y);
    vec4 turn = 1.0 - smoothstep(vec4(0.0), vec4(near + pixel * 0.5), d);
    vec4 bend = turn * turn * seen * mix(vec4(cubeCut.z), vec4(cubeCut.y), step(0.5, vCubeEdge)) * step(-0.5, vCubeEdge);
    looks = normalize(n + u * (bend.y - bend.x) + v * (bend.w - bend.z));
    vec4 line = (1.0 - smoothstep(vec4(0.0), vec4(0.05 + pixel), d)) * (1.0 - step(0.5, abs(vCubeEdge)));
    float seam = 1.0 - cubeCut.x * seen * max(max(line.x, line.y), max(line.z, line.w));
    vec2 k = at * 0.5 + 0.5;
    float closed = mix(mix(vCubeCorner.x, vCubeCorner.y, k.x), mix(vCubeCorner.w, vCubeCorner.z, k.x), k.y);
    return vCubeTint.rgb * seam * mix(vec3(1.0), cubeShade, closed * (0.65 + 0.35 * closed));
  }
`;

// parameters.block: the size of the cubes of a plain shape, and whether a whole number of them fits its box.
function cubeMaterials(THREE) {
  return class CubeMaterial extends THREE.MeshStandardMaterial {
    constructor(parameters = {}) {
      const { block, ...rest } = parameters;
      super(rest);
      this.block = { size: CUBE, fit: true, tone: 0.04, seam: 0.13, edge: 0.5, corner: 0.3, ...block };
      this.cut = {
        blockMin: { value: new THREE.Vector3() },
        blockCell: { value: new THREE.Vector3(1, 1, 1) },
        blockCount: { value: new THREE.Vector3(1, 1, 1) },
        blockStepped: { value: 1 },
        blockRound: { value: 0 },
        blockCut: { value: new THREE.Vector4(this.block.tone, this.block.seam, this.block.edge, this.block.corner) },
        cubeCut: { value: new THREE.Vector4(CUT.seam, CUT.free, CUT.level, CUT.edge) },
        cubeShade: { value: new THREE.Vector3(...CUT.shade) },
      };
    }
    copy(source) {
      super.copy(source);
      this.block = { ...source.block };
      this.cut.blockCut.value.copy(source.cut.blockCut.value);
      return this;
    }
    onBeforeCompile(shader) {
      Object.assign(shader.uniforms, this.cut);
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", `#include <common>\n${VERTEX_HEAD}`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nblockVaryings(position, normal);");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", `#include <common>\n${FRAGMENT_HEAD}`)
        .replace("#include <color_fragment>", `#include <color_fragment>
          vec3 blockLooks;
          bool ownCubes = vCubeFace.z > 0.5;
          diffuseColor.rgb *= ownCubes ? cubeOwn(blockLooks) : vec3(blockShade(blockLooks));`)
        .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize(vBlockX * blockLooks.x + vBlockY * blockLooks.y + vBlockZ * blockLooks.z);")
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nif (ownCubes) totalEmissiveRadiance += diffuseColor.rgb * vCubeTint.a;");
    }
    onBeforeRender(renderer, scene, camera, geometry) {
      if (geometry.attributes.cubeFace) return;
      const { blockMin, blockCell, blockCount, blockStepped, blockRound } = this.cut;
      const cut = { min: blockMin.value, cell: blockCell.value, count: blockCount.value };
      cutOf(THREE, geometry, cut, this.block);
      blockStepped.value = cut.stepped;
      blockRound.value = cut.round;
      send(renderer, this, this.cut);
    }
  };
}

// The clear housing: pale blue glass blocks. Its edges darken where the surface turns away from the camera, since on
// a light ground a bright edge would not show, and thin seams run between its blocks.
function clearEdges(THREE, { edge, strength, power, reflection }) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      tint: { value: new THREE.Color(edge) },
      strength: { value: strength },
      power: { value: power },
      reflection: { value: reflection },
      blockMin: { value: new THREE.Vector3() },
      blockCell: { value: new THREE.Vector3(1, 1, 1) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vPoint;
      varying vec3 vOwn;
      void main() {
        vec4 view = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-view.xyz);
        vPoint = position;
        vOwn = normal;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: `
      uniform vec3 tint;
      uniform float strength;
      uniform float power;
      uniform float reflection;
      uniform vec3 blockMin;
      uniform vec3 blockCell;
      varying vec3 vNormal;
      varying vec3 vView;
      varying vec3 vPoint;
      varying vec3 vOwn;
      void main() {
        float facing = abs(dot(normalize(vNormal), normalize(vView)));
        float rim = pow(1.0 - facing, power);
        vec3 at = (vPoint - blockMin) / blockCell;
        vec3 f = fract(at);
        vec3 d = min(f, 1.0 - f);
        vec3 pixel = max(fwidth(at), vec3(1e-4));
        vec3 across = 1.0 - smoothstep(0.35, 0.75, abs(normalize(vOwn)));
        vec3 line = (1.0 - smoothstep(vec3(0.02), vec3(0.02) + 1.5 * pixel, d)) * across * (1.0 - smoothstep(0.15, 0.4, max(pixel.x, max(pixel.y, pixel.z))));
        float seam = max(line.x, max(line.y, line.z)) * (gl_FrontFacing ? 0.2 : 0.07);
        float shine = gl_FrontFacing ? reflection * 0.1 * smoothstep(0.15, 0.0, abs(normalize(vNormal).y - 0.35)) : 0.0;
        float alpha = clamp(rim * 0.7 + seam, 0.0, 0.9) * strength;
        gl_FragColor = vec4(mix(tint, vec3(1.0), shine), clamp(alpha + shine * strength, 0.0, 1.0));
        #include <colorspace_fragment>
      }
    `,
  });
  material.onBeforeRender = (renderer, scene, camera, geometry) => {
    cutOf(THREE, geometry, { min: material.uniforms.blockMin.value, cell: material.uniforms.blockCell.value, count: new THREE.Vector3() }, { size: CUBE * 2, fit: true });
    material.uniformsNeedUpdate = true;
  };
  return material;
}

// The weave of cloth: a plain checker of threads, so a strap reads as woven beside the blocks.
function weave(THREE, contrast) {
  const size = 64;
  const pixels = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const over = ((x >> 4) + (y >> 4)) % 2;
      const thread = 0.97 + 0.03 * ((over ? x : y) % 4 < 2 ? 1 : 0);
      const value = Math.round(255 * (over ? 1 : contrast) * thread);
      pixels.set([value, value, value, 255], (y * size + x) * 4);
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

// Cloth: across and along, how many times the weave repeats over each unit of a strap: a check of cubes' size.
export const SOFT = { color: COLORS.rose, across: 2, along: 2, contrast: 0.86, selvage: 0.72 };

// How a screen of a part looks: its glass, its light, and its page.
export const screen = { material: "display", glow: 1, grid: { columns: 6, rows: 6, gutter: 0 }, pane: { top: 100, side: 34, bottom: 34 } };

// A color's three tones, and what else a cube of it needs: { rgb, glow, clear }, in linear light.
function palette(THREE) {
  const found = new Map();
  const white = new THREE.Color("#fff8ea");
  const dusk = new THREE.Color("#39406a");
  return function look(name) {
    if (found.has(name)) return found.get(name);
    const [base, tone] = String(name).split(".");
    const hex = COLORS[base] ?? GLOWS[base]?.[0] ?? CLEAR[base]?.[0];
    if (!hex || (tone !== undefined && !["0", "1", "2"].includes(tone))) throw new Error(`Voxel has no color "${name}". Its colors: ${[...Object.keys(COLORS), ...Object.keys(GLOWS), ...Object.keys(CLEAR)].join(", ")}, each also with .0, lighter, and .2, darker.`);
    const color = new THREE.Color(hex);
    if (tone === "0") color.lerp(white, 0.2);
    if (tone === "2") color.lerp(dusk, 0.3).multiplyScalar(0.82);
    const made = { rgb: color.toArray(), glow: GLOWS[base]?.[1] ?? 0, clear: base in CLEAR ? base : null };
    found.set(name, made);
    return made;
  };
}

// Gives a scene this style's backdrop, light, and materials.
// frame: the frame's size and the middle of its action area. cover: true for the frame a cover is cut from.
export function dress(THREE, scene, { frame, cover }) {
  scene.background = cover ? new THREE.Color(COVER_GROUND) : backdrop(THREE, frame);
  scene.environment = surroundings(THREE);
  scene.environmentIntensity = 0.62;

  const key = new THREE.DirectionalLight(SUN.color, SUN.power);
  const at = new THREE.Vector3(...SUN.at);
  key.position.copy(at);
  key.castShadow = true;
  key.shadow.mapSize.set(3072, 3072);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.008;
  key.shadow.radius = 2;
  Object.assign(key.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 1, far: 60 });
  scene.add(key, key.target);
  const back = new THREE.DirectionalLight("#cfe6ff", 0.35);
  back.position.set(9, 4, -6);
  scene.add(back);
  // The sun is a disk, not a point: each pass of a frame looks from another place on it.
  const side = new THREE.Vector3().crossVectors(at, new THREE.Vector3(0, 1, 0)).normalize();
  const high = new THREE.Vector3().crossVectors(side, at).normalize();
  const spread = SUN.spread * at.length();
  const light = ([u, v]) => {
    const r = spread * Math.sqrt(u);
    key.position.copy(key.target.position).add(at).addScaledVector(side, r * Math.cos(2 * Math.PI * v)).addScaledVector(high, r * Math.sin(2 * Math.PI * v));
  };

  const Cube = cubeMaterials(THREE);
  const matte = (color, more = {}) => new Cube({ color, metalness: 0, roughness: 0.78, toneMapped: false, envMapIntensity: 1, ...more });
  const see = ([color, opacity], more = {}) => matte(color, { emissive: color, emissiveIntensity: 0.16, roughness: 0.35, transparent: true, opacity, depthWrite: false, block: { fit: false, seam: 0.1, tone: 0.05 }, ...more });
  const colors = Object.fromEntries(Object.entries(COLORS).map(([name, color]) => [name, matte(color)]));
  const materials = {
    ...colors,
    soft: new THREE.MeshStandardMaterial({ color: SOFT.color, metalness: 0, roughness: 0.95, toneMapped: false }),
    // Things drawn on the grid: their cubes bring their own colors.
    cubes: matte("#ffffff"),
    ...Object.fromEntries(Object.entries(CLEAR).map(([name, [, opacity]]) => [`clear-${name}`, matte("#ffffff", { transparent: true, opacity, roughness: name === "steam" ? 0.9 : 0.3 })])),
    mouth: matte("#4b2a24"),
    lit: matte(GLOWS.lamp[0], { emissive: GLOWS.lamp[0], emissiveIntensity: GLOWS.lamp[1] }),
    display: new THREE.MeshStandardMaterial({ color: "#000000", metalness: 0, roughness: 0.6, toneMapped: false, envMapIntensity: 0 }),
    warn: matte("#d4145a", { emissive: "#c0003a", emissiveIntensity: 0.12 }),
    ghost: new THREE.MeshBasicMaterial({ color: "#d4145a", toneMapped: false, transparent: true, opacity: 0.38, depthWrite: false }),
    flow: new THREE.MeshBasicMaterial({ color: "#f0600a", toneMapped: false, side: THREE.DoubleSide }),
    liquid: see(CLEAR.water),
    current: new THREE.MeshBasicMaterial({ color: "#f2fbff", toneMapped: false, transparent: true, depthWrite: false }),
  };
  const liquids = Object.fromEntries(["water", "juice", "oil", "wine"].map((name) => [name, { liquid: see(CLEAR[name]), current: materials.current }]));
  liquids.milk = { liquid: see([COLORS.chalk, 0.95]), current: new THREE.MeshBasicMaterial({ color: COLORS.steel, toneMapped: false, transparent: true, depthWrite: false }) };

  function webbing(name) {
    const cloth = name === undefined ? materials.soft : new THREE.MeshStandardMaterial({ color: materials[name].color, metalness: 0, roughness: 0.95, toneMapped: false });
    const face = cloth.clone();
    face.map = weave(THREE, SOFT.contrast);
    const selvage = cloth.clone();
    selvage.color.multiplyScalar(SOFT.selvage);
    return { face, selvage, across: SOFT.across, along: SOFT.along };
  }

  // Clear housing. Before the video goes inside, its skin is chalk cubes.
  function glass({ edge = "#3f9fc8", strength = 0.9, tint = "#c6e6f0", power = 2.6, opacity = 0.14, reflection = 1 } = {}) {
    return {
      body: new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
      edges: clearEdges(THREE, { edge, strength, power, reflection }),
      skin: matte(COLORS.chalk, { transparent: true }),
    };
  }

  const m = materials;
  return {
    lights: { key, back }, sun: { light: key }, materials, liquids, glass, webbing,
    surface: { ...SURFACE, grain: BACKDROP.noise },
    figure: figures(THREE, m),
    film: { ...FILM, light },
  };
}

// ---- People and robots

// A person is a small toy of cubes: a large head with a cap of hair, a plain body, thick limbs. Sizes come from the
// world's measures, rounded to whole cubes, and every part turns at its joint with its cubes.
const WEAR = [{ name: "shirt" }, { name: "jacket" }, { name: "dress" }];

// A part drawn on the grid, as the world wants it: one geometry for each color, the names of a figure's own places,
// such as "skin", or of materials. shift: where the drawing's zero stands in the joint, in cubes. slim: a hair's
// breadth off its width, so that two parts as wide as each other never share a face where they cross.
function partOf(THREE, drawing, shift = [0, 0, 0], slim = 1) {
  const cells = packed(drawing.cells);
  const lists = faced(cells, cells.grid, { layerOf: (name) => name, look: () => ({ rgb: [1, 1, 1] }), half: shift });
  return [...lists].map(([name, list]) => {
    if (slim !== 1) list.position = list.position.map((v, i) => (i % 3 === 1 ? v : v * slim));
    return { geometry: pour(THREE, new THREE.BufferGeometry(), list), material: name };
  });
}
const cubesOf = (value, least = 1) => Math.max(least, Math.round(value / CUBE));

// A block with its middle over the joint: w, h, d cubes, its foot at y. round: how far its corners are cut back.
function middle(THREE, w, h, d, y, draw, slim) {
  const drawing = createDrawing();
  draw(drawing, w - 1, h - 1, d - 1);
  return partOf(THREE, drawing, [-(w - 1) / 2, y, -(d - 1) / 2], slim);
}

function figures(THREE, m) {
  const FACE = {
    calm: { eyes: ["#", "#"], mouth: [] },
    smile: { eyes: ["#", "#"], mouth: ["oooo", ".##."] },
    wow: { eyes: ["##", "##"], mouth: ["##", "##"] },
    shut: { eyes: ["##"], mouth: [] },
    sad: { eyes: ["#", "#"], mouth: [".##.", "#..#"] },
  };
  const headSize = ({ head }) => {
    const h = cubesOf(head, 5);
    return [Math.max(5, Math.round(h * 0.94)), h, Math.max(5, Math.round(h * 0.86))];
  };
  const parts = {
    head(measures) {
      const { cut } = measures;
      const [w, h, d] = headSize(measures);
      const bald = cut === "none";
      const extra = cut === "long" ? Math.round(h * 0.45) : 0;
      return middle(THREE, w, h, d, -h / 2, (drawing, x1, y1, z1) => {
        drawing.box("skin", [0, 0, 0], [x1, y1, z1], { round: Math.max(1, Math.round(w / 6)) });
        if (bald) return;
        // Hair: over the top, down the back, and short of the face at the sides.
        const brow = y1 - Math.max(1, Math.round(h * 0.2));
        const nape = Math.round(h * 0.3);
        drawing.paint.where("hair", (x, y, z) => y > brow || (z < z1 * 0.42 && y > nape) || ((x < 1 || x > x1 - 1) && z < z1 * 0.62 && y > h * 0.46) || (z >= z1 - 1 && y === brow && (x < x1 * 0.4 || x === x1)));
        drawing.box("hair", [1, y1 + 1, 1], [x1 - 1, y1 + 1, z1 - 2]);
        if (cut === "long") drawing.box("hair", [0, nape - extra, -1], [x1, y1 - 1, 1]);
        if (cut === "bun") drawing.box("hair", [Math.round(x1 / 2) - 1, y1 - 1, -3], [Math.round(x1 / 2) + 1 + (x1 % 2), y1 + 2, -1]);
      });
    },
    // Each face is its eyes and its mouth, on cubes that stand a little out of the head: # dark, o teeth.
    faces(measures) {
      const [w, h, d] = headSize(measures);
      return Object.fromEntries(Object.entries(FACE).map(([name, { eyes, mouth }]) => {
        const drawing = createDrawing();
        const [LOOK, MOUTH] = ["ink", "mouth"];
        const apart = Math.max(1, Math.round(w * 0.2));
        const level = Math.round(h * 0.4);
        const odd = w % 2;
        const put = (color, rows, x, y) => rows.forEach((row, r) => [...row].forEach((letter, c) => letter !== "." && drawing.box(letter === "o" ? "chalk" : color, [x + c, y - r, 0], [x + c, y - r, 0])));
        const wide = eyes[0].length;
        put(LOOK, eyes, -apart - wide, level + eyes.length - 1);
        put(LOOK, eyes, apart + (odd ? 1 : 0), level + eyes.length - 1);
        // A head of an odd number of cubes takes a mouth one cube wider.
        if (mouth.length) put(MOUTH, odd ? mouth.map((row) => row.slice(0, 2) + row[1] + row.slice(2)) : mouth, -Math.floor(mouth[0].length / 2), level - 2);
        return [name, partOf(THREE, drawing, [odd ? 0 : 0.5, -h / 2, d / 2 - 0.5 + 0.18], 1.025).map((one) => ({ ...one, material: m[one.material] }))];
      }));
    },
    neck: () => [],
    trunk({ chest, halfChest, wear }) {
      const h = cubesOf(chest * 0.98, 4);
      const w = cubesOf(2 * halfChest, 5);
      const d = Math.max(4, Math.round(w * 0.6));
      return middle(THREE, w, h, d, 0, (drawing, x1, y1, z1) => {
        drawing.box("top", [0, 0, 0], [x1, y1, z1], { round: 1 });
        drawing.paint.box("skin", [Math.floor(x1 / 2) - 1, y1, 1], [Math.ceil(x1 / 2) + 1, y1, z1]);
        if (wear?.name === "jacket") {
          drawing.paint.box("chalk", [Math.floor(x1 / 2) - 1, 1, z1], [Math.ceil(x1 / 2) + 1, y1, z1]);
          drawing.paint.box("ink", [0, 0, 0], [x1, 0, z1]);
        }
      }).map(named);
    },
    hips({ chest, halfChest, thigh, wear }) {
      const w = cubesOf(2 * halfChest, 5);
      const d = Math.max(4, Math.round(w * 0.6));
      if (wear?.name === "dress") {
        const h = cubesOf(0.2 * chest + thigh * 0.95, 3);
        return middle(THREE, w + 4, h, d + 4, -h + 1, (drawing, x1, y1, z1) => {
          for (let y = 0; y <= y1; y++) {
            const cut = Math.min(2, Math.floor((y / Math.max(1, y1)) * 3));
            drawing.box("top", [cut, y, cut], [x1 - cut, y, z1 - cut]);
          }
          drawing.carve.box([4, 0, 4], [x1 - 4, y1 - 2, z1 - 4]);
        });
      }
      const h = cubesOf(0.2 * chest, 2);
      return middle(THREE, w, h, d, -h, (drawing, x1, y1, z1) => drawing.box("legs", [0, 0, 0], [x1, y1, z1]), 0.98);
    },
    upperArm: ({ arm, limb }) => limbOf(arm, limb, "top", 0),
    forearm: ({ fore, limb, wear }) => limbOf(fore, limb, wear?.name === "jacket" ? "top" : "skin", 1),
    hand({ hand }) {
      const w = cubesOf(2 * hand, 2);
      return middle(THREE, w, w, w, -w * 0.72, (drawing, x1, y1, z1) => drawing.box("skin", [0, 0, 0], [x1, y1, z1]), 1.02);
    },
    thigh: ({ thigh, limb, hip }) => limbOf(thigh, Math.min(limb * 1.2, hip * 0.98), "legs", 0),
    shin: ({ shin, limb, hip, wear }) => limbOf(shin, Math.min(limb * 1.2, hip * 0.98), wear?.name === "dress" ? "skin" : "legs", 1),
    shoe({ foot, limb, hip }) {
      const w = Math.min(cubesOf(2.7 * limb, 3), Math.max(2, Math.floor((2 * hip) / CUBE)));
      const h = cubesOf(foot + 0.6 * limb, 2);
      const d = cubesOf(4.2 * limb, 4);
      const made = middle(THREE, w, h, d, -foot / CUBE, (drawing, x1, y1, z1) => {
        drawing.box("shoes", [0, 0, 0], [x1, y1, z1]);
        if (h > 2) drawing.carve.box([0, y1, Math.ceil(z1 * 0.62)], [x1, y1, z1]);
      });
      return made.map((one) => ({ ...one, position: [0, 0, 0.75 * limb] }));
    },
  };
  // A color of the style in a figure's part is a material.
  const named = (one) => (typeof one.material === "string" && m[one.material] ? { ...one, material: m[one.material] } : one);
  // An arm or a leg from its joint down: over: whole cubes over the joint for the upper half, none for the lower.
  function limbOf(length, limb, color, lower) {
    const w = cubesOf(2 * limb, 2);
    const h = cubesOf(length, 2) + (lower ? 0 : Math.floor(w / 2));
    return middle(THREE, w, h, w, -cubesOf(length, 2), (drawing, x1, y1, z1) => drawing.box(color, [0, 0, 0], [x1, y1, z1]), lower ? 0.965 : 1);
  }
  const robotParts = {
    trunk({ chest, halfChest }) {
      const w = cubesOf(2.3 * halfChest, 5);
      const h = cubesOf(chest * 0.94, 4);
      const d = Math.max(4, Math.round(w * 0.66));
      return middle(THREE, w, h, d, 0, (drawing, x1, y1, z1) => {
        drawing.box("body", [0, 1, 0], [x1, y1, z1], { round: 1 }).box("joint", [1, 0, 1], [x1 - 1, 0, z1 - 1]);
        drawing.paint.box("joint", [2, Math.round(y1 * 0.45), z1], [x1 - 2, y1 - 2, z1]);
        drawing.paint.box("light", [3, y1 - 3, z1], [3, y1 - 3, z1]);
      });
    },
    neck: ({ limb }) => middle(THREE, cubesOf(1.6 * limb, 2), 2, cubesOf(1.6 * limb, 2), -1, (drawing, x1, y1, z1) => drawing.box("joint", [0, 0, 0], [x1, y1, z1])),
    head({ head }) {
      const h = cubesOf(head * 0.92, 5);
      const w = Math.round(h * 1.3);
      const d = Math.round(h * 0.95);
      return middle(THREE, w, h, d, -h / 2, (drawing, x1, y1, z1) => {
        drawing.box("body", [0, 0, 0], [x1, y1, z1], { round: 1 });
        drawing.paint.box("screen", [1, 2, z1], [x1 - 1, y1 - 1, z1]);
        const eye = Math.round(h * 0.5);
        for (const x of [Math.round(x1 * 0.28), x1 - Math.round(x1 * 0.28)]) drawing.paint.box("light", [x, eye - 1, z1], [x, eye, z1]);
        const mid = Math.floor(x1 / 2);
        drawing.box("joint", [mid, y1 + 1, Math.floor(z1 / 2)], [mid, y1 + 2, Math.floor(z1 / 2)]).box("light", [mid, y1 + 3, Math.floor(z1 / 2)], [mid, y1 + 3, Math.floor(z1 / 2)]);
        drawing.box("joint", [-1, eye - 1, Math.floor(z1 / 2) - 1], [-1, eye + 1, Math.floor(z1 / 2) + 1]).box("joint", [x1 + 1, eye - 1, Math.floor(z1 / 2) - 1], [x1 + 1, eye + 1, Math.floor(z1 / 2) + 1]);
      });
    },
    hips: () => [],
    upperArm: ({ arm, limb }) => limbOf(arm, limb, "joint", 0),
    forearm: ({ fore, limb }) => limbOf(fore, limb * 1.25, "body", 1),
    hand: ({ hand }) => middle(THREE, cubesOf(2 * hand, 2), cubesOf(2 * hand, 2), cubesOf(2 * hand, 2), -cubesOf(2 * hand, 2) * 0.72, (drawing, x1, y1, z1) => drawing.box("joint", [0, 0, 0], [x1, y1, z1])),
    thigh: ({ thigh, limb, hip }) => limbOf(thigh, Math.min(limb, hip * 0.98), "joint", 0),
    shin: ({ shin, limb, hip }) => limbOf(shin, Math.min(limb * 1.25, hip * 0.98), "body", 1),
    shoe: (measures) => parts.shoe(measures).map((one) => ({ ...one, material: "joint" })),
  };
  return {
    head: 0.3, robotHead: 0.27, limb: 0.055, legs: 0.46, arms: 0.5, round: 0.3,
    person: {
      skin: [m.sand, m.honey, m.cocoa, m.umber],
      top: [m.tangerine, m.teal, m.lilac, m.sky, m.tomato, m.sun, m.leaf, m.rose],
      legs: m.ink, shoes: m.chalk, hair: [m.umber, m.ink, m.tangerine, m.sun, m.stone],
    },
    robot: { body: [m.chalk, m.teal, m.tangerine, m.lilac], joint: m.ink, screen: m.ink, light: m.lit },
    parts, robotParts, wear: WEAR,
  };
}

// ---- What a scene builds with: kit.style

export function builders(kit) {
  const { THREE, materials, scene } = kit;
  const look = palette(THREE);
  const one = looseCube(THREE);
  const layerOf = (name) => look(name).clear ?? "body";

  // A thing in the scene, built of a drawing's cubes. It is a group: place it with position, best by whole cubes.
  // ground: false when it doesn't stand on the floor, so its lowest row isn't shaded by it.
  function thing(drawing, { ground = true } = {}) {
    const cells = packed(drawing.cells);
    const group = new THREE.Group();
    const layers = new Map();
    const layer = (name) => {
      if (!layers.has(name)) {
        const mesh = new THREE.Mesh(new THREE.BufferGeometry(), name === "body" ? materials.cubes : materials[`clear-${name}`]);
        if (name !== "body") {
          // Clear cubes hide one another, so a pool reads as one body, and never what is solid inside.
          mesh.material = mesh.material.clone();
          mesh.material.depthWrite = true;
          mesh.renderOrder = name === "glass" ? 0.2 : -0.5;
          if (name === "steam") mesh.renderOrder = 0.1;
          if (name !== "glass") mesh.userData.liquid = true;
        }
        group.add(mesh);
        layers.set(name, mesh);
      }
      return layers.get(name);
    };
    const lowest = Math.min(...cells.filled.map(({ y }) => y));
    const draw = (grid) => {
      const lists = faced(cells, grid, { layerOf, look, ground: ground && lowest >= 0 });
      for (const name of lists.keys()) layer(name);
      for (const [name, mesh] of layers) {
        const list = lists.get(name);
        mesh.visible = Boolean(list?.count);
        // A color that is gone gives up its cubes too. Every frame starts with all objects shown, and a state that stays
        // is not drawn again, so a mesh that was only hidden would come back with its old cubes.
        if (mesh.visible || mesh.userData.empty !== true) pour(THREE, mesh.geometry, mesh.visible ? list : { count: 0, index: [] });
        mesh.userData.empty = !mesh.visible;
      }
    };
    let now = "whole";
    draw(cells.grid);

    // The cubes on their way, when the thing is put together or comes apart.
    let loose = null;
    const flying = () => {
      if (loose) return loose;
      const most = cells.filled.length;
      const geometry = one.clone();
      const tint = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);
      geometry.setAttribute("cubeTint", tint);
      loose = new THREE.InstancedMesh(geometry, materials.cubes, most);
      loose.frustumCulled = false;
      loose.castShadow = true;
      loose.receiveShadow = true;
      loose.userData.tint = tint;
      group.add(loose);
      return loose;
    };
    const paths = new Map();
    const pose = { matrix: new THREE.Matrix4(), turn: new THREE.Quaternion(), axis: new THREE.Vector3(), at: new THREE.Vector3(), size: new THREE.Vector3(1, 1, 1) };
    const span = (axis) => {
      const all = cells.filled.map((cell) => cell[axis]);
      return [Math.min(...all), Math.max(...all)];
    };
    const bounds = { x: span("x"), y: span("y"), z: span("z") };
    // When each cube goes, from 0 to 1, and where from, in cubes.
    function plan(order, from, spreadOut) {
      const key = `${typeof order === "function" ? order : order}|${from}|${spreadOut}`;
      if (paths.has(key)) return paths.get(key);
      const share = (axis, v) => (v - bounds[axis][0]) / Math.max(1, bounds[axis][1] - bounds[axis][0]);
      const ways = {
        up: (c) => share("y", c.y), down: (c) => 1 - share("y", c.y), right: (c) => share("x", c.x), left: (c) => 1 - share("x", c.x),
        front: (c) => share("z", c.z), out: (c) => Math.hypot(share("x", c.x) - 0.5, share("y", c.y) - 0.5, share("z", c.z) - 0.5) / 0.87, any: () => 0,
      };
      const rank = typeof order === "function" ? (c) => order(c.x, c.y, c.z) : ways[order];
      if (!rank) throw new Error(`build() has no order "${order}". It has ${Object.keys(ways).join(", ")}, or a function (x, y, z) from 0 to 1.`);
      const noise = order === "any" ? 1 : 0.22;
      const ranked = cells.filled.map((cell, n) => ({ cell, n, r: rank(cell) * (1 - noise) + noise * hash(cell.x + 3, cell.y, cell.z + 7) }));
      const sorted = [...ranked].sort((a, b) => a.r - b.r);
      const heap = from === "heap" ? heapCells(sorted.length) : null;
      sorted.forEach((item, i) => {
        item.when = i / Math.max(1, sorted.length - 1);
        const { x, y, z } = item.cell;
        // A cube of the heap's outside goes first, and comes back to it last.
        if (heap) item.start = [heap[sorted.length - 1 - i][0] + spreadOut[0], heap[sorted.length - 1 - i][1] - Math.min(0, bounds.y[0]), heap[sorted.length - 1 - i][2] + spreadOut[1]];
        else item.start = [x + from[0] + 3 * (hash(x, y, z + 11) - 0.5), y + from[1] + 4 * hash(x + 5, y, z), z + from[2] + 3 * (hash(x, y + 9, z) - 0.5)];
      });
      paths.set(key, sorted);
      return sorted;
    }

    // Puts the thing together cube by cube: k from 0, nothing or the heap, to 1, whole. Run k back and it comes apart.
    //   order   which cubes go first: "up", "down", "left", "right", "front", "out", "any", or a function
    //   from    where a cube comes from: [x, y, z], how far from its place, in cubes, or "heap", a heap on the floor
    //   heapAt  with "heap": where the heap lies, [x, z] from the thing's zero, in cubes
    //   flight  how much of the whole time one cube is on its way
    group.build = (k, { order = "up", from = [0, 14, 0], heapAt = [0, 0], flight = 0.22 } = {}) => {
      const share = Math.min(Math.max(k, 0), 1);
      if (share >= 1) {
        if (loose) loose.visible = false;
        if (now !== "whole") draw(cells.grid);
        now = "whole";
        return group;
      }
      const key = `build ${share} ${order} ${from} ${heapAt} ${flight}`;
      if (key === now) return group;
      now = key;
      const list = plan(order, from, heapAt);
      const grid = new Uint16Array(cells.grid.length);
      const mesh = flying();
      const tint = mesh.userData.tint;
      let n = 0;
      for (const { cell, when, start } of list) {
        const p = Math.min(Math.max((share - when * (1 - flight)) / flight, 0), 1);
        if (p >= 1) {
          grid[cell.i] = cells.grid[cell.i];
          continue;
        }
        const resting = p <= 0;
        if (resting && from !== "heap") continue;
        const e = p * p * (3 - 2 * p);
        const high = from === "heap" ? 10 * Math.sin(Math.PI * e) : 0;
        pose.at.set((start[0] + (cell.x - start[0]) * e) * CUBE, (start[1] + (cell.y - start[1]) * e + 0.5 + high) * CUBE, (start[2] + (cell.z - start[2]) * e) * CUBE);
        pose.axis.set(hash(cell.x, cell.y) - 0.5, hash(cell.y, cell.z) - 0.5, hash(cell.z, cell.x) - 0.5).normalize();
        pose.turn.setFromAxisAngle(pose.axis, resting ? 0 : Math.PI * Math.sin(Math.PI * e) * 0.7);
        pose.size.setScalar(from === "heap" ? 1 : Math.min(1, p * 6));
        mesh.setMatrixAt(n, pose.matrix.compose(pose.at, pose.turn, pose.size));
        const { rgb, glow } = look(cell.name);
        const tone = 1 + (hash(cell.x, cell.y, cell.z) - 0.5) * 0.075;
        tint.setXYZW(n, rgb[0] * tone, rgb[1] * tone, rgb[2] * tone, glow);
        n += 1;
      }
      mesh.count = n;
      mesh.visible = n > 0;
      mesh.instanceMatrix.needsUpdate = true;
      tint.needsUpdate = true;
      draw(grid);
      return group;
    };

    // Changes the cubes as the video goes: change(state, to), to(x, y, z, name) gives a cube's color now, or null when it
    // is not there. state says which picture it is, a number or a word: the thing is drawn again only when it changes,
    // so step it, as Math.floor(t * 8) does.
    group.change = (state, to) => {
      const key = `change ${state}`;
      if (loose) loose.visible = false;
      if (key === now) return group;
      now = key;
      const grid = new Uint16Array(cells.grid.length);
      for (const { x, y, z, i, name } of cells.filled) {
        const next = to(x, y, z, name);
        if (!next) continue;
        if (!cells.numbers.has(next)) cells.numbers.set(next, cells.names.push(next) - 1);
        grid[i] = cells.numbers.get(next);
      }
      draw(grid);
      return group;
    };
    group.count = cells.filled.length;
    // The middle of a cell in the scene, for a label's anchor or a claim.
    group.cell = (x, y, z, target = new THREE.Vector3()) => group.localToWorld(target.set(x * CUBE, (y + 0.5) * CUBE, z * CUBE));
    return group;
  }

  function drawing() {
    const made = createDrawing();
    made.thing = (options) => thing(made, options);
    return made;
  }

  // A place moved to whole cubes: a number, or a list of them.
  const snap = (value) => (Array.isArray(value) ? value.map(snap) : Math.round(value / CUBE) * CUBE);
  // Which of n drawings of a cycle is on at a time, rate drawings a second.
  const cycle = (t, n, rate = 8) => ((Math.floor(t * rate + 1e-6) % n) + n) % n;
  // Colors by the cell, for a shape's first word: two colors in a loose mix, share of the second; two in a check, as
  // cloth; and tones from low to high between two heights, in cubes.
  const mix = (a, b, share = 0.3, seed = 0) => (x, y, z) => (hash(x + seed, y + 17, z) < share ? b : a);
  const weaveOf = (a, b, size = 1) => (x, y, z) => ((Math.floor(x / size) + Math.floor(y / size) + Math.floor(z / size)) % 2 ? b : a);
  const rise = (names, low, high) => (x, y, z) => names[Math.min(names.length - 1, Math.max(0, Math.floor(((y - low) / (high - low)) * names.length + (hash(x, y, z) - 0.5) * 0.8)))];
  // A smooth line through points, as more points, for tube().
  const curve = (points, steps = 24) => new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, "centripetal").getPoints(steps).map((p) => p.toArray());
  return { CUBE, COLORS, drawing, snap, cycle, mix, weave: weaveOf, rise, curve, hash };
}
