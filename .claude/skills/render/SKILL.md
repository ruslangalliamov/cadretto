---
name: render
description: Renders the final video with the voiceover. Use after scenes in make-video.
---

# Render

```bash
node tools/render.mjs <project-name>
```

It runs the scene checks first and stops if any fail. Then it renders the picture and mixes it with the voice, the scene's sound effects, and the music into `output/video.mp4`. This takes about a minute for a one-minute video. A video without a voice is mixed from the scene's sounds, and from the music when `direction.json` asks for it. When no sound effects or music are planned, it gets only what is, such as the voice alone.

If it stops, read the error, fix what it names in `scene.js`, `brief.json`, or `scenes.json`, and run it again. If it says sound effects aren't made yet, run the `sound` stage first.

## Only the sound changed

```bash
node tools/render.mjs <project-name> --sound-only
```

It mixes the voice, the sound effects, and the music again and keeps the picture of `output/video.mp4`, in seconds instead of a render. Use it after a change to the sound alone: `"musicLevel"`, `"musicFade"`, or, in a video without a voice, `"music"` in `direction.json`, the music file, or a sound effect's file or description. It refuses when anything the picture is made from changed since the last render, such as `scene.js`, `scenes.json`, or the voice, and names the files: then render in full. The quality check says which of the two a video that is out of date needs.
