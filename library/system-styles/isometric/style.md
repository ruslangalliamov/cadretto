# Isometric

Anything, seen from above at an angle and drawn flat, with no perspective. The style is a manner of drawing, not a subject: a room, a city, a machine cut open, a person, a gadget, a number. It has no theme, no cast of figures, and no list of things it can draw. Every video builds what it shows from scratch, in the manner below. It stands on the `flat` world: how to write a scene is in `worlds/flat/scenes.md`. In this style the picture of a scene is one `custom` element: that is the usual way here, not the last resort.

| | |
|---|---|
| Mood | Clear, bright, and tidy: a small model of the world on a pale table, where every part has its place |
| Shows well | Places and systems with many parts at once: a city, a room, a factory, a warehouse, a network. How things move between places. A round or a square thing cut open by a quarter, with its layers and what goes on inside. Gadgets that stand or lie. Amounts as stacks, levels, and upright bars |
| Shows badly | A face close up and what it feels: it is seen from above, a ball with two dots, and reads as a toy. People and animals are simple figures, readable whole and small. Free, soft forms: cloth, hair, hands, a body that bends. One thing over the whole tall frame: a place comes out about as wide as it is high, so there is empty field over and under it. What stands behind a tall thing is hidden, and nothing gets smaller with distance, so there is no far away. Photos, a real person's likeness, dusk, and soft light. Long text: words don't lie in the picture's angle, they stand on flat plates over it or beside it |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **The angle.** One view for everything: `x` runs down to the right, `y` down to the left, `z` straight up, and one unit is as long on all three. The viewer sees the top of a thing and the two sides that look to the left and to the right. Nothing gets smaller with distance, and the angle never changes: to look closer, make the unit larger or move the point the picture looks at.
- **Build, don't trace.** A thing is a few solids: blocks, round bodies, pushed-out outlines, balls, pipes. What is flat on it, such as a window, a door, a screen, or a button, lies on one of its sides, by `lay`.
- **One contour.** Every thing has one dark contour around the whole of it, 6 px, and thin lines inside in the deep tone of their own color. Draw what belongs together on one `thing`, and the contour comes by itself. Small things, under 100 px, take a thinner one, `width: 4`.
- **Three flat tones.** Tops are light, sides that look to the left are the middle tone, sides that look to the right are dark, always. No gradients, no gloss, no blur. A round body has the same three as bands with hard edges.
- **Few colors.** A thing is one or two colors, plus `white`, `grey`, or `ink` for what is plain. `accent`, orange, is only for what the voice is about now. Give a color a meaning in a video and keep it.
- **The ground.** By default the pale field with the thin lines of the floor, `floor`, and a flat shadow that runs to the right, `shadow`. A place is a piece of ground cut out of the world: a slab with a side, and everything stands on it. Keep shadows on their slab.
- **Cut open.** Take away the quarter that looks at the viewer: `cut: true`. The cut wall is `white` or `grey`, and what is inside is cut the same way, each layer its own color. A room or a building is opened by leaving out its two near walls and its roof.
- **Far to near.** What is behind is put first: `put` sorts things by where they stand, and within a thing parts lie in the order they are drawn. A long thing beside short ones is sorted by hand: `depth`. Lay a chain of steps along one axis, and keep the tall things at the back, or they hide the rest.
- **Movement along the axes.** Things slide along `x` or `y`, rise and come down along `z`, and stack up block by block. They start and stop softly, `ease`, or land with a small overshoot, `land`. A walk, a belt, and a wheel go at an even pace. A thing that turns does so about its upright axis, `turn`. A pipe or a road carries what runs along it, `along`.
- **Things without an edge.** Steam, smoke, a cloud: a few plain white balls on one `thing` with a contour of a pale tone, `contour: "white.2"`, so they join into one shape. Fire and light: flat shapes of light tones that change in steps.
- **Marks of movement.** A way is a dashed line on the ground, moved by its `offset`; an arrow is a thin pushed-out outline that lies on the ground and points along an axis.
- **People and animals.** Simple and whole: a round body, a ball for a head, tubes for limbs, blocks for shoes. A feeling is a pose, not a face. Two dots are enough for eyes. Turn them along an axis, and make them at least 200 px tall when they matter.
- **Large enough.** The main thing takes 700 to 1000 px of the width. In a place, a thing that matters is never under 90 px.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's font: do not draw letters into the picture. Words on a drawn thing are plain bars; words that must be read are a text element. Over the picture a text needs a solid block, `fill`, and `over` with the picture's id. Beside it, it needs none: give the picture only the cells it takes, since `page` draws over the whole frame anyway, and put the words in the cells that are left.

## The base

What is the same in every video, and is never drawn again or changed for one video: the angle, the colors, the font, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Colors.** Fifteen colors, each in four tones, top, left side, right side, and lines: `white`, `grey`, `ink`, `cream`, `yellow`, `orange`, `red`, `pink`, `violet`, `blue`, `water`, `teal`, `green`, `brown`, `skin`. A solid takes a color's name, `"blue"`, and gives each side its tone. A flat shape takes one tone: `"blue.0"` the top's, `"blue"` the left side's, `"blue.2"` the right side's, `"blue.3"` the lines'. `ink` is for what is dark: a road, a screen, a tire. `skin` and `brown` make people's skin, lighter and darker. Colors with a job: `outline`, `field`, `floor`, `shadow`, `accent`. Keep to them: a color of your own breaks the style.

**Text.** One font, Manrope, by weight. It has the letters of Latin, Latin Extended, Cyrillic, and Greek.

| Text | Look |
|---|---|
| Number | Solid orange digits with a dark contour and a dark side, in `display` and `title`; in smaller sizes plain digits. Two digits and a sign fill half the frame's width, three columns, in `display`; three digits need four |
| Bars | Upright blocks, blue, the accent one orange, the amount and the name under each. The upright edge is as long as the amount. Two to four bars, names up to six letters, and at least four rows of the grid |
| Text | Dark, or on a white slab, `fill: "ink"`, or an orange one, `fill: "accent"`. A title on a slab takes two rows |
| Labels, boards, cards, windows | White slabs with a dark contour and a short side. A window's bar is blue |
| Marked words | A yellow bar; strong words are deep orange |
| Captions | Up to four words at once, on the field: said in dark, the current word in deep orange, the rest in grey |

**Tools.** A scene finds these in `kit.style`. They are for drawing, and hold no things. A point is `[x, y, z]`, in units.

| Name | What it does |
|---|---|
| `page(node, box, { unit, look, at })` | The empty page, wiped for a new frame. `unit`: pixels of the frame in one unit; `look`: the point of the space that stands at `at`, by default the middle of the picture's area. Returns the view |
| `floor(view, { step, z })` | The thin lines of the floor, over the whole frame |
| `shadow(view, outline, reach, z, color)` | The flat shadow of what stands on that outline of `[x, y]` points, or on a list of them. On a colored ground take the ground's own right-side tone |
| `thing(view, { at, turn, contour, width, line, sort, depth })` | One thing with its own zero at `at`. `turn`: degrees about its upright axis; `sort: true` puts its parts back to front by itself, for a figure of small parts that turns; `depth`: moves it nearer, or farther, in the order |
| `put(view, ...things)` | Puts things on the page, far ones first, each in its contour |
| `block(g, color, at, [w, d, h], { r })` | A block from its far lower corner: its length along x, along y, its height; `r` rounds its upright edges |
| `extrude(g, color, plane, at, outline, depth, { cap })` | Any outline pushed out into a solid. `plane`: `"top"`, it lies and rises; `"left"`, `"right"`, it stands and looks that way. For a phone, a gear, a wheel, an arrow, an arch |
| `cylinder(g, color, at, r, h, { top, cut, wall })` | A cylinder, or a cone with `top`, its radius there |
| `lathe(g, color, at, profile, { cut, wall, inside, section, lining })` | A round body by a list of `[radius, height]`: a bottle, a lamp, a tower. `cut` opens a quarter of it, `wall` makes it hollow, `inside(g)` draws what stands in it |
| `ball(g, color, at, r)` | A ball |
| `tube(g, color, points, r)` | A pipe, a wire, a limb, with round ends |
| `flat(g, color, points, { line, alpha })` | A flat shape anywhere; `alpha` for glass |
| `line(g, color, points, width, { dash, offset, contour })` | A thin line: a seam, a road's marks, a way |
| `lay(plane, at, outline)` | An outline on a side: `"top"`, u along x and v along y; `"left"`, u along x and v up; `"right"`, u along y, which runs from right to left on the page, and v up |
| `rounded(x, y, w, h, r)`, `oval(cx, cy, rx, ry)`, `curve(points, closed)` | Outlines, and a smooth line through points |
| `along(points, share)` | The point a share of the way along a line |
| `ease(t, a, b)`, `land(t, a, b)`, `cycle(t, seconds, from)` | Shares of a movement: soft, with an overshoot, and round and round |
| `view.spot(point)`, `g.spot(point)` | Where a point stands on the frame, in pixels: for a label's anchor, take its share of the element's place |
| `tone`, `hash`, `clamp`, `mix`, `COLORS`, `RAMPS` | A tone of a color, a steady random number, and small sums |

`scene.js` of the style shows them at work: a kettle cut open, a walk with a dog, and a phone with a number and a chart.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing drawn well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/isometric/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, draw the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is drawn.** A thing with no preset is the usual case. Draw it in the manner above.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The pale field behind the picture, and the hook in dark Manrope with deep orange words. On the frame a cover is cut from, the floor's lines are gone and the field is one plain color: `floor` does it.
