# Woodblock

A color woodblock print of anything. The style is a manner of drawing, not a subject: a machine cut open, an animal, a person, a place, the weather, a gadget, an amount. It has no theme, no age, and no list of things it can draw. Every video draws what it shows from scratch, in the manner below. It stands on the `flat` world: how to write a scene is in `worlds/flat/scenes.md`. In this style the picture of every scene is one `custom` element that takes every cell of the grid: that is the usual way here, not the last resort.

| | |
|---|---|
| Mood | Calm and warm: a careful print on good paper, at ease with a serious subject as with a light one |
| Shows well | Nature, weather, water, smoke, and steam: skies and seas let down in a band are its best. Places, journeys, history. People and animals whole, in a landscape. Things cut open, with a few large parts. An amount as a level or a drawn thing |
| Shows badly | Program screens: a phone reads as a thing, and what is on its screen looks printed, so an app or a website can't be known by its look. A window is a paper card. Exact numbers side by side with a drawing: a number and a chart stand on cards that take half the frame, and the drawn thing shrinks. Light: a glow is a pale stain, and glass, metal, and neon come out matte. Detail smaller than 20 px: a crowd is dots with heads, a page of small print is bars. A likeness of a real person: a face is a few lines. Depth and turning in space: things stand flat, seen from the side. Speed: there is no blur, and a fast thing looks stiff |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **The sheet.** The picture is 1080 by 1920 px, printed inside a narrow bare edge of paper. What matters stands above row 1330 in a video with captions, above 1560 in one without. Under it the ground goes on, plain: a table's front, a field, water.
- **Two plates.** Flat color goes on one, dark lines on the other. Each thing is a block of flat color with a line cut around it: `area` does both, and covers what was drawn before, so draw from the back to the front.
- **The line.** Dark ink, 5 to 7 px around a thing, 3 to 4 for the parts and folds inside it. It swells and thins by itself. An inner line is a few strokes that say how the form goes: a fold, a crack in bark, three hairs. Don't trace every edge. A line of a light tone, `paper.0` or `sea.0`, is for ripples and lights on dark color.
- **Flat, muted tones.** A surface is its base tone with one shade low on the right, `shade`, and at most one light high on the left. No blend turns a form: a round thing is a flat shape with a shade.
- **Let down in a band.** The one blend of the style, `fade`: a color full at one side and gone at the other, straight across. It is for skies, water, the foot of hills, the far end of a floor, the hem of a coat. A sky is deep at the top and bare or rose at the horizon; water is deep near and pale far, or deep at the bottom. One or two in a picture are plenty.
- **Few colors.** A picture is one cool family and one warm, plus `paper` and `ink`. The brightest warm color, `red` or `ochre`, is on the main thing and nowhere behind it. Give a color a meaning in a video and keep it.
- **One main thing, large.** It takes 500 to 850 px of the width, before a quiet ground. A thing that matters is never under 60 px. When a thing and its ground have the same color, change the ground.
- **Cut open.** Draw the shell in its color, lay the inside over it as a shape in `paper.0` or `ink`, so a rim of the shell stays, and draw the parts there with `inside`. Each part has a color of its own.
- **Things without an edge.** Steam, smoke, cloud, foam, and leaves are a `cluster`: many round shapes with one line around them all, and short curls cut inside. They climb, swell, and thin out at the end. Fire is the same with pointed shapes. Light is `glow`, wide and weak, on a dark or a plain ground; over blue lay `paper.0` first, or it goes muddy.
- **Rows of short lines.** `hatch` gives a surface its stuff: ripples, rain, grass, wood, bark, sand. Rows far apart read as the thing; close rows go grey.
- **Movement.** Slow and never still: things drift, sway, roll, and swing, `sway`, each at its own pace, 1 to 5 seconds there and back. A far thing goes slower than a near one. A living thing steps on the ground, its foot at rest while the body goes over it. Nothing snaps, shakes, or flashes. The grain of the sheet stands still.
- **Printed block by block.** A new picture can come as a print does: first the bare lines, then one color after another, `pull`, in 0.6 to 0.9 seconds. It is for the start of a scene, and not for every one.
- **People and animals.** A whole figure with a clear outline, in the clothes the video calls for, 8 to 12 shapes. The face is a profile or three lines: an eye, a brow, a mouth. A feeling is the pose, the wind in the clothes, and the weather.
- **No borrowed prints.** Known prints, their waves, their mountains, and the marks of their makers are not to be repeated.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's fonts: do not draw letters into the picture. A text over the picture needs a cartouche, `fill`, and `over` with the picture's id. Words on a drawn thing, such as a screen or a sign, are bars of a quiet tone; words that must be read are a text element over that place. Leave the cartouches their room when you place the thing: a number is half the frame wide and three rows high, a chart all of it and four rows.

## The base

What is the same in every video, and is never drawn again or changed for one video: the paper and its grain, the colors, the fonts, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Colors.** Fourteen pigments, each in four tones from light to deep: `paper`, `skin`, `mist`, `ochre`, `rose`, `stone`, `leaf`, `sea`, `red`, `pine`, `umber`, `plum`, `indigo`, `ink`. Name a tone as `"sea"` for the base, `"sea.0"` light, `"sea.2"` shade, `"sea.3"` deep. That is also the order the blocks are pressed in. Colors with a job: `key`, `ink`, `accent`, `muted`, `imagined`, `line`. Keep to them: a color of your own breaks the style.

**Text.** Three fonts. Zen Antique sets titles and Shippori Mincho the rest: they have the letters of English and Western Europe. Every letter they lack comes in Alegreya: the rest of Latin, Cyrillic, Greek, and the euro sign. A title or a caption in one of those languages is then in Alegreya and looks more like a book than a print.

| Text | Look |
|---|---|
| Cartouche, `fill: "ink"` | Bare paper in a double ink rule, ink words. The usual ground for a number, a chart, and a text over a picture |
| Seal, `fill: "accent"` | Red in a paper rule, paper words. For one short text that matters most |
| Number | Heavy ink figures, the caption under them in red capitals. In half the frame's width use `size: "title"` |
| Bars, line, units | Bars let down from deep to pale indigo, the accented one red. A line in ink over a pale wash. Squares of indigo |
| Marked words | Ink on a block of ochre; strong words in red |
| Slug, windows, source cards | A strip or a card of bare paper in a double rule |
| Captions | Up to four words on a strip of bare paper: said in ink, the current word in red, the rest worn |
| Labels, fact cards | Small cartouches. Boards and two sides are indigo with paper words |

**Tools.** A scene finds these in `kit.style`. They are for drawing, and hold no things. A shape is a list of points; `l` is the sheet, or a layer.

| Name | What it does |
|---|---|
| `print(node, place, draw, { pull, margin })` | The whole picture of a `custom` element: calls `draw(sheet)` and presses it on the paper. `pull`: how far it is printed, 0 to 1. `margin: false` leaves out the bare edge |
| `area(l, color, shape, { key, line })` | A block of flat color with its line. `key`: the line's thickness, 0 for none; `line`: its color |
| `cluster(l, color, shapes, { key })` | Many shapes as one, with a line only around all of them |
| `cut(l, points, { key, line, ends })` | A line that starts thin, swells, and thins out. `ends: [1, 1]` keeps both ends full |
| `shade(l, color, shape, dx, dy)` | A second flat tone along one side: `-20, -8` a shade low right, `12, 8` a light high left |
| `fade(l, color, shape, from, to, { hold, most })` | A color let down across a shape: full at the point `from`, gone at `to`. `hold`: the share of the way it stays full; `most`: its strength |
| `glow(l, color, cx, cy, r, { hold, most })` | The same from a point to all sides |
| `hatch(l, shape, { turn, gap, length, bare, key, line, bend, run, seed })` | Rows of short lines in a shape. `turn`: their angle; `bare`: the gaps between them, as a share of a line; `run`: how far they have moved along |
| `inside(l, shape, draw, { key })` | What `draw` lays lands only in the shape; with `key` the shape's line is cut again over it |
| `moved(l, { x, y, turn, scale, flip, about, pull }, draw)` | What `draw` lays, moved, turned by degrees, resized, or mirrored about a point. `pull` of its own prints one thing later than the rest |
| `layer(sheet)`, `carve(l, shape, { key })`, `stamp(l, layer)` | For a thing with a hole through it: draw it on a layer, carve the hole, put the layer on the sheet |
| `ground(l, { color, hold, to })` | The empty ground: bare paper with a band of color let down from the top |
| `curve(points, closed)` | A smooth shape or line through points; a point `[x, y, 0]` is a corner |
| `oval`, `box`, `rounded` | `cx, cy, rx, ry, from, to`, an arc when `from` and `to` are given in turns; `x, y, w, h`; the same and `r` |
| `limb(points, r)` | The shape of a thick line with round ends: an arm, a branch, a pipe. A point may carry its own `r`, `[x, y, r]`, and it narrows |
| `along(points, gap, from)` | Places a steady step apart along a line, `[x, y, angle]` |
| `sway(t, size, seconds, phase)` | A slow swing to both sides of zero |
| `pulled(t, at, seconds)` | How far a printing that starts at `at` has come, for `pull` |
| `tone`, `hash`, `noise`, `clamp`, `COLORS`, `RAMPS`, `W`, `H`, `GROUND` | A tone of a color, steady random numbers, and the sizes |

`scene.js` of the style shows them at work: a kettle cut open, a walk past a tree, and a phone with a number and a chart.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing drawn well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/woodblock/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, draw the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is drawn.** A thing with no preset is the usual case. Draw it in the manner above. The things in the starter scene are not presets.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

Bare paper, the hook in Zen Antique, ink with red words, over a double rule. On the frame a cover is cut from, `ground` lays nothing and the bare edge and the captions are gone: the base does this. A scene that paints a backdrop of its own leaves it out there, when `kit.timing.cover` is set.
