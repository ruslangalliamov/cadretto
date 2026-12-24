// The releases of a channel's videos and what came of them: shows them, and writes what the user says in chat.
// Usage: node tools/release.mjs [--channel <channel>]                          what is out, with its views, what is
//                                                                              planned, and the channel's results.md
//        node tools/release.mjs posted <project> <platform> <YYYY-MM-DD> [<link>]   the video went out on a platform
//        node tools/release.mjs views <project> <platform> <count> [<YYYY-MM-DD>]   it has this many views there,
//                                                                              named on that day: today by default
//        node tools/release.mjs planned <project> <YYYY-MM-DD>                  the user plans to post it that day
//        node tools/release.mjs skip <project>                                  the user won't post it
// <platform> is youtube or instagram. Every write goes through tools/marks.mjs, the one place that writes
// releases.json. The views need the platform's posted mark first. One count a day: a second one that day replaces the
// first. Free, and it changes nothing but releases.json.
import { existsSync } from "node:fs";
import { basename, join } from "node:path";
import { CHANNELS, channelNames, channelOf, fail, projectDir, readJson, sectionText } from "./lib.mjs";
import { RELEASES, Refused, packed, readMarks, releaseOf, writeMark } from "./marks.mjs";

const PLATFORMS = RELEASES.platforms.map(({ id }) => id);
const nameOf = (id) => RELEASES.platforms.find((platform) => platform.id === id)?.name ?? id;
const today = () => new Date().toLocaleDateString("sv");
const titleOf = (channel, slug) => {
  const brief = join(channel, "projects", slug, "brief.json");
  return existsSync(brief) ? readJson(brief).title ?? slug : slug;
};
const viewsText = (mark) => (mark.latest ? `${mark.latest.count} views on ${mark.latest.date}` : "no views named");

const [command, ...args] = process.argv.slice(2);
if (command === "posted" || command === "views") write(command, args);
else if (command === "planned" || command === "skip") plan(command, args);
else if (command === undefined || command === "--channel") show(command === "--channel" ? args[0] : undefined);
else fail("Usage: node tools/release.mjs [--channel <channel>], node tools/release.mjs posted <project> <platform> <YYYY-MM-DD> [<link>], node tools/release.mjs views <project> <platform> <count> [<YYYY-MM-DD>], node tools/release.mjs planned <project> <YYYY-MM-DD>, or node tools/release.mjs skip <project>");

// A plan for a video that isn't out yet: the day the user means to post it, or that it won't be posted. A plan of a
// video already out changes nothing that is shown: it is out.
function plan(action, [slug, date]) {
  if (!slug || (action === "planned" && !date)) fail(`Usage: node tools/release.mjs ${action === "planned" ? "planned <project> <YYYY-MM-DD>" : "skip <project>"}`);
  const channel = channelOf(projectDir(slug));
  const reels = packed(channel);
  if (!reels.includes(slug)) fail(`${slug} has no package yet, so it has no release. Package it first.`);
  let marks;
  try {
    marks = writeMark(channel, action === "planned" ? { action: "date", slug, date } : { action: "skip", slug }, reels);
  } catch (error) {
    if (error instanceof Refused) fail(error.message);
    throw error;
  }
  const release = releaseOf(marks.reels[slug]);
  const said = release.status === "posted" ? `already out since ${release.out}` : release.status === "skip" ? "not to be posted" : `planned for ${release.date}`;
  console.log(`${slug}: ${said}. Written to ${join(basename(CHANNELS), basename(channel), RELEASES.file)}.`);
}

function write(action, [slug, platform, value, extra]) {
  if (!slug || !platform || value === undefined) fail(`Usage: node tools/release.mjs ${action === "posted" ? "posted <project> <platform> <YYYY-MM-DD> [<link>]" : "views <project> <platform> <count> [<YYYY-MM-DD>]"}`);
  if (!PLATFORMS.includes(platform)) fail(`The platform is one of: ${PLATFORMS.join(", ")}.`);
  const channel = channelOf(projectDir(slug));
  const reels = packed(channel);
  if (!reels.includes(slug)) fail(`${slug} has no package yet, so it has no release. Package it first.`);
  if (action === "views" && !/^\d+$/.test(value)) fail("The count is a whole number of views, such as 1200.");
  const request = action === "posted"
    ? { action, slug, platform, date: value, link: extra }
    : { action, slug, platform, count: Number(value), date: extra ?? today() };
  let marks;
  try {
    marks = writeMark(channel, request, reels);
  } catch (error) {
    if (error instanceof Refused) fail(error.message);
    throw error;
  }
  const mark = releaseOf(marks.reels[slug]).posted[platform];
  console.log(`${slug}, ${nameOf(platform)}: posted on ${mark.date}${mark.link ? `, ${mark.link}` : ""}; ${viewsText(mark)}. Written to ${join(basename(CHANNELS), basename(channel), RELEASES.file)}.`);
}

function show(only) {
  const names = only ? [only] : channelNames();
  if (only && !channelNames().includes(only)) fail(`No channel ${only} in ${CHANNELS}. Channels: ${channelNames().join(", ") || "none"}.`);
  if (!names.length) fail("No channels yet. Make one: node tools/channel.mjs new <channel>");
  for (const id of names) {
    const channel = join(CHANNELS, id);
    const marks = readMarks(channel);
    console.log(`${readJson(join(channel, "channel.json")).name ?? id}: channels/${id}/`);
    if (!marks) {
      console.log(`  ${RELEASES.file} can't be read: nothing is shown and nothing will be written until it is fixed.`);
      continue;
    }
    const releases = Object.keys(marks.reels).map((slug) => ({ slug, ...releaseOf(marks.reels[slug]) }));
    const out = releases.filter((release) => release.status === "posted").sort((a, b) => b.out.localeCompare(a.out));
    const planned = releases.filter((release) => release.status === "scheduled").sort((a, b) => a.date.localeCompare(b.date));
    console.log(`  Out: ${out.length || "none yet"}`);
    for (const release of out) {
      const platforms = PLATFORMS.map((platform) => {
        const mark = release.posted[platform];
        if (!mark) return `${nameOf(platform)}: not posted`;
        const earlier = mark.views.slice(0, -1).map((view) => `${view.count} on ${view.date}`);
        const named = `${viewsText(mark)}${earlier.length ? ` (earlier ${earlier.join(", ")})` : ""}`;
        return `${nameOf(platform)}: posted ${mark.date}, ${named}`;
      });
      console.log(`    ${release.slug} "${titleOf(channel, release.slug)}": ${platforms.join("; ")}`);
    }
    if (planned.length) console.log(`  Planned: ${planned.map((release) => `${release.date} ${release.slug}`).join(", ")}`);
    console.log(`  Not to be posted: ${releases.filter((release) => release.status === "skip").length}`);
    const results = sectionText(channel, "results");
    console.log(results ? `  results.md:\n${results.split("\n").map((line) => `    ${line}`).join("\n")}` : "  results.md: empty");
  }
}
