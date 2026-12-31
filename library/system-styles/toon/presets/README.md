# Presets of Toon

Things worth using again. A preset is a blank: a scene copies it into its own `scene.js` and may change it. When to use one, and when to build from scratch instead, is in `style.md`, "Presets".

This folder holds the presets that come with the style. A channel's own are in `channels/<channel>/presets/toon/`, written the same way.

## How a preset is written

One file for one thing, `<name>.js`, with a name in lowercase letters, digits, and hyphens.

- **The first lines are a comment:** what the thing is in one sentence, its size in units, what a scene can change in it, and the video it was first built for.
- **Then one function,** `export function <name>(kit, options)`, which builds the thing with the kit's shapes and the style's tools and paints, and returns a group that stands on y = 0. Its moving parts are in the group's `userData.parts`, and a function `pose(t)` moves them when the thing works by itself.
- **Nothing of one video in it:** no words, no numbers, no timing of a voice.

## What is here

Nothing yet.
