// The Library screen: a wall of every style, each with its clip playing, and the page of one style, which opens over
// the wall.
import { picture } from "/picture.js";
import { esc, node, t } from "/words.js";

const FINDER = `<i class="finder" aria-hidden="true"><b></b><b></b><b></b><b></b></i>`;
// The filters, in groups: whose a style is, and how it looks. One of a group is picked at a time, and the groups work
// together: "Custom" with "3D" is the user's own 3D styles.
const FILTERS = { whose: ["system", "custom"], look: ["flat", "solid"] };
const fits = (style, { whose, look }) => (!whose || style.custom === (whose === "custom")) && (!look || style.world === look);
const world = (style) => (style.world === "flat" || style.world === "solid" ? t(`styles.${style.world}`) : (style.world ?? ""));
const kind = (style) => [world(style), style.custom && t("styles.custom"), style.draft && t("styles.draft"), !style.clip && t("styles.noClip")].filter(Boolean).join(" · ");
// A cell of a card's table, one thing it says to a line.
const lines = (text) => String(text ?? "").split(/\.\s+(?=[A-Z0-9])/).map((line) => line.replace(/\.$/, "")).filter(Boolean);

let styles = [];
let picked = {};
let opened = null;
let large = null;
let from = null;
// The wall's pictures, and those of them on the screen now.
const shots = new Map();
const near = new Set();
// Someone who asked their computer for less motion gets a still wall, where a clip plays under the pointer.
const calm = matchMedia("(prefers-reduced-motion: reduce)");

const drawer = document.getElementById("drawer");
const shown = () => styles.filter((style) => fits(style, picked));
const address = (id) => `#/styles${id ? `/${encodeURIComponent(id)}` : ""}`;

// ---------- The wall. ----------
// Every clip on the screen plays. One that is scrolled or sifted away stops, and so does the whole wall under the page of
// a style: nobody sees them, and each takes the computer's work.
function stir() {
  if (calm.matches) return;
  for (const [el, shot] of shots) near.has(el) && !opened ? shot.play() : shot.pause();
}
const watch = new IntersectionObserver((entries) => {
  for (const { target, isIntersecting } of entries) isIntersecting ? near.add(target) : near.delete(target);
  stir();
}, { rootMargin: "120px 0px" });

function wall(view) {
  const system = styles.filter((style) => !style.custom).length;
  const custom = styles.length - system;
  document.getElementById("where").textContent = t(custom ? "styles.countCustom" : "styles.count", { system, custom });
  // A group with nothing to tell apart isn't there: without a custom style there is no "System" and "Custom".
  const groups = Object.entries(FILTERS).filter(([group, ids]) => ids.every((id) => styles.some((style) => fits(style, { [group]: id }))));
  const button = (id, group = "") => `<button type="button" data-id="${id}" data-group="${group}">${esc(t(`styles.${id}`))}<small></small></button>`;
  view.innerHTML = `<section class="head"><div><h1>${esc(t("styles.title"))}</h1><p class="lead">${esc(t("styles.lead"))}</p></div>
    <div class="filters">${button("all")}${groups.map(([group, ids]) => `<span class="group">${ids.map((id) => button(id, group)).join("")}</span>`).join("")}</div></section>
    <ul class="wall"></ul>`;
  const grid = view.querySelector(".wall");
  for (const style of styles) {
    const item = node(`<li data-id="${esc(style.id)}"><a class="tile" href="${esc(address(style.id))}"><span class="shot">${FINDER}</span><span class="name">${esc(style.name)}</span><span class="kind">${esc(kind(style))}</span></a></li>`);
    const tile = item.firstElementChild;
    const shot = picture(style);
    tile.querySelector(".shot").prepend(shot.el);
    for (const [on, off] of [["pointerenter", "pointerleave"], ["focus", "blur"]]) {
      tile.addEventListener(on, () => calm.matches && shot.play());
      tile.addEventListener(off, () => calm.matches && shot.rest());
    }
    grid.append(item);
    shots.set(shot.el, shot);
    watch.observe(shot.el);
  }
  const filters = view.querySelector(".filters");
  // The number on a filter is how many styles it leaves beside what is picked in the other group.
  function sift() {
    for (const one of filters.querySelectorAll("button")) {
      const { id, group } = one.dataset;
      const count = styles.filter((style) => fits(style, group ? { ...picked, [group]: id } : {})).length;
      one.setAttribute("aria-pressed", String(group ? picked[group] === id : !picked.whose && !picked.look));
      one.querySelector("small").textContent = count;
      one.disabled = !count;
    }
    const left = new Set(shown().map((style) => style.id));
    for (const item of grid.children) item.hidden = !left.has(item.dataset.id);
  }
  // A picked filter pressed again lets go. "All" lets go of both groups.
  filters.addEventListener("click", (event) => {
    const one = event.target.closest("button");
    if (!one) return;
    const { id, group } = one.dataset;
    picked = group ? { ...picked, [group]: picked[group] === id ? null : id } : {};
    sift();
  });
  sift();
}

// ---------- The page of one style. ----------
function about(style) {
  const tags = [world(style), t(style.custom ? "styles.custom" : "styles.system")].filter(Boolean).map((tag) => `<span>${esc(tag)}</span>`);
  if (style.draft) tags.push(`<span class="warn">${esc(t("styles.draft"))}</span>`);
  if (style.behind) tags.push(`<span class="warn">${esc(t("styles.behind"))}</span>`);
  if (!style.clip) tags.push(`<span class="warn">${esc(t("styles.noClip"))}</span>`);
  const list = (title, text, mark) => (text ? `<div class="${mark}"><dt>${esc(t(title))}</dt><dd><ul>${lines(text).map((line) => `<li>${esc(line)}</li>`).join("")}</ul></dd></div>` : "");
  const behind = style.behind ? `<p class="note">${esc(t("styles.behindNote"))} <code>${esc(`node tools/styles.mjs ${style.id}`)}</code></p>` : "";
  // What the style still owes the library: a clip, or a clip in the format the panel asks for.
  const faults = style.clipFaults.map(({ rule, is }) => `<li>${esc(t(`clip.${rule}`, { is }))}</li>`).join("");
  const clip = !style.clip ? `<p class="note">${esc(t("styles.noClipNote"))}</p>` : faults ? `<div class="note"><p>${esc(t("styles.clipNote"))}</p><ul>${faults}</ul></div>` : "";
  // A line to say in chat, with the style's name marked and a button that copies it. One that is the end of a
  // sentence, such as "in the Clay style", starts with dots.
  const plate = (key, whole = false) => {
    const phrase = t(key, { name: style.name });
    const [before, after] = phrase.split(style.name);
    return `<div class="plate"><span><span class="sign">&gt;</span> ${whole ? "" : "… "}${esc(before)}<mark>${esc(style.name)}</mark>${esc(after ?? "")}</span><button type="button" class="copy" data-copy="${esc(phrase)}">${esc(t("styles.copy"))}</button></div>`;
  };
  // The clip on the page is pressed small. The same clip at full size is shot on the user's computer when they ask.
  const large = style.clip ? `<p class="say">${esc(t("styles.sayLarge"))}</p>${plate("styles.phraseLarge", true)}<p class="fine">${esc(t("styles.largeNote"))}</p>` : "";
  return `<p class="tags">${tags.join("")}</p><h2 id="style-name">${esc(style.name)}</h2>${style.feel ? `<p class="feel">${esc(style.feel)}</p>` : ""}
    ${behind}${clip}
    <dl>${style.mood ? `<div><dt>${esc(t("styles.mood"))}</dt><dd>${esc(style.mood)}</dd></div>` : ""}${list("styles.well", style.well, "well")}${list("styles.badly", style.badly, "badly")}</dl>
    <p class="say">${esc(t("styles.say"))}</p>
    ${plate("styles.phrase")}${large}`;
}

function open(id) {
  const style = styles.find((entry) => entry.id === id);
  if (!style) return close();
  if (opened === id) return;
  if (!opened) from = document.activeElement;
  large?.drop();
  opened = id;
  drawer.hidden = false;
  drawer.innerHTML = `<a class="veil" href="${address()}" tabindex="-1" aria-hidden="true"></a><section class="sheet" role="dialog" aria-modal="true" aria-labelledby="style-name">
    <div class="big"><span class="shot">${FINDER}</span></div><article class="about">${about(style)}</article>
    <div class="steps"><button type="button" data-step="-1" aria-label="${esc(t("styles.previous"))}">←</button><button type="button" data-step="1" aria-label="${esc(t("styles.next"))}">→</button><a href="${address()}" class="shut" aria-label="${esc(t("styles.close"))}">✕</a></div></section>`;
  large = picture(style);
  drawer.querySelector(".shot").prepend(large.el);
  large.play();
  stir();
  document.body.classList.add("locked");
  drawer.querySelector(".shut").focus();
}

function close() {
  if (!opened) return;
  large?.drop();
  large = null;
  opened = null;
  drawer.hidden = true;
  drawer.innerHTML = "";
  document.body.classList.remove("locked");
  stir();
  from?.focus?.();
  from = null;
}

function step(by) {
  const ids = shown().map((style) => style.id);
  const list = ids.includes(opened) ? ids : styles.map((style) => style.id);
  location.hash = address(list[(list.indexOf(opened) + by + list.length) % list.length]);
}

drawer.addEventListener("click", async (event) => {
  const by = event.target.closest("[data-step]")?.dataset.step;
  if (by) return step(Number(by));
  const button = event.target.closest(".copy");
  if (!button) return;
  try {
    await navigator.clipboard.writeText(button.dataset.copy);
    button.textContent = t("styles.copied");
    setTimeout(() => (button.textContent = t("styles.copy")), 1600);
  } catch {
    // Without the clipboard the phrase stays on the plate to be selected by hand.
  }
});
addEventListener("keydown", (event) => {
  if (!opened) return;
  if (event.key === "Escape") location.hash = address();
  if (event.key === "ArrowRight") step(1);
  if (event.key === "ArrowLeft") step(-1);
});

// Shows the screen at an address: #/styles is the wall, #/styles/<id> the page of a style over it.
export async function library(view, [id]) {
  if (!view.querySelector(".wall")) {
    const answer = await fetch("/api/library");
    if (!answer.ok) throw new Error(await answer.text());
    ({ styles } = await answer.json());
    // System styles first, then the user's own, each by name.
    styles.sort((a, b) => a.custom - b.custom || a.name.localeCompare(b.name));
    wall(view);
  }
  if (id) open(id);
  else close();
  // The panel may be back after a stop: a clip that didn't come is asked for again.
  large?.play();
  stir();
}
