// The checks on defects that no style can leave to the eye: what fades or merges on a phone, a frame that
// depends on more than its time, a part lost inside liquid, and a plate whose faces reach across its holes.
// They are the same for every solid style: they look at the picture the style draws, not at its colors' names.

// On a phone a thin part fades into what is behind it below this many pixels of the frame, when the two show
// little contrast, and disappears below the second number whatever is behind it.
const FADES_BELOW = 6;
const GONE_BELOW = 1.5;
// A part counts as thin when it is at least this many times longer than it is thin on screen.
const THIN_SHAPE = 8;
// Parts smaller than this many pixels on screen are left alone: they are too small to matter or mostly hidden.
const SMALLEST = 30;
// Two parts read as one where the picture shows less contrast than this across the edge between them, a share
// of full brightness in any of red, green, and blue: no change of color, no line of light along the edge.
const FLAT_EDGE = 0.05;
// A thin part fades where its own color is closer than this to the color right beside it.
const FAINT = 0.1;
// Two parts are reported when they meet along at least this many pixels, most of it without contrast.
const SHARED_EDGE = 80;
// How far out from an edge, in the frame's pixels, the sides are looked at for a line drawn along it.
const LINE_OUT = [4, 6, 9, 13];
const FLAT_SHARE = 0.6;
// How often the checks look at the picture, in seconds, and at most how many times in one video.
const LOOK_STEP = 1;
const MOST_LOOKS = 60;
const TIME_STEP = 0.5;
const MOST_TIMES = 120;

export function createCraftChecks({ THREE, kit, world, timing: TIMING, frame, probe, renderer, drawSharp, at }) {
  const { width: WIDTH, height: HEIGHT } = frame.FRAME;
  const { poseWorld, visibleInWorld } = probe;
  const gl = renderer.getContext();

  const owner = new Map();
  for (const [name, value] of Object.entries(world.parts ?? {})) {
    for (const object of Array.isArray(value) ? value : [value]) object?.traverse?.((node) => node.isMesh && owner.set(node, name));
  }
  const times = (step, most) => {
    const list = [];
    const length = TIMING.duration;
    const every = Math.max(step, length / most);
    for (let time = Math.min(every / 2, length); time < length; time += every) list.push(time);
    return list;
  };
  const materialKey = new Map(Object.entries(kit.materials ?? {}).map(([key, material]) => [material, key]));
  const named = (mesh) => (owner.has(mesh) ? `"${owner.get(mesh)}"` : "a part that isn't in parts");

  // ---- What fades or merges on a phone. The check draws the frame as the video shows it, then once more with
  // every solid mesh in a flat color of its own, so it knows which mesh covers each pixel: which parts meet,
  // how much the picture changes across the edge between them, and what shows right beside a thin part.

  const idMaterials = new Map();
  function idMaterial(id, side) {
    const key = `${id}|${side}`;
    if (!idMaterials.has(key)) {
      const color = new THREE.Vector3((id & 255) / 255, ((id >> 8) & 255) / 255, ((id >> 16) & 255) / 255);
      idMaterials.set(key, new THREE.ShaderMaterial({
        uniforms: { id: { value: color } },
        vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform vec3 id; void main() { gl_FragColor = vec4(id, 1.0); }",
        side,
      }));
    }
    return idMaterials.get(key);
  }

  // The meshes that hide what is behind them. Glass, liquid, force marks, and see-through shapes let the picture
  // behind them show, so they are left out, and so are the floor, which stands for the backdrop under the object, and the air.
  function solidMeshes() {
    const list = [];
    kit.scene.traverseVisible((node) => {
      if (!node.isMesh || node.isInstancedMesh || node.userData.mark || node.userData.liquid || node.userData.surface || kit.inAir(node) || !visibleInWorld(node)) return;
      const material = Array.isArray(node.material) ? node.material[0] : node.material;
      if (node.userData.shell && !(node.userData.skin && material.opacity > 0.5)) return;
      if (!node.userData.shell && material?.transparent && material.opacity < 0.9 && !node.userData.throughLiquid) return;
      if (material?.blending === THREE.AdditiveBlending) return;
      list.push(node);
    });
    return list;
  }

  let real = null;
  function drawReal() {
    drawSharp();
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    if (!real || real.length !== width * height * 4) real = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, real);
    return { data: real, width, height };
  }

  const nothing = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  let target = null;
  let ids = null;
  function drawIds(meshes) {
    target ??= new THREE.WebGLRenderTarget(WIDTH, HEIGHT, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: true, generateMipmaps: false });
    ids ??= new Uint8Array(WIDTH * HEIGHT * 4);
    // What isn't counted draws nothing, but stays in the scene: a housing's solid skin hangs on its glass.
    const keep = new Set(meshes);
    const hidden = [];
    kit.scene.traverseVisible((node) => {
      if ((node.isMesh || node.isLine || node.isPoints || node.isSprite) && !keep.has(node)) hidden.push([node, node.material]);
    });
    for (const [node] of hidden) node.material = nothing;
    const kept = meshes.map((mesh) => mesh.material);
    meshes.forEach((mesh, i) => {
      const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      mesh.material = idMaterial(i + 1, material?.side ?? THREE.FrontSide);
    });
    const background = kit.scene.background;
    const clear = renderer.getClearColor(new THREE.Color());
    const clearAlpha = renderer.getClearAlpha();
    const shadows = renderer.shadowMap.autoUpdate;
    kit.scene.background = null;
    renderer.shadowMap.autoUpdate = false;
    renderer.setRenderTarget(target);
    renderer.setClearColor(0x000000, 1);
    renderer.clear();
    renderer.render(kit.scene, kit.camera);
    renderer.readRenderTargetPixels(target, 0, 0, WIDTH, HEIGHT, ids);
    renderer.setRenderTarget(null);
    renderer.setClearColor(clear, clearAlpha);
    renderer.shadowMap.autoUpdate = shadows;
    kit.scene.background = background;
    meshes.forEach((mesh, i) => (mesh.material = kept[i]));
    for (const [node, material] of hidden) node.material = material;
    return ids;
  }

  // How much the picture changes across the edge between pixel (x, y) and its neighbor one step along (dx, dy),
  // in the frame's pixels: between the two sides, and between either side and the edge itself, where a rounded
  // edge catches its line of light.
  function contrast(picture, x, y, dx, dy) {
    const { data, width, height } = picture;
    const k = width / WIDTH;
    const color = (fx, fy) => {
      const px = Math.min(width - 1, Math.max(0, Math.floor(fx * k)));
      const py = Math.min(height - 1, Math.max(0, Math.floor(fy * k)));
      const i = (py * width + px) * 4;
      return [data[i], data[i + 1], data[i + 2]];
    };
    const mean = (a, b) => a.map((value, c) => (value + b[c]) / 2);
    // u: how far from the edge, in the frame's pixels, toward the neighbor.
    const across = (u) => (dx ? color(x + 1 + u, y + 0.5) : color(x + 0.5, y + 1 + u));
    const one = mean(across(-2.5), across(-1.5));
    const two = mean(across(1.5), across(2.5));
    const edge = mean(across(-0.25), across(0.25));
    const apart = (a, b) => Math.max(...a.map((value, c) => Math.abs(value - b[c]))) / 255;
    // A line of ink drawn along the edge, as thick as in a drawing, covers both sides near it. Then the parts are
    // told apart past the line: by their colors, or by the line itself, darker than both sides farther out. Only an
    // edge that is such a line is looked past: a band of one color across the edge that a side then leaves, as a
    // thin part does, is no line.
    const shade = (color) => (color[0] + color[1] + color[2]) / 3 / 255;
    const inked = (a, b) => {
      const [e, x, y] = [shade(edge), shade(a), shade(b)];
      return e <= Math.min(x, y) + FLAT_EDGE / 2 && e < Math.max(x, y) - FLAT_EDGE;
    };
    const beyond = apart(one, two) < FLAT_EDGE && apart(edge, one) < FLAT_EDGE && apart(edge, two) < FLAT_EDGE
      ? Math.max(...LINE_OUT.map((u) => {
        const [a, b] = [across(-u), across(u)];
        return inked(a, b) ? apart(a, b) + apart(edge, a) + apart(edge, b) : 0;
      }))
      : 0;
    return Math.max(apart(one, two), apart(edge, one), apart(edge, two), beyond);
  }

  // How thick a round part shows across, in the frame's pixels: a rod, a pin, a spring's wire, a tube, or a
  // cylinder, from its own size and how far it is from the camera. Other shapes are left to the eye.
  const centre = new THREE.Vector3();
  const forward = new THREE.Vector3();
  const scale = new THREE.Vector3();
  function shownThickness(mesh) {
    const geometry = mesh.geometry;
    const across = geometry.userData.thickness
      ?? (geometry.type === "TubeGeometry" ? 2 * geometry.parameters.radius : null)
      ?? (geometry.type === "CylinderGeometry" ? 2 * Math.min(geometry.parameters.radiusTop, geometry.parameters.radiusBottom) : null);
    if (!across) return null;
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    centre.copy(geometry.boundingSphere.center).applyMatrix4(mesh.matrixWorld);
    kit.camera.getWorldDirection(forward);
    const depth = centre.sub(kit.camera.getWorldPosition(new THREE.Vector3())).dot(forward);
    if (depth <= 0) return null;
    scale.setFromMatrixScale(mesh.matrixWorld);
    const size = across * Math.min(scale.x, scale.z);
    return (size * HEIGHT) / (2 * depth * Math.tan((kit.camera.fov * Math.PI) / 360));
  }

  // The color of one pixel of the frame in the picture drawn at the screen's own size: the mean of the block
  // of the drawn picture it covers.
  const block = [0, 0, 0];
  function blockColor(picture, x, y) {
    const { data, width, height } = picture;
    const k = Math.max(1, Math.round(width / WIDTH));
    block[0] = block[1] = block[2] = 0;
    for (let j = 0; j < k; j++) {
      for (let i = 0; i < k; i++) {
        const px = Math.min(width - 1, x * k + i);
        const py = Math.min(height - 1, y * k + j);
        const at = (py * width + px) * 4;
        block[0] += data[at];
        block[1] += data[at + 1];
        block[2] += data[at + 2];
      }
    }
    return block.map((value) => value / (k * k));
  }

  function phoneAudit(warnings) {
    const thin = new Map();
    const pairs = new Map();
    for (const time of times(LOOK_STEP, MOST_LOOKS)) {
      poseWorld(time);
      const picture = drawReal();
      const meshes = solidMeshes();
      if (!meshes.length || meshes.length > 65000) continue;
      const data = drawIds(meshes);
      const count = meshes.length;
      const idAt = (i) => data[i * 4] | (data[i * 4 + 1] << 8) | (data[i * 4 + 2] << 16);
      const partOf = (id) => (id ? owner.get(meshes[id - 1]) ?? null : null);
      // Per mesh of a part: its area, its own color, and the color right beside it. Per pair of meshes of
      // different parts: how long they meet, and how much of that without contrast.
      const own = new Map();
      const meet = new Map();
      const entry = (id) => own.get(id) ?? own.set(id, { area: 0, color: [0, 0, 0], behind: [0, 0, 0], seen: 0 }).get(id);
      const edge = (a, b, x, y, dx, dy) => {
        const [na, nb] = [partOf(a), partOf(b)];
        if (na && na === nb) return;
        for (const [id, other] of [[a, [x + dx, y + dy]], [b, [x, y]]]) {
          if (!partOf(id)) continue;
          const mine = entry(id);
          const color = blockColor(picture, other[0], other[1]);
          for (let c = 0; c < 3; c++) mine.behind[c] += color[c];
          mine.seen += 1;
        }
        if (!a || !b || (!na && !nb)) return;
        const value = contrast(picture, x, y, dx, dy);
        const key = a < b ? a * 65536 + b : b * 65536 + a;
        const seen = meet.get(key) ?? meet.set(key, { length: 0, flat: 0 }).get(key);
        seen.length += 1;
        if (value < FLAT_EDGE) seen.flat += 1;
      };
      for (let y = 0; y < HEIGHT; y++) {
        for (let x = 0; x < WIDTH; x++) {
          const i = y * WIDTH + x;
          const id = idAt(i);
          if (id > count) continue;
          if (partOf(id)) {
            const mine = entry(id);
            mine.area += 1;
            const color = blockColor(picture, x, y);
            for (let c = 0; c < 3; c++) mine.color[c] += color[c];
          }
          if (x + 1 < WIDTH) {
            const right = idAt(i + 1);
            if (right !== id && right <= count) edge(id, right, x, y, 1, 0);
          }
          if (y + 1 < HEIGHT) {
            const up = idAt(i + WIDTH);
            if (up !== id && up <= count) edge(id, up, x, y, 0, 1);
          }
        }
      }
      for (const [key, seen] of meet) {
        if (seen.length < SHARED_EDGE || seen.flat < FLAT_SHARE * seen.length) continue;
        const who = [meshes[Math.floor(key / 65536) - 1], meshes[(key % 65536) - 1]];
        const pair = [named(who[0]), named(who[1])].sort().join(" and ");
        const before = pairs.get(pair) ?? { first: time, longest: 0 };
        before.longest = Math.max(before.longest, seen.length);
        pairs.set(pair, before);
      }
      for (const [id, mine] of own) {
        const mesh = meshes[id - 1];
        const width = shownThickness(mesh);
        if (width === null || mine.area < SMALLEST || !mine.seen) continue;
        if (mine.area < THIN_SHAPE * Math.max(width, 1) ** 2) continue;
        // How far the part's own color is from the color right beside it, as a share of full brightness.
        const apart = Math.max(...[0, 1, 2].map((c) => Math.abs(mine.color[c] / mine.area - mine.behind[c] / mine.seen))) / 255;
        const faint = apart < FAINT;
        if (width >= (faint ? FADES_BELOW : GONE_BELOW)) continue;
        const name = owner.get(mesh);
        const before = thin.get(name) ?? { first: time, width, faint };
        if (width < before.width) Object.assign(before, { width, faint });
        thin.set(name, before);
      }
    }
    for (const [name, seen] of thin) {
      warnings.push(seen.faint
        ? `"${name}" shows ${seen.width.toFixed(1)} px thin from ${at(seen.first)}, with little contrast against what is behind it: on a phone a thin part fades below about ${FADES_BELOW} px. Make it thicker, bring the camera closer, or put something lighter or darker behind it.`
        : `"${name}" shows ${seen.width.toFixed(1)} px thin from ${at(seen.first)}: on a phone a part disappears below about ${GONE_BELOW} px, whatever is behind it. Make it thicker or bring the camera closer.`);
    }
    for (const [pair, seen] of pairs) {
      warnings.push(`${pair} meet on screen along ${Math.round(seen.longest)} px from ${at(seen.first)} with almost no contrast between them: on a phone they read as one patch. Give one of them a material that reads apart, light on dark or another color. If they are pieces of one thing that the viewer needn't tell apart, such as a tower and its roof, list them in parts as one part.`);
    }
  }

  // ---- A frame that depends on more than its time. Frames are drawn out of order by several workers, so
  // update(t) must give the same picture for the same t whatever came before. The check poses the scene forward,
  // then backward, and compares.

  // Every object's place, visibility, and material, and the shape of what winds or fills, as one list per object.
  const materialIds = new Map();
  function snapshot() {
    const objects = [];
    kit.scene.traverse((node) => {
      // A hidden object can keep any pose: only what shows has to be the same.
      let shown = true;
      for (let up = node; up && shown; up = up.parent) shown = up.visible;
      if (!shown) {
        objects.push({ node, values: [0] });
        return;
      }
      const values = [1, ...node.matrixWorld.elements];
      if (node.isMesh) {
        const material = Array.isArray(node.material) ? node.material[0] : node.material;
        if (!materialIds.has(material)) materialIds.set(material, materialIds.size + 1);
        values.push(materialIds.get(material), material?.opacity ?? 1);
        const position = node.geometry?.attributes?.position;
        if (position && node.geometry.userData.version !== undefined) {
          const last = position.count - 1;
          values.push(position.getX(0), position.getY(0), position.getZ(0), position.getX(last), position.getY(last), position.getZ(last));
        }
      }
      objects.push({ node, values });
    });
    objects.push({ node: kit.camera, values: [...kit.camera.matrixWorld.elements, kit.camera.fov] });
    return objects;
  }
  // The first object that is not where it was, or null.
  function moved(before, now) {
    if (before.length !== now.length) return now[0]?.node ?? kit.scene;
    for (let o = 0; o < now.length; o++) {
      const [a, b] = [before[o].values, now[o].values];
      if (a.length !== b.length) return now[o].node;
      for (let i = 0; i < a.length; i++) {
        if (Math.abs(a[i] - b[i]) > 1e-5 * Math.max(1, Math.abs(a[i]), Math.abs(b[i]))) return now[o].node;
      }
    }
    return null;
  }
  const whatIs = (node) => {
    if (node === kit.camera) return "the camera";
    for (let up = node; up; up = up.parent) if (owner.has(up)) return `"${owner.get(up)}"`;
    for (const [name, value] of Object.entries(world.parts ?? {})) {
      for (const object of Array.isArray(value) ? value : [value]) if (object === node) return `"${name}"`;
    }
    const material = Array.isArray(node.material) ? node.material[0] : node.material;
    const key = materialKey.get(material) ?? materialKey.get(material?.userData?.source);
    const what = node.userData.surface ? "the surface" : node.userData.mark ? "a force mark" : node.userData.liquid ? "the liquid" : null;
    return node.name ? `"${node.name}"` : what ?? `a ${node.isMesh ? "mesh" : "group"}${key ? ` in materials.${key}` : ""} that isn't in parts`;
  };
  function timeAudit(warnings) {
    const list = times(TIME_STEP, MOST_TIMES);
    const forward = list.map((time) => {
      poseWorld(time);
      return snapshot();
    });
    const changed = [];
    for (let i = list.length - 1; i >= 0; i--) {
      poseWorld(list[i]);
      const node = moved(forward[i], snapshot());
      if (node) changed.push({ time: list[i], node });
    }
    if (!changed.length) return;
    const first = changed.reduce((a, b) => (b.time < a.time ? b : a));
    warnings.push(`The picture at ${at(first.time)}${changed.length > 1 ? ` and at ${changed.length - 1} more moments` : ""} is not the same when the scene comes to it from a later moment: ${whatIs(first.node)} is not where it was. update(t) must depend only on t: no Math.random, Date.now, or timers, and nothing left over from an earlier frame. Frames are drawn out of order, so the video would jump. Simulate what depends on the past once in createWorld and look it up by t.`);
  }

  // ---- A part inside liquid shows only as a faint shape, unless it was passed to throughLiquid().

  // A point is inside a liquid when a ray from it crosses the liquid's surface an odd number of times, and does in
  // each of three ways out. Liquid in a pipe is an open tube: from below its open end one way crosses its wall once,
  // another not at all, and the point is outside.
  const OUT = [new THREE.Vector3(0.3, 1, 0.2), new THREE.Vector3(-0.8, 0.15, 0.55), new THREE.Vector3(0.25, -0.6, -0.75)].map((way) => way.normalize());
  // A part is inside when its middle is, and at least this share of its own points: the middle of a ring around a
  // pipe lies in the pipe, the ring doesn't.
  const POINTS = 12;
  const MOSTLY = 0.5;
  function liquidAudit(warnings) {
    const ray = new THREE.Raycaster();
    const centre = new THREE.Vector3();
    const point = new THREE.Vector3();
    const box = new THREE.Box3();
    const reported = new Set();
    const within = (liquid, spot) => {
      if (!liquid.geometry.boundingBox) liquid.geometry.computeBoundingBox();
      if (!box.copy(liquid.geometry.boundingBox).applyMatrix4(liquid.matrixWorld).containsPoint(spot)) return false;
      const material = liquid.material;
      const side = material.side;
      material.side = THREE.DoubleSide;
      const odd = OUT.every((way) => {
        ray.set(spot, way);
        return ray.intersectObject(liquid, false).length % 2 === 1;
      });
      material.side = side;
      return odd;
    };
    for (const time of times(LOOK_STEP, MOST_LOOKS)) {
      poseWorld(time);
      const liquids = [];
      kit.scene.traverseVisible((node) => node.isMesh && node.userData.liquid && visibleInWorld(node) && liquids.push(node));
      if (!liquids.length) continue;
      for (const mesh of owner.keys()) {
        const name = owner.get(mesh);
        if (reported.has(name) || mesh.userData.throughLiquid || mesh.userData.liquid || mesh.userData.shell || mesh.userData.mark || !visibleInWorld(mesh)) continue;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld).getCenter(centre);
        const middle = centre.clone();
        const inside = liquids.some((liquid) => {
          if (!within(liquid, middle)) return false;
          const position = mesh.geometry.getAttribute("position");
          const step = Math.max(1, Math.floor(position.count / POINTS));
          let tried = 0;
          let wet = 0;
          for (let i = 0; i < position.count; i += step) {
            tried += 1;
            if (within(liquid, point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld))) wet += 1;
          }
          return wet >= MOSTLY * tried;
        });
        if (!inside) continue;
        reported.add(name);
        warnings.push(`At ${at(time)} "${name}" sits inside liquid, where it shows only as a faint shape and loses its color. Pass it to throughLiquid() once its material is set, or move what the viewer must see to a part outside the liquid.`);
      }
    }
  }

  // ---- A plate whose faces reach across one of its holes: three.js sometimes lays long thin wedges over an
  // opening when the shape has more holes beside it. plateGeometry() finds them as it cuts the plate.

  function wedgeAudit(warnings) {
    const reported = new Set();
    kit.scene.traverse((node) => {
      if (!node.isMesh || !node.geometry?.userData.wedges) return;
      const who = named(node);
      if (reported.has(who)) return;
      reported.add(who);
      warnings.push(`${who === "a part that isn't in parts" ? "A part that isn't in parts" : who} is cut from a shape whose faces reach across one of its holes: long thin wedges cover the opening. Cut the slots beside the large opening open into it, as forks, so the shape has one inner edge.`);
    });
  }

  return function run(warnings) {
    timeAudit(warnings);
    phoneAudit(warnings);
    liquidAudit(warnings);
    wedgeAudit(warnings);
  };
}
