# Presets of Isometric

Drawings worth using again. A preset is a blank: a scene copies it into its own `scene.js` and may change it. When to use one, and when to draw from scratch instead, is in `style.md`, "Presets".

This folder holds the presets that come with the style. A channel's own are in `channels/<channel>/presets/isometric/`, written the same way.

## How a preset is written

One file for one thing, `<name>.js`, with a name in lowercase letters, digits, and hyphens.

- **The first lines are a comment:** what the thing is in one sentence, its size in units, what a scene can change in it, and the video it was first drawn for.
- **Then one function,** `export function <name>(tools, view, at, options)`, which builds the thing with the style's tools, given as `tools`, its own zero at the point `at`. It draws on a `thing` of its own and returns it, so the scene puts it in its place among the others.
- **Nothing of one video in it:** no words, no numbers, no timing of a voice.

## What is here

Nothing yet.
