// What the Library screen shows: every style there is, with what its card says, its sample, and its clip. It reads
// the folders each time it is asked, and never stops the panel over a style that is broken.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT, isCustomStyle, styleFolder, styleIds, styleState } from "../tools/lib.mjs";

// The two files a style keeps for the panel, beside its style.json: a still and the style in motion.
// "What the panel shows of a style" in ARCHITECTURE.md says what each has to be.
const SAMPLE = "sample.jpg";
const CLIP = "clip.mp4";
// What a clip has to be. A clip that isn't still plays, and the style's page says what is off.
// A clip weighs about 3 MB. That is an aim: only one past 4 MB is called heavy.
export const CLIP_RULES = { shape: 9 / 16, width: 720, seconds: [3, 20], megabytes: 4 };

const text = (path) => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return null;
  }
};
const json = (path) => {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch {
    return null;
  }
};
const string = (value) => (typeof value === "string" && value.trim() ? value.trim() : null);

const fileOf = (id, name) => {
  const folder = styleFolder(id);
  return folder && existsSync(join(folder, name)) ? join(folder, name) : null;
};
export const sampleOf = (id) => fileOf(id, SAMPLE);
export const clipOf = (id) => fileOf(id, CLIP);

// What is off in a clip, as [{ rule, is }], by the rule it breaks and what the file has instead. The file is read
// once and again only when it has changed. Without ffprobe on this computer nothing is said. tools/style-clip.mjs,
// which shoots a clip, reads the same rules.
const read = new Map();
export function clipFaults(path) {
  const { size, mtimeMs } = statSync(path);
  const key = `${size} ${mtimeMs}`;
  if (read.get(path)?.key === key) return read.get(path).faults;
  const faults = [];
  const megabytes = size / 1024 / 1024;
  if (megabytes > CLIP_RULES.megabytes) faults.push({ rule: "weight", is: megabytes.toFixed(1) });
  const probe = spawnSync("ffprobe", ["-v", "error", "-show_entries", "stream=codec_type,codec_name,width,height,pix_fmt:format=duration", "-of", "json", path], { encoding: "utf8" });
  if (!probe.error) {
    let found = null;
    try {
      found = JSON.parse(probe.stdout);
    } catch {
      // What ffprobe can't read, a browser can't play.
    }
    const picture = found?.streams?.find((stream) => stream.codec_type === "video");
    if (probe.status !== 0 || !picture) faults.push({ rule: "unreadable" });
    else {
      const { width, height, codec_name: codec, pix_fmt: pixels } = picture;
      const seconds = Number(found.format?.duration);
      if (Math.abs(width / height - CLIP_RULES.shape) > 0.005 || width < CLIP_RULES.width) faults.push({ rule: "shape", is: `${width} × ${height}` });
      if (codec !== "h264" || pixels !== "yuv420p") faults.push({ rule: "codec", is: `${codec}, ${pixels}` });
      if (found.streams.some((stream) => stream.codec_type === "audio")) faults.push({ rule: "sound" });
      if (!(seconds >= CLIP_RULES.seconds[0] && seconds <= CLIP_RULES.seconds[1])) faults.push({ rule: "length", is: Number.isFinite(seconds) ? seconds.toFixed(1) : "?" });
    }
  }
  read.set(path, { key, faults });
  return faults;
}

// A row of the table at the top of a style's card, style.md: Mood, Shows well, Shows badly.
function row(card, name) {
  const found = card?.match(new RegExp(`^\\|\\s*${name}\\s*\\|\\s*(.+?)\\s*\\|\\s*$`, "m"))?.[1];
  return found ? found.replace(/[`*]/g, "") : null;
}

// Whether an update left a custom style behind. A system style comes with the system it works on. A style whose
// world the system doesn't have can't be asked.
function behind(id, style) {
  if (!isCustomStyle(id) || !/^[\w-]+$/.test(String(style.world ?? "")) || !existsSync(join(ROOT, "worlds", style.world, "world.json"))) return false;
  try {
    return styleState(id).behind.length > 0;
  } catch {
    return false;
  }
}

export function styles() {
  return styleIds().flatMap((id) => {
    const folder = styleFolder(id);
    const style = folder ? json(join(folder, "style.json")) : null;
    if (!style || typeof style !== "object") return [];
    const card = text(join(folder, "style.md"));
    const clip = clipOf(id);
    return [
      {
        id,
        name: string(style.name) ?? id,
        feel: string(style.feel),
        world: string(style.world),
        custom: isCustomStyle(id),
        draft: style.status === "draft",
        behind: behind(id, style),
        sample: Boolean(sampleOf(id)),
        clip: Boolean(clip),
        clipFaults: clip ? clipFaults(clip) : [],
        mood: row(card, "Mood"),
        well: row(card, "Shows well"),
        badly: row(card, "Shows badly"),
      },
    ];
  });
}
