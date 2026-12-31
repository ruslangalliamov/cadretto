# Clay

Anything modelled by hand from plasticine, on an animator's table under a warm lamp. The style is a manner of making, not a subject: a person, an animal, food, an organ, a thing cut open, a place, a gadget, a number. It has no theme and no ready things: every video models what it shows from scratch, in the manner below. It stands on the `solid` world: how to build a scene with its parts, figures, housings, camera, and texts is in `worlds/solid/kit.md`.

| | |
|---|---|
| Mood | Warm, close, and handmade. It turns playful or serious with the poses, the faces, and the colors the video picks |
| Shows well | People and animals, whole, with a face that changes. Food. The body: organs and soft living shapes. Simple things cut open, so that the layers and what goes on inside read. Trees, hills, small places built like a set. What squashes, stretches, swells, grows, boils. Simple gadgets with a large chart, a chat, or a few words on the screen. Large simple mechanisms: a gear, a lever, a spring |
| Shows badly | Exact mechanics: small teeth, thin edges, tight fits, threads. Every edge is round and a little uneven, and parts under about 0.1 units melt together. Real metal, chrome, and glass: metal is clay with a gleam, and a clear housing looks like a boiled sweet. A hand close up: it is a mitten with a thumb, with no fingers. A face larger than half the frame: two beads, a lump, and a roll, no speech and no fine feeling. A real person's likeness. Real steam, smoke, fire, hair, and splashes: they are lumps of clay. Dense program windows and small print. Night and cold moods: the lamp is always warm. A row of more than four or five people, or a wide city, in the tall frame |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **Pressed, not built.** Model a thing from balls, rolls, and slabs with `clay()`, which presses them into one piece. Every form is round and stout: make a leg, a rim, a handle thicker than in life. The kit's `blockGeometry`, `turnedGeometry`, and `rodGeometry` are for a plain piece with a large `bevel`.
- **One color, one piece.** Clay isn't painted. A spot, a stripe, an eye, a button is a piece of its own, pressed on so that it stands out a little. A thing is two to four colors.
- **One main thing, large.** What the voice is about takes most of the frame's width. A part that matters is never thinner than 0.08 units at the usual distance of about 22.
- **The marks of the hands.** Every material already has fingerprints, soft lumps, and the broad press of a thumb: don't draw them. A groove of a modelling tool, for fur, hair, bark, or grass, is `comb()` in `folds`. The marks are read from the piece's own shape and size, so scale a piece as a whole.
- **Cut open.** A thing is cut with a wire: `half()` or `wedge()` in `cut`. Its wall shows as thick as it is, 0.15 units or more, in its own color; what is inside stands in clear colors against it. Cut what lies deeper a little farther back, so that no two cuts lie in one plane.
- **Movement in steps.** A clay film holds each pose for a moment: take the time for what moves through `step(t)`, 10 poses a second, and 15 for a walk or a fast hand. The camera and the texts move smoothly. When a thing's place changes, its fingerprints shift a little by themselves, as if it was touched again.
- **Clay gives.** A thing that starts, lands, or is hit is pressed out of shape for a moment and comes back: `knead()` with `squash()`. A small thing gives more than a heavy one. What stands still stands quite still.
- **What has no edge.** Steam, smoke, foam, a cloud, a crown of leaves is lumps, `puff()`, that swell, shrink, and are taken away. Fire and what is hot is `hot`. A bubble is a small smooth ball of `ice`.
- **What flows.** Water and other liquids are the only wet, glossy things in the frame.
- **A place.** The table and the wall are always there. A place is a set on the table: a thick sheet of colored clay with an edge that shows, and on it a few large things. Don't fill the frame.
- **People and animals.** People are the figures of the kit, with a pose and a face. An animal is modelled for the scene: a body, a head, and each leg and the tail as pieces that turn on their own joints; its eyes are two balls of `ink`.
- **A meaning keeps its color.** `accent`, yellow, is the part the voice is about now. `warn` and `ghost` are for what is imagined, `flow` for a force.

## The base

What is the same in every video, and is never made again or changed for one video: the light, the wall and the table, the clays, the people, the font, and the look of every kind of text, in `look/`; the cover, in `cover/`.

- **Backdrop.** A wall of grey-green clay smeared flat by thumbs, lighter round the subject; low in the frame it turns into the oat clay of the table. On the frame a cover is cut from it is one plain color.
- **Table.** A slab of oat clay with thumb presses, which takes the parts' own shadows. Every solid part casts and takes shadows by itself.
- **Light.** A warm lamp high on the left, the soft light of a room, and a cool window on the right that lines the shaded side. It is brightest round (0, 1, 0): for a thing farther than about 5 units away, move `lights.key.target.position` there.
- **Lens.** A frame is drawn 64 times and averaged: soft shadows and a gentle focus. What is far from the point in focus blurs a little; words on a screen need the focus on them.

### Clays

Name a material as `materials.red`, or give its name to `clay()`.

| Kind | Names | Suits |
|---|---|---|
| Plain | `steel`, an oat color, `white`, `cream`, `sand`, `brown`, `ink`, `rubber`, `off` | The quiet body of things, stands, cables, eyes. `off` is what is switched off, spent, or past |
| Color | `red`, `coral`, `orange`, `pink`, `wine`, `plum`, `lilac`, `denim`, `blue`, `sky`, `ice`, `teal`, `mint`, `leaf`, `moss` | Everything else. Dense and a little muted; none is a meaning by itself |
| Clay with a gleam | `silver`, `gold`, `copper` | What is metal in life |
| Skin and hair | `fair`, `tan`, `umber`, `dark`; `ginger`, `grey`, and the browns | People and animals |
| Light and heat | `hot`, `lit` | A heater, an ember, a flame; a lamp, a lit window. For a part that heats up, `clone()` `hot` and change its `color` and `emissiveIntensity` |
| Cloth | `soft`, and any clay above by its name | `strap({ cloth: "denim" })` presses a check into it |
| Liquid | `water`, the style's own, `milk`, `oil`, `blood`, `slime`, `dirty` | `liquidLevel({ radius, liquid: "oil" })`. A body of liquid modelled with `clay()` takes the material `liquid`, `milk`, `oil`, `blood`, `slime`, or `dirty`. `oil` is also honey, tea, and fuel |
| Roles | `accent`, `warn`, `ghost`, `flow` | As the kit says: the part in question, an imagined part, a part taken away, a force |

A housing from `shell()` is oat clay when closed, or the clay `skin` names, and clear as a boiled sweet after the reveal.

### People

A round head, a stout body, rolled limbs, mitten hands. `figure({ kind: "person", skin, top, hair, cut, wear })`:

| `wear` | What |
|---|---|
| 0, 1 | A jumper; a shirt with short sleeves |
| 2, 3 | A dress; dungarees |
| 4, 5 | A coat; a coat and a bobble hat |
| 6, 7 | Short sleeves and a cap; a jumper and a beard |

`face(name)` shows one of six: `calm`, the first, `glad`, `sad`, `cross`, `shock`, `asleep`. One is taken off and the next pressed on in one frame, as in a clay film: let the pose change on the same beat. A scene can give faces of its own, as the kit says. A robot is the world's, in round lumps of white, sky, or yellow clay.

### Screens

The style shows screens and window cards: a chat, a chart, a number, a few lines. The page is pale clay, its bars and bubbles are tiles with a thick lower edge. Keep the page small, `pixels` about 520 for a phone 2.3 units wide, so that the words are large, and one thing on it at a time.

### Text

One font, Shantell Sans, as if each letter was cut by itself. It has Latin with accents and Cyrillic, and no Greek, Vietnamese, or Asian scripts.

| Text | Look |
|---|---|
| Captions | Cream words over a veil of the wall; the word being said is dark on a yellow tile |
| Label, measure | A pale clay tile with a rolled edge on a cream line; numbers and a state word in terracotta. An imagined part's: a red edge |
| Counter, readout, scale | A larger tile, the number large and terracotta; the scale's bar fills yellow |
| Step number | A round yellow button |
| Big number, title, story line | Cream letters with their thickness, standing off the wall; numbers yellow |
| Board, fact card, two sides | Tiles; the side that wins has its outcome in terracotta, the other is grey |

### Tools

A scene finds these in `kit.style`. They are for modelling, and hold no things. Shapes are in units of the scene, `at` and `c` are `[x, y, z]`, and turns are in degrees.

| Name | What it does |
|---|---|
| `clay(material, shapes, { soft, cells, dent, folds, cut })` | A piece: the shapes pressed together in one color, as a mesh. `soft`: how softly they join, 0.12. `cells`: how fine it is, 72; a small plain piece needs 24 to 40, a large one with thin walls 100 to 120. `dent`: how uneven the hand left it, 0.03 |
| `ball(c, [rx, ry, rz])`, `limb(a, b, ra, rb)` | An egg; a round limb from `a` to `b` with a radius at each end |
| `roll(points, r)` | A sausage through points, smooth between them. A point may carry its own radius, `[x, y, z, r]` |
| `block(c, [w, h, d], round)`, `slab(outline, depth, round)` | A block; a flat outline `[[x, y], …]` with a thickness: a plate, a gear, a leaf |
| `lathe(outline, round)`, `ring(y, radius, tube)` | An outline `[[radius, y], …]` turned round the y axis: a pot, a bottle; a ring lying flat |
| `curve(points, closed)` | A smooth outline through points, for `slab` and `lathe`. A point given twice stays a corner |
| `own(f, low, high)` | A shape by its own distance function, in a box |
| `put(shape, at, turn)` | The shape moved and turned |
| `hollow(shape)` | The shape taken out of what comes before it in the list: a hole, the inside of a pot |
| `half(toward, at)`, `wedge(from, to)` | For `cut`: everything past a plane is gone; a slice round the y axis is gone, 0 toward +z and 90 toward +x |
| `comb({ along, pitch, deep })`, `dents(deep, size)`, `folds(a, b)` | For `folds`: grooves of a tool; soft hollows; several together |
| `puff(seed, { r, balls, flat, at })` | The shapes of a lump of steam, foam, cloud, or leaves, for `clay()`. A large `soft`, 0.9, makes it smooth |
| `step(t, rate)` | The time the pose of now is held at |
| `knead(t, from, to, much)` | How far a thing that goes from rest at `from` to rest at `to` is pressed now |
| `squash(thing, k, size)` | Presses a thing standing on its own y = 0: `k` above 0 down and out, below 0 up and in |
| `sculpt(shapes, options)`, `noise(x, y, z)` | The geometry alone; a steady smooth noise |

Model every piece once, in `createWorld`. A piece used many times, such as a bubble or a tuft of grass, is one geometry in many meshes. `scene.js` of the style shows the tools at work.

## Presets

A preset is a thing worth using again: an animal that comes back in a channel's videos, a thing modelled well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/clay/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, model the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is modelled.** A thing with no preset is the usual case.
- **Saving is rare, and the user's to say.** Offer to save a thing only when it has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The plain grey-green wall, the thing on it, and the hook in Shantell Sans as cream clay letters, the marked words yellow.
