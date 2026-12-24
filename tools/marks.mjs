// A channel's release marks, releases.json in its folder: read, change, and write. tools/release.mjs writes them, when
// the user says in chat that a video went out or how many views it has. A change reads the file again first and is
// written to a file beside it that then takes its place, so anyone else reading or writing the file never finds it
// half written. A file that can't be read is never written over.
import { existsSync, readFileSync, readdirSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// The file starts with the first mark.
// { "schedule": ["mon", "tue"], "reels": { "<project>": { "status": "posted", "date": "2026-11-27",
//   "posted": { "youtube": { "date": "2026-11-27", "link": "https://…" } } } } }
// - "schedule": the weekdays the user posts on, in order, when the user keeps them here.
// - "status" says the release of a video with a package: "scheduled" with its "date", "posted" once a platform has a
//   mark, "skip" when the user won't post it. A video without an entry is in stock.
// - "date" is the day the video is planned for. Each platform's mark has the day it went out, and a link if given.
// - A platform's mark can hold "views": [{ "date": "2026-11-28", "count": 207 }], the views the user named, each
//   with the day it was named, oldest first. One count a day. The system keeps every count and knows no right one:
//   which count tells whether a video worked is the user's to say, in results.md.
export const RELEASES = {
  file: "releases.json",
  statuses: ["stock", "scheduled", "posted", "skip"],
  platforms: [{ id: "youtube", name: "YouTube Shorts" }, { id: "instagram", name: "Instagram Reels" }],
  days: ["mon", "tue", "wed", "thu", "fri", "sat", "sun"],
};

// The videos of a channel that have a package, and so a release: a cover and the texts to post.
const PACKAGE = ["output/cover.jpg", "output/publish.md"];
export function packed(dir) {
  const projects = join(dir, "projects");
  if (!existsSync(projects)) return [];
  return readdirSync(projects).filter((slug) => !slug.startsWith(".") && PACKAGE.every((file) => existsSync(join(projects, slug, file)))).sort();
}

const PLATFORMS = RELEASES.platforms.map(({ id }) => id);
const DAY = /^\d{4}-\d{2}-\d{2}$/;
// A day that is on the calendar: a month 13 or a day 40 is no date at all, and February 30 rolls over to March.
const isDay = (value) => {
  if (typeof value !== "string" || !DAY.test(value)) return false;
  const at = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(at.getTime()) && at.toISOString().slice(0, 10) === value;
};

// A wrong request, with the words to answer with. Nothing is written.
export class Refused extends Error {}

// The marks as they are in the file: { schedule: [], reels: {} }. No file: no marks. A file that can't be read: null.
export function readMarks(dir) {
  let source;
  try {
    source = readFileSync(join(dir, RELEASES.file), "utf8");
  } catch (error) {
    return error.code === "ENOENT" ? { schedule: [], reels: {} } : null;
  }
  try {
    const marks = JSON.parse(source);
    if (!marks || typeof marks !== "object" || Array.isArray(marks)) return null;
    return {
      schedule: Array.isArray(marks.schedule) ? RELEASES.days.filter((day) => marks.schedule.includes(day)) : [],
      reels: marks.reels && typeof marks.reels === "object" && !Array.isArray(marks.reels) ? marks.reels : {},
    };
  } catch {
    return null;
  }
}

// The views kept on a platform's mark: the readable ones, oldest first.
const viewsOf = (mark) => (Array.isArray(mark?.views) ? mark.views : [])
  .filter((view) => isDay(view?.date) && Number.isSafeInteger(view.count) && view.count >= 0)
  .map(({ date, count }) => ({ date, count }))
  .sort((a, b) => a.date.localeCompare(b.date));

// A video's release, from its entry. A platform's "views" are its counts,
// oldest first; "latest" is the last of them, or null.
export function releaseOf(entry) {
  const posted = Object.fromEntries(PLATFORMS.map((id) => {
    const mark = entry?.posted?.[id];
    if (!mark || !isDay(mark.date)) return [id, null];
    const views = viewsOf(mark);
    return [id, { date: mark.date, link: typeof mark.link === "string" && mark.link ? mark.link : null, views, latest: views.at(-1) ?? null }];
  }));
  const days = Object.values(posted).filter(Boolean).map(({ date }) => date).sort();
  const date = isDay(entry?.date) ? entry.date : null;
  const status = days.length ? "posted" : entry?.status === "skip" ? "skip" : date ? "scheduled" : "stock";
  return { status, date, posted, out: days[0] ?? null };
}

// A link, as the user pasted it: a web address, or nothing.
function linkOf(value) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string" || value.length > 600) throw new Refused("A link is a web address of up to 600 characters.");
  let url;
  try {
    url = new URL(value.trim());
  } catch {
    throw new Refused("A link is a web address that starts with https://.");
  }
  if (!["https:", "http:"].includes(url.protocol)) throw new Refused("A link is a web address that starts with https://.");
  return url.href;
}

// One change. `reels` names the projects that have a package and so can have a release.
function change(marks, request, reels) {
  if (!request || typeof request !== "object" || Array.isArray(request)) throw new Refused("The request is a JSON object.");
  const { action } = request;
  if (action === "schedule") {
    const { days } = request;
    if (!Array.isArray(days) || days.some((day) => !RELEASES.days.includes(day)) || new Set(days).size !== days.length) {
      throw new Refused(`"days" lists weekdays once each: ${RELEASES.days.join(", ")}.`);
    }
    marks.schedule = RELEASES.days.filter((day) => days.includes(day));
    return;
  }
  const { slug } = request;
  if (typeof slug !== "string" || !reels.includes(slug)) throw new Refused("No reel with a package by this name.");
  const entry = { ...(marks.reels[slug] ?? {}) };
  const posted = { ...(entry.posted ?? {}) };
  if (action === "date") {
    if (!isDay(request.date)) throw new Refused('"date" is a day: YYYY-MM-DD.');
    entry.date = request.date;
    if (entry.status === "skip") delete entry.status;
  } else if (action === "skip") {
    entry.status = "skip";
    delete entry.date;
  } else if (action === "stock") {
    delete marks.reels[slug];
    return;
  } else if (action === "posted" || action === "unposted" || action === "views") {
    if (!PLATFORMS.includes(request.platform)) throw new Refused(`"platform" is one of: ${PLATFORMS.join(", ")}.`);
    const mark = posted[request.platform];
    if (action === "posted") {
      if (!isDay(request.date)) throw new Refused('"date" is a day: YYYY-MM-DD.');
      // A new day or link keeps the views already named.
      const views = viewsOf(mark);
      posted[request.platform] = { date: request.date, ...(linkOf(request.link) ? { link: linkOf(request.link) } : {}), ...(views.length ? { views } : {}) };
    } else if (action === "unposted") delete posted[request.platform];
    else {
      if (!mark || !isDay(mark.date)) throw new Refused(`Not marked posted on ${request.platform} yet: mark the day it went out first.`);
      if (!Number.isSafeInteger(request.count) || request.count < 0) throw new Refused('"count" is a whole number of views, 0 or more.');
      if (!isDay(request.date)) throw new Refused('"date" is a day: YYYY-MM-DD.');
      if (request.date < mark.date) throw new Refused(`A count can't be named before the video went out on ${mark.date}.`);
      // One count a day: a second one that day replaces the first.
      const views = [...viewsOf(mark).filter((view) => view.date !== request.date), { date: request.date, count: request.count }];
      posted[request.platform] = { ...mark, views: views.sort((a, b) => a.date.localeCompare(b.date)) };
    }
  } else throw new Refused(`"action" is one of: schedule, date, posted, unposted, views, skip, stock.`);
  if (Object.keys(posted).length) entry.posted = posted;
  else delete entry.posted;
  // The status is written for whoever reads the file; the tools read it from the marks.
  const { status } = releaseOf(entry);
  const kept = { status, ...(entry.date ? { date: entry.date } : {}), ...(entry.posted ? { posted: entry.posted } : {}) };
  if (status === "stock") delete marks.reels[slug];
  else marks.reels[slug] = kept;
}

// Applies a change to the channel's marks and writes them. Returns the marks as written.
export function writeMark(dir, request, reels) {
  const marks = readMarks(dir);
  if (!marks) throw new Refused(`${RELEASES.file} in the channel folder can't be read, so it was not changed. Fix it or move it away.`);
  change(marks, request, reels);
  const sorted = Object.fromEntries(Object.keys(marks.reels).sort().map((slug) => [slug, marks.reels[slug]]));
  const text = `${JSON.stringify({ schedule: marks.schedule, reels: sorted }, null, 2)}\n`;
  const path = join(dir, RELEASES.file);
  const next = `${path}.${process.pid}-${Date.now()}.tmp`;
  try {
    writeFileSync(next, text);
    renameSync(next, path);
  } catch (error) {
    try {
      unlinkSync(next);
    } catch {
      // Nothing was left behind.
    }
    throw error;
  }
  return { schedule: marks.schedule, reels: sorted };
}
