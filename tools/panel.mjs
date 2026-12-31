// Opens the panel: a page that shows what the system has. Its first screen is the library: every style, system and
// custom, with its sample, its clip, and what the style shows well and badly.
// The panel only shows. It writes nothing, starts no tool, and answers only on this computer.
// Usage: node tools/panel.mjs [--at <screen>] [--no-open] [--port <number>] [--language <tag>]
//        node tools/panel.mjs --stop [--port <number>]
//        node tools/panel.mjs --serve [--port <number>] [--language <tag>]
// The first form is the one to use. It starts the panel apart from this window, unless it is running already, opens
// it in the browser, prints its address, and returns. The panel stays up while a page of it is open, and stops by
// itself half an hour after the last one is closed. Run again, it opens the same panel.
// --at        the screen to open: styles, or styles/<style-id> for the page of one style
// --no-open   don't open the browser, only print the address
// --stop      stop the panel now
// --serve     run the panel in this window until Ctrl+C and open nothing: for an app that shows the page itself
// --port      the port of the page's address, 4488 by default
// --language  the language of the panel's own words, a file in panel/words/, "en" by default
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { createPanel, wordsFile } from "../panel/server.mjs";
import { ROOT, fail } from "./lib.mjs";

const IDLE_MINUTES = 30;
const USAGE = "Usage: node tools/panel.mjs [--at <screen>] [--no-open] [--port <number>] [--language <tag>]\n       node tools/panel.mjs --stop";
const flags = { at: { type: "string" }, "no-open": { type: "boolean" }, open: { type: "boolean" }, stop: { type: "boolean" }, serve: { type: "boolean" }, idle: { type: "string" }, port: { type: "string" }, language: { type: "string" } };
let values;
try {
  ({ values } = parseArgs({ options: flags }));
} catch (error) {
  fail(`${error.message}\n${USAGE}`);
}
const port = Number(values.port ?? process.env.PORT ?? 4488);
if (!Number.isInteger(port) || port < 1 || port > 65535) fail("--port is a number from 1 to 65535.");
const language = values.language ?? "en";
if (!/^[A-Za-z0-9-]+$/.test(language) || !existsSync(wordsFile(language))) fail(`The panel has no words in "${language}". Its languages are the files in panel/words/.`);
const at = values.at ?? "";
if (at && !/^[\w-]+(\/[\w-]+)*$/.test(at)) fail("--at is a screen of the panel: styles, or styles/<style-id>.");
const address = `http://localhost:${port}`;
const page = at ? `${address}/#/${at}` : address;
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// What answers on the port. A panel says which folder it shows and which process it is.
async function running() {
  try {
    const said = await (await fetch(`http://127.0.0.1:${port}/api/panel`, { signal: AbortSignal.timeout(1500) })).json();
    return said?.panel === "cadretto" ? said : null;
  } catch {
    return null;
  }
}

if (values.serve) {
  const server = createPanel({ language, idleMinutes: Number(values.idle) || 0 });
  server.on("error", (error) => fail(error.code === "EADDRINUSE" ? `Port ${port} is taken. The panel may be open already: ${address}. Or pass another: --port <number>.` : error.message));
  server.listen(port, "127.0.0.1", () => {
    console.log(`The panel is open: ${address}`);
    console.log("It shows the styles as they are in library/ now, and changes nothing. Stop it with Ctrl+C.");
  });
} else if (values.stop) {
  const found = await running();
  if (!found) console.log(`No panel is running on port ${port}.`);
  else {
    try {
      process.kill(found.pid);
    } catch {
      // It stopped on its own between the question and the answer.
    }
    for (let tries = 0; tries < 20 && (await running()); tries += 1) await wait(150);
    console.log((await running()) ? `The panel didn't stop. Its process is ${found.pid}.` : "The panel is stopped.");
  }
} else {
  let found = await running();
  if (found && found.root !== ROOT) fail(`Port ${port} shows the panel of another Cadretto folder: ${found.root}. Stop it there with node tools/panel.mjs --stop, or pass another port here: --port <number>.`);
  const was = Boolean(found);
  if (!found) {
    // Apart from this window: the panel outlives the command that started it, and the chat it was asked for in.
    const own = [fileURLToPath(import.meta.url), "--serve", "--idle", String(IDLE_MINUTES), "--port", String(port), "--language", language];
    spawn(process.execPath, own, { cwd: ROOT, detached: true, stdio: "ignore", windowsHide: true }).unref();
    for (let tries = 0; tries < 40 && !found; tries += 1) {
      await wait(150);
      found = await running();
    }
    if (!found) fail(`The panel didn't start on port ${port}. Another program may hold the port: pass --port <number>. Or run it in this window to see why: node tools/panel.mjs --serve`);
  }
  console.log(`${was ? "The panel is already open" : "The panel is open"}: ${page}`);
  console.log(`It only shows, and changes nothing. It stops by itself ${IDLE_MINUTES} minutes after its last page is closed. Stop it now: node tools/panel.mjs --stop`);
  if (!values["no-open"]) {
    const [command, args] = process.platform === "darwin" ? ["open", [page]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", page]] : ["xdg-open", [page]];
    await new Promise((done) => {
      const opener = spawn(command, args, { stdio: "ignore", detached: true, windowsHide: true });
      opener.on("error", () => done(console.log("Couldn't open the browser. Open the address above yourself.")));
      opener.on("spawn", () => done(opener.unref()));
    });
  }
}
