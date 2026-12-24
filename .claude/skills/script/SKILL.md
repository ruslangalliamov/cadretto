---
name: script
description: Writes and fact-checks the script and scene plan for a video, or the plan alone for a video without a voice. Use after direction in make-video.
---

# Script

1. Read the channel's `about.md` and `story.md` in full, and every file they point to for this video, such as the format named in `direction.json`. `about.md` says what the channel is about, who it is for, its tone, and its language. `story.md` says how the channel builds its videos: the shape of the story, the length, the tone, and how strict to be with facts. What the user said in chat comes first. Where neither says anything, choose what suits this topic, as "When a section is empty or silent" in `make-video` says: the length, the opening, the course of the story, and the tone are yours to choose then. An example in a section shows an effect: its words don't go into the script, unless the section asks for exactly those words.
2. Research the topic on the web. Follow the fact rules below.
3. When `direction.json` has `"voiceless": true`, the video has no voice. Follow [A video without a voice](#a-video-without-a-voice) instead of steps 4 to 9.
4. Write the script for the ear, the way `story.md` says.
5. Split it into scenes. Each scene is one idea the picture can show. Write each scene's `visual` as the channel's sections say, the opening most of all; where they are silent, by what this topic needs. Then decide for each scene, as [Text on the picture](#text-on-the-picture) says, whether it needs a text on the picture. Last, hold the scenes to the style, as [The settings of the story](#the-settings-of-the-story) says.
6. When what the picture must show depends on how things move or fit, settle it with a short calculation now, while the script can still change.
7. Check the length by the word count: a length the user asked for comes first, then what `story.md` says, then what the topic needs. Keep the video under three minutes: past that, YouTube no longer treats it as a Short.
8. Save three files:

`scenes.json`:

```json
{
  "scenes": [
    { "id": "hook", "text": "The exact words spoken in this scene.", "visual": "What the viewer sees." }
  ]
}
```

When a scene's picture is meant to show something other than its words, adding to them or arguing with them, give the scene a `counterpoint`: in a sentence, what the viewer sees in place of the words, and what the gap should tell them. Such as `"counterpoint": "The voice says the wheel turns forward; the viewer sees it roll backward while the car plainly drives forward."` The reviewer holds every phrase of the scene to it. Without one, it holds the picture to the words, and a gap between them is a problem. Whether a video's picture argues with its voice is for the user, the channel's sections, and the story to say. A counterpoint may argue with the voice, never with `facts.md`.

`script.md`: the full script as plain text.

`facts.md`: a table of each factual claim, its source link, and whether it's confirmed.

The voice can also be silent for a while, as [Silence](#silence) says.

9. Compare the script with the channel's earlier videos, as [Next to the earlier videos](#next-to-the-earlier-videos) says.

## The settings of the story

`direction` picked the style by the topic, before there was a story. Now the scenes are there, so see whether that style can show every setting the story goes to: where it happens, how large or small it is, and when. A setting is where the story is, not a place of the frame where a text stands.

1. **A style that was named stays.** When the user, `about.md`, or `channel.json` named one style for this video, leave it, and skip the rest: a setting it shows badly is told the nearest way it can. When they named several to pick from, look only among those. When the user or the channel's sections ask for several styles in one video, such as a new one wherever the story goes to another setting, go to point 4 and do it the way they say, even when one style could show it all. When they only allow it, go on to point 2.
2. **Hold each scene's `visual` to the style's `style.md`,** to what it says the style shows well and shows badly. It is a problem when the style can't show a setting, or when the viewer wouldn't get it there. That another style would look nicer is not. When every setting shows, nothing changes.
3. **Look for another one that shows them all.** `node tools/styles.mjs` lists the styles, each with a line on what it is. Read those, then the `style.md` of the ones that may fit. When one shows the whole story, the video takes it:

```bash
node tools/new-project.mjs <project-name> <style-id> --restyle
```

   It changes the style in `direction.json` too, and works until the picture is built.
4. **When no one style does, take several.** Each setting the first style can't show goes to a style that can. The video then has a frame: a flat style, one whose `style.json` says `"world": "flat"`. It draws the captions, the words and numbers on the picture, and the cover, the same from the first second to the last. The settings are clips over the whole of it, each in its own style, of any world. So `style` in `direction.json` names the frame's style: pick one whose captions read over all the settings, and change to it with `--restyle`. When the library has no flat style, the video can't have several: it stays in one style, the settings it shows badly are told the nearest way it can, and you say so in one line when you show the video. Add the settings beside it, as `styles`, each with its `place`, the setting:

```json
{
  "style": "<the frame's style-id>",
  "styles": [
    { "style": "<style-id>", "place": "Where the story is", "scenes": ["hook", "end"], "why": "What it shows that the others can't." }
  ]
}
```

   Every scene stands in one line of `styles`, unless the frame itself shows it. A style has one line for each setting it shows. How many styles a video has, and how often they change, is for the channel's sections to say. Where they are silent, the story says it: the picture changes its style where the setting needs it. What goes from setting to setting, such as a thing, a person, or a color, stays itself in every style: write in each `visual` how it looks, so the viewer knows it again.

When you show the finished video, say which style it is in, and, when it has several, give a short table: the setting, its scenes, its style, and why. At a stop the user asked for, show it there. A style you changed or added is a line in `choices.md`.

## Next to the earlier videos

Don't read the scripts of earlier videos before writing: what you have just read finds its way into the text. Once the script is saved, run `node tools/repeats.mjs <project-name>`. It shows how this script and the channel's latest ones open and end, and under them what this one says again word for word.

1. Read the sheet. Name for yourself what this script does again: the same words, or the same move in other words, such as the way it opens, the turn it takes next, or the way it closes. The counts find only the same words.
2. Decide by the channel's sections whether to change it or keep it. A repeat is not a fault by itself: a channel may want its videos to open or close alike. Where the sections say nothing about it, keep it. An everyday turn of phrase in the counts is not a repeat: don't reword it to clear the list. Open the script of the video it points to, though: a whole passage may be told the same way there.
3. After a change, save the files and run the command again.
4. When you show the finished video, tell the user in one line that the script was compared with the earlier videos, what you changed, and what still repeats. At a stop the user asked for, say it there. Where the command had nothing to compare with, say nothing.

## Silence

In a video with a voice, the picture can have moments of its own, with nobody speaking. There are two ways to ask for one in `scenes.json`:

```json
{
  "scenes": [
    { "id": "ask", "text": "Which one falls first? {pause 2} Neither.", "visual": "What the viewer sees, in the pause too." },
    { "id": "drop", "seconds": 3, "visual": "What happens while nobody speaks." }
  ]
}
```

- **A pause,** `{pause 2}` in a scene's `text`: the voice is silent for that many seconds between the two words. Where it already rests that long, nothing changes: a pause can't make a rest shorter. At the start of a scene's text, the scene opens with the silence. At the end of the last scene, the picture runs on that long after the last word.
- **A scene without words:** no `text`, and `seconds`, how long it runs. It can stand first, last, or between any two scenes.

Whether a video has any silence, where, and how long is for the channel's sections to say, and, where they are silent, for you to decide by the topic. Say in the scene's `visual` what happens in it. In `script.md`, write each one where it comes, such as "(pause, 2 s)", so the user sees it before the voice is made. Count it into the length. Changing a pause or a scene without words later costs nothing: the words are not recorded again.

## A video without a voice

Nothing is said, so there is no script. The plan says what the viewer sees and hears, and `story.md` and the files it points to say how to decide that.

1. Do what they ask before any planning. Write at the top of `script.md` what this video is for and how you chose to show it, in two or three lines.
2. Plan the scenes the way they say. A scene is one thing to look at. For each scene write what the viewer sees, what happens, what sounds, and how long it runs. Then decide for each scene, as [Text on the picture](#text-on-the-picture) says, whether it needs a text on the picture. Last, hold the scenes to the style, as [The settings of the story](#the-settings-of-the-story) says.
3. Check everything the plan shows against `facts.md`. When it depends on how things move, settle it with a short calculation now, while the plan can still change.
4. Save three files:

`scenes.json`:

```json
{
  "scenes": [
    { "id": "open", "seconds": 3.5, "visual": "What the viewer sees and hears in this scene." }
  ]
}
```

`script.md`: the plan as plain text: the opening lines, then the scenes in order.

`facts.md`: a table of each factual claim, its source link, and whether it's confirmed.

If the plan wants music, add `"music": true` to `direction.json`. Without that line the video has no music.

## Text on the picture

`stage/` can put many kinds of text on the picture besides the captions. In the solid world a label can carry a word for the state the part is in, a counter, a readout, or a step number, or be a measure, and the picture can carry a big number, a board, a scale, a title, a story line, a fact card, or two sides; in a style whose `style.md` says it shows screens, a device can carry a live screen, a chat or a program's window timed by the voice, and a message can stand on a window card over the picture; other worlds say which they draw. The files of the style's world say what each one draws and what it needs, such as the solid world's `kit.md`. None of them is required. The channel's `staging.md` may say which it wants and when; where it says nothing, decide for each scene whether the picture needs a text to tell what it can't show alone.

Where a scene needs one, ask for it in the scene's `visual`: name the part and what its text shows, such as "the valve's label reads Closed, then Open", or the text and its number, such as "a big number: 100,000 keys". Some kinds need facts before the picture is built:

- A readout of speed in metres per second, and a measure, need the object's real size: write it in `facts.md` as a fact with its source, such as "bearing 6205: 52 mm across the outer ring". Turns per minute need no size.
- A big number is a fact the voice says, and each line of a fact card is a fact: write them in `facts.md` with their source and confirm them, as you would a line of the voice.
- For a slowed movement, write in the scene's `visual` how many times slower than in life it runs.
- A story line's words go in the scene's `visual`.

## Fact rules

- Every factual claim goes in `facts.md` with its source. How many sources a claim needs is for `story.md` to say; where it doesn't, use reliable ones and more than one for a key claim.
- A claim can follow from confirmed facts without a source of its own, such as what would happen without the trick, or what a simpler version of the object would do. Mark it "Reasoned" in `facts.md`, list the confirmed facts it rests on, and show it as imagined in the video.
- Remove or soften any other claim you can't confirm.
- Never invent numbers, names, or dates.
- For health or money topics, keep to well-established facts and avoid advice.

Go on to the next stage without waiting. Show the user the script or the plan and wait for approval only when they asked for that stop, in chat or in a channel's section.
