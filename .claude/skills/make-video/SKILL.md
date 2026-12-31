---
name: make-video
description: Turns a topic into a finished short vertical video. Use when the user asks to make, create, or produce a video, a reel, or a short, or gives a topic for one.
---

# Make a video

Before the first stage, check the setup: `node_modules` exists, and `.env` has `ELEVENLABS_API_KEY`. If either is missing, follow "Setup" in `AGENTS.md`. A video without a voice needs the key only when new sound effects or music are to be made for it.

Then find the channel: `node tools/channel.mjs` lists the channels and their empty sections. With none, follow "The first run" in the `channel` skill. With one, that is the channel. With several, take the one the user's words point to, and ask only when they point to none.

Run these stages in order. Each stage has its own skill. Read a stage's skill before doing that stage.

| Stage | Skill |
|---|---|
| 1 | `intake` |
| 2 | `direction` |
| 3 | `script` |
| 4 | `voice` |
| 5 | `scenes` |
| 6 | `sound` |
| 7 | `render` |
| 8 | `quality-check` |
| 9 | `package` |

Go from the topic to the finished video without stopping. Ask only when the topic is missing, or when no style shows the topic well, as `direction` says. Stop after a stage only when the user asked for that stop, in chat or in a channel's section: show the stage's result there and wait.

A video without a voice has `"voiceless": true` in `direction.json`: the user or the channel's sections decide that in `direction`. It has no `voice` stage. Run stage 4 as its skill says for such a video: the timing comes from the scene lengths in the plan, and nothing is paid for. The other stages run in the same order, and each skill says what changes.

## Rules

- The channel folder says what the channel wants at each stage, in free text: `about.md`, `ideas.md`, `story.md`, `voice.md`, `staging.md`, `sound.md`, `checks.md`, and `packaging.md`. Each stage's skill says which to read; read each one in full, with the files it points to. The block of lines marked `>` at the top of a section explains it and is not the user's words. What the user says in chat comes first, then the channel's sections, then your own choice for this video. A platform's rule or a defect check comes before a section.
- Keep the user's effort to a minimum: choose for them rather than ask.
- The system's own files stay as they are, `README.md` among them: an update replaces them. What you make goes into the channel folder, or, for a style, into `library/custom-styles/`. Whatever you download goes there too. Try-outs and other files you need only while you work go into `.work/` in this folder, which git leaves out: delete it when you are done. Write nothing outside this folder.
- Skip a stage when the user already supplied its result, such as a finished script.
- Run every command from the folder that holds `AGENTS.md`. The channel's own files live in its channel folder, `channels/<channel>/`, and all project files in `channels/<channel>/projects/<project-name>/`. The tools find a project by its name.
- If work stops, read the project folder to see what's done and continue from there.
- Show the user the finished video only after `quality-check` passes.

## When a section is empty or silent

An empty section is a normal case, and so is a section that says one thing and is silent on another. Neither stops the video or adds a question.

- **What a section says is law. What it is silent on, you decide,** for this video.
- **Decide from the topic.** There is no taste in reserve: no usual length, opening, course of the story, camera, pace, voice, or cover to fall back on. Think what this topic needs so that a viewer gets it and stays, weigh two or three different ways, and take the one this topic asks for. Two topics that differ should come out as different videos.
- **An example is a form, not a suggestion.** What a skill, a world's files, or a starter scene shows as an example says how a thing is written down, not what to choose.
- **Stay the same channel.** Before deciding, read `choices.md` of the channel's latest videos, up to three, in their project folders. Where they decided the same thing, and it suits this topic, decide the same way, so the channel's videos look like one channel's. What stays the same is the decision, such as the voice, the length, or how the camera moves, not the words or the course of the story: those are each video's own, unless a section says otherwise. A channel's first video has nothing to look at.
- **Write it down as you go.** At each stage, add what you decided to `choices.md` in the project: one line per section, what you chose and why in a few words.

```markdown
# What I decided

- **Story:** <the choice>, because <what in the topic asked for it>.
```

- **A section asks for what the style can't do.** Say so in one line and do the nearest thing the style can.
- **A section goes against a platform's rule or a defect check.** The rule or the check holds. Say so in one line.
- **Never write a choice into a section.** Only the user's word does that, through the `channel` skill.

## When the video is done

Tell the user where it is, say what you could not check, and offer changes through `revise`. When the video's style was made for it, tell them about the style too, as `make-style` says.

Then, when `choices.md` has anything in it, list it under "What I decided for you": one line for each section, in the user's language and plain words. Ask one question: "Should I record this, so the next videos are like this one? All of it, some of it, or none." On a yes, write what they named as the `channel` skill says. On no answer, write nothing and don't ask again about this video.
