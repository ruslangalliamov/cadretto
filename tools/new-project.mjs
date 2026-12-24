// Creates a project folder for a video in a style, inside a channel folder.
// Usage: node tools/new-project.mjs <project-name> [<style-id>] [--channel <channel>]
//        node tools/new-project.mjs <project-name> <style-id> --restyle
// Without a style, the project takes the style in the channel's channel.json. Without --channel, it goes into the
// only channel there is.
// The project gets its own copy of what the picture is built on: the stage, the style's world, and the style's
// look. composition/built-on.json records their versions.
// A custom style nobody has checked yet, one with no builtFor in its style.json, is checked here first. One that fails
// the check gets no project.
// --restyle gives a project that is already there another style, while its picture isn't built: it takes new copies and
// puts the style into direction.json. Everything else in the project stays. It refuses once scene.js is the video's own.
// With the style the project is already in, it takes only the style's look again, for a style of the user's that is
// still being made along with the video: the video's own scene stays.
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { builtOn, channelDir, copyPicture, fail, fileHash, fitStyle, folderFingerprint, pictureParts, projectDir, readJson, refreshLook, writeJson } from "./lib.mjs";

const restyled = process.argv.includes("--restyle");
const args = process.argv.slice(2).filter((arg) => arg !== "--restyle");
const at = args.indexOf("--channel");
const channelName = at >= 0 ? args[at + 1] : undefined;
if (at >= 0 && !channelName) fail("Name the channel after --channel.");
const [slug, styleArg] = at >= 0 ? args.filter((_, index) => index !== at && index !== at + 1) : args;
if (!slug) fail("Usage: node tools/new-project.mjs <project-name> [<style-id>] [--channel <channel>]");
if (!/^[a-z0-9-]+$/.test(slug)) fail("Use lowercase letters, digits, and hyphens in the project name.");
if (restyled) {
  if (!styleArg) fail("Name the style: node tools/new-project.mjs <project-name> <style-id> --restyle");
  restyle(projectDir(slug), styleArg);
  process.exit(0);
}
const channel = channelDir(channelName);
const styleId = styleArg ?? readJson(join(channel, "channel.json")).style;
if (!styleId) fail(`Name the style: the channel's channel.json has none. Usage: node tools/new-project.mjs ${slug} <style-id>`);
pictureParts(styleId);
const dir = join(channel, "projects", slug);
if (existsSync(dir)) fail(`Project already exists: ${dir}`);
fitStyle(styleId);

mkdirSync(join(dir, "audio"), { recursive: true });
mkdirSync(join(dir, "output"), { recursive: true });
const built = copyPicture(dir, styleId);
console.log(`Created ${dir}`);
tell(built);

function tell({ style, world, stage }) {
  console.log(`Built on style ${style.id} ${style.version}, world ${world.id} ${world.version}, stage ${stage.version}.`);
}

function restyle(project, id) {
  const parts = pictureParts(id);
  const before = builtOn(project);
  if (!before) fail("The project has no record of what its picture is built on, so its style can't be changed.");
  if (before.style.id === parts.style.id) return relook(project, before, parts);
  const scene = join(project, "composition", "assets", "scene.js");
  const starter = pictureParts(before.style.id).style.starter;
  // The starter scene is all a new project has: any other scene is the video's own work and would be lost.
  if (existsSync(scene) && fileHash(scene) !== fileHash(starter)) fail(`The picture of this video is already built: composition/assets/scene.js is its own scene in ${before.style.id}. The style changes only before that.`);
  if (before.changed.length) fail("Files in composition/assets/ were changed by hand. Put them back as they were first.");
  fitStyle(id);
  const direction = join(project, "direction.json");
  // Only the copies go: clips already shot play in any flat style.
  for (const name of ["assets", "index.html", "built-on.json"]) rmSync(join(project, "composition", name), { recursive: true, force: true });
  const now = copyPicture(project, parts.style.id);
  if (existsSync(direction)) writeJson(direction, { ...readJson(direction), style: parts.style.id });
  console.log(`${slug} is in ${parts.style.id} now, instead of ${before.style.id}. ${existsSync(direction) ? "direction.json says so too." : "Write it into direction.json."}`);
  tell(now);
}

function relook(project, before, parts) {
  const { id } = parts.style;
  if (before.style.fingerprint === folderFingerprint(parts.style.folder)) fail(`${slug} is in ${id} already, with its look as it is now. Nothing changed.`);
  if (before.changed.length) fail("Files in composition/assets/ were changed by hand. Put them back as they were first, and change the style in its own folder.");
  // A new look on an older copy of the world may not fit it.
  for (const part of ["stage", "world"]) {
    if (before[part].fingerprint !== folderFingerprint(parts[part].folder)) fail(`${slug} was started on an earlier version of the ${part}, so it keeps the look it was started with.`);
  }
  tell(refreshLook(project, id));
  console.log(`${slug} has the look of ${id} as it is now. The video's scene stays.`);
}
