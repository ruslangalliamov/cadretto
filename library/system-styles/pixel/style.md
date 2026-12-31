# Pixel

Pixel art of anything. The style is a manner of drawing, not a subject: a machine cut open, an organ, an animal, a person, a place, a gadget, a number. It has no theme, no cast of figures, and no list of things it can draw. Every video draws what it shows from scratch, in the manner below. It stands on the `flat` world: how to write a scene is in `worlds/flat/scenes.md`. In this style the picture of every scene is one `custom` element that takes every cell of the grid: that is the usual way here, not the last resort.

| | |
|---|---|
| Mood | Clear and a little warm: a careful drawing in large pixels, as serious or as playful as the video is |
| Shows well | How a thing is built and works, cut open. The body and what goes on in it. Animals, people, places, gadgets, food, in a simple and readable form. Amounts and comparisons as drawn things and as the world's numbers and charts. One main thing at a time, large |
| Shows badly | Detail finer than a pixel: small print, threads, hair. A real person's likeness, photos, and maps as they are. Smooth slow motion and soft light: things move in steps and tones are flat. Long text on the picture. The font has the Latin letters of English and no accents or other scripts |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **The screen.** The picture is 180 by 320 large pixels, 6 px of the frame each. The picture lives in rows 0 to 228; under it is the dark band of the captions. A video without a voice has no band: the picture has rows 0 to 260, and the apps' own text covers what is lower. Nothing is smooth, blurred, or blended: a pixel is one flat color.
- **One main thing, large.** The thing the voice is about takes 80 to 150 pixels of the width. A thing that matters is never under 12 pixels. Leave empty ground around it.
- **Outline.** Every thing has a dark outline one pixel wide, the color `outline`. Draw the thing on a `layer` and `stamp` it: the outline comes by itself. Parts inside a thing are parted by lines of their own deep tone, not by black: `join` puts a part on a thing so.
- **Three tones.** A surface is one color in two or three of its four tones: base, a shade low and to the right, a highlight high and to the left. The light always comes from the upper left: `edge` paints a shade or a light along one side of any shape. A soft turn of a form is dots of the next tone, `dots`, never a blend.
- **Few colors.** A thing is one or two colors, plus `steel` or `cream` for what is plain. Give a color a meaning in a video and keep it. `accent`, gold, is only for the part the voice is about now.
- **Cut open.** To show the inside, keep the shell's outline and a rim of its color, fill the inside with a deep tone, and draw the parts in it bright, each its own color. Cut with `carve`, or paint the inside with `inside`.
- **Ground.** By default a dark empty ground, `ground`: `night.2`, going to `night.1` lower down in dots, with a shadow of dots, `dots` in a flat oval, under a thing that stands. A place, such as a room or a street, is drawn in two or three dim flat tones, darker than the thing, so the thing stays the brightest.
- **Movement.** Things move by whole pixels and in steps: a cycle of two to four drawings, `cycle`, a snap from one place to the next, a blink. A thing that shakes moves one pixel. Nothing eases slowly. Each thing has its pace: a heavy or slow one changes 2 to 4 times a second, a living one 5 to 8, a flow, a shake, or a count 12 to 15. A thing that turns, swings, or leans is drawn once and stamped with `turn`.
- **Things without an edge.** Steam, smoke, fire, light, a glow have no outline: two or three flat shapes of light tones that change in steps and thin into dots at the rim.
- **Marks of movement.** An arrow, a wave of sound, a current, a path: plain lines and arcs of one color with a meaning, two or three pixels thick, outlined like a thing, moving in steps. `along` gives the places of what runs along a line.
- **A thing as dark as the ground.** Keep its dark outline and give it a rim of its light tone inside, or put a lighter patch of ground behind it. Never a light outline.
- **People and animals.** Simple and whole: a clear silhouette first, then two or three inner shapes. A feeling is a pose, not a face. Close up, a face is eyes of two or three pixels and a mouth line.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's font: do not draw letters into the picture. Any text over the picture needs a solid block, `fill`, and `over` with the picture's id. Words on a drawn thing, such as a screen or a sign, are bars of the text's color, not letters; words that must be read are a text element over that place. A label stands on empty ground below or beside its part, never on the drawing, and its line reaches the part. Letters are large: leave three rows of the grid for a big number and one for a label, and keep a bar's name to five letters when the chart is half the frame wide.

## The base

What is the same in every video, and is never drawn again or changed for one video: the screen, the colors, the font, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Colors.** Fourteen colors, each in four tones from light to deep: `steel`, `cream`, `red`, `orange`, `gold`, `green`, `teal`, `blue`, `violet`, `pink`, `rose`, `brown`, `skin`, `night`. Name a tone as `"blue"` for the base, `"blue.0"` light, `"blue.2"` shade, `"blue.3"` deep. Colors with a job: `outline`, `ink`, `accent`, `muted`, `imagined`, `line`. Keep to them: a color of your own breaks the style.

**Text.** One font, Cadretto Pixel, in three sizes: a pixel of a letter is one, two, or three pixels of the art, so `note` is as large as `body`. The words stand on the art's pixels wherever a scene puts them, come and go at once, and a label's line is drawn in pixels: the stage does this, a scene does nothing for it. Don't set a font size of your own.

| Text | Look |
|---|---|
| Number | Gold digits, a cream caption, on a dark plate with a violet stepped edge: `fill: "ink"`, `tone: "accent"` |
| Text | Cream, or on a gold block with dark words, `fill: "accent"`, for a sign |
| Slug | One line: the name in muted violet, the part in gold |
| Captions | Up to four words at once, on the dark band: said in cream, the current word in gold, the rest in muted violet |
| Labels, boards, cards | Dark plates with the same stepped edge |

**Tools.** A scene finds these in `kit.style`. They are for drawing, and hold no things.

| Name | What it does |
|---|---|
| `screen(node, box)` | The pixel screen, wiped for a new frame. Everything draws on what it returns |
| `layer(ctx)` | A clear layer for one thing |
| `stamp(ctx, layer, { x, y, outline, turn, flip, about })` | Puts the layer on the screen, moved by whole pixels, with its outline. `turn`: degrees about the point `about`; `flip`: mirrored there. Quarter turns and flips are exact; at other angles thin lines break up, so turn things two pixels thick or more |
| `inside(layer, draw)` | What `draw` paints lands only where the layer is already painted: a shade, a highlight, the inside of a shell |
| `carve(layer, draw)` | What `draw` paints is cut out of the layer: a window, a hole |
| `rect`, `line`, `disc`, `ring`, `poly` | `(ctx, color, …)`: a block; a line `x0, y0, x1, y1, width`; a circle or an oval `cx, cy, rx, ry`; its edge `cx, cy, rx, ry, width`; a shape with straight sides, `[[x, y], …]`. All with hard edges |
| `curve(points, closed)`, `along(points, gap, from)` | A smooth line through points, for `poly` or `tube`; points a steady step apart along a line |
| `tube(ctx, color, points, r)` | A line with round ends, `r` to each side: a pipe, a wire, a limb. A point may carry its own `r`, `[x, y, r]`, and the line narrows |
| `rounded(ctx, color, x, y, w, h, r)` | A block with round corners |
| `edge(layer, color, dx, dy)` | Paints one side of everything on the layer: `-2, -2` a shade low right, `1, 1` a light high left |
| `join(thing, part, color)` | Puts a part's layer on a thing's, with the line of `color` between them |
| `dots(ctx, color, share, draw)` | Dots of a color in the shape `draw(mask)` paints |
| `ground(ctx)` | The empty dark ground |
| `sprite(ctx, rows, x, y, { colors, flip, scale })` | A drawing given as rows of letters, each letter a color: for a small thing drawn pixel by pixel |
| `dither(ctx, color, x, y, w, h, share)` | Dots of a color over a plain block |
| `fade(ctx, from, to, y0, y1)` | One color going to another down the rows, in dots |
| `magnify(ctx, { x, y, scale })` | Zooms in by whole steps |
| `cycle(t, n, rate)` | Which drawing of a cycle of `n` is on now |
| `tone`, `hash`, `clamp`, `COLORS`, `RAMPS`, `PX`, `W`, `H`, `GROUND` | A tone of a color, a steady random number, and the sizes |

`scene.js` of the style shows them at work on plain solids.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing drawn well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/pixel/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, such as a small standing figure when the scene needs a head close up, draw the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is drawn.** A thing with no preset is the usual case. Draw it in the manner above.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The dark ground of the videos behind the picture, and the hook in the pixel font, cream with gold words and a hard dark shadow. On the frame a cover is cut from, `ground` is one plain color and the captions' band is gone: the base does both. A scene that paints a backdrop of its own leaves it out there, when `kit.timing.cover` is set.
