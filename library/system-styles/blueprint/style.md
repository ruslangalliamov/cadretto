# Blueprint

A technical drawing of anything. The style is a manner of drawing, not a subject: a machine cut open, a building, a plan, an animal, a person, a place, a gadget, a number. It has no theme, no cast of figures, and no list of things it can draw. Every video draws what it shows from scratch, in the manner below. It stands on the `flat` world: how to write a scene is in `worlds/flat/scenes.md`. In this style the picture of a scene is usually one `custom` element: that is the usual way here, not the last resort.

| | |
|---|---|
| Mood | Exact, calm, and clear: a thing explained by its own drawing |
| Shows well | How a thing is built and works, cut open: walls, parts, water, a heater, a battery that fills. Machines, tools, gadgets, buildings, plans, paths, flows. Sizes, as dimension lines on the thing. Amounts, as drawn things and as the world's numbers and charts. A thing coming into being, line by line. A person, an animal, or a tree, whole and from the side, as a clear figure in action |
| Shows badly | Feelings: a face close up reads as a sign for a mood, not as a person, and stays cold. Food: the layers of a dish cut through read well, but nothing looks tasty, and a round fruit could be any other. Fur, hair, cloth, grass, and anything soft: strokes on them look like a mark, not a surface. Materials: steel, wood, and glass are the same white line. Light, dark, and time of day: the sheet is always blue. A crowd of lines: more than about three things of the same weight in one place become a net. A real person's likeness, photos, and maps as they are. The fonts have the letters of English and western Europe, and no Cyrillic, Greek, or other scripts |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **The sheet.** A blue field with a pale grid and a thin border. It is the ground of every frame, and the look draws it: a scene paints no backdrop, no sky, and no room of its own color. A place is its lines on the sheet: a floor, a wall, a tree. Points are pixels of the frame, 1080 by 1920. With captions the picture lives between rows 220 and 1330; without a voice it has rows 220 to 1520. `kit.frame.ACTION_CENTER` is its middle.
- **One main thing, large.** The thing the voice is about takes 600 to 850 pixels of the width. Leave empty sheet around it.
- **Lines by their job.** `main`, 7 px, is the outline of the main thing; `part`, 4.5, everything else that matters; `fine`, 2.6, details inside; `hair`, 1.7, hatching and extension lines. `center`, a long dash and a short one, is an axis; `hidden`, short dashes, an edge that is behind something; `phantom`, a long dash and two short, where a moving part was or will be. Lines are clean and even, never sketchy, and keep their weight at any size: a thing drawn larger gets more detail, not thicker lines.
- **A body hides what is behind it.** Draw from the back to the front with `solid`: it wipes the sheet clean under itself. Where a body crosses other lines, give it a `gap` of 4 to 6 px, so it stands off them. Several shapes that are one body, such as a trunk with its boughs, go into one `solid` and get one outline.
- **Cut open.** A cut face is `section`: hatched at 45 degrees inside its outline. The part next to it is hatched the other way, `turn: -45`, and a small part closer than a large one. What stands inside, uncut, is a plain outline. A liquid is `liquid`: a pale tint with level strokes.
- **Tone.** There are three: the bare sheet, a pale tint, `wash` from 0.1 to 0.2, and hatching. Use a tint to hold a body together, and hatching at one side or on what is farther away for a shade. No gradients, glows, or drop shadows.
- **One warm color.** `accent`, orange, is only for the thing the voice is about now: the heater, the lead, the charge, the number. Everything else is white, and `muted`, pale blue, is for water, steam, and notes.
- **Sizes and axes.** A dimension line, `dim`, and center lines, `center`, belong to this style, and one or two in a picture are enough. A size is true or it is not there: take it from the video's facts.
- **Movement.** A thing is drawn before the eyes: its outline runs around it, then its hatching is laid across, then its sizes come. Give each part its own `pen(t, at, over)` and pass it as `p`, the main thing first; the whole drawing takes a second or so. Then it works: parts slide along their axes, turn about their centers, and swing between two ends, smoothly and evenly, like a machine. What flows is marks or dashes running along its path. A drawing that is done and stands still is dead: something in it keeps moving.
- **Things without an edge.** Steam, smoke, and air are two or three soft open lines in `muted` that wave as they rise. Heat, force, current, and sound are `marks` or an `arrow` in the warm color.
- **People and animals.** Whole, from the side, in action, with a clear silhouette first. The near side is plain, the far arm and leg are hatched. A cross at a shoulder or a knee, `center`, says it is a joint. A feeling is a pose, not a face: a face is a profile and one short stroke for the eye. `joint` finds a knee or an elbow from where the hand or the foot is, so feet stay on the ground.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's font: do not draw letters into the picture. The one exception is a size, `24 cm`, on a `dim` or a `leader`. Any text that lies over the picture needs a solid block, `fill`, and `over` with the picture's id; better, give the drawing and the text their own cells of the grid. The canvas covers the whole frame whatever the cells, so keep the drawing inside them yourself.

## The base

What is the same in every video, and is never drawn again or changed for one video: the sheet, the colors, the fonts, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Colors.** The sheet `#1a4c90`, darker toward its edges; `ink`, white, for lines and words; `accent`, orange, for the one thing; `muted`, pale blue; `faint` for empty bars and squares. A color of your own breaks the style.

**Text.** Overpass, in even capitals for titles, notes, labels, and captions; JetBrains Mono for a program's words. Both are under the SIL Open Font License 1.1, with the texts in `look/fonts/`. They have English and the languages of western Europe.

| Text | Look |
|---|---|
| Text | Capitals for `display` and `title`; `body` keeps small letters; `note` is spaced capitals under a rule |
| Marked words | In the warm color with a firm stroke under them; strong words in the warm color |
| Number | Large, digits of one width, the caption in spaced pale-blue capitals |
| Bars | Outlines hatched at 45 degrees, as a cut face; the accent bar in the warm color |
| Line, units | A white line over a pale tint, its head an open ring; squares, the filled ones white |
| Window, chat, cursor | A frame on the sheet with its name over a rule; a white arrow |
| Source card, divider, slug | A ruled cell; a center line with words in a gap; a name over a heavy rule |
| Captions | White capitals, the current word in the warm color, the words to come faint |
| Labels, step numbers, boards, cards | Ruled boxes of clean sheet on a thin leader; a ring with the number in it |

**Tools.** A scene finds these in `kit.style`. They are for drawing, and hold no things. A shape is a list of points, `[[x, y], …]`, y down; tools that take shapes take one or a list of them. Every drawing tool takes `p`, how much of it is drawn, from 0 to 1.

| Name | What it does |
|---|---|
| `sheet(node, box)` | The clear drawing of a `custom` element, wiped for a new frame. Everything draws on what it returns, `ctx` |
| `place(ctx, { x, y, scale, turn, flip, about }, draw)` | Whatever `draw` makes is moved, sized, turned in degrees, and mirrored about the point `about`. Lines keep their weight. Places nest |
| `block(x, y, w, h, r)`, `oval(cx, cy, rx, ry)`, `arc(cx, cy, r, from, to)` | Shapes: a block with round corners, one `r` or four; a circle or an oval; a part of a circle, in degrees clockwise from the top |
| `curve(points, closed)` | A smooth line through points |
| `limb(points, r)` | The outline of a bar with round ends along points: a pipe, a wire, an arm, a handle. A point may carry its own `r`, `[x, y, r]`, so the bar narrows |
| `joint(a, b, l1, l2, side)` | Where two links from `a` to `b` have their joint: a knee, an elbow, a crank and its rod |
| `line(ctx, points, { weight, color, closed, run, alpha })` | A line. `run`: how far its dashes have moved along it |
| `solid(ctx, shapes, { weight, color, wash, tint, gap, alpha })` | A body seen from outside: it hides what is behind it, and several shapes get one outline |
| `section(ctx, shapes, { weight, color, gap, turn })` | A cut face, hatched. A shape inside another is a hole. `gap`: between the lines of the hatching |
| `hatch(ctx, shapes, { gap, turn, color, weight, alpha })` | Hatching alone, for a shade |
| `wash(ctx, shapes, { color, share })`, `wipe(ctx, shapes, { gap })` | A pale tint; clean sheet again |
| `liquid(ctx, shapes, { color, drift })` | A tint with level strokes that drift |
| `inside(ctx, shapes, draw)` | What `draw` makes shows only inside the shapes |
| `arrow(ctx, points, { weight, color, both })` | An arrow with a solid head: a force, a turn, a way |
| `marks(ctx, points, { gap, from, size, color, alpha })` | Open arrowheads that run along a line as `from` grows |
| `center(ctx, x, y, r)`, `ground(ctx, a, b, { from })` | The center lines of a round thing or a joint; a floor or a wall that doesn't move, with strokes behind it |
| `dim(ctx, a, b, { off, along, text })` | A size between two points, on the left of the way from `a` to `b`. `along: "y"` or `"x"`: only down or only across |
| `leader(ctx, point, to, { text })` | A size or a sign on a thin line from a point. A part's name is a label of the stage, `callouts`, not this |
| `pen(t, at, over)`, `swing(t, a, b, period)` | How much is drawn at `t`; to and fro without a stop |
| `cut(points, from, to)`, `along(points, gap, from)`, `spot(points, far)` | A part of a line, from 0 to 1; places a step apart along it; one place on it and the way it goes |
| `hash`, `clamp`, `lerp`, `COLORS`, `WEIGHTS`, `W`, `H` | A steady random number, two common sums, the colors, the lines, and the size of the frame |

`scene.js` of the style shows most of them at work on a kettle cut open, a person walking a dog, and a phone.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing drawn well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/blueprint/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, draw the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is drawn.** A thing with no preset is the usual case. Draw it in the manner above. The things in the starter scene are examples of the manner, not presets.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The blue sheet of the videos with a fainter grid, and the hook in white Overpass capitals over a heavy rule, its marked words in the warm color with a stroke under them. On the frame a cover is cut from the border is gone and the grid is as faint as on the cover: the base does both. Take a moment when the drawing is finished: at the start of a scene it is still being drawn.
