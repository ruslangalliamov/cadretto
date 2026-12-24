---
name: sound
description: Gets the sound effects and the music ready for a video. Use after scenes in make-video, and whenever the sounds in scene.js change.
---

# Sound

```bash
node tools/sound.mjs <project-name>
```

It reads the sound events from `scene.js` and checks them against the sound effects the video can use: the channel's, listed in `sounds/sounds.json` in the channel folder, and the video's own, listed the same way in the project. Then it makes what doesn't exist yet:

- The sound effects that the scene uses, from their descriptions in `sounds/sounds.json`. Each is made once and kept in `sounds/` in the channel folder, so later videos reuse it.
- The channel's music, made once from its description in `music/music.json`, a `prompt` and its length in `seconds`. It is kept in `music/music.mp3` in the channel folder, and every video of the channel uses it.
- The video's own, when its project has a `sounds/sounds.json` or a `music/music.json` of the same form. They are kept in the project. The video's own music plays in place of the channel's.

```json
{
  "effects": {
    "<key>": { "prompt": "What is heard, in words.", "seconds": 0.5, "feel": "What it is for" },
    "<key>": { "prompt": "A sound that goes on.", "seconds": 4, "loop": true, "feel": "What it is for" }
  }
}
```

A single sound, such as a tap or a snap, then gets its strike at the very start of its file: the quiet lead-in before the strike is cut, so the strike plays at the moment `at` names. This is done once per sound, for free, and noted as `trim` in the sound's `.json` next to it. A sound made before this was done is cut the next time this tool or the render runs. A sound that loops is left as it is.

Making them spends ElevenLabs credits the first time only. Check that the ElevenLabs plan allows commercial use of generated audio.

A channel can go without sound effects or music: its `sounds/sounds.json` lists none, or it has neither music nor a description of one. Such videos have only what is planned, such as the voice alone. The scene then has no sounds, the tool makes nothing, and that is not a problem.

A video without a voice has the channel's music only when its `direction.json` says `"music": true`: the plan decides that. A number in place of `true`, such as `1.5`, plays the music that many times louder, up to 4.

To give the channel its own music instead, put the file at `music/music.mp3` in the channel folder before the first video. The system never replaces an existing file there.

## How the music starts and ends

The music fades in over 0.6 s and out over the last 1.6 s. That is soft under a voice, but music made to hit on the first beat and to end on the last one loses both hits. `"musicFade"` in the video's `direction.json` gives the two fades in seconds, with a voice or without:

```json
{ "musicFade": [0.01, 0.2] }
```

When the music has to end on its own last beat, keep the video at least half a second shorter than the track: otherwise the track starts again.

## How loud the music plays under the voice

In a video with a voice, the mix sets the music well under the voice from what it measures, the same way for every video. `"musicLevel"` in the video's `direction.json` moves it from there: how many dB quieter (below 0) or louder (above 0) than usual, from -30 to 6. Without it, the music sits where it always does.

```json
{ "musicLevel": -6 }
```

The system has no level of its own. When the channel's `sound.md`, or the user, says how loud the music should be, turn the words into the number:

| Words | dB |
|---|---|
| "a little quieter", "slightly softer" | -3: heard side by side, not on its own |
| "quieter", "further back" | -6: clearly quieter |
| "much quieter", "barely there", "just a bed" | -9 to -12: about half as loud, or less |
| "a little louder" | 3: it still dips while the voice speaks |

A number the channel or the user gives is taken as it is. Said for the channel, it goes into every video's `direction.json`. When nobody says anything about it, leave the field out. Write the level you set into the line about sound in `choices.md`.

The render writes how the voice stands over the rest as `voiceOnTop` in `output/sound.json`: `under` is how many dB under the voice the music and the sound effects sit in the middle of the speech. A louder level never lets the rest cover the voice: the quality check fails a video where it does.

To change the level of a video already rendered, set the field and run `node tools/render.mjs <project-name> --sound-only`: it mixes the sound again and keeps the picture.

## When the channel says nothing about sound

When `sound.md` is empty, and neither the user nor the rest of the channel's sections speaks of sound, what is heard is yours to choose for this video: whether it has music and which, and what gets a sound and what stays silent. Where `sound.md` is silent on one of these, the same holds for that one.

- What the channel already has in its `sounds/` and `music/` comes first. Then look at the channel's latest videos: what they made for themselves in their projects' `sounds/` and `music/` can be copied into this project, which costs nothing and keeps the channel's sound the same.
- Describe what is missing in this project's own `sounds/sounds.json` and `music/music.json`, `prompt` and `seconds`, not in the channel folder: what is made there would hold for every video, and that is the user's to say. Describe only what this video uses.
- Music sits under the voice, so it has to leave room for it: no vocals.
- **When it can't be made,** because the account has no credits for it or its plan doesn't allow it, take the description back out of the project, and the sounds it was for out of `scene.js`, and go on. The video comes out without them. Say so at the end, and how to have them next time: credits or a plan that makes sound effects and music, or the user's own files in the channel's `sounds/` and `music/`.
- Write what you chose as the line about sound in `choices.md`.

If it stops, fix what it names in `sounds` in `scene.js` and run it again.
