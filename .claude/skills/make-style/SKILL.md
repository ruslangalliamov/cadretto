---
name: make-style
description: Makes a custom style from a look the user describes, changes one, or brings one up to date after an update. Use when the user asks for a look no style has, such as "2D animation in pixel art", when direction finds no style that shows the topic, when the user wants a style changed, and when tools/styles.mjs, tools/new-project.mjs, or tools/clip.mjs says a style is behind or fails its check.
---

# Make a style

A style is how the picture looks. It shows as much as the user asked for: a style asked for one kind of video is made for that kind, and a style asked for anything is made wide. A style made for the user is a custom style: it lives in `library/custom-styles/`, which an update never touches.

A style is a manner, not a set of things. It says how anything it is for gets drawn, and a video draws what it shows from scratch in that manner. A style with ready people, houses, or gadgets inside makes every video show those.

1. **Settle the look, and what it is for.** Take both from the user's words and from what they brought, such as a picture. What they left open, decide by what the video has to show. Don't add people, places, or things the user didn't ask the style to show.
2. **Pick the world by what has to be shown.** `flat` is a page: drawn pictures, characters, charts, numbers, words, program windows. `solid` is 3D: things with volume, how parts fit and move, a camera that goes round them.
3. **Read what the style must give:** "What a world expects from a style" in `ARCHITECTURE.md`, and the notes at the top of `worlds/<world>/world.js`. Then read a style of the same world in full, `library/system-styles/pixel/` for `flat` or `library/system-styles/clay/` for `solid`: its files show how a style is written, not what to choose.
4. **Write the files** into `library/custom-styles/<style-id>/`. The id is in lowercase letters, digits, and hyphens, and no other style has it.

| File | What it holds |
|---|---|
| `style.json` | `id`, `name`, `version` (`1.0.0`), `status` (`draft`), `feel`, the look in one line, and `world` |
| `style.md` | The style's card: see [The card](#the-card) |
| `look/look.js`, `look/look.css` | The base: the look of the picture and its texts, and in `builders` the tools a scene draws with, such as an edge, a shade, a cut, a texture. A tool makes a stroke or a surface, never a finished thing |
| `presets/README.md` | How a preset of this style is written. Copy it from the style you read in step 3, and change the names and the measures to this style's |
| `look/fonts/` | The fonts, `fonts.css`, and the license of each |
| `cover/cover.css` | The cover's font and colors |
| `scene.js` | A starter scene that shows the look on what the style is for, drawn with the style's tools. What it draws stays in it: it is an example, not a part of the style |

5. **Check it:**

```bash
node tools/styles.mjs check <style-id> --record
```

   It finds what is missing, and saves a frame of the starter scene: it names the file. Look at that frame and fix what looks wrong: it must show what the user asked for. When everything passes, it records in `style.json` which versions of the stage and the world the style works with, so an update can tell when it needs a change.

6. **Shoot its clip for the library:**

```bash
node tools/style-clip.mjs <style-id>
```

   The panel plays the clip of every style, `clip.mp4`, over its still, `sample.jpg`: "What the panel shows of a style" in `ARCHITECTURE.md`. The tool shoots the starter scene for 10 seconds and saves both files in the style's folder, the still being the clip's first frame. That is enough for a new style. For a clip that shows the style at its best, write its own scene as `clip/scene.js` in the style's folder, as a system style has, and shoot again: make it end where it starts, since the clip plays in a loop, and look at stills of it with `--frames` before it is shot.

## The card

`direction` picks a style by its card, and every scene is drawn by it, so it is written in plain words, in this order:

1. **What it is.** One paragraph: the manner, what the style is for, and its world. In the flat world, say how its pictures are made: as a drawing, one `custom` element over the whole grid, or from the ready elements.
2. **A table:** the mood, what it shows well, and what it shows badly. Be honest about the last: for a style made for one kind of video, that is everything else.
3. **The manner.** The rules that make two videos look like one style: the line, the light, the colors and how many, how large the main thing is, how a thing is cut open, the ground, how things move, what has no edge. Leave out what the style is not for.
4. **The base.** What is the same in every video and is never drawn again: the colors by name, the texts, and the tools, each with what it does.
5. **Presets.** Where they are and when to use one, as in the style you read.
6. **The cover.**

**Presets** are things worth using again, and a style starts with none. Only when the user asks for a thing that comes back in every video of the style, such as a hero of their own, draw it as a preset in the style's `presets/`: an update never touches a custom style, so leave out of its card the line of a system style that says never to save there. A drawing worth keeping later goes into the channel's folder, `channels/<channel>/presets/<style-id>/`, on the user's yes, as the card says.

## What to hold to

- **Only the style's own folder.** The world, the stage, the tools, the system styles, and `README.md` are the system's, and an update replaces them. What a world can't draw, a scene draws with the tools in the style's `builders`.
- **Fonts with a license to use them,** such as the SIL Open Font License, with all the letters of the language of the user's videos. Download them straight into `look/fonts/`, and put the text of the license beside them. Try-outs go into `.work/` in the system's folder, never outside it.
- **The style is not the video.** What belongs to one topic, and every thing drawn for it, stays in that video's `scene.js`.
- **As narrow as it was asked.** A style made for one kind of video stays that way: its card, its look, and its starter scene are about that kind. Widen it only when the user asks.

## While its first video is made

The video's scene often shows what the style still needs: a tool, a color, a rule of the manner. Change the style in its own folder, never the copy in the project. Then take the new look into the project: the video's scene stays as it is.

```bash
node tools/new-project.mjs <project-name> <style-id> --restyle
```

Before the video is shown, run the check with `--record` once more.

## What to tell the user

With the finished video, or with the starter scene's frame when the user asked for the style alone, in a line or two: what the style was made for, that it is saved as `<name>` in `library/custom-styles/<style-id>/`, and that a video in any of their channels can be made in it when they name it, as far as the style shows its topic. When the channel has no style of its own, ask whether to make this one the channel's, in the same question as the other choices. On a yes, write it as the `channel` skill says.

The style stays a `draft` until the user says they like it or makes it a channel's. Then set `status` to `ready`.

## Changing a style

- **A custom style.** Change it in its folder, raise `version`, and run the check with `--record`. Videos already made keep the look they were made with. When the look changed, shoot its clip again, so the library shows the style as it is: `node tools/style-clip.mjs <style-id>`.
- **A system style.** Copy its folder into `library/custom-styles/` under a new id, name it so in `style.json`, and change the copy.

A style made earlier may keep ready drawings in `builders`. It works as it is: leave them there unless the user asks to change how the style is made.

## Bringing a style up to date

After an update `node tools/styles.mjs` may say a style is behind, and what to change in it. Read what it points to, change the style so that it looks as it did, raise its `version`, and run the check with `--record`. Look at `sample.jpg` before and after. Leave the projects alone: each keeps its own copy of the world and the look.
