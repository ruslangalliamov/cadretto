# Glass Mechanism

Precise metal parts inside clear housings, in a dark studio, lit like a product film. The style is a manner of building, not a subject: a lock, a pump, a gearbox, a camera, a wheel taken apart. It has no ready things: every video models what it shows from scratch, in the manner below. It stands on the `solid` world: how to build a scene with its parts, housings, liquid, camera, and texts is in `worlds/solid/kit.md`.

| | |
|---|---|
| Mood | Calm, exact, a little luxurious: polished metal catching studio light in the dark |
| Shows well | Mechanisms of rigid parts: gears, springs, latches, pins, cams, levers, valves, up to a machine of hundreds of parts. The inside of an object through its clear housing. A thing taken apart into what it is made of. Liquid in vessels and pipes, straps of webbing, rubber seals and tyres, plastic and painted parts. Small objects enlarged until each part reads |
| Shows badly | People, hands, faces, animals, food, plants, and other soft living shapes. Landscapes, buildings, and city scenes. Data, charts, and stories told in numbers or words: there is no flat page. Bright, daylight, or playful moods: the studio is always dark. Liquid that leaves its vessel: a stream, a drop, a splash |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **Exact, as in life.** Parts have the shapes and the fit of the real thing, and move because another part moves them. A tooth meets a gap, a spring is pressed by what it holds.
- **See through it.** What hides the work is a housing, made with `shell()`: solid while the object is seen from outside, then clear glass. What does the work stays solid.
- **Every material as in life.** Steel, brass, rubber, plastic, paint: a part is made of what the real one is made of. Parts of different materials read apart, so where two parts of one metal overlap, give one of them another metal of the table below.
- **One bright color.** `accent`, lime, is the part to look at now, and nothing else in the frame is lime. A part takes it while the story is about it and then goes back to its own material. The rest is metal, glass, and quiet colors.
- **Edges catch the light.** The kit's shapes round every edge a little. That thin bright line is half of what makes the metal look real, so don't build from plain boxes.
- **A meaning keeps its color.** Red, `warn` and `ghost`, is only for an imagined part: what would go wrong, what was taken away. Turquoise, `flow`, is only for a pull or a push.
- **One thing at a time, large.** The part the voice is about takes much of the frame. Come close enough that its work can be followed.

## The base

What is the same in every video, and is never made again or changed for one video: the light, the studio, the materials, the font, and the look of every kind of text, in `look/`; the cover, in `cover/`.

- **Backdrop.** Dark graphite with a soft light behind the object and a fine grain that keeps it smooth after the apps compress the video.
- **Surface.** A matte studio floor with a soft shadow where the object touches it.
- **Housings.** Before the reveal, satin machined metal a shade darker than the parts, or the material `skin` names. As glass, clear: rounded edges catch a bright line, and the faces reflect the studio's light strips faintly, without hiding the parts inside.

### Materials

Name one as `materials.nickel`.

| Kind | Name | How it looks | Suits |
|---|---|---|---|
| Metal | `nickel` | Polished steel, the brightest metal, with one soft broad highlight | Shafts, pins, springs, blades, rims, balls |
| | `steel` | Darker machined steel | Bodies, brackets, plates, small blocks |
| | `brushed` | Satin metal with fine, soft brushing lines, as light as `nickel` | Large faces: a face plate, a cover, a door |
| | `blued` | Blued steel, nearly black, the darkest metal | Drill bits, screws, a drum, a piston, a part that light parts ride on |
| | `brass` | Pale satin brass | Gears, levers, fittings |
| | `copper` | Copper, redder than brass, with the same sheen | Wire, pipes, a second warm metal beside brass |
| | `bronze` | A dark, dull brass | Bushings, worm wheels, old fittings |
| Plastic | `plasticWhite`, `plasticBlack`, `plasticGrey`, `plasticBlue`, `plasticGreen` | Satin molded plastic with a soft coat | Cases, knobs, keys, toys, wheels, a housing before the reveal |
| Paint | `paintBlue`, `paintGreen`, `paintBlack`, `paintCream` | Enamel over metal under a glossy coat | Painted bodies: a machine, a tool, an appliance |
| Rubber | `rubber` | Dark graphite with a soft sheen, never a metal | Tyres, drive belts, hoses, seals, grips |
| Cloth | `clothBlack`, `clothGrey`, `clothNavy`, `clothOrange`, `clothWhite`, `clothOlive`; `soft`, the grey one, when none is named | Matte webbing with a herringbone weave and a darker selvage, a little sheen on the synthetic ones | `strap({ cloth: "clothBlack" })`: belts, cargo straps. As a material: a cuff, a bag, what a figure wears |
| Liquid | `water`, also when none is named | A clear cool blue, reflecting the studio strongly | `liquidLevel({ radius, liquid: "water" })`: water, coolant, anything clear |
| | `oil` | Deep amber, glossy | Oil, brake and hydraulic fluid, fuel, honey |
| | `blood` | Deep red, nearly opaque, not glowing as `warn` does | Blood, red wine, syrup |
| Roles | `accent` | A polished lime that glows a little: the crispest highlights in the frame | The part to look at |
| | `warn`, `ghost` | A red that glows a little; a see-through, unlit red | A part that stands in for a real one; a place where a part was taken away |
| | `flow` | Unlit turquoise chevrons, made by `flowMarks()` | A pull or a push |

### Text

Inter Tight throughout, white on a dark plate with a thin pale frame. Lime marks what to read first: a number, a state, the side that wins, the word being said.

| Text | Look |
|---|---|
| Captions | White over a dark shade at the bottom of the frame, the word being said in lime |
| Label | A white line and dot to the part, a plate, white words; a state word in lime under them. An imagined part's: the line and the frame in red |
| Counter, readout, scale | A plate, the number large and lime, the word white; the scale's bar fills lime |
| Measure | A white dimension line with arrowheads, a lime number and a white unit on a plate half as large again as a label |
| Step number | A lime number in a round plate |
| Big number | Lime, with white words, no plate: each sign with a dark outline and a tight shadow |
| Title, story line | White, no plate, outlined in the same way |
| Board, fact card, two sides | Plates half as large again as a label's: white words, lime numbers; the winning outcome of two sides in lime |

### Tools

The style has no tools of its own: the shapes of the kit are what it is built from. `blockGeometry`, `plateGeometry`, `rodGeometry`, `turnedGeometry`, and `springGeometry` make the parts, `shell` the housings, `liquidLevel` and `liquidColumn` the liquid. `scene.js` of the style shows them at work: a gear train, a clear box, oil that lifts a load, a wheel that comes apart.

## A style of your own from this one

Copy the style into `library/custom-styles/<id>/` and change it there, as the `make-style` skill says. What gives a video its face here is a few lines, so change these first:

| What | Where |
|---|---|
| The bright color, in all three places | `accent` in `look/look.js`: its color, and `emissive`, a darker shade of it for the glow. The same color in `look/look.css` and in `cover/cover.css` |
| The dark metal beside it | `blued` in `look/look.js` |
| The studio: its color and the light behind the object | `BACKDROP` and `SURFACE` in `look/look.js`, the ground in `cover/cover.css` |
| The plates and the font of the texts | `look/look.css`, `look/fonts/` |

Keep the accent away from the metals, from red, and from turquoise, and look at it on a part and as a word of a caption.

## Presets

A preset is a thing worth using again: a device that comes back in a channel's videos, a part modelled well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/glass-mechanism/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, model the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is modelled.** A thing with no preset is the usual case.
- **Saving is rare, and the user's to say.** Offer to save a thing only when it has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The dark studio with the video's soft light behind the object, the object lightened onto it, and the hook in Inter Tight 800, white with a soft shadow, the marked words lime.
