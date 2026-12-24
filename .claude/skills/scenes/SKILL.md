---
name: scenes
description: Builds the animated picture for a video from the chosen style, and has it reviewed before the render. Use after voice in make-video, or after the timing of a video without a voice.
---

# Scenes

1. Read the style's `style.json` and its `style.md` in full, in `library/custom-styles/<style>/` or `library/system-styles/<style>/`: how the picture looks. `world` in `style.json` says how the picture is drawn: read that world's `worlds/<world>/scenes.md` in full too, and the files it points to, such as the solid world's `kit.md`. It says how to write and check a scene in that world, and its steps hold alongside the ones below. When `direction.json` has `styles`, the video shows some of its places in other styles, as clips: read the same files for each of those styles, and "Clips" in the flat world's `scenes.md` for how a clip is made and put in its place.
2. Read the channel's `staging.md` in full, and every file it points to for this video, such as the format named in `direction.json`. It says how the channel wants its picture: the camera, the pace, what to show and what to light up. What the user said in chat comes first. Where neither says anything, choose what suits this video, as "When a section is empty or silent" in `make-video` says.
3. Write `composition/assets/scene.js`. Use the `visual` notes in `scenes.json`, and the `counterpoint` of a scene that has one, and the word times in `timing.json`. A picture in another style, which a flat video plays as a clip, is shot first with `tools/clip.mjs`, as "Clips" in the flat world's `scenes.md` says. A clip that shows a scene of the voice is shot with `--from`, so its own scene has the words: time what happens in it from `mark(...)`, as here.
4. Mark the words the picture reacts to, such as `{cam}`, in the `text` of `scenes.json`. Marks cost nothing and need no new voiceover. Time every move, text, and claim from `mark(...)`. In a scene without words, or in a `{pause 2}`, nobody speaks: take the time from `beat(...)` of that scene, or from the end of the mark before the pause, and show what its `visual` says. The captions leave the frame for a scene without words, and in a long pause a moment after the last word.
5. Add a sound in `sounds` for each event the channel's `sound.md` and the plan ask for, from the channel's sound effects in `sounds/sounds.json` in the channel folder. Where the sections say nothing about sound, plan it yourself, as "When the channel says nothing about sound" in the `sound` skill says. A single sound strikes right at its `at`, so put `at` on the moment the event happens, not earlier to make up for the file. When neither the channel nor the video lists sound effects, the scene gets none.

## A video without a voice

When `direction.json` has `"voiceless": true`, nothing is spoken. The plan in `script.md` and `scenes.json` stands where the voice stood, and "A video without a voice" in the world's files, such as the solid world's `kit.md`, says what the world gives such a video. The steps above change like this:

- **Time.** There are no words and no marks. Take a scene's time from `beat(...)`, and the moments inside it from what happens in the picture.
- **Opening.** Open the way the plan says.
- **Music.** The mix has music only when `direction.json` asks for it. The plan decided that, so leave it as it is.
- **When the picture departs from the plan.** Building can show that a planned view doesn't work, such as a thing that hides what the scene is about, or that the model differs from what the plan assumed. Then build what works, and bring the plan up to date: the scene's `visual` in `scenes.json`, the lines of `script.md`, and the rows of `facts.md` that changed. The checks and the review hold the frames to the plan, so the plan has to say what the video shows.

The world's `scenes.md` says what else changes in its world.

## Check your work as you go

```bash
node tools/preview.mjs <project-name>
```

It runs the scene checks and the engine's own check, then captures each scene just after it starts and at its middle. When nothing changed since the checks last passed, it repeats their answer instead of running them again. To capture other moments, pass the times in seconds:

```bash
node tools/preview.mjs <project-name> 12.4 13.1
```

Fix every error. What the checks report is listed in the world's `scenes.md`.

Read every warning. The tool marks the ones that come with every video as expected: the sound is added after the picture is rendered. Fix the rest, such as a label that leaves too soon, or explain in `quality-report.md` why you left it.

Then open the contact sheet and the frames it lists, and, in a video that changes its style, `preview/seams.jpg`, as "Clips" in the flat world's `scenes.md` says. Fix these before moving on:

- What "Looking at the frames" in the world's `scenes.md` lists.
- What the channel's `checks.md` asks of the frames, and the checks of the files it points to for this video.
- The picture doesn't show what the voice is saying at that moment, or, in a scene with a `counterpoint` in `scenes.json`, what the counterpoint says the viewer sees.

In a video without a voice, hold each frame against the plan where a list names the voice or the narration: a scene shows what its `visual` in `scenes.json` says, and opens the way the plan says.

## What the apps cover

```bash
node tools/overlay.mjs <project-name>
```

The scene checks already stop a text or caption under the apps' buttons and text. These sheets are for the picture: frames of the scene with red areas where Instagram Reels and YouTube Shorts put theirs, in `output/review/overlay-instagram.jpg` and `output/review/overlay-youtube.jpg`, with more sheets such as `overlay-instagram-2.jpg` when there are more than 8 frames. Without times it takes the opening and the middle of every scene; pass times in seconds to add other moments. The thing the narration points at may not sit under a red area. A thing can pass under one for a moment, the thing being explained cannot.

## Independent review

Once the checks pass and the frames are fixed, hand the video to the `reviewer` agent with only the project name, such as "Review the video in the project <project-name>". Don't tell it what you changed or what you think of the video: it judges from frames of the scene alone, the way a viewer would. It writes `review.md`, which compares every phrase of the voice with the picture, or, without a voice, every scene with the plan. Wait for it to finish before you go on, and don't end your turn while it works: a session run without a chat window stops what is still running in the background soon after its turn ends.

The review runs once per video, before the render, and you fix what it found in one round:

- Fix every Must fix. If you are sure one is wrong, leave it, and say why in the report, as `quality-check` asks.
- Fix a Worth fixing when it is quick.
- Run `preview.mjs` again until its checks pass, and look at the frames you changed. Don't hand the video to the reviewer a second time.

If you can't start a separate agent, follow `.claude/agents/reviewer.md` yourself, and say in `quality-report.md` that the review wasn't independent.
