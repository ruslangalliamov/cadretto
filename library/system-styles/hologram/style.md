# Hologram

A thing as a schematic made of light, standing in the dark: thin cold glowing lines, see-through faces, and what is inside showing through the shell. The style is a manner, not a subject: a machine, an organ, a gadget, a network, a person as a diagram, a number. It has no theme and no list of things it can show. Every video builds what it shows from scratch, in the manner below. It stands on the `solid` world: how to build a scene is in `worlds/solid/kit.md`.

| | |
|---|---|
| Mood | Cool, exact, a little of the future: a projection hanging in a dark room |
| Shows well | How a thing is built, seen through its shell. A thing opened into its layers. Devices and technology. The body as a schematic, with one organ alight. Networks and links. A flow, a charge, a heat inside something. One number or one small chart on a screen |
| Shows badly | The real look of a thing: wood, metal, skin, and fabric are all the same light, told apart only by hue and form. Warm, homely, and living themes: an animal or a tree reads, but as a cold model of one. People close up: the face has a brow and a nose and no eyes or mouth, the hands are mittens with finger lines, and joints show a line, so a feeling is only a pose. Food. Many things at once: about ten parts in one shell read, twenty overlap into a tangle. Places: there is no room, sky, or daylight, only a floor. More than four faces one behind another: deeper ones are not drawn |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **One main thing, large.** It takes 60 to 90% of the frame's width, with empty dark around it.
- **See through it.** A thing is a shell with its parts in it, not a block. Build the inside: that is what the style is for. What has nothing worth seeing inside stays a plain body.
- **One hot part.** The thing the video is about now burns: `ember`, warm, or `accent`, white. One at a time, and small beside the rest: about a tenth of the thing. All else is cold. It shines through what stands in front of it, so it can be deep inside.
- **Cold hues tell parts apart, no more.** Ice is the body; blue, teal, and violet are for parts that touch one another. Two or three hues in a thing. Give a hue a meaning in a video and keep it.
- **Simple forms with clear outlines.** Light draws ends and folds, so a thing is known by its silhouette. Round the folds of soft things; leave out bolts, texture, and ornament that would only add lines.
- **Join what is one.** Shapes pushed into one another show their ends inside. Press them into one with `clay`, or make a group one body with `joined`.
- **The floor is barely there.** A faint grid that gives the ground and the scale. A thing stands on it, or, as a network or an organ does, hangs over it or without it.
- **Movement.** A thing comes up line by line from its foot, `appear`. Then it turns slowly, opens into layers, `apart`, or a part of it warms up, `burn`. Slow and even, as a projection turns, with no bounce.
- **Things without an edge.** Steam, smoke, and breath are lumps of `mist`: many soft round ones that grow and thin out.
- **Layers.** Turn the opened thing 35 to 45 degrees from the front, and leave a gap of about half its width between layers, so each shows beside the one before it.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's font. A screen on a part holds a number, a chart, and short captions: leave a free column at each side, as the starter's phone does. A screen hides what is behind it.

## The base

What is the same in every video, and is never made again or changed for one video: the light, the hues, the materials, the font, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Light.** Things give their own light: there is no sun, no shadow, and no reflection. The ground is a deep blue black, a little lighter in the middle. Bright lines and hot parts have a glow. All of it stays sharp: there is no blur by distance. When the scene gives its `scale`, the floor's finest cell is ten centimetres or a doubling of it.

**Materials.** `kit.materials`, by name.

| Material | How it looks | Suits |
|---|---|---|
| `steel` | Ice-blue light, see-through, with fine level lines | The body of a thing, and any part with no other name |
| `blue`, `teal`, `violet` | The same in another hue | Parts beside the body |
| `dim` | Fainter ice | What is there but doesn't matter: a base, a cable, links |
| `pale` | A lighter, fuller body | Chips, shoes, an animal, a bubble |
| `dark` | Nearly black, with an outline | A hole, a lens, a screen that is off |
| `clear` | Clear glass, both walls | A wall or a skin that `shell()` doesn't suit |
| `ember` | Warm orange heat | The part to look at: heat, charge, a heart |
| `accent` | White heat | The part to look at, when warmth would mislead |
| `lit`, `flow` | Light itself | A lamp, a spark; force marks |
| `warn`, `ghost` | Red, full or empty | A part that stands in for a real one, or is wrong; where a part was taken away |
| `soft` | Blue, no hard folds | Webbing, a cushion |
| `leaf` | Thin teal | Leaves, a crown, grass |
| `skin`, `hair` | Pale; blue | A person |
| `mist` | Light with no edge | Steam, smoke, cloud |

**Choices.** Where things differ in life, pick by name. They are hues, not the real colors.

| Kind | Names |
|---|---|
| Liquid | `water`, blue, the one a scene gets without a name; `pale` for a clear or thin one; `teal` for a coolant, a fuel, or a chemical; `violet` for an oil, blood, or a syrup |
| Cloth | `cloth`, `clothBlue`, `clothTeal`, `clothViolet`, `clothPale` |
| Shell | `shell(geometry, parent, { hue })`: `ice` by default, or `blue`, `teal`, `violet`, `pale` |

**People and robots.** `figure()` gives a plain, well-built mannequin about seven heads tall. `top` is a number or a cloth's name: 0 ice, 1 blue, 2 teal, 3 violet, 4 pale. `wear` is what it has on: 0 long sleeves, 1 short sleeves, 2 long sleeves and wide knee shorts. `cut` is the hair: `short`, `bun`, `long`, or `none`; `hair` its material: 0 blue, 1 dark, 2 pale. A body as a schematic is a figure with `skin`, `top`, `legs`, and `shoes` all `"clear"` and `cut: "none"`, and its organs built inside. Keep a person at half the frame's height or smaller, whole, in a pose that tells the story. An animal is built with `clay` and `joined`: a trunk with the head in one piece, then legs and a tail that swing.

**Text.** One font, Exo 2, with the Latin letters of English and of European languages with accents, and Cyrillic. No Greek, Vietnamese, or other scripts.

| Text | Look |
|---|---|
| Number, title | White-hot, with a cold glow, no plate |
| Label | A line of light to a bright point on the part, a plate of dark glass with a hairline edge, pale words |
| Counter, readout, board, cards | The same plates; numbers white, a winning side warm |
| Imagined part's label | The same in red |
| Captions | Pale over a dark shade; the current word white with a glow, the words to come dim blue |
| Screen | Black glass; numbers white, bars blue, the marked bar orange |

**Tools.** A scene finds these in `kit.style`. They build and move, and hold no things.

| Name | What it does |
|---|---|
| `clay(shapes, { soft, cells, folds, cut })` | One skin over shapes pressed together, for anything of soft form: an animal, an organ, a spout on a pot. `soft`: how far they run together; `cells`: how fine, 40 to 110; `folds(x, y, z)` pushes the skin in or out; `cut(x, y, z)` above 0 cuts it away |
| `egg(at, radii)`, `cap(from, to, r0, r1)`, `hollow(shape)` | Shapes for `clay`: a ball or an egg, a limb with round ends, a shape taken away. A shape may carry a `soft` of its own |
| `noise(x, y, z)` | A smooth random number from 0 to 1, for `folds` |
| `tube(points, r0, r1, { segments, around, foot })` | A pipe, a wire, a branch, a tail along points, with round ends. `foot: true`: its first end is flat, to stand on something |
| `joined(group)` | Makes a group of shapes one body: ends inside one another don't show |
| `appear(what, t, at, over)` | A part, or a list of them, comes up from its foot to its top: lines, then faces, then all its light |
| `apart(parts, { along, gap, open, from })` | Opens a thing into its layers: each part goes along the way by its place in the list. `open` from 0 to 1 |
| `burn(part, how, hot)` | Warms a part up from its own light, 0, to `"ember"` or `"accent"`, 1 |
| `tuned(name, { hue, cover, fill, rim, line, … })` | A material of the style with some of its shares changed, when no named one fits. The shares are listed in `look/look.js` |
| `HUES` | The style's colors by name |

`scene.js` of the style shows them at work: a kettle seen through, a person with a dog by a tree, a phone opened into its layers.

## Presets

A preset is a thing worth using again: a figure that comes back in a channel's videos, a thing built well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/hologram/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, build the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is built.** A thing with no preset is the usual case. Build it in the manner above.
- **Saving is rare, and the user's to say.** Offer to save a thing only when it has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The thing of light on a plain near-black ground, without the floor's grid, and the hook in Exo 2, heavy and pale with a cold glow, the marked words warm. One thing, large, with its hot part alight: at the size of a thumbnail the lines thin out, and the hot part is what is seen.
