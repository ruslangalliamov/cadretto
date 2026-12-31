# Cadretto

This folder contains the complete system, Cadretto. It turns a topic into a finished short vertical video.

## Purpose

The user gives a topic. The system handles everything else and delivers a video that is ready to publish.

## Product principles

- **Topic in, video out.** Video production starts from a topic and does not depend on how that topic was chosen.
- **Turnkey.** Ask the user for as little as possible.
- **The channel is the user's.** What makes a channel its own lives in its channel folder, in free text. What the user says in chat comes first, then the channel folder, then the agent's own choice for the video. A platform's rule or a defect check comes before the channel folder.
- **The style fits what the video shows.** A style gives the picture its look: a system style from `library/system-styles/`, or a custom style from `library/custom-styles/`, made from the user's words. None is the default. The voice is one of the user's own ElevenLabs account.
- **Translation-ready.** English comes first. Keep user-facing text, voiceover, and subtitles separate from code so new languages can be added without a rewrite.

## How it runs

The system is a set of instructions and skills that an AI agent follows. The user talks to the agent in chat, on the user's own account and computer. Everything that makes a channel its own lives in its channel folder, `channels/<channel>/`. See `ARCHITECTURE.md` for the stages, the channel folder, and the folder layout.

- Projects, rendering, and finished files stay on the user's computer.
- The system never collects or stores sign-in credentials.
- Keys for outside services stay on the user's computer and never go into project files.

## Setup

The system needs Node.js 22 or later and FFmpeg on the user's computer.

1. Run `npm install` in this folder.
2. Run `npx hyperframes browser ensure`: it finds or downloads the Chrome the video engine renders with.
3. Copy `.env.example` to `.env`. The user adds their own ElevenLabs API key to it. Don't ask the user to paste the key into the chat.
4. Run `node tools/doctor.mjs`. It changes nothing, and names each thing that is missing with the command that fixes it. Fix what you can, and tell the user what is left for them.

To update the system, use the `update-system` skill, which the user can also call as `/update-system`. `channels/` and `library/custom-styles/` hold what the user made and are not in the repository. Never run `git clean` here: it deletes them.

## The first run

With no channel folder yet, use the `channel` skill: it makes one from `channel-template/`, with every section empty, explains the sections, and gives the user two ways to go, to tell about the channel or to give a topic right away. It never makes the user fill anything: a video comes out of an empty channel folder too.

## Making a video

Use the `make-video` skill. It runs every stage without stopping, and each stage has its own skill in `.claude/skills/`. It asks only when the topic is missing or no style shows it well, and stops after a stage only when the user asked for that stop, in chat or in a channel's section.

## The channel's sections

Write into a section only when the user says so, through the `channel` skill. Whatever a section is silent on, the agent decides for the video, and lists at the end what it decided. After a change to a finished video it asks whether it holds only there or always.

## After posting

When the user says a video went out, how many views it has, or what they learned from it, record it through the `channel` skill: `tools/release.mjs` writes the release marks and the views, and `results.md` in the channel folder holds what the videos taught the channel. When the user asks for topics, the `intake` skill reads the release marks and `results.md`.

## The panel

The panel is a page in the user's browser with every style, system and custom: its picture, its clip, and what it shows well and badly. Open it with the `panel` skill, which the user can also call as `/panel`, when the user wants to see the styles, to choose between them, or to look at one. It only shows: the user still names a style in chat.

Each style keeps a short clip for that page, pressed small. `node tools/style-clip.mjs <style-id>` shoots it, and the `make-style` skill does so for a custom style. When the user asks to see a style's clip at full size, run `node tools/style-clip.mjs <style-id> --full` and show them `clip-full.mp4` from the style's folder.

## Rules for this folder

- Keep only what the system needs to run and to be used.
- An update replaces the system's own files. While you work for a user, change only `channels/` and `library/custom-styles/`.
- Everything here reaches users, so write every file, comment, and example with that in mind.
- The system works on its own and does not depend on files outside this folder.
