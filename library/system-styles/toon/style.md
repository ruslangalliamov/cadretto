# Toon

A cartoon with volume, as in a children's picture book about how things work. The style is a manner of modeling and coloring, not a subject: a machine cut open, an organ, an animal, a person, a house and the ground under it, a gadget, a number. It has no theme, no cast, and no list of things it can show. Every video builds what it shows from scratch, in the manner below. It stands on the `solid` world: how to write a scene is in `worlds/solid/scenes.md`, and what the world gives in `worlds/solid/kit.md`.

| | |
|---|---|
| Mood | Friendly, clear, and light: serious enough to explain, never stern |
| Shows well | A thing cut open and how it works: the cut is pale and clean, and each part inside has its own bright color. The body, a house, and the ground in section. Places, people, and animals as simple round figures. Liquids, steam, bubbles. Amounts as large numbers and bars. One main thing at a time, large |
| Shows badly | What a thing is made of: steel, plastic, and paint differ by color and one patch of light, wood and stone have no grain. Real light, reflections, and depth of air: there are none. Grave subjects: a mourner at a grave looks like a toy, and very dark things lose their shades and lines. Fine work of the fingers: a hand is a mitten with a thumb. A likeness: up close a face stays a few marks, and from the side its far eye and mouth slide to the edge. Clear glass: it is a pale pane with a line at its round sides only, so cut a thing open instead |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **Round and simple.** A thing is a few large soft shapes with round edges. Leave out what doesn't help to know it: no screws, seams, or small print unless the video is about them. Bodies of animals, clouds, crowns of trees, organs are one `blob`, not a heap of balls. Thick beats thin: a wire is at least 0.12 units across in a frame 13 units high.
- **Flat tones.** A color comes in three flat tones, light, middle, and shade, with a hard edge between them. The base does it from the light. No blends, textures, noise, glow, or gloss, and no materials of your own: a scene takes the style's paints.
- **The ink line.** Every thing has a dark line round it and thinner ones between its parts. The film draws them where one part ends and the next begins, so a scene never draws them. Meshes that are one thing to the eye go through `one()`, and the line between them is gone.
- **Cut open.** The cut faces the viewer. Its face is flat, far paler than the thing, the same tone everywhere; the hollow behind it is light too. The parts inside stand whole, a little in front of the cut, in the brightest colors of the frame, each its own. Never fill an inside with grey or dark.
- **A color means one part.** Two parts side by side never share a color. Big bodies are calm or warm, small working parts bright. `accent` is only for the part the voice is about now.
- **Ground.** One calm light field for a scene, with an even floor and a flat shadow. Nothing in the background but what the scene is about; a place is two or three large things, such as a strip of ground and a tree. A new scene may take another field.
- **The light side.** The sun is high on the left, in front. Turn a face, and the side that matters, to the left or to the viewer: a face turned to the right is in shade.
- **Movement.** Clear, with a little spring: a thing comes, goes a bit past its place, and settles, `settle`; a soft one is squashed when it lands, `squash`. A machine runs evenly. One thing moves at a time, and what stands still is still.
- **Steam, smoke, foam, bubbles, clouds.** Solid white balls with a line, `puffs`, that grow and shrink away. Never a haze.
- **Fire and light.** Flat bright shapes, `lit` and `hot`, without shades.
- **People and animals.** A large head on a small soft body, a clear pose, a face of a few marks. They read best whole or from the waist up, turned a third to the viewer. Keep hands to simple work: hold, point, push, carry.
- **Words.** All words, numbers, charts, and labels are the world's and the stage's own, in the style's font. A label stands on empty ground beside the thing, on the side of its part, so its line crosses as little as it can. Words on a drawn thing are its live screen, `screen()`, or leave them out.

## The base

What is the same in every video, and is never made again or changed for one video: the tones, the line, the light, the paints, the people, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Paints.** Names in `kit.materials`. Every one has the three tones.

| For | Names |
|---|---|
| Anything | `red`, `orange`, `yellow`, `lime`, `green`, `teal`, `sky`, `blue`, `navy`, `violet`, `pink`, `white`, `cream`, `sand`, `wood`, `brown`, `grey`, `slate`, `ink` |
| Growing things and the ground | `leaf`, `grass`, `soil`, `clay`, `rock` |
| A body | `flesh`, `bone`; skin `skin`, `tan`, `umber`, `cocoa`; hair `hair`, `ginger`, `blond` |
| Cloth | `soft`, `cloth`, and `webbing(name)` for a strap in any paint |
| Smooth hard stuff, with a patch of light | `steel`, `brass`, `copper`, `enamel`, `rubber` |
| The part the voice is about | `accent`, coral, with a patch of light |
| Flat, without tones | `lit`, `hot`; `steam` is white with one pale shade; `print` for marks; `display` for a screen's glass |
| Marks | `flow` for force marks, violet; `warn` and `ghost` for what is wrong or imagined |

**Liquids.** `water`, `oil`, `blood`, `milk`, `coffee`, `slime`: a name for `cutLiquid`, `bent`, and the world's `liquidLevel` and `liquidColumn`.

**Grounds.** `ground(name)` in `update()`, on every frame of a scene that changes it: `sky`, the default, pale blue over green; `cream`; `mint`; `blush`; `lilac`. The cover has one of its own.

**People.** The world's `figure()`, in the style's shapes. Skin 0 to 3, light to dark; `top` 0 to 7: yellow, teal, violet, pink, sky, green, white, red; `hair` 0 to 4: brown, ginger, blond, black, grey; `cut` `"short"`, `"bun"`, `"long"`, `"none"`; `legs` and `shoes` take any paint. Faces: `calm`, `happy`, `effort`, `surprised`, `worried`. A robot's `body` 0 to 3: steel, teal, yellow, white.

**Text.** Fredoka for Latin letters, with accents, and Rubik for Cyrillic ones, a little plainer beside it. Other scripts are not there. Don't set a font or a size of your own.

| Text | Look |
|---|---|
| Big number | Yellow digits with a thick ink edge that stands a little lower, a white note under them |
| Title, story line | White words with the same edge |
| Captions | Up to four words at once, white with the ink edge; the current one yellow, the ones to come pale |
| Labels | White pills with an ink border and an ink line to the part |
| Boards, cards, scales, counters | White cards with an ink border and a hard ink edge below; the side that wins is yellow |
| Step numbers | Yellow rounds |
| A live screen | White page, ink words, sky bars with an ink border, the marked one coral |

**Tools.** A scene finds these in `kit.style`. They are for building, and hold no things.

| Name | What it does |
|---|---|
| `blob(parts, { blend, detail })` | A geometry: one soft body of balls, bones, and curves that flow into one another. Parts: `{ at, r, turn }`, `{ from, to, r }`, `{ along: [[x, y, z, r], …] }`; `cut: true` takes one away. It is worked out once: build it outside `update` |
| `tube(points, { r })` | A geometry: a round rod along a smooth curve; a point may carry its own `r`, `[x, y, z, r]` |
| `one(mesh, …)` | Makes several meshes one thing: no line between them. The first keeps the name, so add it to the scene first |
| `opened(profile, { material, round, mouths, whole })` | A turned thing, such as a pot, a bulb, a tank, cut in half along its axis. `profile` is the outline of its wall as `[radius, y]`; `mouths` leaves the wall open where a spout joins |
| `sliced(shape, { depth, material, round })` | Any flat outline with depth, cut on its front: a tooth, a wall of a house with its rooms as holes, a casing |
| `slab({ x, z, top, layers, holes })` | Earth or a wall in layers, cut on its front, with waving lines between them and shafts |
| `bent(points, { inner, outer, taper, material, liquid })` | A bent pipe, vein, or root cut along its length; `.fill(share)` fills it from its start |
| `cutLiquid({ inside, liquid })`, or `{ width, depth, liquid }` | Liquid in a thing cut open; `.fill(height, { wave, at })` sets its level and how it runs |
| `puffs({ path, count, size, spread, material, seed })` | Steam, smoke, foam, bubbles along a path; `.run(travel, on)` from the time |
| `settle(from, to, t, over)` | How far a move has come: quick, a little past its end, and back |
| `squash(object, k)` | Stretches a thing by `k` and keeps its volume |
| `section(material)`, `lining(material)` | The paint of a cut face, and of the hollow behind it, for a shape of your own |
| `seeded(n)` | Random numbers, the same every time |

Every cut stands in the plane z = 0 of the thing's own space and faces the viewer; the thing is behind it. Keep the camera within about 25 degrees of straight on, so the inside is seen. Where a second cut thing joins the first, such as a spout to its pot, join their bodies with `one(a.userData.body, b.userData.body)`, and let it start right at the first one's inner wall.

`scene.js` of the style shows them at work: a kettle cut open, a walk past a tree, a phone with a chart.

## Presets

A preset is a thing worth using again: a figure that comes back in a channel's videos, a machine built well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/toon/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, build the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is built.** A thing with no preset is the usual case. Build it in the manner above. The same goes for the three pictures of `scene.js`: they show the manner, and are no stock to take things from.
- **Saving is rare, and the user's to say.** Offer to save a thing only when it has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The thing in its ink line on one plain pale blue ground, and the hook in Fredoka: white with a thick ink edge, the marked words yellow. On the frame a cover is cut from, `ground` does nothing: the base paints the plain ground itself.
