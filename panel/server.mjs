// The panel's server: its page, the list of styles read from the folders at each request, and each style's sample
// and clip. It answers only on this computer, only GET, and writes nothing.
import { createReadStream, readFileSync, readdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ROOT } from "../tools/lib.mjs";
import { clipOf, sampleOf, styles } from "./library.mjs";

const HERE = dirname(fileURLToPath(import.meta.url));
// The page's files, by address. Nothing else of this folder is served.
const PAGE = {
  "/": "page/index.html",
  ...Object.fromEntries(["panel.css", "panel.js", "words.js", "picture.js", "library.js", "favicon.svg"].map((name) => [`/${name}`, `page/${name}`])),
  ...Object.fromEntries(readdirSync(join(HERE, "page", "fonts")).filter((name) => name.endsWith(".woff2")).map((name) => [`/fonts/${name}`, `page/fonts/${name}`])),
};
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".mp4": "video/mp4",
  ".woff2": "font/woff2",
};
// Read again at each request, so a style that was just changed shows as it is now.
const HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
// The page takes nothing from anywhere but this computer. "blob:" is a clip the page has loaded and plays from memory.
const OWN = { "Content-Security-Policy": "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; media-src 'self' blob:" };

export const wordsFile = (language) => join(HERE, "words", `${language}.json`);

function answer(path, language) {
  if (PAGE[path]) return { file: join(HERE, PAGE[path]), own: true };
  // Who answers here: the page asks to see that the panel is still up, and tools/panel.mjs to find a panel that runs.
  if (path === "/api/panel") return { body: JSON.stringify({ panel: "cadretto", root: ROOT, pid: process.pid }), type: TYPES[".json"] };
  if (path === "/api/words") return { body: readFileSync(wordsFile(language), "utf8"), type: TYPES[".json"] };
  if (path === "/api/library") return { body: JSON.stringify({ styles: styles() }), type: TYPES[".json"] };
  const [, kind, id] = path.match(/^\/(sample|clip)\/([\w-]+)$/) ?? [];
  const file = kind === "sample" ? sampleOf(id) : kind === "clip" ? clipOf(id) : null;
  return file ? { file } : null;
}

// Sends a file, or the part of it a browser asks for: a browser plays a video in parts.
function send(request, response, file, more) {
  const { size } = statSync(file);
  const head = { ...HEADERS, ...more, "Content-Type": TYPES[extname(file).toLowerCase()] ?? "application/octet-stream", "Accept-Ranges": "bytes" };
  const asked = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? "");
  if (!asked || (asked[1] === "" && asked[2] === "")) {
    response.writeHead(200, { ...head, "Content-Length": size });
    return createReadStream(file).on("error", () => response.destroy()).pipe(response);
  }
  // "bytes=500-": from there to the end. "bytes=-500": the last 500.
  const start = asked[1] === "" ? Math.max(size - Number(asked[2]), 0) : Number(asked[1]);
  const end = asked[1] === "" || asked[2] === "" ? size - 1 : Math.min(Number(asked[2]), size - 1);
  if (start > end || start >= size) return response.writeHead(416, { ...head, "Content-Range": `bytes */${size}` }).end();
  response.writeHead(206, { ...head, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": end - start + 1 });
  return createReadStream(file, { start, end }).on("error", () => response.destroy()).pipe(response);
}

// With idleMinutes the panel stops by itself that long after the last request. An open page asks every few seconds,
// so the panel stays up while someone has it open.
export function createPanel({ language = "en", idleMinutes = 0 } = {}) {
  let last = Date.now();
  if (idleMinutes > 0) {
    let tick = Date.now();
    setInterval(() => {
      const now = Date.now();
      // The computer slept: an open page gets time to ask again before the panel counts itself forgotten.
      if (now - tick > 120000) last = now;
      tick = now;
      if (now - last > idleMinutes * 60000) process.exit(0);
    }, 30000).unref();
  }
  const server = createServer((request, response) => {
    last = Date.now();
    const plain = (status, message) => response.writeHead(status, { ...HEADERS, "Content-Type": TYPES[".txt"] }).end(message);
    // Only the address this computer opens: a page of some other site can't read the panel through a name of its own.
    const port = server.address()?.port;
    if (![`localhost:${port}`, `127.0.0.1:${port}`].includes(request.headers.host)) return plain(403, "The panel answers only on this computer.");
    if (request.method !== "GET") return plain(405, "The panel only shows.");
    try {
      const found = answer(decodeURIComponent(new URL(request.url, "http://localhost").pathname), language);
      if (!found) return plain(404, "Nothing here.");
      if (found.body !== undefined) return response.writeHead(200, { ...HEADERS, "Content-Type": found.type }).end(found.body);
      return send(request, response, found.file, found.own ? OWN : {});
    } catch (error) {
      return response.headersSent ? response.destroy() : plain(500, String(error?.message ?? error));
    }
  });
  return server;
}
