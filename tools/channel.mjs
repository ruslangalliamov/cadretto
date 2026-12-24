// Shows the channel folders, or makes a new one with empty sections.
// Usage: node tools/channel.mjs                            every channel: which sections are written, its settings, its videos
//        node tools/channel.mjs new <channel> [<name>]     makes channels/<channel>/ from channel-template/
// A section is empty when nothing is written below its explanation, or the file isn't there. That is fine: no tool
// and no stage stops on it. Free, and it never changes a channel that exists.
import { cpSync, existsSync, mkdirSync, readdirSync } from "node:fs";
import { basename, join } from "node:path";
import { CHANNELS, CHANNEL_TEMPLATE, SECTIONS, channelNames, fail, readJson, sectionText, writeJson } from "./lib.mjs";

const [command, folder, ...words] = process.argv.slice(2);
if (command === undefined) show();
else if (command === "new") make(folder, words.join(" ").trim());
else fail("Usage: node tools/channel.mjs, or node tools/channel.mjs new <channel> [<name>]");

function make(slug, name) {
  if (!slug) fail("Name the channel's folder: node tools/channel.mjs new <channel>");
  if (!/^[a-z0-9-]+$/.test(slug)) fail("Use lowercase letters, digits, and hyphens in the name of the channel's folder.");
  const channel = join(CHANNELS, slug);
  if (existsSync(channel)) fail(`There is a folder already: ${channel}`);
  mkdirSync(CHANNELS, { recursive: true });
  cpSync(CHANNEL_TEMPLATE, channel, { recursive: true, filter: (path) => !basename(path).startsWith(".") });
  if (name) {
    const settings = join(channel, "channel.json");
    writeJson(settings, { ...readJson(settings), name });
  }
  console.log(`Created ${channel}`);
  console.log(`Sections, all empty: ${SECTIONS.map((section) => `${section}.md`).join(", ")}.`);
}

function show() {
  const names = channelNames();
  if (!names.length) {
    console.log("No channels yet. Make one: node tools/channel.mjs new <channel>");
    return;
  }
  for (const slug of names) {
    const channel = join(CHANNELS, slug);
    const { name, style, voice, language } = readJson(join(channel, "channel.json"));
    const written = SECTIONS.filter((section) => sectionText(channel, section));
    const empty = SECTIONS.filter((section) => !written.includes(section));
    const projects = join(channel, "projects");
    const videos = existsSync(projects) ? readdirSync(projects).filter((item) => !item.startsWith(".")) : [];
    console.log(`${name ?? slug}: channels/${slug}/`);
    console.log(`  Written: ${written.join(", ") || "none"}`);
    console.log(`  Empty: ${empty.join(", ") || "none"}`);
    // A voice is written as its id and name in the account, or as either alone.
    const voiceName = typeof voice === "object" && voice ? voice.name ?? voice.id : voice;
    console.log(`  Style: ${style ?? "not set"}. Voice: ${voiceName ?? "not set"}. Language: ${language ?? "not set"}.`);
    console.log(`  Projects: ${videos.length}`);
  }
}
