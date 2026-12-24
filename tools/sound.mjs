// Gets the sound ready: checks the scene's sound events, and makes the sound effects and the music that don't exist
// yet. Run it after the scene is built and before the render.
// Usage: node tools/sound.mjs <project-name>
// Paid only the first time: effects are kept in the channel's sounds/, and the music in the channel's music/ for every
// video of the channel. The ones described in the project's own sounds/ and music/ are kept there, for this video.
// Plucked notes ({ tone } events) are made from their pitch while mixing, for free.
// Each single sound effect starts on its strike: the quiet lead-in before it is cut once, for free.
// A video without a voice gets music only when its direction.json asks for it: "music": true.
import { existsSync } from "node:fs";
import { join } from "node:path";
import { makeMusic, makeEffects, musicPlan, sceneSounds, soundKit, trimStrikes } from "./audio.mjs";
import { isVoiceless, projectDir, syncStage } from "./lib.mjs";

const dir = projectDir(process.argv[2]);
const stage = syncStage(dir);
const kit = soundKit(dir);
const events = await sceneSounds(dir, stage, kit);
const voiceless = isVoiceless(dir);
const wantsMusic = musicPlan(dir).wanted;

const used = [...new Set(events.filter((event) => event.sound !== undefined).map((event) => event.sound))];
const effects = await makeEffects(kit, used);
// Single sounds made before their strike was put at the start get it now, for free.
const trimmed = trimStrikes(kit);
const music = wantsMusic ? await makeMusic(kit) : null;
const notes = events.filter((event) => event.tone !== undefined).length;

console.log(`Sound events in the scene: ${events.length}`);
for (const name of used) console.log(`  ${name}: ${events.filter((event) => event.sound === name).length}`);
if (notes) console.log(`  plucked notes: ${notes}, made from their pitch while mixing`);
if (effects.made?.length) {
  for (const folder of new Set(effects.made.map((name) => kit.folders[name]))) {
    const here = effects.made.filter((name) => kit.folders[name] === folder).join(", ");
    console.log(folder === join(dir, "sounds") ? `Made sound effects: ${here}. They are kept in the project's sounds/ for this video.` : `Made sound effects: ${here}. They are kept in the channel's sounds/ for later videos.`);
  }
  console.log(`ElevenLabs credits spent on sound effects: ${effects.credits}.`);
} else console.log(used.length ? "Sound effects: all made before, no credits spent." : "Sound effects: the scene asks for none.");
for (const item of trimmed) {
  if (item.cut > 0) console.log(`Moved the strike of ${item.key} to its start: cut ${Math.round(item.cut * 1000)} ms of lead-in.`);
}
if (music) {
  console.log(kit.ownMusic ? "Made the music: music/music.mp3 in the project, for this video." : "Made the channel's music: music/music.mp3 in the channel folder. Every video of the channel uses it.");
  console.log(`ElevenLabs credits spent on music: ${music.credits}.`);
}
else if (!wantsMusic && voiceless) console.log('Music: none. This video has no voice, and its direction.json doesn\'t ask for music ("music": true).');
else if (existsSync(kit.musicFile)) console.log(kit.ownMusic ? "Music: this video's own, music/music.mp3 in the project." : "Music: the channel's music in music/music.mp3 of the channel folder.");
else console.log("Music: none. Neither the channel nor the project has a music/music.mp3, or a music/music.json that describes one to make.");
if (!events.length && !Object.keys(kit.effects ?? {}).length) console.log("Sound effects: none. Neither the channel nor the project lists any in sounds/sounds.json, and the scene needs none.");
else if (!events.length) console.log("The scene has no sound events. Add sounds to scene.js for what should be heard.");
