// Measures the solid world for the scene checks: where the parts sit in the frame, how they move, and
// what stops them.
import { createMeasure } from "./gap.js";

// How far the camera sees, in units, unless the scene's parts stand farther off: see reach() below.
export const REACH = 300;

export function createProbe({ THREE, kit, world, timing: TIMING, frame }) {
  const measure = createMeasure(THREE);
  const { width: WIDTH, height: HEIGHT } = frame.FRAME;
  const { ANCHOR_BOX } = frame;

  const projected = new THREE.Vector3();
  function project(name) {
    const anchor = world.anchors?.[name];
    if (!anchor) throw new Error(`Unknown anchor: ${name}`);
    projected.copy(anchor).project(kit.camera);
    return { x: ((projected.x + 1) / 2) * WIDTH, y: ((1 - projected.y) / 2) * HEIGHT, behind: projected.z > 1 };
  }

  // When the housings turn from solid to glass: the scene's reveal, a time or { at, over }.
  // Before it the object is closed, as people know it. A scene without one has clear housings throughout.
  const REVEAL_OVER = 1;
  function closedAt(time) {
    const reveal = typeof world.reveal === "number" ? { at: world.reveal } : world.reveal;
    if (!reveal || typeof reveal.at !== "number") return 0;
    const p = Math.min(Math.max((time - reveal.at) / (reveal.over ?? REVEAL_OVER), 0), 1);
    return 1 - p * p * (3 - 2 * p);
  }

  // Every object's visibility as the scene built it. update(t) may set it at some moments and leave it at others,
  // so each pose starts from it again: what a frame shows depends only on its time, whatever frame came before.
  const built = [];
  kit.scene.traverse((node) => built.push([node, node.visible]));

  // Poses the 3D world only, without the text layer.
  function poseWorld(time) {
    for (const [node, visible] of built) node.visible = visible;
    world.update(time);
    kit.poseSun(time);
    kit.close(closedAt(time));
    kit.scene.updateMatrixWorld(true);
    kit.camera.updateMatrixWorld();
    reach();
  }

  // The camera sees REACH units far, or as far as the farthest part now stands from it, when that is farther: a scene
  // in small units with the camera far back keeps all of it. A floor and the air don't count: the floor fades out at its
  // edge, and air is drawn however far it is. A haze hides all past its far end, so the camera needn't see past it.
  const ball = new THREE.Sphere();
  const eye = new THREE.Vector3();
  const unmeasured = (node) => {
    for (let n = node; n; n = n.parent) if (n.userData.surface || n.userData.air) return true;
    return false;
  };
  function reach() {
    const { camera, scene } = kit;
    camera.getWorldPosition(eye);
    let farthest = 0;
    scene.traverseVisible((node) => {
      if (!node.isMesh || !node.geometry || unmeasured(node)) return;
      if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
      ball.copy(node.geometry.boundingSphere).applyMatrix4(node.matrixWorld);
      farthest = Math.max(farthest, eye.distanceTo(ball.center) + ball.radius);
    });
    const far = Math.max(REACH, Math.min(farthest * 1.05, scene.fog?.far ?? Infinity));
    if (far === camera.far) return;
    camera.far = far;
    camera.updateProjectionMatrix();
  }

  // Whether a mesh can be seen: it and its parents are visible, and its material is not fully faded out.
  function visibleInWorld(object) {
    for (let node = object; node; node = node.parent) if (!node.visible) return false;
    const material = Array.isArray(object.material) ? object.material[0] : object.material;
    if (material?.transparent && material.opacity !== undefined && material.opacity < 0.02) return false;
    return true;
  }

  // Where the visible objects sit in the frame, measured against the action area above the captions: the box
  // around their points as the camera sees them. A box around the objects in 3D would grow with their depth,
  // so an object on a diagonal would seem to run past the edges.
  const part = new THREE.Box3();
  // About this many points of each mesh are projected, so a long video stays quick to check.
  const EXTENT_POINTS = 1500;
  const seen = new THREE.Vector3();
  function frameExtent(top) {
    let left = Infinity;
    let right = -Infinity;
    let high = Infinity;
    let low = -Infinity;
    kit.scene.traverseVisible((object) => {
      if (!object.isMesh || object.userData.surface || object.userData.mark || kit.inAir(object) || !visibleInWorld(object)) return;
      const position = object.geometry.getAttribute("position");
      if (!position) return;
      const stride = Math.max(1, Math.floor(position.count / EXTENT_POINTS));
      for (let i = 0; i < position.count; i += stride) {
        seen.fromBufferAttribute(position, i).applyMatrix4(object.matrixWorld).project(kit.camera);
        if (seen.z > 1 || seen.z < -1) continue;
        const x = ((seen.x + 1) / 2) * WIDTH;
        const y = ((1 - seen.y) / 2) * HEIGHT;
        left = Math.min(left, x);
        right = Math.max(right, x);
        high = Math.min(high, y);
        low = Math.max(low, y);
      }
    });
    if (left > right) return null;
    const area = { left: 0, right: WIDTH, top, bottom: ANCHOR_BOX.bottom };
    const areaWidth = area.right - area.left;
    const areaHeight = area.bottom - area.top;
    const inside = (value, from, to) => Math.min(Math.max(value, from), to);
    const cut = [];
    if (high < area.top - 0.04 * areaHeight) cut.push("top");
    if (low > area.bottom + 0.04 * areaHeight) cut.push("bottom");
    if (left < area.left - 0.04 * areaWidth) cut.push("left");
    if (right > area.right + 0.04 * areaWidth) cut.push("right");
    return {
      width: (inside(right, area.left, area.right) - inside(left, area.left, area.right)) / areaWidth,
      height: (inside(low, area.top, area.bottom) - inside(high, area.top, area.bottom)) / areaHeight,
      cut,
    };
  }

  // The meshes of a part: a name in parts, or an object or a list of objects.
  function meshesOf(part) {
    const value = typeof part === "string" ? world.parts?.[part] : part;
    const meshes = new Set();
    for (const object of [value].flat()) {
      if (object?.isObject3D) object.traverse((node) => node.isMesh && !node.isInstancedMesh && meshes.add(node));
    }
    return [...meshes];
  }

  // Where one part sits in the frame as the world is posed now: the box around its visible points as the camera
  // sees them, in pixels from the top left, and share(box), the share of those points inside another box, such
  // as the box of a text. Only points inside the frame count. part: a name in parts, or an object or a list of
  // objects. Returns null when none of the part is in the frame.
  const FRAME_POINTS = 600; // about this many points of each mesh are projected
  const point = new THREE.Vector3();
  function partFrame(part) {
    const xs = [];
    const ys = [];
    for (const mesh of meshesOf(part)) {
      const position = mesh.geometry.getAttribute("position");
      if (!position || !visibleInWorld(mesh)) continue;
      const stride = Math.max(1, Math.floor(position.count / FRAME_POINTS));
      for (let i = 0; i < position.count; i += stride) {
        point.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).project(kit.camera);
        if (point.z > 1 || point.z < -1) continue;
        const x = ((point.x + 1) / 2) * WIDTH;
        const y = ((1 - point.y) / 2) * HEIGHT;
        if (x < 0 || x > WIDTH || y < 0 || y > HEIGHT) continue;
        xs.push(x);
        ys.push(y);
      }
    }
    if (!xs.length) return null;
    const box = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
    for (let i = 0; i < xs.length; i++) {
      box.left = Math.min(box.left, xs[i]);
      box.right = Math.max(box.right, xs[i]);
      box.top = Math.min(box.top, ys[i]);
      box.bottom = Math.max(box.bottom, ys[i]);
    }
    const share = (other) => {
      let inside = 0;
      for (let i = 0; i < xs.length; i++) if (xs[i] >= other.left && xs[i] <= other.right && ys[i] >= other.top && ys[i] <= other.bottom) inside += 1;
      return inside / xs.length;
    };
    return { box, share, points: xs.length };
  }

  // The main parts: the parts that carry the main moving role. A scene names them in main: a name in parts, or a
  // list of names. A channel can say instead which of the look's materials marks them, "main" under "checks" in
  // its channel.json, such as "blued": then the parts in that material are main. Otherwise there is no main part.
  function mainParts() {
    if (world.main !== undefined) return [world.main].flat().filter((name) => world.parts?.[name]);
    const marked = typeof TIMING.checks?.main === "string" ? TIMING.checks.main : null;
    const mark = marked ? kit.materials?.[marked] : null;
    if (!mark) return [];
    return Object.keys(world.parts ?? {}).filter((name) => {
      const meshes = meshesOf(name);
      const wearing = meshes.filter((mesh) => {
        const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
        return material === mark || material?.userData?.source === mark;
      });
      return meshes.length > 0 && wearing.length * 2 >= meshes.length;
    });
  }

  // Whether any part moves or appears in the opening seconds. The camera does not count.
  function openingMoves(OPENING) {
    const meshes = [];
    kit.scene.traverse((object) => {
      if (object.isMesh) meshes.push(object);
    });
    if (!meshes.length) return true;
    poseWorld(Math.min(0.05, TIMING.duration));
    const start = meshes.map((mesh) => ({ matrix: mesh.matrixWorld.clone(), visible: visibleInWorld(mesh), shape: mesh.geometry.userData.version }));
    for (let time = 0.25; time <= Math.min(OPENING, TIMING.duration) + 1e-6; time += 0.25) {
      poseWorld(time);
      for (let i = 0; i < meshes.length; i++) {
        const visible = visibleInWorld(meshes[i]);
        if (visible !== start[i].visible) return true;
        if (!visible) continue;
        // A strip that winds or unwinds moves too.
        if (meshes[i].geometry.userData.version !== start[i].shape) return true;
        const a = meshes[i].matrixWorld.elements;
        const b = start[i].matrix.elements;
        for (let k = 0; k < 16; k++) if (Math.abs(a[k] - b[k]) > 1e-3) return true;
      }
    }
    return false;
  }

  // The lowest point of everything visible except the surface, in world space. A figure counts as the world stands
  // it, by its shoes and the rest of it, not by the shapes of its legs above the shoes: a long skirt may brush the
  // floor in a wide step while the soles stand on it, and no surface the scene could move would mend that.
  const low = new THREE.Vector3();
  function lowestPoint() {
    const meshes = [];
    kit.scene.traverseVisible((object) => {
      if (!object.isMesh || object.userData.surface || object.userData.mark || object.userData.leg || kit.inAir(object) || !visibleInWorld(object)) return;
      if (!object.geometry.boundingBox) object.geometry.computeBoundingBox();
      meshes.push({ mesh: object, floor: part.copy(object.geometry.boundingBox).applyMatrix4(object.matrixWorld).min.y });
    });
    meshes.sort((a, b) => a.floor - b.floor);
    let lowest = Infinity;
    for (const { mesh, floor } of meshes) {
      if (floor >= lowest) break;
      const position = mesh.geometry.getAttribute("position");
      for (let i = 0; i < position.count; i++) {
        low.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
        if (low.y < lowest) lowest = low.y;
      }
    }
    return lowest;
  }

  // Movement of the parts over time, apart from the camera. Each part is followed by points on its surface.
  // A part's speed is how fast its fastest point crosses the picture while the camera is held still, so a
  // part that stands still while the camera drifts counts as still.
  const MOTION_POINTS = 60; // points followed on each mesh
  function motionTrack(MOTION_STEP) {
    const tracks = Object.entries(world.parts ?? {}).map(([name, value]) => {
      const meshes = new Set();
      for (const object of Array.isArray(value) ? value : [value]) {
        if (object?.isObject3D) object.traverse((node) => node.isMesh && !node.isInstancedMesh && meshes.add(node));
      }
      return { name, meshes: [...meshes].map((mesh) => ({ mesh, ids: [], shape: undefined, last: null })), speed: [], size: [], shown: [], look: [] };
    });
    const viewProj = new THREE.Matrix4();
    const lastViewProj = new THREE.Matrix4();
    const a = new THREE.Vector3();
    const b = new THREE.Vector3();
    const times = [];
    const camera = [];
    const steps = Math.floor(TIMING.duration / MOTION_STEP + 1e-6);
    for (let i = 0; i <= steps; i++) {
      const t = i * MOTION_STEP;
      poseWorld(t);
      viewProj.multiplyMatrices(kit.camera.projectionMatrix, kit.camera.matrixWorldInverse);
      let cameraSum = 0;
      let cameraCount = 0;
      for (const track of tracks) {
        let fastest = 0;
        let reshaped = false;
        let left = Infinity;
        let right = -Infinity;
        let top = Infinity;
        let bottom = -Infinity;
        let look = "";
        for (const item of track.meshes) {
          const { mesh } = item;
          const position = mesh.geometry.getAttribute("position");
          if (!position || !visibleInWorld(mesh)) {
            item.last = null;
            look += "-";
            continue;
          }
          // How the part looks, apart from where it is: lit gold or not, and how faded.
          const material = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
          const gold = material === kit.materials.accent || material?.userData?.source === kit.materials.accent;
          look += `${gold ? "g" : "s"}${material?.transparent ? Math.round((material.opacity ?? 1) * 20) : ""}`;
          const shape = `${mesh.geometry.uuid}:${mesh.geometry.userData.version ?? 0}:${position.count}`;
          if (shape !== item.shape) {
            if (item.last) reshaped = true;
            const stride = Math.max(1, Math.floor(position.count / MOTION_POINTS));
            item.ids = [];
            for (let v = 0; v < position.count; v += stride) item.ids.push(v);
            item.shape = shape;
            item.last = null;
          }
          const now = new Float32Array(item.ids.length * 3);
          for (let k = 0; k < item.ids.length; k++) {
            a.fromBufferAttribute(position, item.ids[k]).applyMatrix4(mesh.matrixWorld);
            now[k * 3] = a.x;
            now[k * 3 + 1] = a.y;
            now[k * 3 + 2] = a.z;
            a.applyMatrix4(viewProj);
            if (a.z > 1 || a.z < -1) continue;
            const x = ((a.x + 1) / 2) * WIDTH;
            const y = ((1 - a.y) / 2) * HEIGHT;
            if (x < 0 || x > WIDTH || y < 0 || y > ANCHOR_BOX.bottom) continue;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
            if (!item.last) continue;
            // Where the point was a step ago, seen by the camera of now: the part's own movement.
            b.set(item.last[k * 3], item.last[k * 3 + 1], item.last[k * 3 + 2]).applyMatrix4(viewProj);
            fastest = Math.max(fastest, Math.hypot(x - ((b.x + 1) / 2) * WIDTH, y - ((1 - b.y) / 2) * HEIGHT));
            // Where the point is now, seen by the camera of a step ago: the camera's movement.
            b.set(now[k * 3], now[k * 3 + 1], now[k * 3 + 2]).applyMatrix4(lastViewProj);
            cameraSum += Math.hypot(x - ((b.x + 1) / 2) * WIDTH, y - ((1 - b.y) / 2) * HEIGHT);
            cameraCount += 1;
          }
          item.last = now;
        }
        track.speed.push(reshaped ? NaN : fastest / MOTION_STEP);
        track.look.push(look);
        track.shown.push(left <= right);
        track.size.push(left <= right ? Math.max(right - left, bottom - top) : 0);
      }
      camera.push(cameraCount ? cameraSum / cameraCount / MOTION_STEP : 0);
      lastViewProj.copy(viewProj);
      times.push(t);
    }
    return { times, tracks, camera };
  }

  // What stops parts that stop dead. names: the parts that stop, by their names in parts. from, to: the
  // stretch of the video in which they stop, in seconds.
  // Returns null when they don't stop dead there: they keep moving, slow down to a stop, bounce and go on,
  // or jump from one place to another, as a scene does between shots. Otherwise returns { time, blocked }.
  // blocked: once the parts have come to rest, one of them rests against a still mesh, within STOP_SLACK
  // along the move that carried it there. If none does, short says which part stopped short of which, and
  // how much farther it would have to go to rest against it: { travel, mover, obstacle }, with the parts'
  // names. short is null when no still part is within STOP_AHEAD of their way.
  const STOP_SLACK = 0.04;
  const STOP_AHEAD = 0.3;
  const STOP_STEP = 1 / 240;
  // How many steps before the stop the parts' move is taken over.
  const STOP_RUN = 8;
  // After a stop the parts get this long to settle, in seconds: the longest first.
  const STOP_SETTLE = [0.4, 0.2, 0.1];
  const IDENTITY = new THREE.Matrix4().elements;
  function stopInfo(names, from, to) {
    const all = [];
    kit.scene.traverse((node) => {
      // Clear housings and liquid are left out, as in the check for parts passing through each other: parts sit inside them.
      if (node.isMesh && !node.isInstancedMesh && !node.userData.surface && !node.userData.mark && !kit.inAir(node) && !node.userData.shell && !node.userData.liquid && node.geometry.getAttribute("position")) all.push(node);
    });
    const named = new Set();
    for (const name of names) {
      for (const object of [world.parts?.[name]].flat()) object?.traverse?.((node) => node.isMesh && named.add(node));
    }
    const followed = all.filter((mesh) => named.has(mesh));
    // A few points of each mesh, followed step by step.
    const pointsOf = (mesh) => {
      const position = mesh.geometry.getAttribute("position");
      const stride = Math.max(1, Math.floor(position.count / 12));
      const points = [];
      for (let i = 0; i < position.count; i += stride) points.push(new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld));
      return points;
    };
    const steps = Math.max(2, Math.ceil((to - from) / STOP_STEP));
    const poses = [];
    for (let k = 0; k <= steps; k++) {
      poseWorld(from + k * STOP_STEP);
      poses.push(followed.map((mesh) => (visibleInWorld(mesh) ? pointsOf(mesh) : null)));
    }
    // How far each mesh's fastest point goes in each step.
    const series = followed.map((mesh, index) => {
      const gone = [];
      for (let k = 1; k <= steps; k++) {
        const a = poses[k - 1][index];
        const b = poses[k][index];
        let most = 0;
        if (a && b && a.length === b.length) for (let i = 0; i < a.length; i++) most = Math.max(most, a[i].distanceTo(b[i]));
        gone.push(most);
      }
      return gone;
    });
    // A mesh stops dead when it is fast and, a moment later, slow. The step it was last fast in, or null.
    // A little creep after the stop is fine.
    const lastFast = (gone) => {
      // The mesh's usual speed while it moves. One step much faster than the rest doesn't set it.
      const moving = gone.filter((value) => value > 1e-6).sort((x, y) => x - y);
      if (!moving.length) return null;
      const usual = moving[Math.floor((moving.length - 1) * 0.75)];
      let fast = gone.length - 1;
      while (fast >= 0 && gone[fast] < usual * 0.5) fast -= 1;
      let slow = fast + 1;
      while (slow < gone.length && gone[slow] > usual * 0.1) slow += 1;
      if (slow >= gone.length || slow - fast > 8) return null;
      // One fast step on its own is a jump from one place to another, not a move that stops.
      if ((gone[fast - 1] ?? 0) < usual * 0.1) return null;
      return fast;
    };
    // Parts that ride on one another stop together: take the step most of the meshes stop in.
    const found = series.map(lastFast).filter((step) => step !== null).sort((x, y) => x - y);
    if (!found.length) return null;
    const fast = found[Math.floor((found.length - 1) / 2)];
    const time = from + (fast + 1) * STOP_STEP;

    // The move that carried each mesh just before the stop. A part that rides on another, as a pawl on its
    // wheel, is carried by the wheel's move: its own swing on top of that is left out.
    const nodes = [];
    kit.scene.traverse((node) => nodes.push(node));
    const snapshot = () => new Map(nodes.map((node) => [node, { matrix: node.matrixWorld.clone(), shape: node.geometry?.userData.version ?? 0 }]));
    // The step the move is read from: one that goes the way most of the last steps went. A part may
    // overshoot and snap back as it stops, and that must not turn its way around.
    const run = Math.max(0, fast - STOP_RUN);
    let typical = Math.max(0, fast - 1);
    const lead = series.reduce((most, gone, index) => (gone[fast] > series[most][fast] ? index : most), 0);
    const hops = [];
    for (let k = run; k <= fast; k++) {
      const a = poses[k][lead];
      const b = poses[k + 1][lead];
      if (a && b && a.length === b.length) hops.push({ k, moves: a.map((point, i) => b[i].clone().sub(point)) });
    }
    if (hops.length) {
      // The point of the mesh that went farthest, and each step as that point's move.
      const path = (i) => hops.reduce((sum, hop) => sum + hop.moves[i].length(), 0);
      let point = 0;
      for (let i = 1; i < hops[0].moves.length; i++) if (path(i) > path(point)) point = i;
      const steps = hops.map((hop) => ({ k: hop.k, move: hop.moves[point] })).filter((item) => item.move.length() > 1e-7);
      const same = (item) => steps.filter((other) => other.move.dot(item.move) > 0);
      const best = steps.reduce((most, item) => (!most || same(item).length > same(most).length ? item : most), null);
      if (best) {
        const forward = same(best).sort((x, y) => x.move.length() - y.move.length());
        typical = forward[Math.floor((forward.length - 1) / 2)].k;
      }
    }
    poseWorld(from + typical * STOP_STEP);
    const before = snapshot();
    poseWorld(from + (typical + 1) * STOP_STEP);
    const after = snapshot();
    const stepOf = (node) => after.get(node).matrix.clone().multiply(before.get(node).matrix.clone().invert());
    const stands = (step) => step.elements.every((value, i) => Math.abs(value - IDENTITY[i]) < 1e-9);
    const carried = (mesh) => {
      let step = stepOf(mesh);
      for (let node = mesh.parent; node && node !== kit.scene; node = node.parent) {
        const above = stepOf(node);
        if (!stands(above)) step = above;
      }
      return step;
    };
    const movers = [];
    const still = [];
    for (const mesh of all) {
      // A shape that is changing, such as a strip winding, neither stops nor stands in the way.
      if (before.get(mesh).shape !== after.get(mesh).shape) continue;
      if (stands(stepOf(mesh))) still.push(mesh);
      else if (named.has(mesh)) movers.push({ mesh, step: carried(mesh) });
    }
    // Where the parts come to rest: the latest moment after the stop at which none of them moves.
    const atRest = (moment) => {
      poseWorld(moment);
      const now = movers.map(({ mesh }) => mesh.matrixWorld.clone());
      poseWorld(moment + STOP_STEP);
      return movers.every(({ mesh }, index) => mesh.matrixWorld.elements.every((value, i) => Math.abs(value - now[index].elements[i]) < 1e-7));
    };
    const settled = STOP_SETTLE.map((wait) => time + wait).find((moment) => moment + STOP_STEP <= TIMING.duration && atRest(moment));
    // Parts that are off again at once only bounced: nothing has to hold them.
    if (settled === undefined) return null;
    poseWorld(settled);
    const showing = (list) => list.filter((item) => visibleInWorld(item.mesh ?? item));
    const moving = showing(movers);
    const standing = showing(still);
    if (!moving.length) return null;
    if (measure.ahead(moving, standing, STOP_SLACK)) return { time, blocked: true };
    // The part a mesh belongs to: the one with the fewest meshes that holds it.
    const partOf = (mesh) => {
      let best = null;
      for (const [name, value] of Object.entries(world.parts ?? {})) {
        const meshes = new Set();
        for (const object of [value].flat()) object?.traverse?.((node) => node.isMesh && meshes.add(node));
        if (meshes.has(mesh) && (!best || meshes.size < best.size)) best = { name, size: meshes.size };
      }
      return best?.name ?? null;
    };
    // Nothing holds them. Is a still part just ahead? The parts go on with their move in short hops,
    // since a turning part's path bends away from a straight line.
    const reachOf = ({ mesh, step }) => {
      const position = mesh.geometry.getAttribute("position");
      const stride = Math.max(1, Math.floor(position.count / 100));
      let most = 0;
      for (let i = 0; i < position.count; i += stride) {
        const at = new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
        most = Math.max(most, at.clone().applyMatrix4(step).distanceTo(at));
      }
      return most;
    };
    const reaches = moving.map(reachOf);
    const longest = Math.max(...reaches);
    if (!(longest > 0)) return { time, blocked: false, short: null };
    // Several steps make one hop of about STOP_SLACK.
    const count = Math.max(1, Math.round(STOP_SLACK / longest));
    const strides = moving.map(({ step }) => {
      const stride = new THREE.Matrix4();
      for (let i = 0; i < count; i++) stride.premultiply(step);
      return stride;
    });
    const places = moving.map(() => new THREE.Matrix4());
    for (let hop = 0; hop * count * longest < STOP_AHEAD; hop++) {
      const far = measure.ahead(moving.map((item, index) => ({ ...item, place: places[index] })), standing, count * longest * 1.1);
      if (far) {
        const index = moving.findIndex((item) => item.mesh === far.mover);
        return { time, blocked: false, short: { travel: hop * count * reaches[index] + far.travel, mover: partOf(far.mover), obstacle: partOf(far.obstacle) } };
      }
      places.forEach((place, index) => place.premultiply(strides[index]));
    }
    return { time, blocked: false, short: null };
  }

  return { project, poseWorld, visibleInWorld, frameExtent, partFrame, mainParts, openingMoves, lowestPoint, motionTrack, stopInfo, part };
}
