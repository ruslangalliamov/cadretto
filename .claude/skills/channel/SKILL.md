---
name: channel
description: Sets up a channel folder the first time, explains its sections, fills them from the user's words, writes a choice or a remark into a section when the user says to keep it, records that a video went out, its views, and what the user learned from it. Use when there is no channel folder yet, when the user wants to start or describe a channel, when the user says something should hold for every video, when the user says a video went out or how many views it has, and when the user asks how the videos did.
---

# Channel

A channel folder holds what makes a channel its own, in free text: one section for each stage. Every section starts with a block of lines marked `>` that says what it is for. Those lines are the system's, not the user's words. A section with nothing below them, or with no file, is empty, and that is a normal case: the agent decides for each video.

`node tools/channel.mjs` shows the channels there are, and which of their sections are written and which are empty.

## The first run

When there is no channel folder:

1. Make one:

```bash
node tools/channel.mjs new <channel> [<name>]
```

   Take the name from what the user calls the channel. When they haven't said, use `my-channel` and leave the name out: don't ask for it.

2. When the user already asked for a video and gave its topic, or asked you to find one, they have chosen. Say in two or three lines that you made the channel's folder and where, that its sections can be filled at any time, and that at the end you'll list what you decided for them. Go on with `make-video` without waiting.

3. Otherwise explain, in the user's language and in plain words, what a channel folder is and what each section is for, one short line each. Then give two ways to go, and wait:

   - "Tell me about your channel, and I'll fill the sections from your words."
   - "Give me a topic, and I'll make the video now. The sections can be filled later."

   Say that an empty section never stops a video. Don't urge the user to fill anything.

| Section | What it decides |
|---|---|
| `about.md` | What the channel is about and for whom, the tone, the language, the style |
| `ideas.md` | Where topics come from, and which the channel takes |
| `story.md` | How a video is told: its length, its course, its tone, how strict it is with facts |
| `voice.md` | Which voice, and how it speaks |
| `staging.md` | What the picture shows and how: the camera, the pace, the texts on it |
| `sound.md` | Music and sounds |
| `checks.md` | What a video of the channel must and must never do |
| `packaging.md` | The cover, titles, captions, hashtags |

`history.md` lists the videos the channel has made: the agent keeps it. `results.md` holds what the videos taught the channel. `releases.json` holds the release marks and the views, written by `tools/release.mjs`. `channel.json` holds settings for the tools.

## Filling sections from the user's words

Ask for everything at once, in one open question, and let the user answer as freely as they like. Then:

- Sort what they said into the sections. Write what they said, in their words and their language, below each section's explanation.
- Add nothing of your own: no rule they didn't give, no example, no number made more exact than theirs. What they didn't mention stays empty.
- When they name a style, a voice, or a language, put it in `channel.json` too, so the tools take it. A look they describe that no style has goes into `about.md` alone, in their words: the first video makes it into a style. A voice goes there with its id and name: find it with `node tools/voices.mjs <name>`, which lists the voices of the user's ElevenLabs account.
- Show them in a few lines what went where, and change what they correct.

If they would rather be asked, go through the sections one at a time, one open question each, and let them skip any. Don't offer ready answers to choose from: they steer every channel the same way.

## Writing into a section later

Write into a section only when the user says so: they say it in their own words, they answer "always" to a remark, or they answer yes to "record this for next videos". Never write there on your own, and don't take silence for a yes. `history.md` is the exception: you keep it yourself.

- Put it in the section of the stage it belongs to, as the table above says.
- Write a rule for the channel's videos, not a note about this one. Keep it as narrow as what the user meant.
- When it goes against a line already there, change that line. Leave the rest as it is.
- Tell the user in one line which file you wrote to and what.
- A style, a voice, or a language goes into `channel.json` too. A remark that can be measured by the scene checks can also go under `checks` there: `stage/checks.js` lists them.
- To keep a video's own sound effects or music for the channel, copy the files from the project's `sounds/` and `music/` into the channel's, with their descriptions: add the effects to the list in the channel's `sounds/sounds.json`. Copy, don't move: the finished video is tied to its own files.
- A platform's rule and a defect check can't be turned off by a section. If the user asks for that, say so in one line and suggest the nearest thing that works.

## Releases and results

The user may say in chat that a video went out, how many views it has, the day they plan to post it, or that they won't post it. Record it with `tools/release.mjs`, never by editing `releases.json` by hand: the tool checks what it writes, and never leaves the file half written.

```bash
node tools/release.mjs posted <project> <youtube|instagram> <YYYY-MM-DD> [<link>]
node tools/release.mjs views <project> <youtube|instagram> <count> [<YYYY-MM-DD>]
node tools/release.mjs planned <project> <YYYY-MM-DD>
node tools/release.mjs skip <project>
```

- The day is the one the video went out, or the one the count was named: today unless the user says otherwise. When they don't say which platform, ask in one short question. "1.2K" is 1200.
- Views need the platform's posted mark. When the video isn't marked posted there, ask for the day it went out, mark it, then write the count.
- Keep every count: a later one is written beside the earlier ones. The system knows no right count: which one tells a video worked is the user's to say, in `results.md`.
- Tell the user in one line what you wrote.
- What the user learned from their videos, or a conclusion of yours they say yes to, goes into `results.md` as a list line: the day, the video's project in backticks when it is about one video, and their words. Never write a conclusion there on your own.
- `node tools/release.mjs` shows what is out with its views, what is planned, and `results.md`.
- When the user names no release and no numbers, nothing changes.
