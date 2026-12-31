---
name: voice
description: Creates the voiceover and word timing for a video, or sets the timing of a video without a voice from its plan. Use after script in make-video.
---

# Voice

This stage spends ElevenLabs credits, so the script must be final first.

```bash
node tools/voice.mjs <project-name>
```

The tool saves `audio/voice.mp3` and `timing.json`, and sets the timing of every scene and the length of the video. Running it again costs nothing while the words, the voice, and the language stay the same. If an earlier save was cut off halfway, it sees that the audio and its word timing don't match and makes the voice again.

The voice service sometimes times a word on the pause next to it. The tool finds such words in the recording, moves them to where they are said, and prints how many.

Check the printed scene lengths against what the channel's `story.md` and `staging.md` say about pace, or, where they are silent, against the pace you chose. If a scene is too short or too long for it, fix the split in `scenes.json` and run the tool again.

New label text or new marks in `scenes.json` don't need this tool. Previews and renders pick them up on their own. If the spoken words change, they do: previews and renders stop and say so. So they do after a change to a `{pause 2}` or to a scene without words, as "Silence" in the `script` skill describes them. That run costs nothing: the recording stays, and only the timing is written again. A new voice in `direction.json` or a new language in `brief.json` needs this tool too: renders stop until it runs.

## A video without a voice

When `direction.json` has `"voiceless": true`, there is nothing to record. Set the timing from the plan instead:

```bash
node tools/timing.mjs <project-name>
```

It writes `timing.json` from each scene's `seconds` in `scenes.json`: when every scene starts and ends, and how long the video is. It costs nothing.

Run it again whenever a scene's length changes, or a scene is added, removed, or moved: previews and renders stop until it runs. A change to what a scene shows doesn't need it.
