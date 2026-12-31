// Builds a video's world from its timing: the kit of the style's world, dressed in the style's look, and what
// scene.js makes with it. pixel is the look's own, for a picture drawn in large pixels: see pixels.js. It runs in
// the page, and outside it when the tools read the scene's sounds, so nothing here uses document or window.
import * as look from "../look/look.js";
import { createWorld } from "../scene.js";
import { createKit } from "../world/world.js";
import { areas } from "./frame.js";
import * as time from "./time.js";

export function build(timing) {
  const kit = createKit({ timing, look, frame: areas(timing), time });
  return { kit, world: createWorld(kit), pixel: look.pixel };
}
