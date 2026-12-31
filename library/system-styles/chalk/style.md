# Chalk

Chalk on a dark board. The style is a manner of drawing, not a subject: a machine cut open, a formula, a person, an animal, a place, a gadget, a number. It has no theme, no cast of figures, and no list of things it can draw. Every video draws what it shows from scratch, in the manner below. It stands on the `flat` world: how to write a scene is in `worlds/flat/scenes.md`. In this style the picture of every scene is one `custom` element that draws on the board: that is the usual way here, not the last resort.

| | |
|---|---|
| Mood | Clear and close: somebody works a thing out in front of you, by hand |
| Shows well | How a thing is built and works, cut open: cut faces are hatched as in a section drawing, and the working part is the one yellow thing. Diagrams, forces, paths, a formula, a graph, an amount that fills up. A thought that grows step by step, since every line is drawn while the viewer watches. People, animals, and places as large simple shapes |
| Shows badly | Small detail: a line is 9 px thick and crumbles, so an eye is a dot, a hand is a round end, and a thing under 40 px falls apart. How a thing really looks: its color, its material, its shine, a likeness. A crowd or a full room: with two tones, things of the same tone that overlap run together unless each has bare board around it. Two things that need colors of their own: there is one. Fast motion: a thing moves in steps, eight drawings a second. Long text |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **The board.** The picture is the whole frame, 1080 by 1920, in the frame's own pixels. It lives inside `AREA`: from 60 to 1020 across, from 130 down to 1340, or to 1560 in a video without a voice. The board under it is the style's: never paint a backdrop.
- **One main thing, large.** It takes 500 to 900 px of the width. What matters is never under 60 px. Leave empty board around it: a board is not filled to the edges.
- **White, and one yellow.** Everything is `chalk`, white. `accent`, yellow, is only for the one thing the voice is about now, and the whole of it: the heater, the dog, the level. There is no gray and no third color. What stands back is the same white with less `press`.
- **The line.** An outline is 9 to 12 px, a detail 5 to 7. It drifts a little, swells and thins, and crumbles at its edge: the tools do this. A straight thing is drawn by hand too; `steady` is for an axis or a measure.
- **Shaded with the side of the stick.** A surface is `side`: broad slanted strokes with the board showing between them, never an even color. Three strengths tell things apart: about 0.3 for what stands back, 0.55 for a body, 0.8 and more for the main thing or something dark, such as hair. Lean the strokes along the form, and another way on the thing next to it.
- **Cut open.** The shell is an outline, its cut face thin lines, `side` with a width of 5, and the inside bare board, `clear`, with the parts drawn in it. Water is light strokes nearly level, with a line for its surface.
- **In front and behind.** Draw what is behind first. `form` wipes the board inside a shape before it draws it, so the thing stands in front. Between two things of the same tone leave bare board, `gap`, 8 to 14 px.
- **Drawn stroke by stroke.** A thing comes in as a hand draws it: the outline, then the shading, then what is inside. Give the strokes a `pen`, and they follow each other in the order they are written. Two or three pens at once keep a large drawing under a second and a half. Draw it on the words that name it.
- **Rubbed out.** What is no longer needed goes under the cloth, `rub`, in about a third of a second, and its smear stays on the board under what comes next. Nothing fades, slides away, or is cut.
- **Movement.** What is at rest holds still, to the grain. What moves is drawn again in steps, `step`: 8 drawings a second for a living thing, 10 to 12 for a boil, a flow, or a count, 3 to 4 for a heavy one. A thing that crosses the board leaves the `smear` of its last two places, faint. Nothing glides.
- **Things without an edge.** Steam, smoke, fire, light have no outline: the side of the stick along their way, with little press, over a `smear` of the same. A glow is a yellow `smear`.
- **Marks.** An arrow, a path, a ring around what matters: `arrow` and `stroke`, 7 to 9 px, yellow when they are what the voice is about. A dashed line is what is not there yet or cannot be seen.
- **People and animals.** A clear silhouette from a few whole shapes: head, body, limbs as `tube`. Shade the clothes, leave the face bare, with a dot for an eye. A feeling is a pose. Close up, a face is a few lines on bare board.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's hand: do not draw letters into the picture. Give the picture only the cells of the grid it needs, and the words the others: then nothing lies over anything. Text that has to stand over the picture takes a solid block, `fill`, and `over` with the picture's id. A label stands on empty board beside its part.

## The base

What is the same in every video, and is never drawn again or changed for one video: the board, the two colors, the font, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Colors.** `chalk` and `accent`. The board is one dark green slate with the traces of what was rubbed out. A color of your own breaks the style.

**Text.** One font, Shantell Sans, a clear hand: Latin with accents, and Cyrillic, with `×`, `÷`, `²`, `√`, `≈`, `∑`, `∫`, `π`, and `Ω` for a formula, and no other Greek letters. Don't set a font size of your own.

| Text | Look |
|---|---|
| Number | Heavy digits, a caption under them. At `display` size three digits or two and a sign take half the grid |
| Text | 138, 80, 56, and 44 px. `**words**` are yellow; `==words==` are gone over in yellow with a stroke under them |
| On a block | `fill: "ink"` is a place wiped clean, `fill: "accent"` a patch of yellow chalk with dark words |
| Bars | A chalk outline shaded with the side of the stick, the accent bar in yellow |
| Line, units, icons | Thick chalk lines; filled squares are rubbed in |
| Windows, source cards, labels, boards | A chalk box, wiped clean inside. A box drawn on a board, not a real program |
| Captions | Up to five words at once, straight on the board: said in white, the current word in yellow, the rest faint |

**Tools.** A scene finds these in `kit.style`. They are for drawing, and hold no things. `b` is the board that `board` hands to the drawing; a shape is a list of `[x, y]`.

| Name | What it does |
|---|---|
| `board(node, box, (b) => …)` | The board, wiped for a new frame. Everything is drawn inside it: the grain is laid when it is done. `b` moves and scales as a canvas does |
| `hand(t, at, speed)` | A pen that draws stroke after stroke from the second `at`, 3600 px a second by default: give it to the tools as `pen`. `pen.end` is when all it has drawn so far is done |
| `stroke(b, color, points, { width, press, closed, dash, steady, pen, p })` | A line of chalk. From a width of 18 on it is the side of the stick. `p`, from 0 to 1, is how much of it is drawn, in place of a pen |
| `side(b, color, shape, { press, angle, width, gap, pen, p })` | Shades a shape with the side of the stick; with a width of 5 or 6, thin lines for a cut face |
| `form(b, shape, { fill, press, angle, line, width, gap, pen, p })` | A thing in front: wipes the board inside the shape, shades it with `fill`, and draws its outline |
| `clear(b, shape, { gap })` | Bare board inside a shape: a window in a shell, a hole |
| `arrow(b, color, points, { head, pen })` | A line with a head |
| `smear(b, (on) => …, { press, blur })` | What is drawn in it, rubbed with a finger: a trace, a glow, steam |
| `rub(b, (on) => …, p, { key, box })` | What is drawn in it, share `p` of it rubbed out by a cloth. Past 1 only the smear is left, kept under `key`: from there on the drawing must not change |
| `step(t, rate)` | The time of the last drawing, for a thing that moves |
| `curve(points, closed)`, `oval(cx, cy, rx, ry, from, to)`, `block(x, y, w, h, r)` | Shapes: a smooth line through points, an oval or an arc, a block with round corners |
| `tube(points, r)` | The outline of a thick line with round ends: a limb, a pipe. A point may carry its own `r`, `[x, y, r]` |
| `moved(points, { x, y, turn, scale, flip, about })` | A shape moved, turned, scaled, or mirrored |
| `along(points, gap, from)`, `lengthOf(points)` | Points a steady step apart along a line; its length |
| `hash`, `drift`, `clamp`, `AREA`, `W`, `H` | A steady random number, a smooth one, and the sizes |

`scene.js` of the style shows them at work: a thing cut open, a person and an animal that walk, and a thing beside a number and a chart.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing drawn well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/chalk/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, draw the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is drawn.** A thing with no preset is the usual case. Draw it in the manner above.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The board of the videos, wiped clean, behind the picture, and the hook in the hand, heavy white chalk with yellow words over a chalk rule. On the frame a cover is cut from, the board is one plain color and the smears of what was rubbed out are gone: the base does both.
