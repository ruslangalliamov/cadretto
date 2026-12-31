// The panel's own words, in the language it was started with, and the small helpers every screen uses.
const words = await (await fetch("/api/words")).json();
document.documentElement.lang = words.language ?? "en";

// A phrase by its key, with {names} filled in.
export const t = (key, values = {}) => String(words[key] ?? key).replace(/\{(\w+)\}/g, (all, name) => values[name] ?? all);
export const esc = (text) => String(text ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
export const node = (html) => Object.assign(document.createElement("template"), { innerHTML: html.trim() }).content.firstElementChild;
