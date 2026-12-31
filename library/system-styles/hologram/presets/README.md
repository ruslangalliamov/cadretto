# Presets of Hologram

Things worth using again. A preset is a blank: a scene copies it into its own `scene.js` and may change it. When to use one, and when to build from scratch instead, is in `style.md`, "Presets".

This folder holds the presets that come with the style. A channel's own are in `channels/<channel>/presets/hologram/`, written the same way.

## How a preset is written

One file for one thing, `<name>.js`, with a name in lowercase letters, digits, and hyphens.

- **The first lines are a comment:** what the thing is in one sentence, its size in units, what a scene can change in it, and the video it was first drawn for.
- **Then one function,** `export function <name>(kit, options)`, which builds the thing from the kit's shapes, the style's materials, and the tools in `kit.style`. It returns `{ group, pose }`: a `THREE.Group` that stands on y = 0, and, for a thing that moves, a function that sets it for a moment.
- **Nothing of one video in it:** no words, no numbers, no timing of a voice.

## What is here

Nothing yet.
