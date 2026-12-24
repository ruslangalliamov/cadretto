---
name: make-style
description: Makes a custom style from a look the user describes, changes one, or brings one up to date after an update. Use when the user asks for a look no style has, such as "2D animation in pixel art", when direction finds no style that shows the topic, when the user wants a style changed, and when tools/styles.mjs, tools/new-project.mjs, or tools/clip.mjs says a style is behind or fails its check.
---

# Make a style

A style is how the picture looks, for any video and any channel. A style made for the user is a custom style: it lives in `library/custom-styles/`, which an update never touches.

1. **Settle the look.** Take it from the user's words and from what they brought, such as a picture. What they left open, decide by what the video has to show.
2. **Pick the world by what has to be shown.** `flat` is a page: drawn pictures, characters, charts, numbers, words, program windows. `solid` is 3D: things with volume, how parts fit and move, a camera that goes round them.
3. **Read what the style must give:** "What a world expects from a style" in `ARCHITECTURE.md`, and the notes at the top of `worlds/<world>/world.js`. `library/system-styles/glass-mechanism/` shows how the files are written, not what to choose.
4. **Write the files** into `library/custom-styles/<style-id>/`. The id is in lowercase letters, digits, and hyphens, and no other style has it.

| File | What it holds |
|---|---|
| `style.json` | `id`, `name`, `version` (`1.0.0`), `status` (`draft`), `feel`, the look in one line, and `world` |
| `style.md` | The style's card, as a system style's: its mood, what it shows well and badly, its look, its texts, its cover, and the drawings it gives a scene. `direction` picks styles by this card, so write honestly what it shows badly |
| `look/look.js`, `look/look.css` | The look of the picture and its texts. Drawings that any video can use go into `builders` |
| `look/fonts/` | The fonts, `fonts.css`, and the license of each |
| `cover/cover.css` | The cover's font and colors |
| `scene.js` | A starter scene that shows the look, for any topic |

5. **Check it:**

```bash
node tools/styles.mjs check <style-id> --record
```

   It finds what is missing, and saves a frame as `sample.jpg` in the style's folder. Look at that frame and fix what looks wrong. When everything passes, it records in `style.json` which versions of the stage and the world the style works with, so an update can tell when it needs a change.

## What to hold to

- **Only the style's own folder.** The world, the stage, the tools, the system styles, and `README.md` are the system's, and an update replaces them. What a world can't draw, the style draws in its `builders`.
- **Fonts with a license to use them,** such as the SIL Open Font License, with all the letters of the video's language. Download them straight into `look/fonts/`, and put the text of the license beside them. Try-outs go into `.work/` in the system's folder, never outside it.
- **The style is not the video.** What belongs to one topic stays in that video's `scene.js`.

## While its first video is made

The video's scene often shows what the style still needs. Change the style in its own folder, never the copy in the project. Then take the new look into the project: the video's scene stays as it is.

```bash
node tools/new-project.mjs <project-name> <style-id> --restyle
```

Before the video is shown, run the check with `--record` once more.

## What to tell the user

With the finished video, in a line or two: the style was made for this video, it is saved as `<name>` in `library/custom-styles/<style-id>/`, and any video in any of their channels can be made in it when they name it. When the channel has no style of its own, ask whether to make this one the channel's, in the same question as the other choices. On a yes, write it as the `channel` skill says.

The style stays a `draft` until the user says they like it or makes it a channel's. Then set `status` to `ready`.

## Changing a style

- **A custom style.** Change it in its folder, raise `version`, and run the check with `--record`. Videos already made keep the look they were made with.
- **A system style.** Copy its folder into `library/custom-styles/` under a new id, name it so in `style.json`, and change the copy.

## Bringing a style up to date

After an update `node tools/styles.mjs` may say a style is behind, and what to change in it. Read what it points to, change the style so that it looks as it did, raise its `version`, and run the check with `--record`. Look at `sample.jpg` before and after. Leave the projects alone: each keeps its own copy of the world and the look.
