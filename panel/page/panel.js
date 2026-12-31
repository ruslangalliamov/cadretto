// The panel's page: which screen an address shows. An address is #/<screen>/<the rest>.
import { library } from "/library.js";
import { esc, t } from "/words.js";

const SCREENS = { styles: library };
const view = document.getElementById("view");

async function show() {
  const [name, ...rest] = location.hash.replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
  if (!SCREENS[name]) return location.replace("#/styles");
  try {
    await SCREENS[name](view, rest);
  } catch {
    view.innerHTML = `<p class="failed">${esc(t("failed"))}</p>`;
  }
}

// The panel stops when nobody has looked at it for a while, or with the computer. A page left open then says so, and
// comes back by itself once the panel is started again.
const lost = document.getElementById("lost");
lost.innerHTML = `<strong>${esc(t("lost.title"))}</strong><span>${esc(t("lost.text"))}</span><code>/panel</code>`;
let up = true;
let asking = false;
async function pulse() {
  if (asking) return;
  asking = true;
  let now = false;
  try {
    now = (await fetch("/api/panel", { cache: "no-store" })).ok;
  } catch {
    // No answer: the panel is stopped.
  }
  asking = false;
  if (now === up) return;
  up = now;
  lost.hidden = up;
  if (up) show();
}
// Every ten seconds while the panel is up, every two while it is stopped, so the page is back at once.
let beat = 0;
setInterval(() => (!up || (beat += 1) % 5 === 0) && pulse(), 2000);
document.addEventListener("visibilitychange", () => document.hidden || pulse());
// A clip that doesn't come is the first sign.
document.addEventListener("noclip", pulse);

addEventListener("hashchange", show);
show();
