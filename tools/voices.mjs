// Lists the voices of the user's ElevenLabs account: the ones a video can be read in. The system keeps no list of its
// own: a voice is picked from the account, and a channel's voice is found here by its name.
// Usage: node tools/voices.mjs [<words>]
// With words, only the voices whose name or description has every one of them, such as: node tools/voices.mjs brian
// Each line gives the voice's id, its name, and how the account describes it. Free: it reads, and changes nothing.
import { env, fail } from "./lib.mjs";

const PAGE = 100;
// As many pages as an account could have: the list stops there rather than run on.
const PAGES = 20;

const words = process.argv.slice(2).map((word) => word.toLowerCase());
const key = env("ELEVENLABS_API_KEY");

const voices = [];
let token = null;
for (let page = 0; page < PAGES; page++) {
  const url = new URL("https://api.elevenlabs.io/v2/voices");
  url.searchParams.set("page_size", String(PAGE));
  if (token) url.searchParams.set("next_page_token", token);
  const response = await fetch(url, { headers: { "xi-api-key": key } });
  if (response.status === 401) fail("ElevenLabs did not accept the key. Check ELEVENLABS_API_KEY in the .env file next to AGENTS.md: it must be the whole key of your account.");
  if (!response.ok) fail(`ElevenLabs returned ${response.status}: ${(await response.text()).slice(0, 300)}`);
  const body = await response.json();
  voices.push(...(body.voices ?? []));
  token = body.has_more ? body.next_page_token : null;
  if (!token) break;
}

// How the account describes a voice: its labels, such as the accent and the age, then its description.
const feelOf = (voice) => {
  const labels = voice.labels && typeof voice.labels === "object" ? voice.labels : {};
  const short = ["gender", "age", "accent", "language", "descriptive", "description", "use_case"].map((name) => labels[name]).filter((value) => typeof value === "string" && value.trim());
  const long = typeof voice.description === "string" ? voice.description.replace(/\s+/g, " ").trim() : "";
  return [short.join(", ").replace(/_/g, " "), long].filter(Boolean).join(". ");
};

const listed = voices
  .map((voice) => ({ id: voice.voice_id, name: (voice.name ?? "").trim(), feel: feelOf(voice) }))
  .filter((voice) => voice.id && words.every((word) => `${voice.name} ${voice.feel}`.toLowerCase().includes(word)))
  .sort((a, b) => a.name.localeCompare(b.name));

if (!voices.length) fail("The ElevenLabs account has no voices. Add one in the account's voice library, then run this again.");
if (!listed.length) fail(`No voice of the account has ${words.map((word) => `"${word}"`).join(" and ")} in its name or description. See them all: node tools/voices.mjs`);
for (const voice of listed) console.log(`${voice.id}  ${voice.name}${voice.feel ? `: ${voice.feel}` : ""}`);
console.log(`\n${listed.length} of the account's ${voices.length} voices. A video's direction.json takes a voice as { "id": "<id>", "name": "<name>" }.`);
