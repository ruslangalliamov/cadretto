// Figures: a person and a robot that stand, walk, turn, sit, kneel, lie, reach, and hold. They are simple toys with no
// face of their own: what one does and feels is told by its pose and its place, and by the faces a style gives a
// person, if it gives any. One skeleton carries both, so every pose fits both.
// The world gives the skeleton, the shapes, and the poses. The style dresses them: dress() in look.js may return
//   figure: {
//     head, limb,          proportions, as shares of the height: the head's, and an arm's half thickness
//     round,               how round a robot's blocks are
//     person: { skin, top, legs, shoes, hair },    materials; skin, top, and hair may be lists to choose from
//     robot: { body, joint, screen, light },       materials; body may be a list to choose from
//     parts: { head, faces, neck, trunk, hips, upperArm, forearm, hand, thigh, shin, shoe },    a person's shapes, see below
//     robotParts: { head, neck, trunk, hips, upperArm, forearm, hand, thigh, shin, shoe },    a robot's shapes, see below
//     legs, arms,          with parts: the legs' share of the body under the head, and the arms'
//     wear                 with parts: a list of what a person can wear, for a scene to choose from by its number
//   }
// Whatever it leaves out is drawn in steel, cloth, and the accent, which every style of this world has.

// Parts. A style can give a person shapes of its own in place of the world's: sculpted ones, with folds, a face's
// planes, hair, a hat. The skeleton and the poses stay the world's, so every pose fits. A part is a function that gets
// the measures of the figure and returns its shape, or a list of them, each a geometry or { geometry, material, as }:
//   material   "skin", "top", "legs", "shoes", or "hair", this figure's own, or any material of the style. The skin for
//              the head, the neck, and the hands, the top for the trunk and the arms, the legs and the shoes for theirs
//   as         a name: shapes of one figure with the same name read as one thing, such as the two halves of a sleeve
//   position   where the shape stands in its joint, [x, y, z], the joint itself by default
// A shape stands in its joint's own space: the trunk and the hips at the hips' middle, the neck at the neck, the head
// in the middle of the head, an arm or a leg at its upper joint and down -y to the next one, a hand at the wrist, a
// shoe at the ankle; +z is forward, and the left side is +x. A part that is left out, or returns nothing for this
// figure, is drawn in the world's own shape; an empty list draws nothing there. The measures, in units:
//   height, head, chest        the whole; the head's height; from the hips to the neck's root
//   halfChest, shoulder        half the body's width; where the left shoulder stands in the trunk, [x, y, 0]
//   arm, fore, hand            an arm's two halves, and half the thickness of a hand
//   hip, thigh, shin, foot     half the distance between the hips' joints, a leg's two halves, the ankle's height
//   limb                       half the thickness of an arm
//   side                       1 for the left, -1 for the right, of an arm or a leg
//   cut, wear                  the scene's choice of hair, and of what it wears: an item of the style's own list
// Figures of one size and one choice share their shapes.
// Faces. The faces part returns the faces a person can show, by name: { calm: shapes, shock: shapes }, each shapes as
// a part's, in the head's space. They go on the head, the style's or the world's, and a person shows one at a time:
// the first, until the scene calls face(name). One face goes and the next is there in the same frame, as a comic or a
// clay film swaps them: shapes of two faces don't blend into one another. What a person rests on is the same whatever
// face it shows, so a new face never moves it. A scene can give a figure faces of its own: figure({ faces }), a
// function as the part is; they take the place of the style's. A robot has none.
// Robots. robotParts gives a robot shapes of its own in the same way: each part a function of the robot's measures,
// as a person's is, on the same joints. The skeleton, the poses, walk, reach, hold, and its light stay the world's.
// A part's material may be "body", "joint", "screen", or "light", this robot's own: shapes in "light" are its light,
// lit and put out by light(on). A part a style leaves out is the world's own: a style may give a body and a head
// only. The world's robot carries its parts so: trunk, the body and the block under it; hips, nothing; neck; head,
// the head with its screen, its bar, and its lamp; upperArm and forearm, a ball of a joint over each half of the arm;
// hand, thigh, shin, shoe. A head of the style's own brings its own screen and lamp; one with no "light" in it has
// none to light.
// A hand stands from the wrist down -y to the tips of its fingers. Its palm faces across its thinner way: forward
// (+z) when it is thinner front to back, or in, toward the body, when it is thinner side to side. hold() turns the
// palm to what it holds and curls what hangs below the knuckles toward it, as far as the shape lets it: a thick
// mitten curls less than a thin hand with fingers.

// What the style may ask for, and the world's own choice. A head past these no longer balances on the body, a thinner
// limb fades on a phone, and a sharper block catches no light on its edges.
const HEAD = { least: 0.16, usual: 0.27, most: 0.36 };
const LIMB = { least: 0.032, usual: 0.047, most: 0.062 };
// A style's own parts can stand in a person's own proportions: a smaller head, longer legs.
const OWN_HEAD = { least: 0.12, usual: 0.14, most: 0.36 };
const LEGS = { least: 0.42, usual: 0.47, most: 0.58 };
const ARMS = { least: 0.4, usual: 0.48, most: 0.5 };
const ROUND = { least: 0.25, usual: 1, most: 1 };
const within = ({ least, usual, most }, value) => Math.min(most, Math.max(least, value ?? usual));

const RAD = Math.PI / 180;

// A pose is angles in degrees. A field a pose leaves out is 0.
//   lean              the whole body forward from the hips
//   bend, turn, tilt  the chest: forward, toward its left, toward its left shoulder
//   head              [nod, turn, tilt]: down, toward its left, toward its left shoulder
//   leftArm, rightArm [swing, out, twist, elbow]: forward, away from the body, the forearm across it, bent
//   leftLeg, rightLeg [swing, out, knee]
//   heel              0 keeps the soles flat, 1 lets a foot tip with its shin
//   ankle             [left, right]: each foot bent down at its ankle, from where heel leaves it
//   pelvis            the hips tipped up on their left side; the chest keeps upright over them, and the leg under the
//                     lower hip bends, so the weight stands on the other
//   body              [forward, side]: the whole figure turned forward, to lie face down at 90, and toward its left
//                     side, to lie on it at 90; -90 forward lies on its back. It turns about the point under its feet
//   slope             [ahead, left]: how steeply its own floor rises ahead of it and to its left. The body keeps
//                     upright and the soles lie on the slope
// Whatever the pose, the figure rests on its own floor by what of it is lowest: its soles, a knee, its back, its
// face, a hand. So a pose between two never sinks into the floor, and a scene never turns the figure to lay it down.
// No pose is a feeling by its name: a feeling is what the body does and where it stands.
export const POSES = {
  stand: { leftArm: [4, 9, 0, 14], rightArm: [4, 9, 0, 14], leftLeg: [0, 3, 0], rightLeg: [0, 3, 0] },
  sit: { bend: 4, leftArm: [6, 10, 14, 72], rightArm: [6, 10, 14, 72], leftLeg: [88, 5, 88], rightLeg: [88, 5, 88] },
  // At a table, a keyboard, a bench.
  work: { bend: 12, head: [20, 0, 0], leftArm: [38, 8, 14, 62], rightArm: [38, 8, 14, 62], leftLeg: [0, 3, 0], rightLeg: [0, 3, 0] },
  // Both hands in front, around what is carried.
  hold: { bend: -4, leftArm: [42, 4, 12, 52], rightArm: [42, 4, 12, 52], leftLeg: [0, 4, 0], rightLeg: [0, 4, 0] },
  point: { turn: 8, head: [-2, 8, 0], leftArm: [2, 9, 0, 14], rightArm: [86, 8, 0, 4], leftLeg: [0, 4, 0], rightLeg: [4, 3, 4] },
  wave: { tilt: 4, head: [-4, 0, 6], leftArm: [4, 9, 0, 14], rightArm: [0, 142, 0, 34], leftLeg: [0, 4, 0], rightLeg: [0, 4, 0] },
  // A hand at the chin, the other arm across the body.
  think: { bend: 3, head: [12, -8, -6], leftArm: [26, 6, 62, 84], rightArm: [58, 4, 26, 124], leftLeg: [0, 4, 0], rightLeg: [4, 5, 6] },
  cheer: { bend: -8, head: [-16, 0, 0], leftArm: [0, 150, 0, 14], rightArm: [0, 150, 0, 14], leftLeg: [0, 8, 0], rightLeg: [0, 8, 0] },
  // Let down, tired, switched off.
  slump: { bend: 22, head: [26, 0, 0], leftArm: [26, 2, 0, 6], rightArm: [26, 2, 0, 6], leftLeg: [10, 2, 20], rightLeg: [10, 2, 20] },
  // Taken aback: the weight on the back foot, the hands up.
  startle: { lean: -8, bend: -8, head: [-8, 0, 0], leftArm: [48, 34, 0, 96], rightArm: [48, 34, 0, 96], leftLeg: [10, 6, 4], rightLeg: [-26, 6, 6] },
  push: { lean: 24, bend: 4, head: [-18, 0, 0], leftArm: [98, 6, 0, 18], rightArm: [98, 6, 0, 18], leftLeg: [50, 3, 34], rightLeg: [2, 3, 6], heel: 0.3 },
  crouch: { bend: 18, head: [10, 0, 0], leftArm: [46, 8, 12, 40], rightArm: [46, 8, 12, 40], leftLeg: [96, 10, 122], rightLeg: [96, 10, 122], heel: 0.15 },
  // Down on the right knee, the left foot ahead. mirrored("kneel") kneels on the left.
  kneel: { bend: 6, head: [6, 0, 0], leftArm: [30, 10, 10, 54], rightArm: [10, 10, 0, 24], leftLeg: [84, 6, 86], rightLeg: [-4, 4, 94], heel: 1, ankle: [0, 90] },
  // Lying on its back, face down, and on its left side. mirrored("lieSide") lies on its right.
  lie: { body: [-90, 0], head: [-4, 0, 0], leftArm: [2, 12, 0, 12], rightArm: [2, 12, 0, 12], leftLeg: [0, 4, 6], rightLeg: [0, 4, 6], heel: 1 },
  lieFront: { body: [90, 0], head: [-16, 70, 0], leftArm: [4, 14, -10, 10], rightArm: [4, 14, -10, 10], leftLeg: [0, 4, 2], rightLeg: [0, 4, 2], heel: 1, ankle: [70, 70] },
  lieSide: { body: [0, 90], bend: 10, head: [10, 0, 24], leftArm: [62, 4, 0, 70], rightArm: [34, 10, 0, 40], leftLeg: [36, 0, 52], rightLeg: [26, 0, 40], heel: 1, ankle: [24, 24] },
};

const FIELDS = { lean: 0, bend: 0, turn: 0, tilt: 0, heel: 0, head: [0, 0, 0], leftArm: [0, 0, 0, 0], rightArm: [0, 0, 0, 0], leftLeg: [0, 0, 0], rightLeg: [0, 0, 0], ankle: [0, 0], pelvis: 0, body: [0, 0], slope: [0, 0] };
// A pose by its name, or one of the scene's own: fields over a named pose, { from: "stand", head: [10, 30, 0] }.
function poseOf(value) {
  if (typeof value === "string") {
    if (!POSES[value]) throw new Error(`There is no pose "${value}". The poses are ${Object.keys(POSES).join(", ")}.`);
    return { ...FIELDS, ...POSES[value] };
  }
  const { from = "stand", ...own } = value ?? {};
  for (const key of Object.keys(own)) if (!(key in FIELDS)) throw new Error(`A pose has no "${key}". It has ${Object.keys(FIELDS).join(", ")}.`);
  return { ...poseOf(from), ...own };
}
const mix = (a, b, k) => (Array.isArray(a) ? a.map((value, i) => value + ((b[i] ?? 0) - value) * k) : a + (b - a) * k);
const blend = (a, b, k) => Object.fromEntries(Object.keys(FIELDS).map((key) => [key, mix(a[key], b[key], k)]));
const mirror = (pose) => ({
  ...pose, turn: -pose.turn, tilt: -pose.tilt, head: [pose.head[0], -pose.head[1], -pose.head[2]],
  leftArm: pose.rightArm, rightArm: pose.leftArm, leftLeg: pose.rightLeg, rightLeg: pose.leftLeg,
  ankle: [pose.ankle[1], pose.ankle[0]], pelvis: -pose.pelvis, body: [pose.body[0], -pose.body[1]], slope: [pose.slope[0], -pose.slope[1]],
});
// What the new fields of a pose ask for, when they ask for anything: the old poses take the old ways.
const turned = (pose) => Boolean(pose.body[0] || pose.body[1]);
const bentAnkle = (pose) => Boolean(pose.ankle[0] || pose.ankle[1]);
const sloped = (pose) => Boolean(pose.slope[0] || pose.slope[1]);

// How long a step is, as a share of the leg, and how high a foot is lifted in it.
const STEP = 0.74;
const LIFT = 0.17;
// A step aside: how far the body goes in two of them, as a share of the leg; and how far it turns in two steps on the
// spot, in degrees.
const ASIDE = 0.4;
const TURN_STEP = 45;
// The ways a shape's lowest point is looked for in, whatever it is turned to: its farthest points along each.
const WAYS = Array.from({ length: 128 }, (_, i) => {
  const y = 1 - (2 * i + 1) / 128;
  const r = Math.sqrt(1 - y * y);
  return [r * Math.cos(i * 2.399963), y, r * Math.sin(i * 2.399963)];
});

// materials, shapes: the style's materials and the world's shapes. dressing: the style's figure, if it has one.
// named: one of the style's materials by its name, for a scene that names what a figure wears.
export function createFigures({ THREE, materials, shapes, dressing = {}, named = (name) => materials[name] }) {
  const { turnedGeometry, blockGeometry, rodGeometry } = shapes;
  const UP = new THREE.Vector3(0, 1, 0);
  const steel = materials.steel;
  const cloth = materials.soft ?? steel;
  const accent = materials.accent ?? steel;
  const person = { skin: steel, top: cloth, legs: cloth, shoes: steel, hair: null, ...dressing.person };
  const robot = { body: steel, joint: cloth, screen: cloth, light: accent, ...dressing.robot };
  const own = dressing.parts ?? null;
  const ownRobot = dressing.robotParts ?? null;
  // A robot keeps a toy's head: its screen must read.
  const headShares = { person: within(own ? OWN_HEAD : HEAD, dressing.head), robot: within(HEAD, own ? dressing.robotHead : dressing.head) };
  const legShare = own ? within(LEGS, dressing.legs) : LEGS.usual;
  const armShare = own ? within(ARMS, dressing.arms) : ARMS.usual;
  const limbShare = within(LIMB, dressing.limb);
  const round = within(ROUND, dressing.round);

  // The style's choice for a place: by its number in the style's list, or a material the scene gives or names.
  const pick = (given, choice) => {
    if (given?.isMaterial) return given;
    if (typeof given === "string") return named(given, "material");
    if (choice?.isMaterial || choice == null) return choice;
    return choice[(((given ?? 0) % choice.length) + choice.length) % choice.length];
  };

  // Figures of one size share their shapes, so a crowd costs little.
  const made = new Map();
  const shape = (key, make) => {
    const name = `${key}`;
    if (!made.has(name)) made.set(name, make());
    return made.get(name);
  };
  // The farthest points of a shape along each of WAYS: whatever way it is turned, its lowest point is among them.
  const hulls = new WeakMap();
  const hullOf = (geometry) => {
    if (hulls.has(geometry)) return hulls.get(geometry);
    const at = geometry.attributes.position;
    const best = WAYS.map(() => [-Infinity, 0]);
    for (let i = 0; i < at.count; i++) {
      const [x, y, z] = [at.getX(i), at.getY(i), at.getZ(i)];
      for (let j = 0; j < WAYS.length; j++) {
        const v = x * WAYS[j][0] + y * WAYS[j][1] + z * WAYS[j][2];
        if (v > best[j][0]) best[j] = [v, i];
      }
    }
    const points = [...new Set(best.map(([, i]) => i))].map((i) => new THREE.Vector3(at.getX(i), at.getY(i), at.getZ(i)));
    hulls.set(geometry, points);
    return points;
  };
  // The box round a thing a figure holds, in the thing's own space, as it is the first time it is held.
  const boxes = new WeakMap();
  const boxOf = (thing) => {
    if (boxes.has(thing)) return boxes.get(thing);
    const box = new THREE.Box3();
    const back = thing.matrixWorld.clone().invert();
    thing.traverse((mesh) => {
      if (!mesh.isMesh) return;
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      box.union(mesh.geometry.boundingBox.clone().applyMatrix4(back.clone().multiply(mesh.matrixWorld)));
    });
    if (box.isEmpty()) box.set(new THREE.Vector3(), new THREE.Vector3());
    boxes.set(thing, box);
    return box;
  };
  // A limb from its joint at 0 down to the next joint at -length, round at both ends.
  const limb = (length, top, bottom) => shape(`limb ${[length, top, bottom]}`, () => {
    const points = [];
    const steps = 8;
    for (let i = 0; i <= steps; i++) {
      const a = -Math.PI / 2 + (i / steps) * (Math.PI / 2);
      points.push([bottom * Math.cos(a), -length + bottom * Math.sin(a)]);
    }
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * (Math.PI / 2);
      points.push([top * Math.cos(a), top * Math.sin(a)]);
    }
    points[0][0] = 0;
    points[points.length - 1][0] = 0;
    return turnedGeometry(points, { segments: 22 });
  });
  // A ball, or a part of one: up to `cut`, the height its flat bottom stands at, from -1 to 1 of its radius.
  const ball = (radius, { tall = 1, cut = -1 } = {}) => shape(`ball ${[radius, tall, cut]}`, () => {
    const points = [];
    const steps = 14;
    const from = Math.asin(cut);
    if (cut > -1) points.push([0, radius * cut * tall]);
    for (let i = 0; i <= steps; i++) {
      const a = from + (i / steps) * (Math.PI / 2 - from);
      points.push([i === steps || (i === 0 && cut <= -1) ? 0 : radius * Math.cos(a), radius * tall * Math.sin(a)]);
    }
    return turnedGeometry(points, { segments: 30 });
  });

  // kind: "person" or "robot". height: how tall it stands, in units; a robot's lamp stands above that.
  // A person: skin, top, legs, shoes, hair: a number of the style's list, a material, or the name of one of the style's
  // materials, such as a cloth; cut: "short", "bun", "long", or "none".
  // wear: a number of the style's list of what a person wears, where a style has one.
  // A robot: body: a number of the style's list, a material, or a material's name.
  // faces: the scene's own faces for a person, a function as the style's faces part is, in place of the style's.
  function figure({ kind = "person", height = 4, skin, top, legs, shoes, hair, cut = "short", wear = 0, body, faces: ownFaces } = {}) {
    if (kind !== "person" && kind !== "robot") throw new Error(`A figure is a "person" or a "robot", not "${kind}".`);
    const isRobot = kind === "robot";
    const H = height;
    const head = headShares[kind] * H;
    const rest = H - head;
    const legLength = (isRobot ? LEGS.usual : legShare) * rest;
    const chest = rest - legLength;
    const r = limbShare * H;
    const foot = 0.14 * legLength;
    const thigh = 0.46 * (legLength - foot);
    const shin = legLength - foot - thigh;
    const arm = isRobot || !own ? 0.25 * rest : (0.25 / 0.48) * armShare * rest;
    const fore = isRobot || !own ? 0.23 * rest : (0.23 / 0.48) * armShare * rest;
    const hand = 1.06 * r;
    const halfHip = (0.094 * H + 0.7 * r) * 0.5;
    const halfChest = 0.094 * H + 0.7 * r;
    const depth = 0.72;

    const root = new THREE.Group();
    // Its own shapes: what it rests on the floor by. Not what a scene gives it to hold.
    const shaped = new Set();
    const add = (geometry, material, parent, position = [0, 0, 0]) => {
      const mesh = new THREE.Mesh(geometry, material);
      shaped.add(mesh);
      mesh.position.set(...position);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const joint = (parent, position) => {
      const group = new THREE.Group();
      group.position.set(...position);
      parent.add(group);
      return group;
    };
    const hips = joint(root, [0, legLength, 0]);
    const spine = joint(hips, [0, 0, 0]);
    const neck = joint(spine, [0, chest * 0.97, 0]);
    const shoulders = {};
    const elbows = {};
    const hands = {};
    const legJoints = {};
    const knees = {};
    const feet = {};
    const SIDES = { left: 1, right: -1 };
    const lights = [];

    // Where the shoulders stand on the spine.
    const high = isRobot ? 0.82 * chest : 0.79 * chest;
    const wide = isRobot ? 1.06 * halfChest + 0.95 * r : halfChest * 0.86 + 0.3 * r;

    const bodyMaterial = pick(body, robot.body);
    const skinMaterial = pick(skin, person.skin);
    const topMaterial = pick(top, person.top);
    const legMaterial = pick(legs, person.legs);
    const shoeMaterial = pick(shoes, person.shoes);
    const hairMaterial = pick(hair, person.hair);

    // The style's own shape of a part, if it has one: true when it is drawn, so the world's own is left out.
    const named = isRobot ? { body: bodyMaterial, joint: robot.joint, screen: robot.screen, light: robot.light } : { skin: skinMaterial, top: topMaterial, legs: legMaterial, shoes: shoeMaterial, hair: hairMaterial };
    const worn = dressing.wear?.length ? dressing.wear[(((wear ?? 0) % dressing.wear.length) + dressing.wear.length) % dressing.wear.length] : null;
    const firsts = new Map();
    const measures = (side) => ({ THREE, height: H, head, chest, halfChest, shoulder: [wide, high, 0], arm, fore, hand, hip: halfHip, thigh, shin, foot, limb: r, side, cut, wear: worn });
    // A part's shapes as a list of { geometry, material, as, position }, or null for none.
    const items = (name, shapes) => {
      if (shapes === undefined || shapes === null) return null;
      return (Array.isArray(shapes) ? shapes : [shapes]).map((one) => {
        const item = one?.isBufferGeometry ? { geometry: one } : one;
        if (!item?.geometry?.isBufferGeometry) throw new Error(`The style's figure gives a ${name} that is not a geometry, or a list of { geometry, material, as, position }.`);
        return item;
      });
    };
    const place = (made, parent, usual) => made.map(({ geometry, material = usual, as, position }) => {
      const mesh = add(geometry, typeof material === "string" ? named[material] : material, parent, position);
      // A robot's own light goes on and off with light(on).
      if (isRobot && material === "light") lights.push(mesh);
      if (as) {
        if (firsts.has(as)) mesh.userData.partOf = firsts.get(as);
        else firsts.set(as, mesh);
      }
      return mesh;
    });
    function ownPart(name, parent, usual, side = 1) {
      const parts = isRobot ? ownRobot : own;
      if (!parts?.[name]) return false;
      const key = isRobot ? `robot ${name} ${[H, side]}` : `own ${name} ${[H, side, cut]} ${JSON.stringify(worn)}`;
      const made = shape(key, () => items(name, parts[name](measures(side))));
      if (!made) return false;
      place(made, parent, usual);
      return true;
    }
    // The faces it can show, by name, each its meshes on the head: the scene's own, or the style's.
    const faces = new Map();
    function putFaces(parent) {
      const make = isRobot ? null : ownFaces ?? own?.faces;
      if (!make) return;
      const given = ownFaces ? make(measures(1)) : shape(`own faces ${[H, cut]} ${JSON.stringify(worn)}`, () => make(measures(1)));
      for (const [name, shapes] of Object.entries(given ?? {})) faces.set(name, place(items(`face "${name}"`, shapes) ?? [], parent, "skin"));
    }

    if (isRobot) {
      const wide = 2.12 * halfChest;
      // The style's own shapes in place of any of these, part by part; whatever it leaves out is the world's.
      if (!ownPart("trunk", spine, "body")) {
        add(blockGeometry(wide, 0.76 * chest, 0.72 * wide, { bevel: 0.2 * wide * round }), bodyMaterial, spine, [0, 0.55 * chest, 0]);
        add(blockGeometry(0.78 * wide, 0.28 * chest, 0.56 * wide, { bevel: 0.09 * wide * round }), robot.joint, spine, [0, 0.05 * chest, 0]);
      }
      ownPart("hips", hips, "joint");
      if (!ownPart("neck", neck, "joint")) add(rodGeometry(0.62 * r, 0.22 * chest), robot.joint, neck, [0, 0, 0]);
      const face = 1.24 * head;
      const tall = 0.92 * head;
      const skull = joint(neck, [0, 0.08 * head + tall / 2, 0]);
      root.head = skull;
      if (!ownPart("head", skull, "body")) {
        add(blockGeometry(face, tall, 0.86 * head, { bevel: 0.26 * head * round }), bodyMaterial, skull);
        // The screen it faces with, and the bar that is lit while it is on. No eyes: it has no face.
        add(blockGeometry(0.8 * face, 0.5 * tall, 0.12 * head, { bevel: 0.055 * head * round }), robot.screen, skull, [0, 0.02 * tall, 0.4 * head]);
        lights.push(add(blockGeometry(0.5 * face, 0.13 * tall, 0.07 * head, { bevel: 0.03 * head * round }), robot.light, skull, [0, 0.02 * tall, 0.448 * head]));
        for (const side of [1, -1]) add(rodGeometry(0.17 * head, 0.14 * head), robot.joint, skull, [side * (face / 2 + 0.04 * head), 0, 0]).rotation.z = Math.PI / 2;
        add(rodGeometry(0.035 * head, 0.3 * head), robot.joint, skull, [0, 0.56 * tall, 0]);
        lights.push(add(ball(0.11 * head), robot.light, skull, [0, 0.56 * tall + 0.2 * head, 0]));
      }
    } else {
      // The hips, and over them a bell of cloth: narrow at the shoulders, a little wider at the hem.
      const trunk = () => shape(`trunk ${[H, head, r]}`, () => {
        const w = halfChest;
        const curve = [[0, 0.02 * chest], [0.94 * w, 0.02 * chest], [1.02 * w, 0.06 * chest], [1.02 * w, 0.12 * chest], [0.98 * w, 0.3 * chest], [0.94 * w, 0.56 * chest], [0.88 * w, 0.72 * chest], [0.76 * w, 0.84 * chest], [0.56 * w, 0.92 * chest], [0.3 * w, 0.965 * chest], [0, 0.98 * chest]];
        const geometry = turnedGeometry(curve, { segments: 40, smoothAngle: 46 });
        geometry.scale(1, 1, depth);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        return geometry;
      });
      if (!ownPart("trunk", spine, "top")) add(trunk(), topMaterial, spine);
      const bowl = () => shape(`hips ${[H, head, r]}`, () => {
        const geometry = turnedGeometry(Array.from({ length: 15 }, (_, i) => {
          const a = -Math.PI / 2 + (i / 14) * Math.PI;
          return [i === 0 || i === 14 ? 0 : 0.95 * halfChest * Math.cos(a), 0.02 * chest + 0.2 * chest * Math.sin(a)];
        }), { segments: 40 });
        geometry.scale(1, 1, depth);
        geometry.computeBoundingBox();
        geometry.computeBoundingSphere();
        return geometry;
      });
      if (!ownPart("hips", hips, "legs")) add(bowl(), legMaterial, hips);
      if (!ownPart("neck", neck, "skin")) add(rodGeometry(0.2 * head, 0.16 * head), skinMaterial, neck, [0, 0.01 * head, 0]);
      const radius = 0.46 * head;
      const tall = head / 2 / radius;
      const skull = joint(neck, [0, 0.03 * head + head / 2, 0]);
      // A head of the style's own brings its own hair.
      const ownHead = ownPart("head", skull, "skin");
      if (!ownHead) add(ball(radius, { tall }), skinMaterial, skull);
      putFaces(skull);
      root.head = skull;
      if (!ownHead && hairMaterial && cut !== "none") {
        // The hair stands a little off the head and leaves the front of it free: that is the way it faces.
        const cap = joint(skull, [0, 0, 0]);
        cap.rotation.x = -30 * RAD;
        add(ball(1.07 * radius, { tall, cut: 0.02 }), hairMaterial, cap, [0, 0.01 * head, -0.01 * head]);
        if (cut === "bun") add(ball(0.5 * radius), hairMaterial, skull, [0, 1.1 * radius, -0.42 * radius]);
        if (cut === "long") add(blockGeometry(1.62 * radius, 1.5 * radius, 0.62 * radius, { bevel: 0.3 * radius }), hairMaterial, skull, [0, -0.42 * radius, -0.62 * radius]);
      }
    }

    for (const [name, side] of Object.entries(SIDES)) {
      const shoulder = joint(spine, [side * wide, high, 0]);
      shoulder.rotation.order = "ZXY";
      if (ownPart("upperArm", shoulder, isRobot ? "body" : "top", side)) {
        // The style's own.
      } else if (isRobot) {
        add(ball(1.16 * r), robot.joint, shoulder);
        add(limb(arm, 0.86 * r, 0.86 * r), bodyMaterial, shoulder);
      } else add(limb(arm, 1.12 * r, 0.98 * r), topMaterial, shoulder);
      const elbow = joint(shoulder, [0, -arm, 0]);
      if (ownPart("forearm", elbow, isRobot ? "body" : "top", side)) {
        // The style's own.
      } else if (isRobot) {
        add(ball(1.02 * r), robot.joint, elbow);
        add(limb(fore * 0.82, 0.9 * r, 0.98 * r), bodyMaterial, elbow);
      } else add(limb(fore * 0.86, 0.97 * r, 0.9 * r), topMaterial, elbow);
      const palm = joint(elbow, [0, -fore, 0]);
      if (!ownPart("hand", palm, isRobot ? "joint" : "skin", side)) add(ball(hand), isRobot ? robot.joint : skinMaterial, palm, [0, -0.1 * hand, 0]);
      shoulders[name] = shoulder;
      elbows[name] = elbow;
      hands[name] = palm;

      const hip = joint(hips, [side * halfHip, 0, 0]);
      hip.rotation.order = "ZXY";
      const thick = isRobot ? 1.0 * r : 1.24 * r;
      if (!ownPart("thigh", hip, isRobot ? "joint" : "legs", side)) add(limb(thigh, thick, 0.96 * thick), isRobot ? robot.joint : legMaterial, hip);
      const knee = joint(hip, [0, -thigh, 0]);
      // The front of the knee: what it kneels on.
      knee.userData.cap = [0, 0, 0.95 * thick];
      // It ends inside the shoe, above its sole.
      if (!ownPart("shin", knee, isRobot ? "body" : "legs", side)) add(limb(shin - 0.6 * thick, isRobot ? 1.06 * thick : 0.95 * thick, 0.9 * thick), isRobot ? bodyMaterial : legMaterial, knee);
      const sole = joint(knee, [0, -shin, 0]);
      const long = isRobot ? 4.4 * r : 3.9 * r;
      // The feet never meet, however thick the limbs.
      const broad = Math.min(isRobot ? 3.2 * r : 2.5 * r, 1.84 * halfHip);
      const shoe = foot + 0.75 * r;
      if (!ownPart("shoe", sole, isRobot ? "joint" : "shoes", side)) add(blockGeometry(broad, shoe, long, { bevel: 0.42 * Math.min(shoe, broad) * round }), isRobot ? robot.joint : shoeMaterial, sole, [0, -foot + shoe / 2, 0.2 * long]);
      sole.userData.ends = [[0, -foot, 0.2 * long + 0.42 * long], [0, -foot, 0.2 * long - 0.42 * long]];
      // A shoe of the style's own stands on its own sole.
      if ((isRobot ? ownRobot : own)?.shoe && sole.children.length) {
        const bounds = new THREE.Box3();
        for (const { geometry, position } of sole.children) {
          if (!geometry.boundingBox) geometry.computeBoundingBox();
          bounds.union(geometry.boundingBox.clone().translate(position));
        }
        sole.userData.ends = [[0, -foot, 0.92 * bounds.max.z], [0, -foot, 0.92 * bounds.min.z]];
      }
      // The shapes of the leg above the shoe. A standing figure rests on its soles, not on them: a long skirt on the
      // shin may brush the floor in a wide step. The check of the surface reads the figure by the same rule.
      for (const mesh of [...hip.children, ...knee.children]) if (shaped.has(mesh)) mesh.userData.leg = true;
      legJoints[name] = hip;
      knees[name] = knee;
      feet[name] = sole;
    }

    // How high a point stands over the figure's own floor, which rises by its slope.
    let rise = [0, 0];
    const over = (point) => (rise[0] || rise[1] ? point.y - point.z * rise[0] - point.x * rise[1] : point.y);
    // The lowest of a shape's points, its matrix being `matrix`.
    const lowestOf = (mesh, matrix) => {
      let least = Infinity;
      for (const point of hullOf(mesh.geometry)) least = Math.min(least, over(tip.copy(point).applyMatrix4(matrix)));
      return least;
    };
    // How low a leg reaches, below the hips' middle, as it is posed now: its sole, or its knee. With all of it, also
    // the shapes of the leg, for a pose that kneels or lies.
    const chain = new THREE.Matrix4();
    const inner = new THREE.Matrix4();
    const tip = new THREE.Vector3();
    function low(name, all = false) {
      chain.copy(hips.matrix);
      let least = Infinity;
      for (const node of [legJoints[name], knees[name], feet[name]]) {
        node.updateMatrix();
        chain.multiply(node.matrix);
        if (node.userData.cap) least = Math.min(least, over(tip.set(...node.userData.cap).applyMatrix4(chain)));
        if (all) for (const mesh of node.children) if (shaped.has(mesh)) {
          mesh.updateMatrix();
          least = Math.min(least, lowestOf(mesh, inner.multiplyMatrices(chain, mesh.matrix)));
        }
      }
      return Math.min(least, ...feet[name].userData.ends.map((end) => over(tip.set(...end).applyMatrix4(chain))));
    }
    function bendLeg(name, pose, more) {
      const [step, aside, kneeBend] = pose[`${name}Leg`];
      const side = SIDES[name];
      const swing = step + more;
      const knee = kneeBend + 2 * more;
      legJoints[name].rotation.set(-swing * RAD, 0, pose.pelvis ? (side * aside - pose.pelvis) * RAD : side * aside * RAD);
      knees[name].rotation.set(knee * RAD, 0, 0);
      if (sloped(pose) || bentAnkle(pose)) {
        // The sole lies on the slope, and then the ankle bends it.
        const ankle = pose.ankle[side > 0 ? 0 : 1];
        feet[name].rotation.set(-(pose.lean - swing + knee + pose.slope[0]) * (1 - pose.heel) * RAD + ankle * RAD, 0, -side * aside * RAD * Math.cos(swing * RAD) + pose.slope[1] * (1 - pose.heel) * RAD);
      } else feet[name].rotation.set(-(pose.lean - swing + knee) * (1 - pose.heel) * RAD, 0, -side * aside * RAD * Math.cos(swing * RAD));
      return low(name, turned(pose) || bentAnkle(pose));
    }
    // Stands the figure on its own floor. Both feet touch it: the leg that reaches lower bends a little more until
    // it reaches as far as the other.
    function ground(pose) {
      rise = sloped(pose) ? [Math.tan(pose.slope[0] * RAD), Math.tan(pose.slope[1] * RAD)] : [0, 0];
      hips.position.set(0, 0, 0);
      hips.updateMatrix();
      const reach = { left: bendLeg("left", pose, 0), right: bendLeg("right", pose, 0) };
      if (Math.abs(reach.left - reach.right) > 1e-4) {
        const lower = reach.left < reach.right ? "left" : "right";
        const target = Math.max(reach.left, reach.right);
        let [least, most] = [0, 60];
        for (let i = 0; i < 22; i++) {
          const middle = (least + most) / 2;
          if (bendLeg(lower, pose, middle) < target) least = middle;
          else most = middle;
        }
        reach[lower] = bendLeg(lower, pose, most);
      }
      hips.position.y = -Math.min(reach.left, reach.right);
    }

    // Turns the whole figure by the pose's body, about the point under its feet, and lays it on its floor by what of
    // it is lowest now.
    const whole = { turn: new THREE.Quaternion(), angles: new THREE.Euler(), matrix: new THREE.Matrix4() };
    function lowest(node, matrix) {
      let least = Infinity;
      for (const child of node.children) {
        child.updateMatrix();
        const next = new THREE.Matrix4().multiplyMatrices(matrix, child.matrix);
        if (child.isMesh) {
          if (shaped.has(child)) least = Math.min(least, lowestOf(child, next));
        } else least = Math.min(least, lowest(child, next));
      }
      return least;
    }
    function lay(pose) {
      if (!turned(pose)) return;
      whole.turn.setFromEuler(whole.angles.set(pose.body[0] * RAD, 0, -pose.body[1] * RAD));
      hips.position.applyQuaternion(whole.turn);
      hips.quaternion.premultiply(whole.turn);
      hips.updateMatrix();
      hips.position.y -= lowest(hips, hips.matrix);
      hips.updateMatrix();
    }

    function take(pose) {
      // A new pose lets go: the hands are straight again and open.
      for (const name of Object.keys(SIDES)) {
        hands[name].quaternion.identity();
        if (curls[name]) curl(name, 0);
      }
      hips.rotation.set(pose.lean * RAD, 0, pose.pelvis ? pose.pelvis * RAD : 0);
      spine.rotation.set(pose.bend * RAD, pose.turn * RAD, pose.pelvis ? -(pose.tilt + pose.pelvis) * RAD : -pose.tilt * RAD);
      neck.rotation.set(pose.head[0] * RAD, pose.head[1] * RAD, -pose.head[2] * RAD);
      for (const [name, side] of Object.entries(SIDES)) {
        const [swing, out, twist, bent] = pose[`${name}Arm`];
        shoulders[name].rotation.set(-swing * RAD, -side * twist * RAD, side * out * RAD);
        elbows[name].rotation.set(-bent * RAD, 0, 0);
      }
      ground(pose);
      lay(pose);
      return root;
    }

    // Its pose: a name of POSES, or { from, ...fields }. With another pose and k, from 0 to 1, what is between them.
    // Its feet stand at the figure's own y=0 in every pose.
    root.pose = (one = "stand", other, k = 1) => take(other === undefined ? poseOf(one) : blend(poseOf(one), poseOf(other), Math.min(Math.max(k, 0), 1)));
    // The same pose with left and right exchanged.
    root.mirrored = (one = "stand") => mirror(poseOf(one));
    // Walking, posed by how far it has come, in units: the foot on the floor stays where it stands while the body
    // moves on over it. So move the figure by the same distance along the way it faces. k: how much of the walk
    // shows, to start and stop it. over: the pose of the rest of the body, such as "hold".
    // way: where it goes, in degrees from the way it faces toward its left. Aside, at 90 or -90, it steps out with
    // the foot on that side and closes the other to it: move it by the distance that way. On a slope that rises ahead,
    // as its pose says, the distance is along the slope.
    root.walk = (distance, { k = 1, over = "stand", way = 0 } = {}) => {
      const share = Math.min(Math.max(k, 0), 1);
      const base = poseOf(over);
      if (way) {
        const cycle = ASIDE * legLength;
        const sign = distance < 0 ? -1 : 1;
        return shuffle(Math.abs(distance) / cycle, [sign * cycle * Math.sin(way * RAD), sign * cycle * Math.cos(way * RAD)], 0, share, base);
      }
      const stride = STEP * legLength * share;
      const cycle = distance / (2 * STEP * legLength) + 0.25;
      const swing = 30 * Math.sin((cycle + 0.25) * 2 * Math.PI);
      const arms = over === "stand" ? { leftArm: [-0.8 * swing, 8, 0, 24], rightArm: [0.8 * swing, 8, 0, 24] } : {};
      const pose = blend(base, { ...base, lean: base.lean + 4, turn: base.turn + 0.2 * swing, ...arms }, share);
      take(pose);
      if (!share) return root;
      // Where each ankle is, ahead of its hip, and how high over the floor; on the floor it goes back evenly.
      const step = (phase) => {
        const p = phase - Math.floor(phase);
        if (p < 0.5) return { ahead: stride * (0.5 - 2 * p), up: 0, tip: 0, air: 0 };
        const air = 2 * p - 1;
        return { ahead: -0.5 * stride * Math.cos(Math.PI * air), up: LIFT * legLength * share * Math.sin(Math.PI * air), tip: 26 * share * Math.sin(Math.PI * air) * (1 - air), air: 1 };
      };
      const now = { left: step(cycle), right: step(cycle + 0.5) };
      const standing = now.left.air ? now.right : now.left;
      const long = thigh + shin;
      // The body rides over the standing leg, which stays a little bent.
      // Up a slope, the foot ahead stands higher, and as far ahead along it. The body rides as high as both legs
      // reach: the lower foot holds it down until it is lifted.
      const [climb, run] = pose.slope[0] ? [Math.sin(pose.slope[0] * RAD), Math.cos(pose.slope[0] * RAD)] : [0, 1];
      const reachOf = ({ ahead, up }) => ahead * climb + up + (1 - 0.012 * share) * Math.sqrt(long * long - (ahead * run) ** 2);
      const high = pose.slope[0] ? Math.min(reachOf(now.left), reachOf(now.right)) : (1 - 0.012 * share) * Math.sqrt(long * long - standing.ahead * standing.ahead);
      // On a slope the ankle stands its height over the sole, which lies along the slope.
      hips.position.set(0, high + (pose.slope[0] ? foot / run : foot), 0);
      const tilt = pose.lean * RAD;
      for (const [name, side] of Object.entries(SIDES)) {
        const { up, tip } = now[name];
        const ahead = pose.slope[0] ? now[name].ahead * run : now[name].ahead;
        // The ankle from the hip, in the space of the leaning hips.
        const y = pose.slope[0] ? -(high - up - now[name].ahead * climb) : -(high - up);
        const down = y * Math.cos(tilt) + ahead * Math.sin(tilt);
        const front = ahead * Math.cos(tilt) - y * Math.sin(tilt);
        const far = Math.min(Math.hypot(down, front), long - 1e-4);
        const bent = Math.PI - Math.acos(Math.min(1, Math.max(-1, (thigh * thigh + shin * shin - far * far) / (2 * thigh * shin))));
        const lead = Math.acos(Math.min(1, Math.max(-1, (thigh * thigh + far * far - shin * shin) / (2 * thigh * far))));
        const forward = Math.atan2(front, -down) + lead;
        legJoints[name].rotation.set(-forward, 0, 0);
        knees[name].rotation.set(bent, 0, 0);
        feet[name].rotation.set(forward - bent - tilt + tip * RAD - (pose.slope[0] ? pose.slope[0] * RAD : 0), 0, 0);
      }
      return root;
    };

    // Turning on the spot, posed by how far it has turned, in degrees toward its left: it steps round with the foot on
    // that side first. Turn the figure by the same angle, and its feet don't slide.
    root.turn = (angle, { k = 1, over = "stand" } = {}) => {
      const sign = angle < 0 ? -1 : 1;
      return shuffle(Math.abs(angle) / TURN_STEP, [0, 0], sign * TURN_STEP, Math.min(Math.max(k, 0), 1), poseOf(over));
    };

    // Steps that go aside or turn, n of two steps so far, each moving the body by `move` in its own space and turning
    // it by `yaw` degrees. One foot steps first, the way it goes, and the other follows it; a foot on the floor stays
    // where it stands while the body goes on over it.
    const placed = { hips: new THREE.Matrix4(), ankle: new THREE.Vector3(), turn: new THREE.Quaternion(), chain: new THREE.Quaternion() };
    function shuffle(n, move, yaw, share, pose) {
      take(pose);
      if (!share) return root;
      const u = n - Math.floor(n);
      const ease = (a) => (1 - Math.cos(Math.PI * a)) / 2;
      const first = (move[0] || yaw) >= 0 ? "left" : "right";
      // How much of the two steps' move each foot is behind the body, and how high it is lifted.
      const share2 = { [first]: u < 0.5 ? [ease(2 * u) - u, Math.sin(2 * Math.PI * u)] : [1 - u, 0], [first === "left" ? "right" : "left"]: u < 0.5 ? [-u, 0] : [ease(2 * u - 1) - u, Math.sin(Math.PI * (2 * u - 1))] };
      const long = thigh + shin;
      const spots = {};
      let far = 0;
      for (const [name, side] of Object.entries(SIDES)) {
        const [f, air] = share2[name];
        const out = side * (halfHip + long * Math.sin(pose[`${name}Leg`][1] * RAD));
        const turn = f * yaw * share * RAD;
        spots[name] = { x: out * Math.cos(turn) + f * move[0] * share, z: -out * Math.sin(turn) + f * move[1] * share, turn, up: 0.6 * LIFT * legLength * share * air };
        far = Math.max(far, Math.hypot(spots[name].x - side * halfHip, spots[name].z) * (1 - air));
      }
      hips.position.set(0, foot + (1 - 0.012 * share) * Math.sqrt(long * long - far * far), 0);
      hips.updateMatrix();
      placed.hips.copy(hips.matrix).invert();
      for (const [name, side] of Object.entries(SIDES)) {
        const { x, z, turn, up } = spots[name];
        // The ankle from the hip, in the hips' own space.
        const v = placed.ankle.set(x, foot + up, z).applyMatrix4(placed.hips).sub(legJoints[name].position);
        const far = Math.min(v.length(), long - 1e-4);
        const bent = Math.PI - Math.acos(Math.min(1, Math.max(-1, (thigh * thigh + shin * shin - far * far) / (2 * thigh * shin))));
        v.multiplyScalar(far / v.length());
        // The leg bent by the knee reaches [0, uy, uz]; turned about x, then out about z, it reaches v.
        const [uy, uz] = [-thigh - shin * Math.cos(bent), -shin * Math.sin(bent)];
        const y1 = -Math.hypot(v.x, v.y);
        let ax = Math.atan2(v.z, y1) - Math.atan2(uz, uy);
        ax = ax - 2 * Math.PI * Math.round(ax / (2 * Math.PI));
        legJoints[name].rotation.set(ax, 0, Math.atan2(-v.x / y1, v.y / y1));
        knees[name].rotation.set(bent, 0, 0);
        // The sole flat on the floor, turned the way the foot stands.
        legJoints[name].updateMatrix();
        placed.chain.copy(hips.quaternion).multiply(legJoints[name].quaternion).multiply(knees[name].quaternion).invert();
        feet[name].quaternion.copy(placed.chain.multiply(placed.turn.setFromAxisAngle(UP, turn)));
      }
      return root;
    }

    // Puts a hand on a point of the world, after the pose: the arm bends to it and the elbow hangs down. Returns how
    // far the hand stays from the point, in units: 0 when the arm is long enough. k: how much of the reach shows.
    const toward = new THREE.Vector3();
    const pole = new THREE.Vector3();
    const basis = { from: new THREE.Matrix4(), to: new THREE.Matrix4(), turn: new THREE.Quaternion() };
    const frameOf = (along, aside, target) => {
      const e1 = along.clone().normalize();
      const e2 = aside.clone().addScaledVector(e1, -aside.dot(e1)).normalize();
      return target.makeBasis(e1, e2, e1.clone().cross(e2));
    };
    root.reach = (side, point, k = 1) => {
      const shoulder = shoulders[side];
      const elbow = elbows[side];
      root.updateWorldMatrix(true, true);
      spine.worldToLocal(toward.set(point.x ?? point[0], point.y ?? point[1], point.z ?? point[2])).sub(shoulder.position);
      const size = toward.length();
      const far = Math.min(size, arm + fore - 1e-3);
      const reached = Math.max(far, Math.abs(arm - fore) + 1e-3);
      const bent = Math.max(0.06, Math.PI - Math.acos(Math.min(1, Math.max(-1, (arm * arm + fore * fore - reached * reached) / (2 * arm * fore)))));
      frameOf(new THREE.Vector3(0, -arm - fore * Math.cos(bent), fore * Math.sin(bent)), new THREE.Vector3(0, -1, 0), basis.from);
      pole.set(SIDES[side] * 0.55, -1, -0.25);
      frameOf(toward, pole, basis.to);
      basis.turn.setFromRotationMatrix(basis.to.multiply(basis.from.transpose()));
      const share = Math.min(Math.max(k, 0), 1);
      shoulder.quaternion.slerp(basis.turn, share);
      elbow.rotation.x = elbow.rotation.x + (-bent - elbow.rotation.x) * share;
      root.updateWorldMatrix(true, true);
      const now = hands[side].getWorldPosition(new THREE.Vector3());
      return Math.hypot(now.x - (point.x ?? point[0]), now.y - (point.y ?? point[1]), now.z - (point.z ?? point[2]));
    };

    // ---- Holding a thing.
    // The hand's own measures, from its shapes, in the space of its joint: its middle, the way its palm faces, half
    // its thickness across the palm, where the fingers bend, and how long they are.
    const handMeasures = {};
    function handOf(name) {
      if (handMeasures[name]) return handMeasures[name];
      const box = new THREE.Box3();
      for (const mesh of hands[name].children) {
        if (!mesh.isMesh) continue;
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
        box.union(mesh.geometry.boundingBox.clone().translate(mesh.position));
      }
      const size = box.getSize(new THREE.Vector3());
      const middle = box.getCenter(new THREE.Vector3());
      const forward = size.z < 0.97 * size.x;
      const palm = forward ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(-SIDES[name], 0, 0);
      const knuckle = box.max.y - 0.57 * size.y;
      const fingers = knuckle - box.min.y;
      const half = (forward ? size.z : size.x) / 2;
      // A finger can't bend round a radius smaller than the hand is thick.
      const most = Math.min(2.2, fingers / (1.5 * half));
      return (handMeasures[name] = { middle, palm, half, knuckle, fingers, most, along: new THREE.Vector3(0, -1, 0) });
    }

    // Fingers curled toward the palm: straight from the knuckles for `start`, then round a circle of `radius` by an
    // angle, in radians, and straight again to the tips; all in the hand's units. A thing's edge is where they start to
    // bend, and half its thickness is about the radius. Taken in small steps: the hand's shapes are shared with other
    // figures, so a curled hand draws copies of them, one for each step it takes, and a hand that keeps its grip, or
    // comes back to it, costs nothing more.
    const CURL = 0.03;
    const curls = {};
    function curl(name, angle, { start = 0, radius } = {}) {
      const hand = handOf(name);
      const unit = hand.fingers / 40;
      const steps = [Math.round(angle / CURL), Math.round(start / unit), Math.round((radius ?? hand.fingers / Math.max(angle, 1e-3)) / unit)];
      const key = steps[0] ? steps.join(" ") : "";
      if (!curls[name]) {
        if (!key) return;
        curls[name] = { key: "", angle: 0, meshes: hands[name].children.filter((mesh) => mesh.isMesh).map((mesh) => ({ mesh, original: mesh.geometry, bent: new Map() })) };
      }
      const state = curls[name];
      if (key === state.key) return;
      state.key = key;
      state.angle = steps[0] * CURL;
      state.start = steps[1] * unit;
      state.radius = Math.max(steps[2], 1) * unit;
      const { middle, palm, knuckle } = hand;
      const [turn, from0, round] = [state.angle, state.start, state.radius];
      const arc = round * turn;
      for (const one of state.meshes) {
        if (!key) {
          one.mesh.geometry = one.original;
          continue;
        }
        if (one.bent.has(key)) {
          one.mesh.geometry = one.bent.get(key);
          continue;
        }
        const bent = one.original.clone();
        // The scene checks know a part's shape by its geometry and its version.
        bent.userData = { ...one.original.userData, version: one.bent.size + 1 };
        one.bent.set(key, bent);
        const from = one.original.attributes.position;
        const to = bent.attributes.position;
        const fromNormal = one.original.attributes.normal;
        const toNormal = bent.attributes.normal;
        const [ox, oy, oz] = [one.mesh.position.x, one.mesh.position.y, one.mesh.position.z];
        for (let i = 0; i < from.count; i++) {
          const x = from.getX(i) + ox;
          const y = from.getY(i) + oy;
          const z = from.getZ(i) + oz;
          // Along the fingers (s, down from where they start to bend) and across toward the palm (n).
          const s = knuckle - from0 - y;
          if (s <= 0) {
            to.setXYZ(i, x - ox, y - oy, z - oz);
            if (fromNormal) toNormal.setXYZ(i, fromNormal.getX(i), fromNormal.getY(i), fromNormal.getZ(i));
            continue;
          }
          const n = (x - middle.x) * palm.x + (z - middle.z) * palm.z;
          const phi = Math.min(s, arc) / round;
          const r = round - n;
          let s2 = r * Math.sin(phi);
          let n2 = round - r * Math.cos(phi);
          if (s > arc) {
            s2 += (s - arc) * Math.cos(phi);
            n2 += (s - arc) * Math.sin(phi);
          }
          to.setXYZ(i, x + (n2 - n) * palm.x - ox, knuckle - from0 - s2 - oy, z + (n2 - n) * palm.z - oz);
          if (fromNormal) {
            const nx = fromNormal.getX(i);
            const ny = fromNormal.getY(i);
            const nz = fromNormal.getZ(i);
            const down = -ny;
            const across = nx * palm.x + nz * palm.z;
            const down2 = down * Math.cos(phi) - across * Math.sin(phi);
            const across2 = down * Math.sin(phi) + across * Math.cos(phi);
            toNormal.setXYZ(i, nx + (across2 - across) * palm.x, -down2, nz + (across2 - across) * palm.z);
          }
        }
        to.needsUpdate = true;
        if (toNormal) toNormal.needsUpdate = true;
        bent.computeBoundingBox();
        bent.computeBoundingSphere();
        one.mesh.geometry = bent;
      }
    }

    // Puts a hand on a thing, after the pose: the hand comes to it, the palm turns to it, and the fingers close on it.
    //   k        how far, from 0 to 1, as for reach(). While it carries, how closed the hand is on the thing
    //   at       the point of the thing the palm lies on, in its own space. The middle of its top by default
    //   palm     the way the palm faces, into the thing, in its own space. Down by default, or toward its middle from at
    //   fingers  the way the fingers point, in its own space. Across the face the palm lies on, by default
    //   close    how far the fingers go round the thing, from 0, along its face, to 1, the default: they lie along the
    //            face to the thing's edge and curl round it, as tight as the thing is thick, as far as the hand lets them
    //   carry    from 0 to 1: the thing leaves where the scene has put it and goes with the hand, which goes back to
    //            where it was before this call: its pose, or where an earlier reach() or hold() put it. At 1 the hand
    //            is there with the thing in it. From 1 back to 0 the hand brings it to where the scene has put it now:
    //            so it is put down. The thing keeps the turn the scene gives it; only its place goes with the hand
    // Set the thing where it lies, and its turn, before the call, in every frame. Returns how far the hand stays from it.
    const grip = {
      along: new THREE.Vector3(), palm: new THREE.Vector3(), across: new THREE.Vector3(), at: new THREE.Vector3(), joint: new THREE.Vector3(),
      basis: new THREE.Matrix4(), own: new THREE.Matrix4(), turn: new THREE.Quaternion(), thing: new THREE.Quaternion(), held: new THREE.Quaternion(),
      elbow: new THREE.Quaternion(), where: new THREE.Vector3(), scale: new THREE.Vector3(), offset: new THREE.Vector3(),
    };
    const vector = (value, out) => (value?.isVector3 ? out.copy(value) : out.set(value[0], value[1], value[2]));
    root.hold = (side, thing, k = 1, { at, palm, fingers, close, carry = 0 } = {}) => {
      if (!hands[side]) throw new Error(`A figure holds with its "left" or "right" hand, not "${side}".`);
      if (!thing?.isObject3D) throw new Error("A figure holds a thing of the scene: a part or a group, not a point. To put a hand on a point, use reach().");
      const c = Math.min(Math.max(carry, 0), 1);
      const share = Math.min(Math.max(k, 0), 1);
      const hand = handOf(side);
      root.updateWorldMatrix(true, true);
      thing.updateWorldMatrix(true, true);
      const box = boxOf(thing);
      const middle = box.getCenter(new THREE.Vector3());
      const halfSize = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
      const reachOf = (way) => Math.abs(way.x) * halfSize.x + Math.abs(way.y) * halfSize.y + Math.abs(way.z) * halfSize.z;
      // The grip in the thing's own space.
      if (palm) vector(palm, grip.palm).normalize();
      else if (at && vector(at, grip.palm).sub(middle).negate().lengthSq() > 1e-10) grip.palm.normalize();
      else grip.palm.set(0, -1, 0);
      if (at) vector(at, grip.at);
      else grip.at.copy(middle).addScaledVector(grip.palm, -reachOf(grip.palm));
      if (fingers) vector(fingers, grip.along);
      else {
        // Across the face: the shorter of its two sides, down if that is up and down.
        const ways = [[halfSize.x, new THREE.Vector3(1, 0, 0)], [halfSize.y, new THREE.Vector3(0, -1, 0)], [halfSize.z, new THREE.Vector3(0, 0, 1)]];
        ways.sort((a, b) => Math.abs(a[1].dot(grip.palm)) - Math.abs(b[1].dot(grip.palm)));
        const [one, other] = ways;
        grip.along.copy((one[0] <= other[0] ? one : other)[1]);
      }
      grip.along.addScaledVector(grip.palm, -grip.along.dot(grip.palm));
      if (grip.along.lengthSq() < 1e-8) grip.along.set(1, 0, 0).addScaledVector(grip.palm, -grip.palm.x);
      grip.along.normalize();
      // The fingers lie along the face to the thing's edge and curl round it, as tight as the thing is thick, as far
      // as the hand's shape lets them. In the world's units.
      thing.getWorldScale(grip.scale);
      const size = (grip.scale.x + grip.scale.y + grip.scale.z) / 3;
      // A hand is thicker than its fingers, so they start to bend a little before the edge.
      const edge = (reachOf(grip.along) - (grip.at.clone().sub(middle).dot(grip.along))) * size - (hand.middle.y - hand.knuckle) - 0.4 * hand.half;
      const start = Math.min(Math.max(edge, 0), hand.fingers);
      const radius = 0.4 * hand.half + reachOf(grip.palm) * size;
      const bend = Math.min(Math.max(close ?? 1, 0), 1) * Math.min((hand.fingers - start) / radius, hand.most);
      const shape = { start, radius };

      // The hand's turn in the world while it holds the thing as it lies: its own along, palm, and across to the
      // thing's, and the thing's turn in the world.
      thing.getWorldQuaternion(grip.thing);
      grip.across.crossVectors(grip.along, grip.palm);
      grip.own.makeBasis(grip.along, grip.palm, grip.across);
      const handAcross = new THREE.Vector3().crossVectors(hand.along, hand.palm);
      grip.basis.makeBasis(hand.along, hand.palm, handAcross).transpose();
      grip.held.setFromRotationMatrix(grip.own.multiply(grip.basis)); // the hand's turn in the thing's space
      grip.turn.copy(grip.thing).multiply(grip.held);
      // Where its joint stands: the palm on the point, the middle of the hand half its thickness off it.
      thing.localToWorld(grip.where.copy(grip.at));
      const palmWay = grip.palm.clone().applyQuaternion(grip.thing);
      grip.joint.copy(grip.where).addScaledVector(palmWay, -hand.half).sub(hand.middle.clone().applyQuaternion(grip.turn));
      // The hand comes to it by k; once it carries, by how little it has carried it.
      const off = root.reach(side, grip.joint, c > 0 ? 1 - c : share);

      // The hand's turn is the grip's, also while it carries: the thing keeps the turn the scene gives it.
      elbows[side].getWorldQuaternion(grip.elbow);
      // From the hand as it is, as reach() goes from the arm as it is: straight and open after the pose, or as an
      // earlier hold() left it, so a hand goes on from one thing to the next.
      const was = curls[side]?.angle ?? 0;
      hands[side].quaternion.slerp(grip.elbow.invert().multiply(grip.turn), share);
      curl(side, was + (bend - was) * share, shape);
      root.updateWorldMatrix(true, true);
      if (c <= 0) return off;

      // The thing goes with the hand: it keeps its turn, and its place follows the hand's joint.
      grip.offset.copy(grip.joint).sub(thing.getWorldPosition(new THREE.Vector3()));
      const joint = hands[side].getWorldPosition(new THREE.Vector3());
      const place = joint.sub(grip.offset);
      // A hand that falls short of the thing draws it to itself as it starts to carry, not in one jump.
      const shoulder = shoulders[side].getWorldPosition(new THREE.Vector3());
      const toward = grip.joint.clone().sub(shoulder);
      const short = toward.length() - (arm + fore - 1e-3);
      if (short > 0) place.addScaledVector(toward.normalize(), short * (1 - c));
      if (thing.parent) {
        thing.parent.updateWorldMatrix(true, false);
        thing.parent.worldToLocal(place);
      }
      thing.position.copy(place);
      thing.updateWorldMatrix(false, true);
      return 0;
    };

    // The points of a figure that a scene needs, in the world: "head", the top of it, for a label; "eyes", the front
    // of the head; "chest"; "leftHand" and "rightHand".
    const SPOTS = {
      head: [neck, [0, 1.06 * head, 0]],
      eyes: [neck, [0, 0.55 * head, 0.5 * head]],
      chest: [spine, [0, 0.6 * chest, depth * halfChest]],
      leftHand: [hands.left, [0, 0, 0]],
      rightHand: [hands.right, [0, 0, 0]],
    };
    root.spot = (name, out = new THREE.Vector3()) => {
      if (!SPOTS[name]) throw new Error(`A figure has no spot "${name}". It has ${Object.keys(SPOTS).join(", ")}.`);
      const [node, at] = SPOTS[name];
      node.updateWorldMatrix(true, false);
      return node.localToWorld(out.set(...at));
    };

    // The face it shows: face(name) shows that one of its faces and hides the others, from this frame on; face() says
    // which it shows. A figure with no faces, such as a robot, shows none, and face(name) changes nothing.
    let shown = null;
    root.faces = [...faces.keys()];
    root.face = (name) => {
      if (name === undefined) return shown;
      if (!faces.size) return root;
      if (!faces.has(name)) throw new Error(`A figure has no face "${name}". It has ${root.faces.join(", ")}.`);
      shown = name;
      for (const [one, meshes] of faces) for (const mesh of meshes) mesh.visible = one === name;
      return root;
    };
    if (faces.size) root.face(root.faces[0]);

    // A robot's light: on or off. A person has none.
    root.light = (on = true) => {
      for (const mesh of lights) mesh.material = on ? robot.light : robot.joint;
      return root;
    };

    // Where a thing it holds hangs: add the thing to a hand. chest takes a thing worn or carried against it, and head
    // one on the head: the joint the head hangs on, in the middle of the head, +z the way it faces.
    root.hands = hands;
    root.chest = spine;
    // How high the top of a seat stands for this figure to sit on it, how far its hands reach from the shoulder, and
    // how thick a hand is, half of it: how far off a surface its middle stops.
    root.seat = foot + shin - (isRobot ? 1.0 : 1.2) * r;
    root.armLength = arm + fore;
    // How far two steps aside take it, and how far two steps on the spot turn it: a move that ends on a whole number
    // of them ends with its feet together.
    root.steps = { aside: ASIDE * legLength, turn: TURN_STEP };
    root.handSize = hand;
    root.height = H;
    root.kind = kind;
    root.userData.figure = kind;
    return root.pose("stand");
  }

  return { figure };
}
