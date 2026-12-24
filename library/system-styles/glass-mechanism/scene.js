// Replace this file for each video. See library/system-styles/glass-mechanism/style.md.
// This starter spins a block on the surface, so a new project renders before the real scene exists.
export function createWorld(kit) {
  const { THREE, scene, materials, shots, beat, timing, blockGeometry, surface } = kit;
  const block = new THREE.Mesh(blockGeometry(3, 3, 3), materials.brass);
  scene.add(block);
  surface({ y: -1.5, radius: 6 });
  const first = beat(timing.scenes[0].id);
  const aim = shots([{ at: 0, azimuth: 0.4, elevation: 0.2, distance: 22 }]);
  return {
    update(t) {
      block.rotation.y = first.progress(t) * Math.PI;
      aim(t);
    },
    anchors: {},
    callouts: [],
    claims: [],
    parts: { block },
  };
}
