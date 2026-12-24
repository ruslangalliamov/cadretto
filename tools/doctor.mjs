// Checks that this computer has what the system needs, and says in plain words what is missing and how to fix it.
// Usage: node tools/doctor.mjs
// It installs nothing and changes nothing: it looks, and asks ElevenLabs for the voice list, which is free.
// It exits with 1 when anything is missing, so it can be run after an install or an update.
// It needs only Node.js itself, so it runs before npm install too.
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, envValue } from "./lib.mjs";

const NODE = 22;
const KEY = "ELEVENLABS_API_KEY";
const mac = process.platform === "darwin";

const rows = [];
const ok = (what, detail = "") => rows.push({ ok: true, what, detail });
const missing = (what, detail, fix) => rows.push({ ok: false, what, detail, fix });

// The system itself: its version is the first thing to name when asking for help.
const system = JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8"));
ok("Cadretto", system.version);

// Node.js.
const major = Number(process.versions.node.split(".")[0]);
if (major >= NODE) ok("Node.js", process.versions.node);
else missing("Node.js", `version ${process.versions.node} is too old: the tools need ${NODE} or later`, mac ? "brew upgrade node, or install the LTS version from https://nodejs.org" : "install the LTS version from https://nodejs.org");

// FFmpeg mixes the sound and checks the video. Both programs must be on the path.
for (const program of ["ffmpeg", "ffprobe"]) {
  const result = spawnSync(program, ["-version"], { encoding: "utf8" });
  if (result.error || result.status !== 0) {
    missing(program, "not found on your path", mac ? "brew install ffmpeg" : "install FFmpeg from https://ffmpeg.org/download.html or with your system's package manager, so that ffmpeg and ffprobe run from any folder");
  } else {
    ok(program, (result.stdout.match(/version (\S+)/) ?? [])[1] ?? "");
  }
}

// The packages npm install puts into node_modules: the video engine is the one the tools call.
const wanted = system.dependencies?.hyperframes;
const enginePackage = join(ROOT, "node_modules", "hyperframes", "package.json");
const engine = existsSync(enginePackage) ? JSON.parse(readFileSync(enginePackage, "utf8")) : null;
if (!engine) missing("Packages", "not installed yet", "npm install");
else if (wanted && engine.version !== wanted) missing("Packages", `the video engine is ${engine.version}, this version of the system needs ${wanted}`, "npm install");
else ok("Packages", `video engine ${engine.version}`);

// The engine renders in a Chrome of its own. Its own check looks for one without downloading anything.
if (engine) {
  const bin = typeof engine.bin === "string" ? engine.bin : engine.bin?.hyperframes;
  const result = bin ? spawnSync(process.execPath, [join(ROOT, "node_modules", "hyperframes", bin), "doctor", "--json"], { cwd: ROOT, encoding: "utf8", timeout: 90_000 }) : null;
  let chrome = null;
  try {
    const out = result?.stdout ?? "";
    chrome = JSON.parse(out.slice(out.indexOf("{"))).checks?.find((check) => check.name === "Chrome") ?? null;
  } catch {
    chrome = null;
  }
  // The render takes only the engine's own Chrome, from its cache or named in HYPERFRAMES_BROWSER_PATH, and
  // downloads one in the middle of the first render when there is none. The Chrome you browse with doesn't count.
  const [, source, path] = (chrome?.detail ?? "").match(/^([a-z]+): (.*)$/) ?? [];
  const own = source === "env" || (source === "cache" && !path.includes("/.cache/puppeteer/"));
  if (chrome?.ok && own) ok("Chrome for rendering", path);
  else if (chrome?.ok) missing("Chrome for rendering", `only ${path} was found, and the video engine renders with a Chrome of its own`, "npx hyperframes browser ensure");
  else if (chrome) missing("Chrome for rendering", [chrome.title, chrome.detail].filter(Boolean).join(": ") || "not found", "npx hyperframes browser ensure");
  else missing("Chrome for rendering", "the video engine could not say whether it has one", "npx hyperframes browser ensure");
} else {
  missing("Chrome for rendering", "can be looked for once the packages are installed", "npm install, then npx hyperframes browser ensure");
}

// The key file, and the key in it.
const file = join(ROOT, ".env");
const key = envValue(KEY);
if (existsSync(file)) ok("The .env file");
else if (!key) missing("The .env file", "there is none next to AGENTS.md", "cp .env.example .env, then put your ElevenLabs API key after ELEVENLABS_API_KEY=");
if (!key) {
  if (existsSync(file)) missing("ElevenLabs key", "not set", `open .env and put your ElevenLabs API key after ${KEY}=`);
} else {
  await checkKey(key);
}

async function checkKey(key) {
  let response;
  try {
    const url = new URL("https://api.elevenlabs.io/v2/voices");
    url.searchParams.set("page_size", "1");
    response = await fetch(url, { headers: { "xi-api-key": key }, signal: AbortSignal.timeout(20_000) });
  } catch (error) {
    missing("ElevenLabs key", `could not reach ElevenLabs to check it (${error.cause?.code ?? error.name})`, "check the internet connection, then run this again");
    return;
  }
  const body = await response.text();
  if (response.ok) {
    let count = null;
    try {
      count = JSON.parse(body).total_count ?? null;
    } catch {
      count = null;
    }
    ok("ElevenLabs key", Number.isInteger(count) ? `accepted, the account has ${count} voice${count === 1 ? "" : "s"}` : "accepted");
    if (count === 0) missing("ElevenLabs voices", "the account has none", "add a voice in the account's voice library on elevenlabs.io");
    return;
  }
  if (response.status === 401 && /missing_permissions/.test(body)) {
    missing("ElevenLabs key", "accepted, but it may not read the voices", "make a key with access to voices, text to speech, sound effects, and music, and put it into .env");
  } else if (response.status === 401) {
    missing("ElevenLabs key", "ElevenLabs did not accept it", "copy the whole key of your account from elevenlabs.io into .env, after ELEVENLABS_API_KEY=");
  } else {
    missing("ElevenLabs key", `ElevenLabs answered ${response.status}, so the key could not be checked`, "run this again in a few minutes");
  }
}

console.log("What this computer has for the system. Nothing was installed or changed.\n");
const width = Math.max(...rows.map((row) => row.what.length));
for (const row of rows) {
  console.log(`${row.ok ? "ok     " : "MISSING"}  ${row.what.padEnd(width)}  ${row.detail}`);
  if (!row.ok) console.log(`${" ".repeat(width + 11)}Fix: ${row.fix}`);
}
const gaps = rows.filter((row) => !row.ok).length;
console.log(gaps ? `\n${gaps === 1 ? "One thing is" : `${gaps} things are`} missing. Fix ${gaps === 1 ? "it" : "them"}, then run this again: node tools/doctor.mjs` : "\nEverything is in place.");
process.exitCode = gaps ? 1 : 0;
