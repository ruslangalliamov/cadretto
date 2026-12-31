# Paper Cut

Cut paper collage of anything. The style is a manner of drawing, not a subject: a person, an animal, a place, a thing cut open, a gadget, a number. It has no theme, no cast of figures, and no list of things it can draw. Every video cuts what it shows from scratch, in the manner below. It stands on the `flat` world: how to write a scene is in `worlds/flat/scenes.md`. In this style the picture of every scene is one `custom` element: that is the usual way here, not the last resort.

| | |
|---|---|
| Mood | Warm, tidy, and close to the hand: a picture somebody cut out and moved a piece at a time, as light or as serious as the video is |
| Shows well | People and animals, whole and in motion. Places and nature: sky, hills, trees, water, rooms, streets. Whatever is made of layers: ground, skin, a fruit, a wall. A simple thing cut open, with the inside lying deep behind its shell. A gadget as an object. An amount, as laid strips or as the world's numbers and charts, which look like paper too |
| Shows badly | Small mechanics: a gear or two, large, read well, but teeth come out uneven and don't mesh, a spring is a flat zigzag, and parts under about 12 px are scraps. Metal looks like grey paper, and what is precise or heavy loses that. What is on a screen: an app or a page is only a few plain shapes; a window that must be read is the world's own. Light, glow, glass, and shine: heat and light are only hotter colors. Steam, smoke, and fire are solid scalloped pieces, not a haze. A fine or changing face: a feeling is a pose. A real person's likeness, photos, and maps as they are. Smooth slow motion: paper moves in steps |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **Sheets, no lines.** Everything is a sheet of one flat color, cut with `sheet`. There is no outline, no gradient, and no drawn stroke: what parts one thing from another is its color and the shadow it throws. A line, such as a wire, is a strip of paper.
- **Three to six layers.** Depth comes from sheets that lie over one another: what is far lies lowest and is cut first. A thing is a large sheet with smaller ones on it, not one sheet with a drawing. A single flat shape on the page looks unfinished: give it a layer.
- **Height is meaning.** `lift` says how high a sheet lies, and its shadow grows with it: 0 to 3 for what is glued flat, an eye or a pocket; 5 to 10 for a usual sheet; 14 to 22 for a thing that stands before the rest, such as a shell or a phone; 26 and more for a sheet held in the air.
- **One main thing, large.** The thing the voice is about takes 500 to 900 px of the width. A piece that matters is never under 24 px. Leave plain paper around it.
- **Light and shade are sheets too.** A color has four tones. The base makes the thing, the shade its far side or the part behind, the light one narrow piece high and to the left, the deep the inside or the farthest layer. Two neighbors are never the same tone of the same color: the shadow alone doesn't part them.
- **Few colors.** A thing is one or two colors, plus `cream`, `ink`, or `grey` for what is plain. Give a color a meaning in a video and keep it. `accent`, red, is for the part the voice is about now, so don't dress everything in it.
- **Cut open.** Lay the inside first, from its back wall forward, each layer a sheet, trimmed to the shell with `within`. Then lay the shell over it as one sheet with `holes`: the inside lies deep, in the shell's own shadow. The back wall is the deep tone of the shell, and what works in there is bright.
- **The cut.** It is a little uneven by itself: `rough` 1. Leave it so. Curves come out in short snips. A thing that is hard and exact, such as a ruler or a screen's edge, may have `rough: 0.4`, never 0. `torn: true`, a ragged edge with the white core of the paper, is for what has no exact edge: ground, snow, foam, a broken thing. One or two torn edges in a picture are enough.
- **Tracing paper.** `clear` lets what lies under show through: steam that thins out, glass, a shade, a thing that isn't there yet. Water is solid sheets, not clear ones: two or three waves of the blue tones, one before another.
- **Page.** By default a plain sheet of the video's paper, `ground`. A place is rows of sheets with a wavy or a straight edge, `wave`, paler the farther they are. Let every row run past both sides of the frame, and the last one to its foot. A new place or a new thought can be a whole new page laid over the old one: `spread`.
- **Movement.** Paper is moved by hand: things move in steps, 10 a second, `step` and `swing`. A sheet does what a sheet can do: it slides in, turns on a pin, is lifted, is laid on top, is taken away. It never stretches, bends, melts, or fades: a thing that grows is laid piece after piece, and a thing that changes is a new piece over the old one. A piece that comes in slides and lies down, `lay`. A flow, such as water or steam, is pieces that travel along it. What stands still stays quite still.
- **People and animals.** Whole and simple: a clear silhouette, a head a quarter of the height or a little less, broad limbs. A limb is two pieces pinned at the shoulder or the hip and at the elbow or the knee: `joint` finds where the bend is. The far arm and leg are a deeper tone, and lie under the body. A face is an eye, a nose cut as part of the head, a cheek. A side view walks and works best. Close up, give a head more layers, not more detail.
- **Marks of movement.** An arrow, a path, a current: strips and arrows of one color with a meaning, cut like things, `arrow`, and moving in steps along their way, `along`.
- **A thing as dark or as light as the page.** Take another tone for the page, or lay a patch of another paper behind the thing. Never an outline.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's font: do not cut letters in the picture. Over the picture a text needs a slip, `fill: "ink"`, and `over` with the picture's id. On bare page large words and numbers need no slip: they are cut out of paper themselves. Then the picture's element must take only its own cells of the grid, as in the third part of `scene.js`: the page still fills the frame. Words on a cut thing, such as a screen or a sign, are strips, not letters. A label stands on empty page beside its part, and its line reaches the part.

## The base

What is the same in every video, and is never made again or changed for one video: the paper, the colors, the font, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Colors.** Fifteen papers, each in four tones from light to deep: `cream`, `kraft`, `brown`, `skin`, `yellow`, `orange`, `red`, `pink`, `plum`, `blue`, `sky`, `teal`, `green`, `grey`, `ink`. Name a tone as `"blue"` for the base, `"blue.0"` light, `"blue.2"` shade, `"blue.3"` deep. For people take any tone of `skin`, `kraft`, or `brown`. Colors with a job: `accent`, `imagined`, and `page`, the paper of the video's palette. Keep to them: a color of your own breaks the style.

**Palettes.** The page and the words on it. One for the whole video, by its topic; a picture may still lay any other sheet as its page, as long as no words without a slip stand on a dark one.

| Palette | Page | Suits |
|---|---|---|
| none | Pale blue green, dark words | Most topics |
| `mustard` | Warm yellow, dark words | Home, food, craft, history |
| `blush` | Soft pink, dark words | The body, feelings, everyday life |
| `night` | Deep blue, cream words, yellow accent | Night, space, the sea, sleep |

**Text.** One font, Rubik, from regular to black. It has the Latin letters of English and the other European languages, and Cyrillic; for other scripts take another style. Don't set a font size of your own.

| Text | Look |
|---|---|
| Number | Dark digits cut out of paper, with a shadow, and a printed caption. `title` fits half of the frame with three digits and a sign, `display` needs all of it |
| Text | `display` and `title` are cut out of paper; `body` and `note` are printed. On a slip: `fill: "ink"` cream paper with dark words, `fill: "accent"` red paper with cream words, for a sign |
| Charts | A bar is a blue strip in a slot of the page, the accent bar a red one |
| Slug | One line on a cream slip: the name in brown, the part in red |
| Captions | Up to four words at once on a strip of cream paper across the foot of the frame: said in dark, the current word in red, the rest in brown |
| Labels, boards, cards, big numbers, windows | Slips of cream paper |

**Tools.** A scene finds these in `kit.style`. They are for cutting and moving paper, and hold no things. All sizes are pixels of the frame, 1080 by 1920.

| Name | What it does |
|---|---|
| `table(node, box)` | The picture, wiped for a new frame. Everything is laid on what it returns |
| `ground(ctx, color)`, `spread(ctx, t, at, { color, from, time }, draw)` | The page; a new page with everything `draw` lays on it, sliding over the old one at `at` |
| `sheet(ctx, color, shape, { lift, holes, rough, torn, clear, seed, grain })` | One sheet of paper, cut to a shape. `seed` gives another cut to a second piece of the same shape. A shape is any list of points, `[[x, y], …]`, in order around it, or one of those below |
| `place(ctx, { x, y, turn, scale, flip, about, lift, on }, draw)` | Moves everything `draw` lays as one thing. `about` is the pin it turns on. The light stays where it is |
| `within(ctx, shape, draw)` | Trims what `draw` lays to a shape |
| `oval(cx, cy, rx, ry)`, `block(x, y, w, h, r)`, `curve(points, closed)` | A circle or an oval; a block, `r` one radius or four; a smooth line through points, closed for a round shape |
| `strip(points, r, { flat })` | A strip along a line, `r` to each side: a limb, a pipe, a stem, a wire. A point may carry its own `r`, `[x, y, r]`, and the strip narrows |
| `wave(x0, x1, y, height, length, { phase, bottom })` | A sheet with a wavy top: hills, water, ground. `phase` moves the waves along |
| `puff(cx, cy, rx, ry, { bumps, deep, seed })` | A scalloped round: a cloud, steam, smoke, leaves, foam |
| `arrow(points, r, head)` | An arrow along a line |
| `along(points, gap, from)` | Places a steady step apart along a line, each with its angle: for what runs along it |
| `joint(from, to, a, b, side)` | Where the elbow or the knee is of a limb of two pieces, `a` and `b` long |
| `step(t, rate)`, `swing(t, amount, period, phase)`, `glide(t, at, time)` | Time in steps; a swing to and fro in steps; how far a move is, 0 to 1 |
| `lay(t, at, { from, turn, time })` | A piece that slides in, turned and held up, and lies down: give it to `place` |
| `tone`, `hash`, `clamp`, `COLORS`, `RAMPS`, `W`, `H`, `FLOOR` | A tone of a color, a steady random number, and the sizes. `FLOOR` is the lowest row for what matters: under it are the captions, or, without a voice, the apps' own text |

- **A sheet that stays the same costs nothing.** The base keeps the picture of each sheet and lays it again until its shape, tone, height, or turn changes. So move things by `step`, not by bare `t`: a picture where every sheet changes on every frame renders many times slower.
- **A strip wider than its bends** lies over itself and looks lumpy: cut a rounded shape instead.

`scene.js` of the style shows them at work: a thing cut open, limbs that walk, rows of land, and a page with words.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing cut well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/paper-cut/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, such as a small walking figure when the scene needs a head close up, cut the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is cut anew.** A thing with no preset is the usual case. Cut it in the manner above.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The page of the video's palette, and the hook in large letters cut out of paper, dark with red words. On the frame a cover is cut from, `ground` is one plain color and the captions' strip is gone: the base does both. A scene that lays rows of land or a page of its own leaves them out there, when `kit.timing.cover` is set, so only the thing stands on the page.
