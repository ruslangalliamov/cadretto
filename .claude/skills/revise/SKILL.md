---
name: revise
description: Applies the user's changes to a finished video. Use when the user asks to change a video that already exists.
---

# Revise

1. Work out what the change touches. When it touches the sound alone, `render --sound-only` mixes it again over the picture already made, as `render` says:

| Change | Redo |
|---|---|
| Picture only | Edit `scene.js`, then `render` |
| A clip in a window | Shoot it again with `tools/clip.mjs`, as the world's `scenes.md` says under "Clips", or replace its file in `composition/clips/`. Then `render`, unless the tool says the clip came out the same |
| The style of one setting, in a video with several | Edit its line of `styles` in `direction.json`, write the clip's scene for the new style's world, and shoot it with `tools/clip.mjs`. Look at the seams on both sides of it with `node tools/preview.mjs <project-name> --seams`, then `render` |
| Post title | Edit `brief.json`, then `package` |
| Cover hook | Edit `cover.json`, then `package` |
| Caption, hashtags | Edit `output/publish.md`. Check new facts in `facts.md` |
| Label text | Edit `labels` in `scenes.json`, then `render` |
| Words | Edit `scenes.json`, compare the script as "Next to the earlier videos" in `script` says, then `voice` and `render`. Keep each mark on the right words, and check that labels and claims in `scene.js` still match |
| A pause in the voice, or a scene without words | Edit `{pause 2}` in the `text`, or `seconds` of the scene, in `scenes.json`, then `voice`, which costs nothing here, and `render`. Check that what happens in the silence in `scene.js` still fits it |
| Voice | Edit `direction.json`, then `voice` and `render` |
| In a video with clips that follow the voice: the words, the voice, or a pause | After `voice`, `node tools/clip.mjs <project-name> --moved` shoots again the clips whose words moved, and leaves the rest. Until then `render` stops and names them |
| Sound effects | Edit `sounds` in `scene.js`, then `sound` and `render` |
| In a video without a voice: how long a scene runs, or the order of scenes | Edit `seconds` or the order in `scenes.json`, then `node tools/timing.mjs <project-name>` and `render`. Check that the camera, labels, claims, and sounds in `scene.js` still land on their moments |
| In a video without a voice: music on or off | Edit `"music"` in `direction.json`, then `sound` and `render --sound-only` |
| The music starts or ends too softly, or too sharply | Set `"musicFade"` in `direction.json`, as `sound` says, then `render --sound-only` |
| In a video with a voice: music louder or quieter | Set `"musicLevel"` in `direction.json`, as `sound` says, then `render --sound-only` |
| Channel music | Replace `music/music.mp3` in the channel folder, then `render --sound-only`. Every later video uses it too |

   When the world's `worlds/<world>/scenes.md`, for the world in the style's `style.json`, says what a change touches in that world, read that too: in the flat world, a number the voice says lives in the voice, in the scene, in its claim, and in `facts.md`.

2. Change only what the user asked for.
3. Run `quality-check` again before showing the result. If a change still needs a stage you didn't run, it stops and names the stage.
4. After a new render, run `package` again, so the cover shows the new picture. It keeps `cover.json` and `publish.md`. After `render --sound-only` the picture is the same: the cover stands, and the visual review of the picture stays in `quality-report.md`.
5. When you show the result, ask about what the user asked to change: "Only here, or always?" One question for all of it, naming each change in a few words. On "always", write it into the channel's section as the `channel` skill says. On "only here", or on no answer, write nothing.

   Don't ask when the user has already said which, when the section says it already and the video missed it, or when the change fixed a defect, such as a text over another text, a sound out of time, or a wrong fact: a defect is never right.

6. When a change replaces something in the project's `choices.md`, bring that line up to date.
