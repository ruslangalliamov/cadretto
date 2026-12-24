// The sun: a style's directional light that a scene can move through the sky over the video, and whose shadows the
// world keeps sharp on any shot by fitting the light's shadow map to what the frame shows.
//
// The look says it has a sun with the sun field of what dress() returns, all of it optional:
//   light    the sun, a directional light of the style's: its color, power, and shadow are the style's. By default
//            lights.key, when that is a directional light.
//   even     true keeps the ground as bright as the sun climbs or sinks, as an exposure would: the light grows weaker
//            as it climbs, by the sine of its height, so a high sun is not a white frame and a low one not a dark one.
//   colors   [[elevation, color], ...]: the sun's color by its height in degrees, eased between. Without it the sun
//            keeps the style's color at every height.
//   fit      false keeps the style's own shadow box. By default the world fits it to the frame.
// A scene moves the sun with sun(keys) from the kit: see sun() below. A look whose sun is not moved and that has no
// sun field keeps its own lights as they are: nothing here touches them. dress() is given sun(): where the sun stands
// now, as a unit vector toward it, while a scene moves it, and null otherwise, for a look that tints another light by
// the sun's side of the sky.

const RAD = Math.PI / 180;
// How far a fitted box steps in size, as a share: a camera that drifts a little keeps the same box from frame to frame,
// so a shadow's edge doesn't crawl.
const STEP = 2 ** (1 / 8);
// The texels added round a fitted box, for the soft edge the shadow map's filter reads round each point.
const BORDER = 4;

// asked: the look's sun field, or null. lights: the look's lights. way: the vector dress() reads through sun().
// sequence: the stage's shots in time.
export function createSun({ THREE, scene, camera, lights, asked, way, sequence }) {
  const light = asked?.light ?? (lights?.key?.isDirectionalLight ? lights.key : null);
  if (asked && !light?.isDirectionalLight) throw new Error("The look's sun has no light: give sun.light, a directional light, or make lights.key one.");
  if (asked?.colors !== undefined && !(Array.isArray(asked.colors) && asked.colors.every(([at, color]) => Number.isFinite(at) && color !== undefined))) {
    throw new Error("The look's sun.colors is a list of [elevation, color], with the elevation in degrees.");
  }
  const own = light ? light.position.clone().sub(light.target.position).normalize() : null;
  const ownHeight = own ? Math.asin(Math.min(1, Math.max(-1, own.y))) / RAD : 0;
  const ownPower = light?.intensity ?? 0;
  const stops = (asked?.colors ?? []).map(([at, color]) => [at, new THREE.Color(color)]).sort((a, b) => a[0] - b[0]);
  let moves = null;
  let driven = Boolean(asked);

  // ---------------------------------------------------------------- the sun over the video
  const turned = new THREE.Quaternion();
  let still = true;
  // A scene's sun over time: keys as camera shots, { at, move, cut, elevation, turn }. elevation: degrees over the
  // ground, from 1 to 90; turn: degrees round the vertical from the style's own side of the sky, counterclockwise
  // seen from above. Returns at(t), the sun's { elevation, turn } at a time.
  function sun(keys) {
    if (!light) throw new Error("sun() moves a style's sun, and this style has none: its key light is not a directional light.");
    if (!Array.isArray(keys) || !keys.length) throw new Error("sun() needs at least one key: { at, elevation, turn }.");
    if (moves) throw new Error("sun() is called once, with every key of the video.");
    moves = sequence(keys, { elevation: ownHeight, turn: 0 });
    driven = true;
    return moves.at;
  }

  // Sets the sun for the time the world is posed at: where it stands, how bright, and its color.
  function stand(time) {
    if (!moves) return;
    const { elevation, turn } = moves.at(time);
    const height = Math.min(90, Math.max(1, elevation));
    still = Math.abs(height - ownHeight) < 1e-9 && Math.abs(turn) < 1e-9;
    const flat = Math.cos(height * RAD);
    const side = Math.atan2(own.x, own.z) + turn * RAD;
    way.set(Math.sin(side) * flat, Math.sin(height * RAD), Math.cos(side) * flat);
    turned.setFromUnitVectors(own, way);
    if (asked?.even) light.intensity = (ownPower * Math.sin(ownHeight * RAD)) / Math.sin(height * RAD);
    if (stops.length) {
      const next = stops.findIndex(([at]) => at > height);
      if (next === 0) light.color.copy(stops[0][1]);
      else if (next < 0) light.color.copy(stops.at(-1)[1]);
      else {
        const [a, from] = stops[next - 1];
        const [b, to] = stops[next];
        light.color.copy(from).lerp(to, (height - a) / (b - a));
      }
    }
    aim();
  }

  // Turns the sun from the style's own place to the scene's, round its target. The look may move the sun a little
  // before each pass of a film: the turn is then taken from where the look put it.
  const lastAimed = new THREE.Vector3(NaN, NaN, NaN);
  const before = new THREE.Vector3();
  function aim() {
    if (!moves) return;
    if (!light.position.equals(lastAimed)) before.copy(light.position).sub(light.target.position);
    if (still) light.position.copy(light.target.position).add(before);
    else light.position.copy(before).applyQuaternion(turned).add(light.target.position);
    lastAimed.copy(light.position);
  }

  // ---------------------------------------------------------------- the shadow map fitted to the frame
  // Where shadows can be seen: what the frame shows between the floor and the top of the parts, and where the parts
  // throw them. Seen along the sun, a shadow falls where its part stands, so the box need only hold both.
  const shadow = light?.shadow;
  const box = shadow ? { left: shadow.camera.left, right: shadow.camera.right, top: shadow.camera.top, bottom: shadow.camera.bottom, near: shadow.camera.near, far: shadow.camera.far } : null;
  const ownBias = shadow?.normalBias ?? 0;
  const ownDepthBias = shadow?.bias ?? 0;
  const parts = new THREE.Box3();
  const one = new THREE.Box3();
  let floor = Infinity;
  let stamp = -1;
  let measured = -2;
  // The parts' box and the floor's height, once for each pose. The air is left out.
  function measure() {
    parts.makeEmpty();
    floor = Infinity;
    scene.traverseVisible((node) => {
      if (!node.isMesh || !node.geometry) return;
      let ground = false;
      for (let n = node; n; n = n.parent) {
        if (n.userData.air) return;
        if (n.userData.surface) ground = true;
      }
      if (ground) {
        if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
        if (node.geometry.boundingBox.isEmpty()) return;
        one.copy(node.geometry.boundingBox).applyMatrix4(node.matrixWorld);
        floor = Math.min(floor, one.min.y);
        return;
      }
      if (node.isInstancedMesh) {
        if (!node.boundingBox) node.computeBoundingBox();
        one.copy(node.boundingBox);
      } else {
        if (!node.geometry.boundingBox) node.geometry.computeBoundingBox();
        one.copy(node.geometry.boundingBox);
      }
      if (one.isEmpty()) return;
      parts.union(one.applyMatrix4(node.matrixWorld));
    });
    measured = stamp;
  }

  const corner = new THREE.Vector3();
  const down = new THREE.Vector3();
  const ends = Array.from({ length: 8 }, () => new THREE.Vector3());
  const point = new THREE.Vector3();
  const view = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const held = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  const take = (rect, p, inverse) => {
    point.copy(p).applyMatrix4(inverse);
    rect.x0 = Math.min(rect.x0, point.x);
    rect.x1 = Math.max(rect.x1, point.x);
    rect.y0 = Math.min(rect.y0, point.y);
    rect.y1 = Math.max(rect.y1, point.y);
  };
  const clear = (rect) => Object.assign(rect, { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  // The part of a segment from a to b between two heights, added to the rectangle seen along the sun.
  function slab(rect, a, b, low, high, inverse) {
    const dy = b.y - a.y;
    let from = 0;
    let to = 1;
    if (Math.abs(dy) < 1e-12) {
      if (a.y < low || a.y > high) return;
    } else {
      const s0 = (low - a.y) / dy;
      const s1 = (high - a.y) / dy;
      from = Math.max(0, Math.min(s0, s1));
      to = Math.min(1, Math.max(s0, s1));
      if (from > to) return;
    }
    take(rect, corner.copy(a).lerp(b, from), inverse);
    take(rect, corner.copy(a).lerp(b, to), inverse);
  }

  // Fits the shadow camera, placed at the sun and looking at its target, to the frame. Called by the renderer for each
  // shadow map it draws.
  function fit(target) {
    if (measured !== stamp) measure();
    if (parts.isEmpty()) return false;
    const inverse = target.matrixWorldInverse;
    // The parts' box, seen along the sun.
    clear(held);
    for (let i = 0; i < 8; i++) take(held, corner.set(i & 1 ? parts.max.x : parts.min.x, i & 2 ? parts.max.y : parts.min.y, i & 4 ? parts.max.z : parts.min.z), inverse);
    // What the frame shows between the floor, or the parts' bottom, and their top: the camera's frustum, clipped to
    // those heights along its edges.
    const low = Math.min(floor, parts.min.y);
    const high = parts.max.y;
    camera.updateMatrixWorld();
    for (let i = 0; i < 8; i++) ends[i].set(i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1).applyMatrix4(camera.projectionMatrixInverse).applyMatrix4(camera.matrixWorld);
    clear(view);
    for (let i = 0; i < 4; i++) slab(view, ends[i], ends[i + 4], low, high, inverse);
    for (const [a, b] of [[0, 1], [1, 3], [3, 2], [2, 0]]) {
      slab(view, ends[a], ends[b], low, high, inverse);
      slab(view, ends[a + 4], ends[b + 4], low, high, inverse);
    }
    let x0 = Math.max(held.x0, view.x0);
    let x1 = Math.min(held.x1, view.x1);
    let y0 = Math.max(held.y0, view.y0);
    let y1 = Math.min(held.y1, view.y1);
    // No part throws a shadow into the frame: the parts' own box.
    if (!(x0 < x1 && y0 < y1)) ({ x0, x1, y0, y1 } = held);
    const least = 1e-3 * (box.right - box.left);
    const size = (span, texels) => {
      const wide = Math.max(least, span) * (1 + (2 * BORDER) / texels);
      return STEP ** Math.ceil(Math.log(wide) / Math.log(STEP));
    };
    const width = size(x1 - x0, shadow.mapSize.width);
    const height = size(y1 - y0, shadow.mapSize.height);
    // The middle moves by whole texels.
    const cx = Math.round((x0 + x1) / 2 / (width / shadow.mapSize.width)) * (width / shadow.mapSize.width);
    const cy = Math.round((y0 + y1) / 2 / (height / shadow.mapSize.height)) * (height / shadow.mapSize.height);
    const cam = target;
    cam.left = cx - width / 2;
    cam.right = cx + width / 2;
    cam.bottom = cy - height / 2;
    cam.top = cy + height / 2;
    // How deep the box reaches along the sun: from the part nearest the sun to where the farthest part's shadow meets
    // the floor. The style's own depth is kept and only widened, so a sun moved far off or a large place still has every
    // part in it, and the depth bias is scaled with it, so it stays the same in units.
    cam.getWorldDirection(down);
    let d0 = Infinity;
    let d1 = -Infinity;
    const deep = (p) => {
      const d = -point.copy(p).applyMatrix4(inverse).z;
      d0 = Math.min(d0, d);
      d1 = Math.max(d1, d);
    };
    for (let i = 0; i < 8; i++) {
      corner.set(i & 1 ? parts.max.x : parts.min.x, i & 2 ? parts.max.y : parts.min.y, i & 4 ? parts.max.z : parts.min.z);
      deep(corner);
      // Along the sun down to the floor; a sun near the horizon throws its shadows past any floor that counts.
      if (down.y < -0.05) deep(corner.addScaledVector(down, (corner.y - low) / -down.y));
    }
    const pad = 0.02 * Math.max(d1 - d0, box.far - box.near);
    cam.near = Math.min(box.near, d0 - pad);
    cam.far = Math.max(box.far, d1 + pad);
    shadow.bias = ownDepthBias * ((box.far - box.near) / (cam.far - cam.near));
    cam.updateProjectionMatrix();
    // The normal bias is in units: it grows with the texel, so a wide shot's shadow has no speckle, and never drops
    // below the style's own, so a close shot's shadow keeps the clean edge the style was made with.
    shadow.normalBias = ownBias * Math.max(1, Math.max(width / shadow.mapSize.width, height / shadow.mapSize.height) / ((box.right - box.left) / shadow.mapSize.width));
    return true;
  }

  if (shadow) {
    const place = Object.getPrototypeOf(shadow).updateMatrices;
    shadow.updateMatrices = function (target, viewport) {
      if (driven && asked?.fit !== false) {
        const cam = this.camera;
        cam.position.setFromMatrixPosition(target.matrixWorld);
        point.setFromMatrixPosition(target.target.matrixWorld);
        cam.lookAt(point);
        cam.updateMatrixWorld();
        fit(cam);
      }
      place.call(this, target, viewport);
    };
  }

  return {
    sun,
    // The world calls these: when it is posed, and after the look moves its lights for a pass of a film.
    pose(time) {
      stamp++;
      stand(time);
    },
    aim,
    reading: () => (moves ? way : null),
  };
}
