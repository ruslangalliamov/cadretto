# Scenes in the solid world

Read this when the style's `style.json` says `"world": "solid"`. A solid picture is 3D parts, a camera that moves around them, and a floor for them to stand on. This file holds what the `scenes`, `quality-check`, and `package` skills and the reviewer leave to the world. Everything else in those skills holds. How to build a scene with the kit, what `scene.js` returns, and every kind of text the stage draws is in `kit.md` next to this file: read it in full too.

## Writing the scene

1. **Compute moving parts from each other** instead of animating them by hand. You can add modules next to `scene.js`, such as a solver for how the parts move. When parts must cover an area together or stack without touching, such as overlapping blades, check that with a short calculation before you build the picture. For a shape the kit doesn't make, follow "Shapes the kit doesn't make" in `kit.md`.
2. **Keep things out of sight until their moment** with `reveal`, as `kit.md` says, when the plan opens on something hidden.
3. **Text on the picture.** The stage draws many kinds of text: a label on a part, which can carry a state word, a counter, a readout, or a step number, or be a measure between two points; and texts in their own place in `texts`: a big number, a board, a scale, a title, a story line, a fact card, and two sides. What each one draws, what it takes from the scene, and where it stands is in `kit.md`, under "Places" and the sections after it. Which ones this video shows, when, and where is your choice for it; the channel's `staging.md` may say what it wants. Every word goes in `labels` in `scenes.json`. A measure and a readout of speed need the scene's `scale`, from the object's real size in `facts.md`; a big number's value and each line of a fact card are facts in `facts.md`; a board that says how slow the picture runs takes it from `slow`; a scale's `value(t)` reads the pose, never the clock; each half of two sides names its thing in `part`.
4. **Claims.** Add a claim for each state the narration describes, such as a part that is out, locked, or turned. Test where the parts are, not a flag of your own calculation: for a part that is caught or held, test that it rests against the part that holds it.
5. **Parts.** List every moving part in `parts`, so the checks catch parts passing through each other.
6. **Screens.** A device whose screen matters to the story, such as a laptop with a chat or a phone with a message, gets a live screen with `screen()`, in a style whose `style.md` says it shows screens: its window is made of the flat world's ready elements and timed by marks. A message or a notification the viewer reads as itself, not on a thing, is a window card in `texts`. Hold what the voice says the screen shows with `claimShows`, and bring the camera close while the viewer reads it. See "Screens and window cards" in `kit.md`.
7. **Slow motion.** If the scene shows a movement slower than it runs in life, as a slow-motion close shot of a fast part does, say how much slower in `slow`. A readout then shows the real speed, and a board says it. No check can tell that a movement is slowed, so this is on you.

## A video without a voice

- **Camera.** The style gives a camera that eases from one held view to the next and a camera that travels without stopping. A camera that stays fixed is a choice too. Take what the plan asks for in each scene: none of them is the default.
- **Texts.** Add the labels and other texts the plan asks for. Where each stands and when it comes on is yours to choose; a label covers neither the part nor the motion the scene is about. The captions' place is free in this video: a story line stands there unless it names another place.
- **Claims.** Add a claim for each state the plan shows, such as a part that is caught, lifted, or let go, and for each count or ratio the plan states, such as a wheel that turns once while another turns four times.

## What the checks report

Fix every error. The scene checks report:

- A claim that is false, and when.
- A label that points outside the picture, or two labels that cover each other.
- A label with no text in `scenes.json`.
- A state word, a counter's word, or a readout's unit with no text in `scenes.json`.
- A part in a state its label doesn't list.
- Two plates of counters or readouts that cover each other, or a plate that reaches the captions.
- A readout that shows 0 all the time: the point it follows doesn't go round the axis, or doesn't move.
- A readout of speed or a measure in a scene with no `scale`, or a `scale` that isn't a number above 0.
- A measure without its second anchor or its unit's word, whose two ends are at one point or meet on screen, or with an end or its line outside the picture or over the captions.
- A big number without its value, a board line with `{n}` and no number, or a board that says how slow the picture runs where `slow` doesn't slow it, or slows it by more than one number.
- A text in its own place that is too wide for its place, reaches the captions, or covers another text, and a label that has no room beside a big number or a board.
- A text or a plate in a place the frame doesn't have, such as the captions' place in a video with a voice.
- A step number that isn't a whole number from 1, or a chain of steps that doesn't count 1 to n, each once, or whose numbers come on out of order.
- A scale with no `max` or no `value(t)`, or whose value runs past `max` or below 0.
- A story line in the captions' place that meets a plate or the big number at the bottom of the frame.
- A fact card with no lines.
- Two sides without a `part` for each half, or with a thing standing in the other half.
- A counter or a readout that shows another number than the voice says in the label's `says`, or isn't on screen then.
- A `slow` that isn't a number above 0 or a list of stretches `{ from, to, times }` that don't overlap.
- A mark that `scene.js` uses but `scenes.json` doesn't have.
- Two parts passing through each other, and when.
- Words printed on a part with no text in `scenes.json`, or that don't fit their sheet.
- A screen or a window card in a style without a look for screens, an element of one that the flat world wouldn't take, and a claim about one that can't be read at its moment: out of the frame, turned or facing away, or with capital letters under 20 pixels tall.

It also warns about two solid faces in one plane, which flicker, about parts built from plain three.js boxes, extrusions, or cylinders, and about an object that floats above the surface or sinks into it (a figure by its shoes and body, so a long skirt that brushes the floor in a wide step is not counted), and a camera that rolls over it. It warns when the voice says a number in digits just before a plate's unit word, such as "4 presses", and the plate shows another. It warns about a part that stays half drawn, in a style that draws its parts stroke by stroke. It warns about words printed on a part that are never seen from the front, or never large enough to read on a phone, and about every stretch in which a screen shows words a phone can't read: smaller than 20 pixels a capital letter, turned too far, or facing away. It warns about a state word or a text in its own place shown too briefly to read, about a scale that changes while its part stands still, about a plate of two sides that touches its thing, about a label that hides more than a third of the main part, the one the scene names in `main`, and about a text in a place of the frame, or a counter's or a readout's plate, that hides more than a third of any part in `parts`. And it warns about a part or the camera that jumps with no cut and no sound, and a part that stops dead just short of the part that should stop it. Each movement warning quotes the voice at that moment, so you can tell whether the movement is the one the voice talks about.

These are defects in any video. What a channel wants of its pictures is checked only when its `channel.json` asks, under `checks`, with its own numbers:

| Check | What it warns about |
|---|---|
| `opening` | Nothing moves in that many first seconds, in a video with a voice |
| `firstFrame` | The object runs past an edge of the first frame, or fills less than that share of its width and height, in a video with a voice |
| `wideShots` | `{ height, both, for }`: a shot that shows the whole object, for at least `for` seconds, in which it takes less than `height` of the picture's height, or less than `both` of it both ways |
| `still` | `{ voice, silent }`: that many seconds in which nothing in the picture moves, with a voice and without |
| `creep` | `true`: a large part that moves too slowly to see while the camera holds, in a video with a voice |
| `surface` | `true`: a scene with no surface, or, with a voice, a first frame that shows none |
| `main` | The name of a material, such as `blued`: the parts in it are the main part when the scene names none |
| `texts` | More than that many texts on screen at once besides the captions: labels, plates, measures, and texts in their own place, with a chain of step numbers and two sides counting one each |
| `apart` | A list of kinds of text in their own place, such as `["title", "story", "fact"]`, all on screen at once |

Some defects only show on a phone, so the checks also look at the picture itself, the same for every solid style. They warn about:

- A thin round part, a rod, a pin, a spring's wire, a tube, or a cylinder, that shows thinner than about 6 pixels and has little contrast with what is behind it, so it fades on a phone; and one thinner than about 1.5 pixels, which disappears whatever is behind it.
- Two parts that meet on screen along a long edge with almost no contrast across it, no change of color and no line of light, so they read as one patch.
- A picture that is not the same when the scene comes to a moment from a later one: `update(t)` depends on more than `t`, such as `Math.random`, `Date.now`, or something left from an earlier frame.
- A part that sits inside liquid without `throughLiquid()`, where it shows only as a faint shape.
- A plate whose faces reach across one of its holes: long thin wedges over the opening.

## What no check sees

These are left to your eye, because a check can't tell what the real object should do:

- **What a blur hides.** In a style with depth of field or motion blur, the checks look at the picture with everything in focus and nothing moving. Whether what the voice names is in focus, and whether a fast part still reads, is for you to see.
- **The order a picture is drawn in.** In a style that draws its parts stroke by stroke, a part that starts covers what is behind it with a blank shape. Whether the order reads, and whether what the voice names is drawn by then, is for you to see.
- **Parts that should touch, and parts that shouldn't.** The checks catch parts passing through each other and a part that stops just short of another, but not a gap that the real object doesn't have, or two parts that touch where the real ones stand apart. Only the real object says which parts meet.
- **A screen behind something.** The checks measure a screen's words, not what stands in front of them. Whether a part or the other half of a device hides what the voice reads is for you to see.
- **A catch that fits.** A hook, pawl, or latch that catches on teeth points its tip into the motion, the steep face of the tooth meets the front of the tip, and the notch has the shape of the tip. A check can't tell which way the real part works. Look at a close frame at the moment it catches.
- **Thin parts of other shapes.** A strip, a blade, or a plate seen edge on can be thin too. Only round parts are measured, because only their thickness is the same from every side.

## Looking at the frames

When you look at preview frames, and in step 3 of `quality-check`, check each scene against this list:

- The main object is clear and inside the frame, not too small, and not hidden behind text.
- In a style with depth of field, what the voice names is in focus, and words printed on parts and on screens are readable while the voice leans on them.
- Text is readable and doesn't overlap the object or other text. A label doesn't cover the part it names.
- Labels point at the right parts. A label slides out from its part during its first 0.3 seconds, so on a frame taken then it can sit on top of the part. Check a later frame before calling it a defect.
- The picture matches the narration. Every movement the voice names is big and quick enough to see. Where the scene checks warned about movement, look at frames half a second apart around that time.
- No part floats, clips through another part, or passes through it, and parts don't pile into a mess.
- Where one part catches, holds, or stops another, the two touch, with no gap. Capture a frame at that moment and one a second later, and look closely.
- Overlapping parts of one material read apart, not as one flat patch, and no thin part merges with a dark opening behind it.
- Each part's material fits what it is: soft things aren't shown as metal, and an imagined part looks imagined.
- No long thin wedges stretch across an opening: a plate with several holes came out wrong. Cut its slots open into the opening.

## Reviewing a solid video

The reviewer adds these to its points about the whole video:

- **The picture.** Parts don't pass through each other or pile into a mess. The object isn't cut off by the frame edge when it matters. A cut to a close shot lands where the viewer can tell what they are looking at.
- **Parts that meet.** When the voice says one part catches, hits, locks, holds, or stops another, look closer at that moment with `--at`, and again about a second later. The two parts must touch where one stops the other. A gap between them shows the part stopping in mid-air.

## The cover

`tools/package.mjs` takes the object from the moment before the voice starts, opens it up so the inside shows when the scene uses `reveal`, and puts it under the hook. To take the object from another moment, pass its time in seconds. A video without a voice has no such moment: pass the time, or the tool takes the opening. Check that the whole object is there and nothing is cut off in the grid crop.
