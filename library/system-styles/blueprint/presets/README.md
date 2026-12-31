# Presets of Blueprint

Drawings worth using again. A preset is a blank: a scene copies it into its own `scene.js` and may change it. When to use one, and when to draw from scratch instead, is in `style.md`, "Presets".

This folder holds the presets that come with the style. A channel's own are in `channels/<channel>/presets/blueprint/`, written the same way.

## How a preset is written

One file for one thing, `<name>.js`, with a name in lowercase letters, digits, and hyphens.

- **The first lines are a comment:** what the thing is in one sentence, its size in pixels of the frame, what a scene can change in it, and the video it was first drawn for.
- **Then one function,** `export function <name>(tools, ctx, options)`, which draws the thing with the style's tools, given as `tools`, about its own zero, `0, 0`. The scene puts it where it stands, and sizes and turns it, with `place`. `options.p` says how much of it is drawn, from 0 to 1.
- **Nothing of one video in it:** no words, no numbers, no timing of a voice.

## What is here

Nothing yet.
