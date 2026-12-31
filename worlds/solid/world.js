// The solid world: 3D parts, a camera that moves around them, and a floor for them to stand on.
// A style's look lights it and gives it materials. Everything is computed from time, so every frame
// can be drawn on its own.
//
// A look for this world is a module, look.js, with one function. dress(THREE, scene, { frame, cover, metre })
// lights the scene, sets its background, and returns:
// - lights: the lights by name, for a scene that needs to aim one;
// - materials: the style's materials by name. accent marks the part the voice is talking about;
// - glass(options): the materials of a housing, { body, edges, skin }. body and edges draw it as clear
//   glass. skin draws it solid, as the object looks in life, and fades out when the video goes inside;
// - webbing(name): the materials of a strap, { face, selvage, across, along }. face carries the weave as its
//   map, selvage is for the strap's edges, and across and along say how many times the weave repeats over
//   each unit of the strap's width and length. name is one of the style's cloths, a name in materials; without
//   it, the style's own webbing;
// - liquids, if it likes: the style's liquids by name, { name: { liquid, current } }, for a scene to choose from by
//   what flows in its object. Without a name a scene's liquid is materials.liquid with materials.current;
// - surface: the floor's color, glow, shadow, reach, blur, and grain; and, if it likes, cast: true for a floor that
//   takes the parts' own shadows in place of the soft contact shadow, material for a floor of the style's own stuff,
//   and edge: false for one that runs on past the frame instead of fading into the backdrop. cast: "all" also makes
//   every solid part cast the lights' shadows and take the others', so a scene needn't ask: what is see-through or is
//   light itself casts none. mirror, for a floor that mirrors what stands on it: { strength, steep, power, gain, blur,
//   streak, size, brightest, far }. See MIRROR below;
// - air, if it likes: the haze of distance, the sky round the camera, a backdrop with depth, and beams of light in the
//   haze, all drawn by the world and none of them a part. See AIR below;
// - figure, if it likes: what a person and a robot are made of, their proportions, and a person's own shapes. See
//   figure.js;
// - film, if it likes: how a frame is made, with a lens, an open shutter, soft shadows, a finish, and parts drawn
//   stroke by stroke. See film.js.
// - sun, if it likes: the style has a sun a scene can move over the video, whose shadow map the world fits to the
//   frame: { light, even, colors, fit }. See sun.js. dress() is given sun() too: where a scene has moved the sun to.
// metre() says how many units of the scene a metre is, from the scale the scene gives, or null when it gives none. It is
// known once the scene is built, so a look reads it as it draws, not in dress() itself: a hall, a room, a grid, a haze,
// or a light that should stand at a real size reads it, and keeps its own size in units when it is null.
// dress() is also given patch(material, key, change): it makes change the material's onBeforeCompile and key the name
// of that change. The engine tells changed shaders apart by their code alone, so two materials whose changes read the
// same but use other values would share one: each needs a key of its own. A copy of the material keeps both.
// A look may also export builders(kit): the style's own shapes, things, and pictures, as functions by name. The world
// calls it once, with the kit below, and scene.js finds what it returns in kit.style, so every scene of the style
// builds them the same way and none keeps a copy. The builders get the whole kit, and must not use document or window.
// Of the materials, flow is the color of the marks that show a force, liquid draws liquid, current the running dashes
// that show it flowing, and print, if the style has one, the words printed on parts: without it they are matte, in the
// color of .print in look.css. picture, if the style has one, is what pictures on parts are laid in: without it they
// are matte paint.
import * as THREE from "./vendor/three-path-tracer.min.js";
import { createChecks } from "./checks.js";
import { createFigures } from "./figure.js";
import { CHECK_PASSES, createFilm, readFilm } from "./film.js";
import { createMeasure } from "./gap.js";
import { createPictures, loadPictures } from "./picture.js";
import { createPrints, paintPrints } from "./print.js";
import { REACH, createProbe } from "./probe.js";
import { createSun } from "./sun.js";
import { checkScreens, createScreenDisplay, createScreens } from "./screen.js";
import { windowClaims } from "../stage/windows.js";
import { createShapes } from "./shapes.js";

// Changes a material's shader, under a name that tells the change from others. See dress() above.
export function patch(material, key, change) {
  material.onBeforeCompile = change;
  material.customProgramCacheKey = () => key;
  material.clone = () => patch(Object.getPrototypeOf(material).clone.call(material), key, change);
  return material;
}

// The kit that scene.js builds a video from. It runs outside the page too, so it must not use document or window.
// look: the style's look. frame and time: the stage's frame and its time helpers.
export function createKit({ timing, look, frame, time }) {
  const { FRAME, ACTION_CENTER } = frame;
  const { lerp, smooth, easeInOut } = time;
  const { beat, mark, word } = time.createClock(timing);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(26, FRAME.width / FRAME.height, 0.1, REACH);
  // The scene's scale, metres in one unit, once the scene has given it: see metre() above.
  let metres = null;
  const metre = () => (metres === null ? null : 1 / metres);
  // The sun, as a scene has moved it: see sun.js.
  const sunWay = new THREE.Vector3();
  let sunny = null;
  const sunNow = () => sunny?.reading() ?? null;
  const { lights, materials, glass, webbing, liquids, surface: SURFACE, air: AIR, figure: dressing, film: asked, sun: SUN } = look.dress(THREE, scene, { frame, cover: Boolean(timing.cover), patch, metre, sun: sunNow });
  const film = readFilm(asked);
  sunny = createSun({ THREE, scene, camera, lights, asked: SUN ?? null, way: sunWay, sequence: time.sequence });
  // After the look moves its lights for a pass of the film, the sun is turned to where the scene has it.
  if (film) {
    const ownLight = film.light;
    film.light = (u) => {
      ownLight?.(u);
      sunny.aim();
    };
  }
  if (AIR && !timing.cover) fillAir(AIR);
  // One of the style's materials by its name, for a strap's cloth or a figure's clothes. what: what it is, for the error.
  const material = (name, what = "material") => {
    const found = materials[name];
    if (found?.isMaterial) return found;
    throw new Error(`The style has no ${what} "${name}". Its materials: ${Object.keys(materials).join(", ")}.`);
  };
  const { springGeometry, turnedGeometry, rodGeometry, blockGeometry, plateGeometry, spiral, polished } = createShapes(THREE, materials);
  const { print, prints } = createPrints({ THREE, materials, cut: (film?.passes ?? 1) >= CHECK_PASSES });
  const { picture, pictures } = createPictures({ THREE, materials, cut: (film?.passes ?? 1) >= CHECK_PASSES });
  const { figure } = createFigures({ THREE, materials, shapes: { turnedGeometry, rodGeometry, blockGeometry }, dressing, named: material });
  // Windows of the ready elements: on a screen of a part, and on a card the stage stands in a place of the frame.
  // Every element of them is known by its id, for shows() and claimShows().
  const screenLook = look.screen ?? null;
  const { screen, screens } = createScreens({ THREE, look: screenLook, materials, timing, clock: { beat, mark, word } });
  const windowed = new Map();
  const doubled = new Set();
  function register(plan, legible) {
    for (const element of plan.planned) {
      if (windowed.has(element.id)) doubled.add(element.id);
      else windowed.set(element.id, { element, motion: plan.motion, legible });
    }
  }
  function screenOn(elements, options) {
    const mesh = screen(elements, options);
    const record = screens.at(-1);
    register(record, (t) => record.legible?.(t));
    return mesh;
  }
  function find(id) {
    if (doubled.has(id)) throw new Error(`Two windows have an element named "${id}". Give each its own id to hold the voice to it.`);
    const found = windowed.get(id);
    if (!found) throw new Error(`kit.shows() names "${id}", and no element of a screen or a window card has that id.`);
    return found;
  }
  const { shows, claimShows } = windowClaims({ find, timing });

  // Clear housing: the style's glass over a shape with rounded edges, so the mechanism inside stays readable.
  // Housings are skipped by the check for parts passing through each other, because parts sit inside them.
  // A housing often shares a face with a solid part, such as a cab's glass standing on its floor. In one
  // plane the depth buffer can't tell which is in front, and the two would flicker in patches as the camera
  // moves. So glass is drawn as if a hair behind: in a shared plane the solid face always shows.
  const behindSolid = (material) => Object.assign(material, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 });
  const housings = [];
  // options.skin: the name of one of the style's materials the housing is made of before the reveal, such as a
  // plastic, in place of the style's own skin.
  function shell(geometry, parent, options) {
    const { skin: skinName, ...glassOptions } = options ?? {};
    const made = glass(options === undefined ? undefined : glassOptions);
    const { body: bodyMaterial, edges: edgeMaterial } = made;
    let skinMaterial = made.skin;
    if (skinName !== undefined) {
      skinMaterial = material(skinName, "material").clone();
      skinMaterial.transparent = true;
    }
    geometry = polished(geometry);
    const body = new THREE.Mesh(geometry, behindSolid(bodyMaterial));
    body.userData.shell = true;
    const edges = new THREE.Mesh(geometry, behindSolid(edgeMaterial));
    edges.userData.shell = true;
    body.add(edges);
    // The housing's solid skin: the object as people know it, before the video goes inside.
    const skin = new THREE.Mesh(geometry, skinMaterial);
    skin.userData.shell = true;
    skin.userData.skin = true;
    skin.visible = false;
    body.add(skin);
    // The bright edges fade as the skin closes, by their strength and their reflection of the studio's strips. A look
    // whose edges have no such uniform, or are not a shader at all, keeps them as they are.
    const fades = ["strength", "reflection"].filter((name) => typeof edgeMaterial.uniforms?.[name]?.value === "number");
    housings.push({ body: bodyMaterial, edges: edgeMaterial, skin, opacity: bodyMaterial.opacity, fades: fades.map((name) => [name, edgeMaterial.uniforms[name].value]) });
    parent.add(body);
    return body;
  }

  // How closed the housings are: 1 is solid, as the object looks in life, and 0 is clear glass.
  // The frame a cover is cut from always shows them clear.
  function close(amount) {
    const solid = timing.cover ? 0 : Math.min(Math.max(amount, 0), 1);
    for (const item of housings) {
      item.skin.visible = solid > 0.001;
      item.skin.material.opacity = solid;
      item.body.opacity = item.opacity * (1 - solid);
      for (const [name, value] of item.fades) item.edges.uniforms[name].value = value * (1 - solid);
    }
  }

  // A flat strap of webbing, such as a seat belt or a tie-down, in the style's soft material with its weave.
  // It stands on its lower end and runs up along +y, thin along x and wide along z. Place and turn it as a
  // whole. run(length, paid) sets how long it is now, and how much of it has come out past its lower end
  // since the start, so the weave travels with the webbing instead of stretching. cloth: the name of one of the
  // style's cloths, a name in its materials; without it, the style's own webbing.
  function strap({ width = 1, thickness = 0.05, cloth } = {}) {
    if (cloth !== undefined) material(cloth, "cloth");
    const { face, selvage, across, along } = cloth === undefined ? webbing() : webbing(cloth);
    const group = new THREE.Group();
    // Plain boxes one unit long: webbing has no rounded metal edge, and the weave must lie evenly along it.
    const length = (w, d) => {
      const geometry = new THREE.BoxGeometry(w, 1, d).translate(0, 0.5, 0);
      geometry.userData.kit = true;
      return geometry;
    };
    const band = new THREE.Mesh(length(thickness, width), face);
    band.receiveShadow = true;
    group.add(band);
    // The selvage: a darker strip along each edge, just proud of the face and just short of the ends, so the
    // two never share a plane.
    const edge = Math.min(0.22, 0.092 * width);
    for (const side of [1, -1]) {
      const strip = new THREE.Mesh(length(thickness + 0.02, edge), selvage);
      strip.position.set(0, 0.001, side * (width / 2 - 0.955 * edge));
      strip.scale.y = 0.998;
      group.add(strip);
    }
    // Which way the weave's map runs along the band, so the weave moves the way the webbing does.
    const position = band.geometry.getAttribute("position");
    const uv = band.geometry.getAttribute("uv");
    let top = -1;
    let bottom = -1;
    for (let i = 0; i < position.count; i++) {
      if (position.getX(i) < thickness / 2 - 1e-6) continue;
      if (top < 0 || position.getY(i) > position.getY(top)) top = i;
      if (bottom < 0 || position.getY(i) < position.getY(bottom)) bottom = i;
    }
    const up = uv.getY(top) > uv.getY(bottom) ? 1 : -1;
    // A look whose webbing has no weave, such as one of plain silhouettes, gives a face without a map: it just runs.
    const weave = face.map ?? null;
    if (weave) weave.repeat.x = across * width;
    group.run = (long, paid = 0) => {
      const now = Math.max(long, 1e-4);
      group.scale.y = now;
      if (weave) {
        weave.repeat.y = up * now * along;
        weave.offset.y = up > 0 ? -paid * along : (now - paid) * along;
      }
      return group;
    };
    return group.run(1);
  }

  // The marks of a force: three flat chevrons that point the way something is pulled or pushed, and run that
  // way as it moves. They always face the camera, like a mark drawn over the picture, and they are no part of
  // the object: the scene checks and the surface's shadow leave them out.
  // along: the direction, in the space of the marks' parent. size: half the width of a chevron, in units.
  // fast: the speed, in units a second, at which the chevrons stand farthest apart.
  // Place the marks with position: they run from just behind it to about 7 × size ahead of it at full speed.
  // In update(t), once the camera is aimed, call run({ travel, speed }): travel is how far the thing has
  // moved since the start, in units, and speed how fast it moves now, in units a second. The marks hide
  // while speed is 0 or less.
  function flowMarks({ along = [0, 1, 0], size = 0.36, fast = 7 } = {}) {
    const group = new THREE.Group();
    const s = size;
    const shape = new THREE.Shape();
    shape.moveTo(-s, 0).lineTo(0, s).lineTo(s, 0).lineTo(s, -0.61 * s).lineTo(0, 0.39 * s).lineTo(-s, -0.61 * s).lineTo(-s, 0);
    const geometry = new THREE.ShapeGeometry(shape);
    // Four marks, three of them in view at a time: one fades in behind as the one in front fades out.
    const marks = [];
    for (let i = 0; i < 4; i++) {
      const material = materials.flow.clone();
      material.transparent = true;
      material.depthWrite = false;
      const mark = new THREE.Mesh(geometry, material);
      mark.userData.mark = true;
      group.add(mark);
      marks.push(mark);
    }
    const way = new THREE.Vector3(along[0], along[1], along[2]).normalize();
    const toCamera = new THREE.Vector3();
    const facing = new THREE.Vector3();
    const side = new THREE.Vector3();
    const basis = new THREE.Matrix4();
    group.visible = false;
    group.run = ({ travel = 0, speed = 0 } = {}) => {
      group.visible = speed > 1e-3;
      if (!group.visible) return group;
      const quick = Math.min(speed / fast, 1);
      const apart = size * (1.4 + 1.25 * quick);
      // The marks grow in as the pull starts.
      group.scale.setScalar(0.4 + 0.6 * Math.min(speed / (0.05 * fast), 1));
      const phase = travel / (1.4 * size);
      marks.forEach((mark, i) => {
        const place = (((i + phase) % 4) + 4) % 4;
        mark.position.set(0, (place - 1) * apart, 0);
        // The mark behind is the faintest, and the one in front the brightest.
        const rise = 0.35 + 0.65 * Math.min(Math.max((place - 1) / 2, 0), 1);
        mark.material.opacity = smooth(0.5, 1, place) * (1 - smooth(3, 3.5, place)) * rise;
      });
      // Turn about the direction until the marks face the camera.
      if (group.parent) {
        group.parent.updateWorldMatrix(true, false);
        group.parent.worldToLocal(toCamera.copy(camera.position)).sub(group.position);
        facing.copy(toCamera).addScaledVector(way, -toCamera.dot(way));
        if (facing.lengthSq() > 1e-8) {
          facing.normalize();
          side.crossVectors(way, facing);
          group.quaternion.setFromRotationMatrix(basis.makeBasis(side, way, facing));
        }
      }
      return group;
    };
    return group;
  }

  // Liquid. It is see-through, so the world draws it before every other see-through thing, and its dashes
  // right after it: glass in front of it and marks beside it always draw over it, whatever order the scene
  // builds them in. The scene checks leave it out, as they leave out glass: it fills vessels and surrounds pipes.
  const LIQUID_ORDER = -0.5;
  const THROUGH_ORDER = -0.45;
  const FLOW_ORDER = -0.4;
  // Videos are drawn at 30 frames a second.
  const FRAMES_PER_SECOND = 30;
  // A look without liquid of its own still draws it, in steel. name: one of the style's liquids, for a scene that
  // chooses what flows; without it, the style's own liquid. Each gives the liquid and its running dashes.
  const liquidOf = (name) => {
    if (name === undefined) return { liquid: materials.liquid ?? materials.steel, current: materials.current ?? materials.flow };
    const chosen = liquids?.[name];
    if (chosen) return chosen;
    const names = Object.keys(liquids ?? {});
    throw new Error(names.length ? `The style has no liquid "${name}". Its liquids: ${names.join(", ")}.` : `The style has one liquid of its own: leave out liquid: "${name}".`);
  };
  const asLiquid = (mesh) => {
    mesh.userData.liquid = true;
    mesh.renderOrder = LIQUID_ORDER;
    return mesh;
  };

  // A part that works inside liquid, such as a valve ball or a float: drawn after the liquid, so it shows at its
  // own color, as if the liquid in front of it were thin. Each mesh gets its own copy of its material, which
  // keeps the original in userData.source. Give the part its material first; to change it later, call this again.
  function throughLiquid(...objects) {
    for (const object of objects.flat(Infinity)) {
      object?.traverse?.((node) => {
        if (!node.isMesh) return;
        const source = node.material.userData.source ?? node.material;
        const material = source.clone();
        material.userData = { ...source.userData, source };
        material.transparent = true;
        material.depthWrite = true;
        node.material = material;
        node.renderOrder = THROUGH_ORDER;
        node.userData.throughLiquid = true;
      });
    }
    return objects.flat(Infinity)[0];
  }

  // Liquid standing in a vessel, up to a level. radius: the inside of a round vessel; or width and depth: the
  // inside of a square one. It stands on its bottom at y=0: place it on the vessel's floor. In update(t) set
  // the level with fill(height), in units above the bottom. Only the top moves, so its rounded edges keep
  // their shape at any level. A level of 0 hides it. liquid: the name of one of the style's liquids.
  function liquidLevel({ radius, width = 1, depth = 1, liquid } = {}) {
    const chosen = liquidOf(liquid).liquid;
    const geometry = radius !== undefined
      ? turnedGeometry([[0, 0], [radius, 0], [radius, 1], [0, 1]])
      : blockGeometry(width, 1, depth).translate(0, 0.5, 0);
    const start = Float32Array.from(geometry.attributes.position.array);
    geometry.userData.version = 0;
    const mesh = asLiquid(new THREE.Mesh(geometry, chosen));
    let level = null;
    mesh.fill = (height) => {
      mesh.visible = height > 1e-3;
      const now = Math.max(height, 0.12);
      if (now === level) return mesh;
      level = now;
      const position = geometry.attributes.position;
      for (let i = 0; i < position.count; i++) {
        const y = start[i * 3 + 1];
        position.setY(i, y > 0.5 ? y + now - 1 : y);
      }
      position.needsUpdate = true;
      geometry.computeBoundingBox();
      geometry.computeBoundingSphere();
      // The scene checks rebuild their picture of a part whose shape has changed.
      geometry.userData.version += 1;
      return mesh;
    };
    return mesh.fill(1);
  }

  // Liquid in a channel or a pipe, along a curve from its inlet to its outlet. along: the curve, such as a
  // CatmullRomCurve3 or a LineCurve3. radius: the inside of the pipe. dash: the size of the dashes, the radius
  // by default; give the pipes of one picture the same dash, so their dashes look alike. fast: the top speed of
  // the liquid in this pipe, in units a second, if the dashes may need to slow down (see below). liquid: the name of
  // one of the style's liquids.
  // In update(t), after the camera is aimed, call run({ fill, travel, speed }):
  //   fill    how much of the curve the liquid fills, from its start, 0 to 1. Short of 1, the column ends in a
  //           rounded front that shows where the liquid has got to. At 1 the pipe is full;
  //   travel  how far the liquid has moved along the curve since the start, in units;
  //   speed   how fast it moves now, in units a second.
  // While it moves, short light dashes run along its middle with it, so a full pipe shows it flowing too.
  // They fade out as it comes to rest. From one frame to the next they never move more than a third of the
  // space between them, so they can't flicker or seem to run backwards: in a narrow pipe with a fast flow
  // they run slower than the liquid. Leave the column out of parts, as the dashes are marks.
  function liquidColumn({ along, radius = 0.15, dash = radius, fast = 0, segments = 400, liquid } = {}) {
    const chosen = liquidOf(liquid);
    const curve = along;
    const length = curve.getLength();
    const RADIAL = 24;
    const THREAD = 10;
    const group = new THREE.Group();
    const body = asLiquid(new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, RADIAL), chosen.liquid));
    const front = asLiquid(new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 20), chosen.liquid));
    // The dashes: a thin thread along the middle, with a pattern of dashes that runs along it.
    const SIZE = 256;
    const data = new Uint8Array(SIZE * 4);
    for (let i = 0; i < SIZE; i++) {
      const off = Math.abs((i + 0.5) / SIZE - 0.5);
      const value = Math.round(255 * Math.min(Math.max(1 - (off - 0.2) / 0.06, 0), 1));
      data.set([value, value, value, 255], i * 4);
    }
    const pattern = new THREE.DataTexture(data, SIZE, 1);
    pattern.wrapS = THREE.RepeatWrapping;
    pattern.magFilter = THREE.LinearFilter;
    pattern.minFilter = THREE.LinearFilter;
    pattern.needsUpdate = true;
    const spacing = 3 * dash;
    pattern.repeat.set(length / spacing, 1);
    const flowMaterial = chosen.current.clone();
    flowMaterial.transparent = true;
    flowMaterial.depthWrite = false;
    flowMaterial.alphaMap = pattern;
    const thread = new THREE.Mesh(new THREE.TubeGeometry(curve, segments, 0.28 * dash, THREAD), flowMaterial);
    thread.userData.mark = true;
    thread.renderOrder = FLOW_ORDER;
    group.add(body, front, thread);
    const quickest = (spacing / 3) * FRAMES_PER_SECOND;
    const slow = fast > quickest ? quickest / fast : 1;
    const tip = new THREE.Vector3();
    group.run = ({ fill = 1, travel = 0, speed = 0 } = {}) => {
      const share = Math.min(Math.max(fill, 0), 1);
      const shown = Math.ceil(share * segments);
      body.visible = shown > 0;
      body.geometry.setDrawRange(0, shown * RADIAL * 6);
      thread.geometry.setDrawRange(0, shown * THREAD * 6);
      front.visible = share > 0 && share < 1;
      if (front.visible) front.position.copy(curve.getPointAt(share, tip));
      flowMaterial.opacity = Math.min(Math.max(speed / (4 * dash), 0), 1);
      thread.visible = shown > 0 && flowMaterial.opacity > 0.01;
      pattern.offset.x = -(travel * slow) / spacing;
      return group;
    };
    return group.run();
  }

  // What the camera is doing now, for the scene checks, and the times shots() cuts to a new shot.
  // focus: the point the film's lens is sharp at. aperture: the lens's radius now, or null for the film's own.
  // sheet: what of the picture the frame shows, the picture's point at the frame's top left and how much closer it is.
  // drawn: how far the floor and the backdrop are drawn, in a style whose film draws.
  const whole = () => ({ lines: 1, shade: 1, color: 1 });
  const view = { roll: 0, distance: 20, cuts: [], focus: new THREE.Vector3(), aperture: null, sheet: { x: 0, y: 0, zoom: 1 }, drawn: { floor: whole(), backdrop: whole() } };
  // Every surface the scene stands on, and the work each needs before a frame is drawn.
  const surfaces = [];

  // Moves the camera around a point. Angles are in radians. Roll tilts the frame around the view.
  // screenY is the height in the frame, in pixels from the top, where the target appears.
  // In a style with a film, focus is the point its lens is sharp at, the target by default, and aperture the radius
  // of the lens, in units, the film's own by default.
  // sheet moves the frame over the picture the camera has taken, without turning or moving the camera, as a magazine's
  // page is looked over: [x, y, share], the picture's point in the middle of the frame, in pixels, and the share of
  // its width the frame shows.
  function orbit({ azimuth = 0, elevation = 0.15, distance = 20, target = [0, 0, 0], roll, screenY = ACTION_CENTER, focus: sharpAt = target, aperture = null, sheet = null }) {
    view.focus.fromArray(sharpAt);
    view.aperture = aperture;
    if (sheet && (sheet[0] !== FRAME.width / 2 || sheet[1] !== FRAME.height / 2 || sheet[2] !== 1)) {
      const [x, y, share] = sheet;
      const [left, top] = [x - (FRAME.width * share) / 2, y - (FRAME.height * share) / 2];
      view.sheet = { x: left, y: top, zoom: 1 / share };
      camera.setViewOffset(FRAME.width, FRAME.height, left, FRAME.height / 2 - screenY + top, FRAME.width * share, FRAME.height * share);
    } else {
      view.sheet = { x: 0, y: 0, zoom: 1 };
      camera.setViewOffset(FRAME.width, FRAME.height, 0, FRAME.height / 2 - screenY, FRAME.width, FRAME.height);
    }
    camera.position.set(
      target[0] + Math.sin(azimuth) * Math.cos(elevation) * distance,
      target[1] + Math.sin(elevation) * distance,
      target[2] + Math.cos(azimuth) * Math.cos(elevation) * distance,
    );
    if (roll !== undefined) camera.up.set(0, 1, 0);
    camera.lookAt(target[0], target[1], target[2]);
    if (roll) camera.rotateZ(roll);
    camera.updateMatrixWorld();
    view.roll = roll ?? 0;
    view.distance = distance;
  }

  // Keeps a point in focus in this frame, such as a part that moves: call it in update(t) after the camera is aimed.
  // point: [x, y, z] or a Vector3, in the world. Without a film in the style's look it changes nothing.
  function focus(point, aperture) {
    if (point.isVector3) view.focus.copy(point);
    else view.focus.fromArray(point);
    if (aperture !== undefined) view.aperture = aperture;
  }

  // What a list of camera points says of focus, filled in: each point's own, or its target. Returns the list with a
  // focus at every point where the focus changes, so it moves as the camera does. focus: null, or a point that names
  // a target and no focus, goes back to the target.
  function focused(list) {
    let target = [0, 0, 0];
    let named = null;
    let last = target;
    return [...list].sort((a, b) => a.at - b.at).map((key) => {
      if (key.target) target = key.target;
      if (key.focus !== undefined) named = key.focus;
      else if (key.target) named = null;
      const now = named ?? target;
      const changed = now.some((value, axis) => value !== last[axis]);
      last = now;
      const { focus: _, ...rest } = key;
      return changed ? { ...rest, focus: now } : rest;
    });
  }

  // What a list of camera points says of the sheet, as orbit() takes it. A point's sheet: { x, y, zoom }: the picture's
  // point that comes to the middle of the frame, in pixels, its own middle by default, and how many times closer, 1
  // by default. null is the whole picture again.
  const SHEET = [FRAME.width / 2, FRAME.height / 2, 1];
  const sheeted = (list) => list.map((key) => {
    if (key.sheet === undefined) return key;
    const { x = SHEET[0], y = SHEET[1], zoom = 1 } = key.sheet ?? {};
    if (!(zoom > 0) || !Number.isFinite(x + y + zoom)) throw new Error(`A sheet is { x, y, zoom }: the picture's point in the middle of the frame, in pixels, and how many times closer, above 0.`);
    return { ...key, sheet: [x, y, 1 / zoom] };
  });

  // How far a thing is drawn, in a style that draws its parts stroke by stroke (style.md says so). what: an object, a
  // list of them, "floor", or "backdrop". how: { lines, shade, color }, each from 0 to 1: its outlines, its shade, and
  // its color; or one number, from nothing to all of it, which draws the lines first and the color last.
  // Call it in update(t): more draws the thing, less takes it back. A thing not drawn at all is out of the picture.
  // In any other style a thing is in the picture whole as soon as any of it is drawn.
  const stretch = (from, to, value) => Math.min(Math.max((value - from) / (to - from), 0), 1);
  function drawn(what, how = 1) {
    if (typeof how !== "number" && (typeof how !== "object" || how === null)) throw new Error(`drawn() takes how far a thing is drawn as a number from 0 to 1, or { lines, shade, color }, not ${JSON.stringify(how)}.`);
    const state = typeof how === "number" ? { lines: stretch(0, 0.5, how), shade: stretch(0.22, 0.85, how), color: stretch(0.75, 1, how) } : { lines: how.lines ?? 1, shade: how.shade ?? how.lines ?? 1, color: how.color ?? how.shade ?? how.lines ?? 1 };
    for (const key of Object.keys(state)) {
      if (!Number.isFinite(state[key])) throw new Error(`drawn() takes how far a thing is drawn as a number from 0 to 1, or { lines, shade, color }, not ${JSON.stringify(how)}.`);
      state[key] = Math.min(Math.max(state[key], 0), 1);
    }
    if (typeof what === "string" && what !== "floor" && what !== "backdrop") throw new Error(`drawn("${what}"): by name only "floor" and "backdrop" are drawn. Give the part itself.`);
    if (what === "floor" || what === "backdrop") view.drawn[what] = state;
    else for (const object of [what].flat(Infinity)) {
      object.userData.drawn = state;
      object.visible = state.lines > 0 || state.shade > 0 || state.color > 0;
    }
    return what;
  }

  // Camera moves as a list of shots. Each shot eases from the pose before it over `move` seconds,
  // or cuts to it. Leave out a field to keep its value from the shot before.
  // shots([{ at: 0, azimuth: 0.4, distance: 22 }, { at: word("cam") - 0.4, move: 0.9, distance: 9, target: [0, 3, 0] }])
  // A slow drift keeps held shots alive. Call the result in update(t). It returns the pose it used.
  // surface fades the surface in (1) or out (0) with the move. It starts at 1.
  // In a style with a film, focus: [x, y, z] is what a shot is sharp at, its target when it names none, and aperture
  // how wide the lens is open, in units.
  // sheet: { x, y, zoom } moves the frame over the picture without moving the camera: the picture's point, in pixels,
  // that comes to the middle of the frame, and how many times closer it is.
  function shots(list, { drift = 1 } = {}) {
    const moves = time.sequence(sheeted(focused(list)), { azimuth: 0, elevation: 0.15, distance: 20, roll: 0, screenY: ACTION_CENTER, surface: 1, target: [0, 0, 0], focus: [0, 0, 0], aperture: film?.aperture ?? 0, sheet: SHEET });
    view.cuts.push(...moves.cuts);
    return function aim(t) {
      const pose = moves.at(t);
      orbit({
        azimuth: pose.azimuth + drift * 0.05 * Math.sin(t * 0.55),
        elevation: pose.elevation + drift * 0.018 * Math.sin(t * 0.41 + 1),
        distance: pose.distance * (1 + drift * 0.012 * Math.sin(t * 0.33)),
        target: pose.target,
        roll: pose.roll,
        screenY: pose.screenY,
        focus: pose.focus,
        aperture: pose.aperture,
        sheet: pose.sheet,
      });
      for (const item of surfaces) item.show(pose.surface);
      return pose;
    };
  }

  // A camera that keeps moving. shots() eases into each pose and holds it: the camera arrives and stops.
  // path() runs the camera through its points along one smooth curve instead: it is at each point at that
  // point's time and passes through without stopping. Both are there to use; pick the one the move needs.
  // keys: [{ at, azimuth, elevation, distance, target: [x, y, z], surface, roll, screenY, focus: [x, y, z], aperture,
  // sheet: { x, y, zoom } }, ...], the last three as in shots(). A field a point
  // leaves out keeps its value from the point before. Between points the curve never overshoots: a value going
  // one way doesn't swing back past a point. The camera stands still only where nothing changes between two
  // points, and before the first point and after the last, so put the first at 0 and the last at the end.
  // A point with cut: true is a cut: the camera jumps to it at its time and a new curve starts there. It can
  // share its time with the point before it, the last point of the view the picture cuts away from. A point
  // that stands alone between two cuts is a fixed camera. Name the part a close cut lands on in on, as in shots().
  // const route = path([{ at: 0, azimuth: 0.6, elevation: 0.6, distance: 50, target: [0, 0, 0], surface: 1 },
  //   { at: 2.4, azimuth: 1.1, elevation: 0.4, distance: 15, target: [5, 1, -1], surface: 0 }]);
  // In update(t): route.fly(t). It places the camera and fades the surface, and returns the pose it used.
  // route.at(t) is the pose at a time, route.eye(t) where the camera stands, [x, y, z], and
  // route.slowest(from, to) the camera's slowest speed in that span, { speed, at }, in units a second.
  function path(keys) {
    if (!Array.isArray(keys) || keys.length < 2) throw new Error("path() needs at least two points.");
    const list = [...keys].sort((a, b) => a.at - b.at);
    const all = list.map((key) => key.at);
    if (all.some((value) => typeof value !== "number" || !Number.isFinite(value))) throw new Error("Every point of path() needs a time, at, in seconds.");
    all.slice(1).forEach((value, i) => {
      if (value === all[i] && !list[i + 1].cut) throw new Error(`Two points of path() share the time ${value} s. Give each point its own time, or cut there: mark the second point with cut: true.`);
    });
    const FIELDS = ["azimuth", "elevation", "distance", "surface", "roll", "screenY", "aperture", "x", "y", "z", "fx", "fy", "fz", "sx", "sy", "share"];
    let last = { azimuth: 0, elevation: 0.15, distance: 20, surface: 1, roll: 0, screenY: ACTION_CENTER, aperture: film?.aperture ?? 0, x: 0, y: 0, z: 0, fx: 0, fy: 0, fz: 0, sx: SHEET[0], sy: SHEET[1], share: 1 };
    const poses = sheeted(focused(list)).map((key) => {
      const [x, y, z] = key.target ?? [last.x, last.y, last.z];
      const [fx, fy, fz] = key.focus ?? [last.fx, last.fy, last.fz];
      const [sx, sy, share] = key.sheet ?? [last.sx, last.sy, last.share];
      const row = { x, y, z, fx, fy, fz, sx, sy, share };
      for (const field of FIELDS.slice(0, 7)) row[field] = key[field] ?? last[field];
      last = row;
      return row;
    });
    // A point with cut: true starts a new curve: the picture cuts to it. Each run of points between cuts is
    // its own curve, so the camera doesn't slow down before a cut or speed up out of one.
    const heads = list.map((key, i) => (i === 0 || key.cut ? i : -1)).filter((i) => i >= 0);
    view.cuts.push(...heads.slice(1).map((i) => ({ at: list[i].at, on: list[i].on })));
    const runs = heads.map((head, r) => curve(all.slice(head, heads[r + 1]), poses.slice(head, heads[r + 1])));
    // The slope of each field at each point: the harmonic mean of the slopes on both sides when they go the
    // same way, otherwise 0, so the curve between two points never overshoots either of them.
    function curve(times, rows) {
      const steps = times.slice(1).map((value, i) => value - times[i]);
      const curves = Object.fromEntries(
        FIELDS.map((field) => {
          const values = rows.map((row) => row[field]);
          if (values.every((value) => value === values[0])) return [field, { constant: values[0] }];
          const n = values.length;
          const s = steps.map((step, i) => (values[i + 1] - values[i]) / step);
          const d = values.map((_, i) => {
            if (i === 0) return s[0];
            if (i === n - 1) return s[n - 2];
            if (s[i - 1] * s[i] <= 0) return 0;
            const w1 = 2 * steps[i] + steps[i - 1];
            const w2 = steps[i] + 2 * steps[i - 1];
            return (w1 + w2) / (w1 / s[i - 1] + w2 / s[i]);
          });
          return [field, { values, d }];
        }),
      );
      return { times, steps, curves };
    }
    const value = (field, t) => {
      let run = runs[0];
      for (const next of runs) if (t >= next.times[0]) run = next;
      const { times, steps, curves } = run;
      const curve = curves[field];
      if (curve.constant !== undefined) return curve.constant;
      const { values, d } = curve;
      const clamped = Math.min(Math.max(t, times[0]), times[times.length - 1]);
      let i = 0;
      while (i < steps.length - 1 && clamped > times[i + 1]) i += 1;
      const u = (clamped - times[i]) / steps[i];
      const a = 2 * u ** 3 - 3 * u ** 2 + 1;
      const b = u ** 3 - 2 * u ** 2 + u;
      const c = -2 * u ** 3 + 3 * u ** 2;
      const e = u ** 3 - u ** 2;
      return a * values[i] + b * steps[i] * d[i] + c * values[i + 1] + e * steps[i] * d[i + 1];
    };
    const at = (t) => ({
      azimuth: value("azimuth", t),
      elevation: value("elevation", t),
      distance: value("distance", t),
      surface: Math.min(Math.max(value("surface", t), 0), 1),
      roll: value("roll", t),
      screenY: value("screenY", t),
      target: [value("x", t), value("y", t), value("z", t)],
      focus: [value("fx", t), value("fy", t), value("fz", t)],
      aperture: value("aperture", t),
      sheet: [value("sx", t), value("sy", t), value("share", t)],
    });
    const eye = (t) => {
      const { azimuth, elevation, distance, target } = at(t);
      return [target[0] + Math.sin(azimuth) * Math.cos(elevation) * distance, target[1] + Math.sin(elevation) * distance, target[2] + Math.cos(azimuth) * Math.cos(elevation) * distance];
    };
    function fly(t) {
      const pose = at(t);
      orbit({ azimuth: pose.azimuth, elevation: pose.elevation, distance: pose.distance, target: pose.target, roll: pose.roll, screenY: pose.screenY, focus: pose.focus, aperture: pose.aperture, sheet: pose.sheet });
      for (const item of surfaces) item.show(pose.surface);
      return pose;
    }
    function slowest(from = all[0], to = all[all.length - 1], step = 0.1) {
      let found = { speed: Infinity, at: from };
      for (let t = from; t + step <= to + 1e-9; t += step) {
        const a = eye(t);
        const b = eye(t + step);
        const speed = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step;
        if (speed < found.speed) found = { speed, at: t };
      }
      return found;
    }
    return { fly, at, eye, slowest };
  }

  // ---------------------------------------------------------------- mirror
  // A floor that mirrors what stands on it, as the look's surface.mirror asks. Once a frame, before it is drawn, the
  // world draws what the floor mirrors from the camera's mirror image below the floor, with everything under the floor
  // cut away, and spreads it softly; the floor adds it, more at a glancing look.
  //   strength   how much of the mirrored picture the floor gives back, at its most
  //   steep      how much of that it gives back seen from straight above, from 0 to 1
  //   power      how fast it rises toward a glancing look: higher keeps it low until the look is low
  //   gain       how soon it reaches its most: 1 only at the very edge, 2 halfway there
  //   blur       how soft the mirrored picture is, in its own pixels, spread twice each way
  //   streak     0, or how much more the second spread runs toward the viewer only, as on a polished floor
  //   size       how large the mirrored picture is drawn, as a share of the frame
  //   brightest  no point of it is brighter, so a glint or a lamp mirrored doesn't bloom twice
  //   far        how far the mirror sees, in units: the camera's own reach unless the look says
  // The floor's own gloss would wash it flat: give its material roughness 1 and envMapIntensity 0, so it mirrors
  // through the mirrored picture only.
  const MIRROR = SURFACE.mirror ? { strength: 0.6, steep: 0.05, power: 5, gain: 1, blur: 1, streak: 0, size: 0.5, brightest: 4, far: null, ...SURFACE.mirror } : null;
  const mirror = { map: { value: null }, matrix: { value: new THREE.Matrix4() }, on: { value: 0 }, strength: { value: MIRROR?.strength }, steep: { value: MIRROR?.steep } };
  // The floor's material, mirroring: the change comes before the look's own change of it, if it has one.
  function mirroring(material) {
    const own = material.onBeforeCompile;
    const reflected = `outgoingLight += seen * mirrorStrength * ${MIRROR.gain === 1 ? "fresnel" : `min(fresnel * ${MIRROR.gain}, 1.0)`};`;
    return patch(material, `${material.customProgramCacheKey()}+mirror ${MIRROR.power} ${MIRROR.gain}`, (shader, renderer) => {
      Object.assign(shader.uniforms, { mirrorMap: mirror.map, mirrorMatrix: mirror.matrix, mirrorOn: mirror.on, mirrorStrength: mirror.strength, mirrorSteep: mirror.steep });
      shader.vertexShader = shader.vertexShader
        .replace("#include <common>", "#include <common>\nuniform mat4 mirrorMatrix;\nvarying vec4 vMirror;")
        .replace("#include <project_vertex>", "#include <project_vertex>\nvMirror = mirrorMatrix * modelMatrix * vec4(transformed, 1.0);");
      shader.fragmentShader = shader.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform sampler2D mirrorMap;\nuniform float mirrorOn;\nuniform float mirrorStrength;\nuniform float mirrorSteep;\nvarying vec4 vMirror;")
        .replace(
          "#include <opaque_fragment>",
          `if (mirrorOn > 0.5) {
            vec3 seen = texture2D(mirrorMap, vMirror.xy / vMirror.w).rgb;
            float facing = clamp(dot(normalize(geometryNormal), normalize(geometryViewDir)), 0.0, 1.0);
            float fresnel = mix(mirrorSteep, 1.0, pow(1.0 - facing, ${MIRROR.power.toFixed(1)}));
            ${reflected}
          }
          #include <opaque_fragment>`,
        );
      own.call(material, shader, renderer);
    });
  }
  // The work of the mirror, made the first time it is drawn: where its picture is drawn and spread.
  let mirrorWork = null;
  function mirrorTools(renderer) {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const w = Math.round(size.x * MIRROR.size);
    const h = Math.round(size.y * MIRROR.size);
    const place = (options = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false, ...options });
    const target = place({ depthBuffer: true });
    const soft = [place(), place()];
    mirror.map.value = soft[1].texture;
    // A soft spread of the mirrored picture: the same weights as the contact shadow's blur.
    const spread = new THREE.ShaderMaterial({
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `varying vec2 at;
        uniform sampler2D from; uniform vec2 step; uniform float most;
        vec3 take(vec2 p) { return min(texture2D(from, p).rgb, vec3(most)); }
        void main() {
          vec3 c = take(at) * 0.2270270270;
          c += (take(at + step * 1.3846153846) + take(at - step * 1.3846153846)) * 0.3162162162;
          c += (take(at + step * 3.2307692308) + take(at - step * 3.2307692308)) * 0.0702702703;
          gl_FragColor = vec4(c, 1.0);
        }`,
      uniforms: { from: { value: null }, step: { value: new THREE.Vector2() }, most: { value: MIRROR.brightest } },
      depthTest: false, depthWrite: false, toneMapped: false,
    });
    const sheet = new THREE.Scene();
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), spread);
    quad.frustumCulled = false;
    sheet.add(quad);
    const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const b = MIRROR.blur;
    const s = MIRROR.streak;
    const steps = s ? [[b, 0], [0, b], [0, b * s], [0, b * s * 2]] : [[b, 0], [0, b], [2 * b, 0], [0, 2 * b]];
    const blur = () => {
      let from = target;
      for (const [k, [x, y]] of steps.entries()) {
        spread.uniforms.from.value = from.texture;
        spread.uniforms.step.value.set(x / w, y / h);
        from = soft[k % 2];
        renderer.setRenderTarget(from);
        renderer.render(sheet, flat);
      }
    };
    return { target, blur, eye: new THREE.PerspectiveCamera(), cut: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0) };
  }
  const BIAS = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  const mirrorAt = new THREE.Vector3();
  const ahead = new THREE.Vector3();
  const up = new THREE.Vector3();
  // Draws what the floor mirrors for the current pose. The stage calls it before each frame, after the look's film
  // has made ready what it makes before the passes.
  function reflect(renderer) {
    if (!MIRROR) return;
    let floor = null;
    for (const item of surfaces) if (item.floor.visible && item.floor.material.opacity > 0.01) floor = item.floor;
    mirror.on.value = floor ? 1 : 0;
    if (!floor) return;
    mirrorWork ??= mirrorTools(renderer);
    const { target, blur, eye, cut } = mirrorWork;
    const y = floor.getWorldPosition(mirrorAt).y;
    camera.updateMatrixWorld();
    camera.getWorldDirection(ahead);
    up.set(0, 1, 0).applyQuaternion(camera.quaternion);
    eye.position.set(camera.position.x, 2 * y - camera.position.y, camera.position.z);
    eye.up.set(up.x, -up.y, up.z);
    eye.lookAt(eye.position.x + ahead.x, eye.position.y - ahead.y, eye.position.z + ahead.z);
    eye.fov = Math.min(camera.fov * 1.4, 120);
    eye.aspect = camera.aspect;
    eye.near = camera.near;
    eye.far = MIRROR.far ?? camera.far;
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
    mirror.matrix.value.copy(BIAS).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
    cut.constant = -y - 0.002;
    const hidden = surfaces.flatMap((item) => [item.floor, item.plane]).filter((node) => node.visible);
    for (const node of hidden) node.visible = false;
    const before = { target: renderer.getRenderTarget(), planes: renderer.clippingPlanes };
    renderer.clippingPlanes = [cut];
    renderer.setRenderTarget(target);
    renderer.clear();
    renderer.render(scene, eye);
    renderer.clippingPlanes = before.planes;
    blur();
    renderer.setRenderTarget(before.target);
    for (const node of hidden) node.visible = true;
  }

  // ---------------------------------------------------------------- air
  // AIR: what the look's dress() returns as air. Air is drawn, but it is no part of the object: the scene checks, the
  // floor's shadow, cast: "all", and the film's form leave out whatever is marked userData.air, and all in it. The world
  // marks what it makes for the look; a style or a scene marks its own room, wall, or ray of light the same way. The air
  // shows only in the video: a cover is cut from the plain ground the look sets.
  // - haze: { color, near, far }: what is far off fades into color, from near units from the camera until far, where
  //   it hides everything.
  // - sky: { horizon, low, top, band, rise }: a dome round the camera, so its horizon meets the haze whatever the camera
  //   does: horizon's color at the horizon and below, the haze's by default, turning to low over band radians up, then
  //   to top, whole at rise radians up. Colors are sRGB, 0 to 255.
  // - backdrop: { glsl, uniforms, update }: a backdrop with depth, a hall or a room, drawn over the whole frame behind
  //   everything. glsl gives the color seen from a point in a direction, vec3 backdrop(vec3 from, vec3 way), with its
  //   uniforms; update(uniforms), if given, runs before each frame is drawn. It takes no room in the world.
  // - beams: [{ light, color, strength }]: each spotlight's beam in the haze. See beam() below.
  function inAir(node) {
    for (let up = node; up; up = up.parent) if (up.userData.air) return true;
    return false;
  }
  function fillAir({ haze, sky, backdrop, beams = [] }) {
    for (const asked of beams) beam(asked);
    if (backdrop) drawBackdrop(backdrop);
    if (haze) scene.fog = new THREE.Fog(haze.color, haze.near, haze.far);
    if (sky) scene.background = skyDome(sky, haze);
  }

  function ramp(p) {
    const x = Math.min(Math.max(p, 0), 1);
    return x * x * (3 - 2 * x);
  }
  function skyDome({ horizon, low, top, band = 0.05, rise = 0.32 }, haze) {
    horizon ??= haze ? new THREE.Color(haze.color).getRGB(new THREE.Color(), THREE.SRGBColorSpace).toArray().map((c) => 255 * c) : low;
    const width = 64;
    const height = 512;
    const pixels = new Uint8Array(width * height * 4);
    for (let y = 0; y < height; y++) {
      const up = Math.sin(((y + 0.5) / height - 0.5) * Math.PI);
      const high = ramp(up / rise);
      const near = ramp(up / band);
      const line = [0, 1, 2].map((c) => horizon[c] + (low[c] + (top[c] - low[c]) * high - horizon[c]) * near);
      for (let x = 0; x < width; x++) pixels.set([...line.map(Math.round), 255], (y * width + x) * 4);
    }
    const texture = new THREE.DataTexture(pixels, width, height);
    texture.mapping = THREE.EquirectangularReflectionMapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearFilter;
    texture.generateMipmaps = false;
    texture.needsUpdate = true;
    return texture;
  }

  function drawBackdrop({ glsl, uniforms = {}, update = null }) {
    const material = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms,
      vertexShader: `
        attribute vec2 corner;
        varying vec3 toBackdrop;
        void main() {
          vec4 view = inverse(projectionMatrix) * vec4(corner, 1.0, 1.0);
          toBackdrop = (inverse(viewMatrix) * vec4(view.xyz / view.w, 0.0)).xyz;
          gl_Position = vec4(corner, 1.0, 1.0);
        }
      `,
      fragmentShader: `varying vec3 toBackdrop;
        ${glsl}
        void main() { gl_FragColor = vec4(backdrop(cameraPosition, toBackdrop), 1.0); }
      `,
    });
    // Two triangles over the whole frame. Their corners come in their own attribute and every position is the origin,
    // so the backdrop takes no room in the world.
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(new Array(18).fill(0), 3));
    geometry.setAttribute("corner", new THREE.Float32BufferAttribute([-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], 2));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    mesh.renderOrder = -100;
    mesh.userData.air = true;
    if (update) mesh.onBeforeRender = () => update(uniforms);
    scene.add(mesh);
    return mesh;
  }

  // A beam of light in the haze: a cone from a lamp to where it shines, brightest along its middle and near the lamp,
  // added to the picture as light. light: a spotlight, followed every frame from its place to its target, and as wide
  // as it shines. Without one, from and to: [x, y, z] or vectors, read every frame, and radius: how wide the beam is at
  // its far end. color: the light's own by default. strength: how bright the beam shows in the air.
  // A scene calls it for a ray of its own: beam({ from: [0, 9, 0], to: [2, 0, 1], radius: 0.6, color: "#fff1d6" }).
  function beam({ light = null, from, to, radius = 1, color = light?.color ?? "#ffffff", strength = 0.08 } = {}) {
    const geometry = new THREE.ConeGeometry(1, 1, 64, 1, true);
    // The tip at the lamp, the open end one unit down its axis.
    geometry.translate(0, -0.5, 0);
    geometry.rotateX(-Math.PI / 2);
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.FrontSide,
      uniforms: { color: { value: new THREE.Color(color) }, strength: { value: strength } },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vView;
        varying float vAlong;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.0);
          vNormal = normalize(normalMatrix * normal);
          vView = normalize(-view.xyz);
          vAlong = position.z;
          gl_Position = projectionMatrix * view;
        }
      `,
      fragmentShader: `
        uniform vec3 color;
        uniform float strength;
        varying vec3 vNormal;
        varying vec3 vView;
        varying float vAlong;
        void main() {
          float facing = abs(dot(normalize(vNormal), normalize(vView)));
          float body = pow(facing, 2.2);
          float fade = smoothstep(0.0, 0.08, vAlong) * (1.0 - smoothstep(0.75, 1.0, vAlong));
          gl_FragColor = vec4(color * strength * body * fade * (1.25 - 0.5 * vAlong), 1.0);
        }
      `,
    });
    const cone = new THREE.Mesh(geometry, material);
    cone.frustumCulled = false;
    cone.renderOrder = 5;
    cone.userData.air = true;
    const start = new THREE.Vector3();
    const end = new THREE.Vector3();
    const put = (v, p) => (p.isVector3 ? v.copy(p) : v.fromArray(p));
    cone.onBeforeRender = () => {
      if (light) {
        start.copy(light.position);
        end.copy(light.target.position);
      } else {
        put(start, from);
        put(end, to);
      }
      const length = start.distanceTo(end) * 1.08;
      const open = light ? Math.tan(light.angle) * length : radius;
      cone.position.copy(start);
      cone.lookAt(end);
      cone.scale.set(open, open, length);
      cone.updateMatrixWorld(true);
    };
    scene.add(cone);
    return cone;
  }

  // ---------------------------------------------------------------- shadows
  // In a look whose surface has cast: "all", every solid part casts the lights' shadows and takes the others', each
  // frame, as its materials are now: what is see-through, is light itself, or is the floor's own layers casts none.
  // A scene keeps a part, or a group and all in it, out of this rule with userData.shadow: true casts and takes
  // shadows whatever the part is made of, false neither. The air is left as the look made it.
  function castAll() {
    if (SURFACE.cast !== "all") return;
    const visit = (node, asked) => {
      if (node.userData.air) return;
      const own = node.userData.shadow ?? asked;
      if (node.isMesh && !node.userData.surface) {
        const list = Array.isArray(node.material) ? node.material : [node.material];
        const solid = own ?? list.every((m) => m && !m.transparent && !m.isMeshBasicMaterial && !m.isShaderMaterial);
        node.castShadow = node.receiveShadow = solid;
      }
      for (const child of node.children) visit(child, own);
    };
    visit(scene, undefined);
  }

  // ---------------------------------------------------------------- surface
  // A matte studio floor for the shots that show the whole object as people know it. It catches the
  // key light and a soft contact shadow where the object stands, and fades into the backdrop at its
  // edges. y is the height of the floor: the bottom of the object as it stands. at is [x, z] under the
  // middle of the object, and radius about the object's length. shots() fades it in and out.
  // The frame a cover is cut from has no floor, so the cover shows only the object.
  // The look can ask for a floor of its own: one that takes the parts' shadows, in a material of the style, and one
  // that doesn't fade but runs on past the frame.
  const BEYOND = 8; // how many times its radius a floor without an edge reaches
  function surface({ y = 0, at = [0, 0], radius = 12, shadow = SURFACE.cast ? 0 : 1 } = {}) {
    const group = new THREE.Group();
    group.position.set(at[0], y, at[1]);
    group.userData.surface = true;
    scene.add(group);

    // The floor: opaque in the middle, fading out toward its edge.
    const fade = new Uint8Array(128 * 128 * 4);
    for (let j = 0; j < 128; j++) {
      for (let i = 0; i < 128; i++) {
        const r = Math.hypot((i + 0.5) / 64 - 1, (j + 0.5) / 64 - 1);
        const p = Math.min(Math.max((r - 0.3) / 0.7, 0), 1);
        const value = Math.round(255 * (1 - p * p * (3 - 2 * p)));
        fade.set([value, value, value, 255], (j * 128 + i) * 4);
      }
    }
    const fadeMap = new THREE.DataTexture(fade, 128, 128);
    fadeMap.magFilter = THREE.LinearFilter;
    fadeMap.needsUpdate = true;
    const endless = SURFACE.edge === false;
    let floorMaterial = SURFACE.material?.clone() ?? new THREE.MeshStandardMaterial({
      color: SURFACE.color, roughness: 0.92, metalness: 0, transparent: true, depthWrite: false, alphaMap: fadeMap,
      emissive: SURFACE.glow, emissiveMap: fadeMap,
    });
    if (MIRROR) floorMaterial = mirroring(floorMaterial);
    if (SURFACE.material) Object.assign(floorMaterial, { transparent: true, depthWrite: false, alphaMap: endless ? null : fadeMap });
    else if (endless) Object.assign(floorMaterial, { alphaMap: null, emissiveMap: null });
    // The same fixed grain as the backdrop's, so the floor's soft light stays smooth after compression.
    // The video is drawn at twice its size and scaled down, so the grain is drawn twice as strong.
    const grainy = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <dithering_fragment>",
        `#include <dithering_fragment>
        float grainA = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        float grainB = fract(sin(dot(gl_FragCoord.xy, vec2(39.3468, 11.1351))) * 24634.6345);
        gl_FragColor.rgb += (grainA + grainB - 1.0) * ${(2 * SURFACE.grain / 255).toFixed(5)};`,
      );
    };
    // A film puts its own grain on the finished frame, and a floor of the style's own stuff has its own texture.
    if (!film && !SURFACE.material) floorMaterial.onBeforeCompile = grainy;
    const reach = endless ? BEYOND * radius : radius;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(2 * reach, 2 * reach).rotateX(-Math.PI / 2), floorMaterial);
    if (SURFACE.cast) floor.receiveShadow = true;
    floor.renderOrder = -2;
    floor.userData.surface = true;
    group.add(floor);

    // The contact shadow: the parts seen from below the floor, darker the closer they are, then blurred.
    const size = 1.2 * radius;
    const resolution = 512;
    const target = new THREE.WebGLRenderTarget(resolution, resolution);
    const spare = new THREE.WebGLRenderTarget(resolution, resolution);
    target.texture.generateMipmaps = false;
    spare.texture.generateMipmaps = false;
    const shadowMaterial = new THREE.MeshBasicMaterial({ map: target.texture, transparent: true, depthWrite: false, opacity: SURFACE.shadow * shadow });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(size, size).rotateX(Math.PI / 2), shadowMaterial);
    plane.scale.y = -1;
    plane.position.y = 0.002;
    plane.renderOrder = -1;
    plane.userData.surface = true;
    group.add(plane);
    const eye = new THREE.OrthographicCamera(-size / 2, size / 2, size / 2, -size / 2, 0, SURFACE.reach);
    eye.rotation.x = Math.PI / 2;
    group.add(eye);

    const depth = (darkness) =>
      new THREE.ShaderMaterial({
        uniforms: { darkness: { value: darkness } },
        vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "uniform float darkness; void main() { gl_FragColor = vec4(0.0, 0.0, 0.0, (1.0 - gl_FragCoord.z) * darkness); }",
        transparent: true,
        depthTest: false,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    // Clear housings cast a lighter shadow than metal.
    const solid = depth(1);
    const glass = depth(0.35);
    const blurMaterial = new THREE.ShaderMaterial({
      uniforms: { map: { value: null }, step: { value: new THREE.Vector2() } },
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform sampler2D map;
        uniform vec2 step;
        varying vec2 vUv;
        void main() {
          vec4 sum = texture2D(map, vUv) * 0.2270270270;
          sum += texture2D(map, vUv + step * 1.3846153846) * 0.3162162162;
          sum += texture2D(map, vUv - step * 1.3846153846) * 0.3162162162;
          sum += texture2D(map, vUv + step * 3.2307692308) * 0.0702702703;
          sum += texture2D(map, vUv - step * 3.2307692308) * 0.0702702703;
          gl_FragColor = sum;
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    const blurScene = new THREE.Scene();
    blurScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMaterial));
    const blurCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const blur = (renderer, amount) => {
      blurMaterial.uniforms.map.value = target.texture;
      blurMaterial.uniforms.step.value.set(amount / resolution, 0);
      renderer.setRenderTarget(spare);
      renderer.render(blurScene, blurCamera);
      blurMaterial.uniforms.map.value = spare.texture;
      blurMaterial.uniforms.step.value.set(0, amount / resolution);
      renderer.setRenderTarget(target);
      renderer.render(blurScene, blurCamera);
    };

    let amount = 1;
    const item = {
      group,
      y,
      floor,
      plane,
      get amount() {
        return group.visible ? amount : 0;
      },
      // How much of the surface shows, from 0 to 1. shots() calls this with its `surface` field.
      show(value) {
        amount = Math.min(Math.max(value, 0), 1);
        group.visible = !timing.cover && amount > 0.001;
        floorMaterial.opacity = amount;
        shadowMaterial.opacity = amount * SURFACE.shadow * shadow;
      },
      // Draws the contact shadow for the current pose. The stage calls it before each frame.
      prepare(renderer) {
        if (!group.visible || !shadow) return;
        const swapped = [];
        scene.traverse((node) => {
          if (!node.isMesh) return;
          if (node.userData.surface || node.userData.mark || inAir(node) || node.material?.blending === THREE.AdditiveBlending) {
            swapped.push([node, node.material, node.visible]);
            node.visible = false;
            return;
          }
          swapped.push([node, node.material, node.visible]);
          // Clear housings and liquid cast a lighter shadow than metal.
          node.material = node.userData.shell || node.userData.liquid ? glass : solid;
        });
        const background = scene.background;
        scene.background = null;
        const clear = renderer.getClearColor(new THREE.Color());
        const clearAlpha = renderer.getClearAlpha();
        renderer.setClearColor(0x000000, 0);
        renderer.setRenderTarget(target);
        renderer.clear();
        renderer.render(scene, eye);
        for (const [node, material, visible] of swapped) {
          node.material = material;
          node.visible = visible;
        }
        scene.background = background;
        blur(renderer, SURFACE.blur);
        blur(renderer, SURFACE.blur * 0.4);
        renderer.setRenderTarget(null);
        renderer.setClearColor(clear, clearAlpha);
      },
    };
    item.show(1);
    surfaces.push(item);
    return item;
  }

  // Runs the work the surfaces need before a frame is drawn.
  function beforeRender(renderer) {
    castAll();
    for (const item of surfaces) item.prepare(renderer);
  }

  // How far apart two parts are now, in units: the smallest distance between their surfaces. Each part is
  // an object or a list of objects. For claims about parts that meet, such as a pawl resting on a tooth.
  const measure = createMeasure(THREE);
  const gap = (a, b) => measure.gap(a, b).distance;

  const kit = {
    THREE, scene, camera, lights, materials, shell, orbit, shots, path, beat, mark, word,
    springGeometry, turnedGeometry, rodGeometry, blockGeometry, plateGeometry, spiral, strap, flowMarks, liquidLevel, liquidColumn, throughLiquid, figure, print, picture, drawn,
    screen: screenOn, screens, shows, claimShows, windows: { look: screenLook, register },
    surface, surfaces, beforeRender, reflect, view, gap, close, focus, film, prints, pictures, beam, inAir, sun: sunny.sun, poseSun: sunny.pose,
    lerp, smooth, easeInOut, timing,
  };
  // The style's own builders, made once from the kit: scene.js finds them in kit.style. See builders() above.
  kit.style = look.builders ? look.builders(kit) : {};
  SCALES.set(kit, (scale) => {
    metres = typeof scale === "number" && Number.isFinite(scale) && scale > 0 ? scale : null;
  });
  return kit;
}

// Tells a kit the scale its scene gave, for the look's metre().
const SCALES = new WeakMap();

// Draws the world into the page and measures it for the scene checks.
// root: the element of the page that holds the picture.
export function createDisplay({ kit, world, timing, frame, root }) {
  const { width: WIDTH, height: HEIGHT } = frame.FRAME;
  const canvas = root.querySelector("canvas");
  SCALES.get(kit)(world.scale);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  // A film says itself how large it draws: its many passes smooth the edges a larger picture would.
  renderer.setPixelRatio(kit.film ? kit.film.scale : 2);
  renderer.setSize(WIDTH, HEIGHT, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const probe = createProbe({ THREE, kit, world, timing, frame });
  // Screens: their windows in the page, unseen, and their textures, painted before each frame.
  const screens = createScreenDisplay({ THREE, screens: kit.screens, camera: kit.camera, frame, renderer });
  for (const record of kit.screens) record.legible = (t) => screens.legibility(record, t);

  const film = kit.film ? createFilm({ THREE, renderer, kit, film: kit.film, frame, timing, poseWorld: probe.poseWorld }) : null;
  // The time of the pose the world is in: a film draws the moments around it too.
  let now = 0;

  // Pictures on parts, loaded once: the scene checks and the first frame wait for them.
  const loading = loadPictures({ THREE, pictures: kit.pictures, anisotropy: renderer.capabilities.getMaxAnisotropy() });
  let failed = null;
  async function ready() {
    failed ??= await loading;
  }

  // Words printed on parts, painted once, when the page's fonts are ready.
  let painted = false;
  function paint() {
    if (painted) return;
    painted = true;
    paintPrints({ THREE, prints: kit.prints, host: root.querySelector(".overlay") ?? root, timing, anisotropy: renderer.capabilities.getMaxAnisotropy() });
  }

  const pixel = new Uint8Array(4);
  function waitForGpu() {
    const gl = renderer.getContext();
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
  }

  // While the engine checks the page, timing.js says so with checking: true. The engine then steps through the whole
  // video, and what it looks at in the picture, whether it changes and how the text stands out from it, is there in
  // one sharp pass. Frames and videos are drawn with all of the film's passes.
  const quick = timing.checking === true;

  // Draws the pose the world is in now.
  function draw() {
    if (film) film(now, quick ? { passes: 1, sharp: true } : {});
    else {
      kit.beforeRender(renderer);
      kit.reflect(renderer);
      renderer.render(kit.scene, kit.camera);
    }
    waitForGpu();
  }

  // Draws the pose the world is in now as the scene checks look at it: the finished picture, all of it in focus.
  function drawSharp() {
    if (film) film(now, { passes: CHECK_PASSES, sharp: true });
    else {
      kit.beforeRender(renderer);
      kit.reflect(renderer);
      renderer.setRenderTarget(null);
      renderer.render(kit.scene, kit.camera);
    }
  }

  // Gets the first frame ready, so the first one the engine asks for doesn't wait.
  async function warmUp() {
    await ready();
    if (failed.length) throw new Error(failed.join("\n"));
    paint();
    await screens.paint(now);
    kit.beforeRender(renderer);
    if (!film) kit.reflect(renderer);
    await renderer.compileAsync(kit.scene, kit.camera);
    if (film) film(now, { passes: 1, sharp: true });
    else renderer.render(kit.scene, kit.camera);
    waitForGpu();
  }

  return {
    // Poses the 3D world only, without the text layer.
    pose(t) {
      now = t;
      probe.poseWorld(t);
    },
    // Gets what a frame needs before it is drawn: the screens, as they are at time t.
    prepare: (t) => screens.paint(t),
    draw,
    warmUp,
    // Loads what the picture needs before the scene checks look at it: the pictures on parts.
    ready,
    // What the scene checks measure.
    project: probe.project,
    extent: probe.frameExtent,
    // Where one part sits in the frame, and which parts are the main ones.
    partFrame: probe.partFrame,
    mainParts: probe.mainParts,
    openingMoves: probe.openingMoves,
    motionTrack: probe.motionTrack,
    stop: probe.stopInfo,
    cuts: () => kit.view.cuts,
    // The checks only a solid world needs. tools: the stage's pose(), sample(), and at().
    check(errors, warnings, tools) {
      errors.push(...(failed ?? []));
      paint();
      createChecks({ THREE, kit, world, timing, frame, probe, renderer, drawSharp, ...tools })(errors, warnings);
      checkScreens({ screens: kit.screens, legibility: screens.legibility, duration: timing.duration, ...tools })(errors, warnings);
    },
  };
}
