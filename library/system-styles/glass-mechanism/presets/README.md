# Presets of Glass Mechanism

Things worth modelling once and using again. A preset is a blank: a scene copies it into its own `scene.js` and may change it. When to use one, and when to model from scratch instead, is in `style.md`, "Presets".

This folder holds the presets that come with the style. A channel's own are in `channels/<channel>/presets/glass-mechanism/`, written the same way.

## How a preset is written

One file for one thing, `<name>.js`, with a name in lowercase letters, digits, and hyphens.

- **The first lines are a comment:** what the thing is in one sentence, its size in units, what a scene can change in it, and the video it was first modelled for.
- **Then one function,** `export function <name>(kit, options)`, which models the thing with the tools of the kit, standing on y = 0 and facing +z. It returns `{ group, ... }`: the group for the scene to place, and by name the parts that move.
- **Nothing of one video in it:** no words, no numbers, no timing of a voice.

## What is here

Nothing yet.
