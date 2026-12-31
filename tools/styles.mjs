// Shows the styles there are, and checks the custom ones.
// Usage: node tools/styles.mjs                             list every style, and say which custom ones are behind
//        node tools/styles.mjs <style-id>                  one style, and what an update asks it to change
//        node tools/styles.mjs check [<style-id>]          check a custom style, or all of them
//        node tools/styles.mjs check <style-id> --record   and, when it passes, record the versions it works with
// System styles, in library/system-styles, come with the system and change with it. Custom styles, the user's own, are in
// library/custom-styles: an update never touches them, so after one they are checked here.
// The check looks for the files a style needs, for what its world expects of it, and for a font without its license.
// Then it draws the style's starter scene with captions, runs the scene checks on it, and saves a frame to look at: as
// sample.jpg in the style's folder, or, once the style has its clip, in .work/, since the sample is then the clip's first
// frame. It costs nothing and takes under a minute.
// --record writes builtFor into style.json: the versions of the stage and the world the style was last made to work with.
// It exits with 1 when a custom style is behind or fails its check.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative, resolve } from "node:path";
import { CUSTOM_STYLES, ROOT, SYSTEM_STYLES, copyPicture, engineCheck, fail, isCustomStyle, noStyle, pictureParts, readJson, run, snapshot, styleFolder, styleIds, styleState, writeJson } from "./lib.mjs";
import { inspect, needsOf, readLook } from "./style-needs.mjs";

const args = process.argv.slice(2);
const record = args.includes("--record");
const plain = args.filter((arg) => arg !== "--record");
const unknown = plain.find((arg) => arg.startsWith("--"));
if (unknown) fail(`Unknown option ${unknown}.`);

if (plain[0] === "check") {
  const id = plain[1];
  if (id && !styleFolder(id)) fail(noStyle(id));
  if (id && !isCustomStyle(id)) fail(`${id} is a system style: it comes with Cadretto and changes with it. The check is for custom styles.`);
  if (record && !id) fail("Name the style to record: node tools/styles.mjs check <style-id> --record");
  const ids = id ? [id] : styleIds().filter(isCustomStyle);
  if (!ids.length) console.log("There are no custom styles yet: library/custom-styles is empty.");
  let bad = 0;
  for (const style of ids) if (!(await check(style))) bad += 1;
  process.exitCode = bad ? 1 : 0;
} else {
  if (record) fail("--record goes with check: node tools/styles.mjs check <style-id> --record");
  if (plain[0] && !styleFolder(plain[0])) fail(noStyle(plain[0]));
  const ids = plain[0] ? [plain[0]] : styleIds();
  for (const id of ids) show(id);
  process.exitCode = ids.some((id) => styleState(id).behind.length) ? 1 : 0;
}

function show(id) {
  const folder = styleFolder(id);
  const style = readJson(join(folder, "style.json"));
  console.log(`${id}: ${style.name}, in the ${style.world} world. ${isCustomStyle(id) ? "Custom style" : "System style"}${style.status === "draft" ? ", a draft" : ""}.`);
  console.log(`  ${style.feel}`);
  console.log(`  What it shows well and badly: ${relative(ROOT, join(folder, "style.md"))}`);
  if (isCustomStyle(id) && existsSync(join(SYSTEM_STYLES, id, "style.json"))) console.log("  A system style has the same id. Videos take the custom one.");
  sayState(id);
}

function sayState(id) {
  const { recorded, behind } = styleState(id);
  if (!recorded) console.log(`  Its style.json doesn't say which version it was made for. Check it: node tools/styles.mjs check ${id} --record`);
  for (const { part, from, to, changes } of behind) {
    console.log(`  BEHIND: made for ${part} ${from}, and the system has ${to}. To change in the style:`);
    for (const change of changes.length ? changes : ['library/style-changes.json has no line about it: compare the style with "What a world expects from a style" in ARCHITECTURE.md.']) console.log(`    - ${change}`);
  }
}

async function check(id) {
  const folder = join(CUSTOM_STYLES, id);
  const errors = [];
  const notes = [];
  console.log(`${id}`);
  const done = () => {
    for (const note of notes) console.log(`  note   ${note}`);
    for (const error of errors) console.log(`  ERROR  ${error}`);
    const { behind } = styleState(id);
    if (errors.length) {
      sayState(id);
      console.log(`  ${id} has ${errors.length === 1 ? "an error" : `${errors.length} errors`}.${record ? " Nothing was recorded." : ""}`);
      return false;
    }
    if (record) {
      const path = join(folder, "style.json");
      const { stage, world } = pictureParts(id);
      writeJson(path, { ...readJson(path), builtFor: { stage: stage.version, world: world.version } });
      console.log(`  Passed. Recorded as made for ${world.id} world ${world.version}, stage ${stage.version}.`);
      return true;
    }
    sayState(id);
    console.log(behind.length ? "  The checks passed, but the update asks for the changes above. Make them, then run the check with --record." : "  Passed.");
    return !behind.length;
  };

  for (const file of ["style.md", "scene.js", "look/look.js", "look/look.css", "look/fonts/fonts.css", "cover/cover.css"]) if (!existsSync(join(folder, file))) errors.push(`${file} is missing.`);
  const style = readJson(join(folder, "style.json"));
  if (style.id !== id) errors.push(`style.json says the id is "${style.id}", and the folder is ${id}. They must be the same.`);
  for (const field of ["name", "version", "status", "feel", "world"]) if (!style[field]) errors.push(`style.json has no "${field}".`);
  if (style.world && !existsSync(join(ROOT, "worlds", String(style.world), "world.json"))) errors.push(`There is no world "${style.world}" in worlds/.`);
  if (errors.length) return done();

  const text = (file) => readFileSync(join(folder, file), "utf8");
  if (!/--ground\s*:/.test(text("cover/cover.css"))) errors.push("cover/cover.css doesn't name the plain color of the cover's ground in --ground.");
  const fonts = readdirSync(join(folder, "look", "fonts"));
  const css = text("look/fonts/fonts.css");
  if (fonts.some((file) => /\.(woff2?|ttf|otf)$/i.test(file)) && !fonts.some((file) => /licen[cs]e|ofl|\.txt$/i.test(file))) errors.push("look/fonts/ holds a font without its license. Put the license's text beside it.");
  for (const [, file] of css.matchAll(/url\(\s*["']?([^"')]+?)["']?\s*\)/g)) if (!/^(https?:|data:|\/\/)/.test(file) && !existsSync(join(folder, "look", "fonts", file))) errors.push(`look/fonts/fonts.css names ${file}, and there is no such file.`);
  for (const file of ["look/fonts/fonts.css", "look/look.css", "cover/cover.css"]) if (/(url\(\s*["']?|@import\s+["']?)(https?:)?\/\//.test(text(file))) errors.push(`${file} takes a file from the internet. Keep everything a style uses in its folder.`);

  // The style's picture, built as a video's is, with its starter scene and a few words of a voice.
  const work = mkdtempSync(join(tmpdir(), `style-${id}-`));
  try {
    copyPicture(work, id);
    const assets = join(work, "composition", "assets");
    let found;
    try {
      const look = await readLook(assets, style.world);
      found = inspect(needsOf(style.world).needs, look);
    } catch (error) {
      errors.push(`look/look.js doesn't run: ${error.message}`);
      return done();
    }
    // What a style doesn't give, a video in it can't show. That is a style's right, as long as its style.md says so.
    const words = (need) => `${need.what} (${found.lacks[need.id].join(", ")})`;
    const must = { solid: ["dress", "steel", "accent"], flat: ["grid"] }[style.world] ?? [];
    for (const need of found.missing) (must.includes(need.id) || need.id === "captions" ? errors : notes).push(`Not given: ${words(need)}.`);

    const said = "This is how a video in this style looks and reads".split(" ");
    const timing = { duration: 6, scenes: [{ id: "one", start: 0, end: 6 }], words: said.map((word, i) => ({ text: word, start: 0.2 + i * 0.35, end: 0.5 + i * 0.35 })), labels: {}, marks: {}, language: "en" };
    const told = (extra = {}) => writeFileSync(join(assets, "timing.js"), `export const TIMING = ${JSON.stringify({ ...timing, ...extra })};\n`);
    const page = join(work, "composition", "index.html");
    writeFileSync(page, readFileSync(page, "utf8").replace(/data-duration="[\d.]+"/g, `data-duration="${timing.duration.toFixed(3)}"`));
    told();
    const checked = engineCheck(work);
    errors.push(...checked.errors);
    notes.push(...checked.warnings);
    if (checked.ok) {
      told({ sceneChecks: false });
      const [frame] = snapshot(join(work, "composition"), [2.2], join(work, "stills"));
      // A style with a clip keeps the clip's first frame as its sample: the library starts the clip from it.
      const shot = existsSync(join(folder, "clip.mp4"));
      const sample = shot ? join(ROOT, ".work", "style-check", `${id}.jpg`) : join(folder, "sample.jpg");
      if (shot) mkdirSync(join(ROOT, ".work", "style-check"), { recursive: true });
      run("ffmpeg", ["-v", "error", "-y", "-i", resolve(work, "composition", frame), "-vf", "scale=720:-2", "-q:v", "3", "-update", "1", sample]);
      console.log(`  A frame of it: ${relative(ROOT, sample)}`);
      if (!shot) console.log(`  No clip for the library yet. Shoot it: node tools/style-clip.mjs ${id}`);
    }
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
  return done();
}
