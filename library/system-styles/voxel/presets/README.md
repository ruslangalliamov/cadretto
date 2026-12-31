# Presets of Voxel

Drawings worth using again. A preset is a blank: a scene copies it into its own `scene.js` and may change it. When to use one, and when to build from scratch instead, is in `style.md`, "Presets".

This folder holds the presets that come with the style. A channel's own are in `channels/<channel>/presets/voxel/`, written the same way.

## How a preset is written

One file for one thing, `<name>.js`, with a name in lowercase letters, digits, and hyphens.

- **The first lines are a comment:** what the thing is in one sentence, its size in cubes, what a scene can change in it, and the video it was first built for.
- **Then one function,** `export function <name>(style, options)`, which builds the thing with the style's tools, given as `style`, and returns the drawing. Its middle is at `x = 0`, `z = 0`, and its lowest row is row 0. The scene calls `.thing()` on it and places it. A thing with moving parts returns a list of drawings.
- **Nothing of one video in it:** no words, no numbers, no timing of a voice.

## What is here

Nothing yet.
