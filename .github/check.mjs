// Checks the system's own files: that every script parses, every JSON file reads, every link between the documents
// leads to a file, no folder holds the same file twice, and no key is about to be published.
// Usage: node .github/check.mjs
// GitHub runs it on every push: see workflows/check.yml. It needs only Node.js and Git, changes nothing, and spends
// nothing. Your channels and custom styles are not looked at. It exits with 1 when anything is wrong.
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { availableParallelism } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const YOURS = ["channels/", "library/custom-styles/"];
const files = execFileSync("git", ["ls-files", "-z", "--cached", "--others", "--exclude-standard"], { cwd: ROOT, encoding: "utf8" })
  .split("\0")
  .filter((file) => file && existsSync(join(ROOT, file)) && !YOURS.some((folder) => file.startsWith(folder)));
const read = (file) => readFileSync(join(ROOT, file), "utf8");
const ending = (...ends) => files.filter((file) => ends.some((end) => file.endsWith(end)));

const problems = [];
const report = [];
const check = (what, count, found) => {
  report.push(`${found.length ? "FAIL" : "ok  "}  ${what}: ${count}`);
  problems.push(...found);
};

// Scripts: Node.js reads each one without running it.
const scripts = ending(".mjs", ".js");
const broken = [];
const queue = [...scripts];
const parse = promisify(execFile);
await Promise.all(Array.from({ length: availableParallelism() }, async () => {
  for (let file = queue.shift(); file; file = queue.shift()) {
    try {
      await parse(process.execPath, ["--check", join(ROOT, file)]);
    } catch (error) {
      const reason = String(error.stderr).match(/^\w*Error: .*$/m)?.[0] ?? "it doesn't parse";
      const line = String(error.stderr).match(/:(\d+)\n/)?.[1];
      broken.push(`${file}${line ? `:${line}` : ""}  ${reason}`);
    }
  }
}));
check("Scripts parse", scripts.length, broken.sort());

// JSON files.
const data = ending(".json");
check("JSON files read", data.length, data.flatMap((file) => {
  try {
    JSON.parse(read(file));
    return [];
  } catch (error) {
    return [`${file}  ${error.message}`];
  }
}));

// Links between the documents. Examples in code, and links to the web and to a place on the same page, are left out.
const documents = ending(".md");
let links = 0;
const dead = documents.flatMap((file) => {
  const text = read(file).replace(/^```[\s\S]*?^```/gm, "").replace(/`[^`\n]*`/g, "");
  return [...text.matchAll(/\]\(([^)\s]+)\)/g)].flatMap(([, link]) => {
    if (/^([a-z]+:|#)/i.test(link)) return [];
    links += 1;
    return existsSync(join(ROOT, dirname(file), decodeURIComponent(link.split("#")[0]))) ? [] : [`${file}  links to ${link}, and there is no such file`];
  });
});
check("Links between documents lead to a file", links, dead);

// The same file twice in one folder. A style keeps its own copy of a font, so the same file in two folders is fine.
const seen = new Map();
const twice = [];
for (const file of files) {
  const content = readFileSync(join(ROOT, file));
  if (!content.length) continue;
  const id = `${dirname(file)} ${createHash("sha256").update(content).digest("hex")}`;
  if (seen.has(id)) twice.push(`${file}  is the same file as ${seen.get(id)}`);
  else seen.set(id, file);
}
check("No file twice in one folder", files.length, twice);

// Keys: neither a .env file nor an ElevenLabs key in the text of another.
const secret = /\bsk_[0-9a-f]{40,}\b/;
const texts = ending(".md", ".mjs", ".js", ".json", ".css", ".html", ".yml", ".example", ".txt");
check("No keys in the files", texts.length, [
  ...files.filter((file) => /(^|\/)\.env($|\.(?!example$))/.test(file)).map((file) => `${file}  holds keys and must not be in the repository`),
  ...texts.filter((file) => secret.test(read(file))).map((file) => `${file}  has what looks like an ElevenLabs key`),
]);

console.log(report.join("\n"));
if (problems.length) console.log(`\n${problems.join("\n")}`);
process.exitCode = problems.length ? 1 : 0;
