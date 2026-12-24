---
name: package
description: Prepares a finished video for publishing on YouTube Shorts and Instagram Reels, with a cover, ready-to-paste texts for each platform, and hashtags. Use as the last stage of make-video.
---

# Package

The user publishes by copying from `output/publish.md` and uploading `output/video.mp4` and `output/cover.jpg`. The system doesn't post anything itself. Everything they paste must be ready as it is.

## 1. The cover

Read the channel's `about.md` and `packaging.md` in full, and the files they point to for this video, such as the format named in `direction.json`. `about.md` says who the channel is for and its tone. `packaging.md` says how the channel wants its cover, its titles, its captions, and its hashtags. What the user said in chat comes first. Where neither says anything, choose what suits this topic, as "When a section is empty or silent" in `make-video` says.

Write the hook to `cover.json` in the project folder:

```json
{ "text": "Why do onions make you {cry}?" }
```

The hook is the line on the cover that makes someone tap the video. Write it the way `packaging.md` says, or, where it says nothing, the way this topic asks for, in the language of the video. Never promise what the video doesn't show. A word in braces shows in the style's accent color.

Then make the cover:

```bash
node tools/package.mjs <project-name>
```

It works only on a checked video: one made from the current files, with no failed checks in `quality-report.md` and a visual review of this render. If it refuses, do what it says, then run it again.

It puts a frame of the video under the hook in the channel's cover layout, or the system's, and keeps both inside the middle 1080x1440 part that a profile grid shows. To take the frame from another moment, add its time in seconds after the project name. "The cover" in the world's `worlds/<world>/scenes.md` says which frame it takes by default; `packaging.md` and the files it points to say which moment to use.

Open `output/cover.jpg` and `output/review/cover-grid.jpg` and check:

- The hook is easy to read and fits the cover layout. If it crowds the layout, shorten it.
- What the cover shows is whole and clear, and nothing that matters is cut off in the grid crop.
- What `packaging.md` asks of the cover holds.

## 2. The texts

Save `output/publish.md` in this form, filling in every part:

```markdown
# <the title from brief.json>

## Cover

Hook: <the hook, without braces>
Upload `cover.jpg` as the cover. `review/cover-grid.jpg` shows how it looks in the profile grid.

## YouTube Shorts

Title:

<the title, at most 100 characters>

Description:

<the caption lines>

<the hashtags>

## Instagram Reels

Caption:

<a short first line that makes people open the caption>
<the caption lines>

<the hashtags>

## Before you post

- Instagram: upload `cover.jpg` as the cover.
- YouTube: if the upload screen lets you set a thumbnail, use `cover.jpg`.
- Both: post the video file as it is, without the app's filters or added music. The video already has its own sound.
```

Rules for the texts:

- The caption lines, the hashtags, and the titles follow `packaging.md`. Where it says nothing, they are yours to choose for this topic.
- The Instagram first line is short: the Reels viewer shows only the start of a caption.
- Every fact in any text must be in `facts.md` with its source. Add it there if it's new.

## 3. The history

Add one line for the video to the channel's `history.md`, so its topics don't repeat. Make the file from `channel-template/history.md` when the channel has none. A video that is packaged again keeps its line.

```markdown
| 2026-05-14 | why-onions-make-you-cry | Why onions make you cry | <style-id> |
```

A video with `styles` in `direction.json` names them all: the frame's style first, then, after a plus sign, the styles of its settings in the order they come, each once, such as `<frame's style-id> + <style-id>, <style-id>`. Name what the finished video shows, by the styles in its `clips.json`, not what was planned.

## A video without a voice

When `direction.json` has `"voiceless": true`, one thing changes.

**The cover.** There is no moment "before the voice starts". Give `package.mjs` the time of the cover's frame, as `packaging.md` and the files it points to say. Without a time the tool takes the opening.

