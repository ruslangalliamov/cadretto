# Ink

A pen drawing on warm paper. The style is a manner of drawing, not a subject: a machine cut open, a person, an animal, a place, a gadget, a moment of history, a thought taken apart. It has no theme, no cast of figures, and no list of things it can draw. Every video draws what it shows from scratch, in the manner below. It stands on the `flat` world: how to write a scene is in `worlds/flat/scenes.md`. In this style the picture of every scene is one `custom` element: that is the usual way here, not the last resort. Give it every cell of the grid, or, when words stand beside the drawing, the cells they leave free: the page it draws on is the whole frame either way.

| | |
|---|---|
| Mood | Calm, thoughtful, made by hand: someone who knows the subject draws it for you while they talk |
| Shows well | People and animals, whole or close up, and what they do. Things and how they work, cut open. History and stories. An explanation that grows step by step, since the picture is drawn in front of the viewer. One amount beside the thing it measures |
| Shows badly | Screens and programs as they are: a phone comes out as a frame with one simple sign on it, and an interface as empty boxes. Values to be read off a drawing: a drawn scale is uneven, so an exact amount is one of the world's numbers or charts. Many colors at once, color that tells things apart, photos, a real person's likeness. Night, glow, and shine: the page is light, and dark is only hatching. Large dark areas, which hatching turns into noise. Fine detail under about 20 pixels. Long text, and program text: the only font is a hand |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **The page.** The picture is drawn on the bare paper of the frame, in pixels of the frame, 1080 by 1920. It lives in rows 220 to 1370, above the captions; a video without a voice has it down to 1560, and `kit.frame.ACTION_CENTER` is its middle in both. Leave paper around the drawing: it is part of it.
- **One main thing, large.** The thing the voice is about takes 500 to 900 pixels of the width or the height. Nothing that matters is under 40 pixels.
- **The line.** Black ink, its width alive: `shape` for an outline, `line` for the rest. An outline is 7 to 9 wide, a part inside a thing 5 to 7, a small mark 3 to 5. Never a ruler's line, and never a line around the whole picture.
- **In front and behind.** A `shape` covers what was drawn before it, so list the far things first. What stands well behind the main thing is drawn in `thin` ink: the same pen, watered down.
- **Tone is hatching.** Shade is strokes laid side by side, never a grey fill. The light comes from the upper left: leave that side bare, hatch the lower right, and cross the strokes only where it is darkest. `toward` and `round` say where the shade grows. Strokes follow the form: along a trunk, across a pipe, `bend` for a round body. At least half of a thing stays bare paper.
- **One spot of wash.** One pigment, on the one thing the voice is about, laid a little off its line. Not on the background, and not on everything that has a color in life. A second pigment in the same picture is a mistake. From picture to picture the pigment may change with what it means: water, heat, a coat.
- **Red ink.** `accent` is for what acts or matters now: heat, a current, a force, the arrow that says "here". A few strokes of it.
- **Solid black** is only for small spots, with `dab`: an eye, a nose, a button, a hole. A dark thing is dense hatching with its light side left open.
- **Cut open.** Draw the shell, then the opening as a `shape` of its own inside it: it clears the paper. Hatch the shell around the opening and leave the inside bare, so its parts read.
- **It is drawn, then it lives.** A thing comes in stroke after stroke: give `thing` its `at`, on the word that names it, and `over`, 0.6 to 1.5 seconds. Main lines come first, then parts, then hatching, and the wash last: `when` changes that order without changing what lies in front. Things that stand apart are drawn at once, each by its own hand. A finished drawing breathes by itself. What comes on the first frame has `at` before zero, so the page is never empty.
- **Movement.** A thing that moves is drawn anew twelve times a second: read the time through `steps(t, 12)`, 15 for water, steam, and sparks. It moves whole and simply: a leg swings, a lid lifts, a lever turns. Let a thing be drawn before it goes. `joint` finds a knee or an elbow.
- **What runs or has no edge.** Steam, smoke, wind, heat, sound, a current: a few loose curls whose visible `part` runs along the line. No outline around them and no blur.
- **People and animals.** A clear silhouette first: `limb` for arms, legs, tails, and necks, several shapes in one `shape` for a body with one line around it. Then hair, a scarf, a pocket: two or three details. From afar a face is a profile, an eye, and a mouth line; close up it is brows, lids, a nose line, and a mouth.
- **Leaving.** A new picture is a new page: cut to it, or let one thing stay and draw the next beside it.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's hand: do not draw letters into the picture. Put them on bare paper beside the thing; over a drawing they need `fill`, and `over` with the picture's id. Bring words in with `enter: "wipe"`, as if written. Words on a drawn thing, such as a page or a sign, are short strokes. In a chart half the frame wide keep a bar's name to six letters.

## The base

What is the same in every video, and is never drawn again or changed for one video: the paper, the inks, the font, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Inks**, for lines: `ink`, `thin`, `accent`, and `paper`, for a light line over a dark place. **Pigments**, for the wash: `red`, `blue`, `ochre`, `green`, `rose`, `violet`, `sepia`, `grey`. Keep to them: a color of your own breaks the style.

**Text.** One font, Caveat, a pen hand in weights 400 to 700. It has the Latin letters with accents and Cyrillic, and no other scripts. Its small letters are low, so the sizes are large: don't set one of your own.

| Text | Look |
|---|---|
| Number | With `tone: "accent"` in red ink, else black; a pen stroke under it, a black caption |
| Text | Black; `**strong**` words in red ink, `==marked==` words on a stroke of thin red wash |
| On a block | `fill: "ink"` is a scrap of paper in a pen line, `fill: "accent"` the same, washed thin red. Black words on both |
| Charts | Bars are pen boxes hatched by hand, the accent one in red; a line stands on thin wash; units are small boxes, the counted ones red |
| Captions | Up to four words at once, on the paper: said in black, the current word in red, the rest in thin ink |
| Labels, boards, cards, windows | Paper in a pen line |

**Tools.** A scene finds these in `kit.style`. They are for drawing, and hold no things. A line is a list of points, `[[x, y], ...]`, or an SVG path in one stroke, `"M 10 20 C ..."`. A closed shape is the same, and need not come back to its start.

| Name | What it does |
|---|---|
| `sheet(node, place, t)` | The page, wiped for a new frame. Everything is drawn on what it returns, at time `t` |
| `thing(page, { at, over, x, y, turn, scale, flip, about, seed, breathe }, (pen) => { ... })` | One thing drawn by one hand: the strokes the function lists, one after another, from `at` for `over` seconds; without `at` it is there, drawn. It can be moved, turned in degrees, enlarged, and mirrored about a point: the pen keeps its width. `seed`: a number that keeps its tremor the same when the things before it change. `breathe: 0` holds it still |
| `pen.shape(shape, { w, color, clear, loose })` | An outline that covers what is behind it. Several shapes in a list become one body, with no lines inside it |
| `pen.line(line, { w, color, part, taper, loose, alpha })` | A stroke. `part: [from, to]`: the share of it that shows, for what runs along it |
| `pen.hatch(shape, { tone, angle, gap, w, bend, cross, not, color })` | Hatching in a shape. `tone`: 0 to 1, or a function of `x, y`; `cross`: a second layer where it is darker than that; `not`: shapes left bare |
| `pen.wash(shape, pigment, { x, y, strength })` | The spot of watercolor, under the lines. It spreads as it is laid |
| `pen.dab(shape, { color })` | A small solid spot |
| `pen.clear(shape)` | Bare paper again |
| `pen.when(number, () => { ... })` | When the hand gets to these strokes: 0 by default, a lower number sooner. What lies in front stays the order of the list |
| `pen.place({ x, y, turn, scale, flip, about }, () => { ... })` | Parts of a thing that move together |
| `curve(points, closed)` | A smooth line through points |
| `oval(cx, cy, rx, ry, turn)`, `box(x, y, w, h, r)` | Closed shapes |
| `limb([[x, y, r], ...])` | The outline of something long that bends and narrows, `r` half its thickness at each point |
| `joint(from, to, a, b, bend)` | Where two bones of lengths `a` and `b` meet; `bend`: 1 or -1, the side |
| `toward(x0, y0, x1, y1, most)`, `round(cx, cy, rx, ry, most)` | Tones for `hatch`: growing from one point to another; a round body lit from the upper left |
| `steps(t, rate)` | The time of a thing drawn anew `rate` times a second |
| `within`, `wander`, `hash`, `lerp`, `clamp`, `smooth`, `INKS`, `PIGMENTS`, `W`, `H` | Whether a point is in a shape, a smooth steady wander from -1 to 1, a steady random number, small sums, the colors, and the size of the page |

Keep the list of strokes in a thing the same from frame to frame: each stroke's tremor goes by its place in the list, so a stroke that comes and goes makes the ones after it jump. Put what comes and goes in a `thing` of its own, last.

`scene.js` of the style shows them at work.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing drawn well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/ink/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, draw the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is drawn.** A thing with no preset is the usual case. Draw it in the manner above.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The plain paper of the videos behind the picture, and the hook in the same pen hand, black with red words. On the frame a cover is cut from the paper has no grain and no captions: the base does both. Take it from a moment when the drawing is finished and its wash is laid.
