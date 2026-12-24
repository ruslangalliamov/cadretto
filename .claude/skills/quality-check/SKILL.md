---
name: quality-check
description: Checks a rendered video for defects before the user sees it. Use after render in make-video, and after every revision.
---

# Quality check

```bash
node tools/check.mjs <project-name>
```

First it checks that the video is made from the project's current files: the voice from the current words, voice, and language, the word timing from that voice, the clips that follow the voice from its words as they stand, and the video from the current scene, labels, timing, and sounds. If something changed after the render, it stops, names what changed and what to run, and leaves `quality-report.md` as it was. Run what it names, then check again.

Then it checks that the project's copies of the stage, the world, and the style's look are as they were made, that each clip shot by `tools/clip.mjs` is the file `clips.json` records and stands in its place, and it checks the file, the sound levels, that music and sound effects are mixed in as the channel's sounds plan them, and the scene checks. It also saves review sheets in `output/review/`. Each sheet holds 8 frames, and `quality-report.md` lists their times.

1. Fix every failed check.

   When the music and sound effects drown the voice, the check names the seconds. Find the sound events at those seconds in `sounds` in `scene.js`, lower their `volume` or move them off the words, then render and check again.
   A warning that a clip was shot on an older system is not a defect: the clip plays as it was shot. Tell the user. When they want it in the style as it is now, shoot it again with `--again`, as the warning says, and render again only when the tool says the clip changed.
2. Open every review sheet and look at it.
3. Check each scene against "Looking at the frames" in the world's `worlds/<world>/scenes.md`, the world named in the style's `style.json`. A scene shown by a clip is checked against the list of its own style's world too. Check it as well against the channel's `checks.md`, read in full, and the checks of the files it points to for this video, such as the format named in `direction.json`. An empty `checks.md` adds nothing: the video is then checked for defects only, not against a taste of your own.

4. The independent review ran before the render, in `scenes`. Don't hand the video to the reviewer again. When you show the video, tell the user what the reviewer found, what you fixed, and what is left. After a revision the user asked for, run the review again only if the user asks for it, before the render, as `scenes` says.

5. Send anything broken in steps 1 to 3 back to `scenes`, render again, and repeat those steps.

Don't show the user a video that hasn't passed.

## A video without a voice

When `direction.json` has `"voiceless": true`, the plan stands where the voice stood. The top lines of `script.md` say what the video is for, and each scene's `visual` in `scenes.json` says what it shows.

- `check.mjs` checks the timing against the scene lengths in the plan, and that the scene's sounds are in the mix. The review sheets show each scene as it starts, in its middle, and as it ends.
- In step 3, the points about the voice give way to the plan: each scene shows what its `visual` says, and what the top lines of `script.md` call the reason for the video is on screen at its moment.
- A sheet can't show sound. Read `sounds` in `scene.js` beside the frames: every sound belongs to something that happens in the video, and it sounds when that happens, as the channel's `sound.md` and the plan ask.
- Hold the video to the plan and to the channel's sections, not to a scheme of your own. No labels or a fixed camera is not a defect by itself.
- When the check says the video is silent as planned, tell the user that it has no sound and why.
- You can't hear the video, and sound is half of it. When you show it, say plainly that nobody has listened to it yet, and ask the user to watch it once with sound.

## Visual review

Write what you looked at under the `## Visual review` heading of `quality-report.md`, in place of the line that says it isn't written yet:

- One row per scene with the result of each point above, including the channel's checks.
- Every warning you left, and why.
- Last, under the heading `### Independent review` and with nothing else under it, a numbered list with one item for each problem in `review.md`, in its order. Each item starts with `**Fixed.**` only if you changed the video for it, and with `**Left.**` otherwise, also when the problem proved wrong or the facts settled it; then a sentence or two on what you did or why. When the reviewer found no problems, one line saying so.

The review is about one video: the video build named at the top of the report. `check.mjs` keeps it while the video stays the same. After a new render it moves the review under `## Earlier visual review` and asks for a new one, so write it again after each render. `package` makes no cover until the review of the current render is written.

## What you can't check

You see still frames, not motion, and you can't hear the voice. The numbers say only that the voice is louder than the rest, not that the video sounds right. When you show the video, tell the user that you checked frames, timing, loudness, and the voice over the rest, and ask them to watch it once with sound.
