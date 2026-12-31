# Riso

A print in two bright inks on paper, of anything. The style is a manner of drawing, not a subject: a machine cut open, a crowd, an animal, a place, a gadget, a number. It has no theme, no cast of figures, and no list of things it can draw. Every video draws what it shows from scratch, in the manner below. It stands on the `flat` world: how to write a scene is in `worlds/flat/scenes.md`. In this style the picture of a scene is one `custom` element that prints the whole sheet: that is the usual way here, not the last resort.

| | |
|---|---|
| Mood | Warm, bright, made by hand: a poster, a zine, a leaflet from a small press. Lively in blue and pink, calm in slate and aqua |
| Shows well | People and animals as flat figures, on the move. Places in a few large shapes. A thing cut open, with the part that works in the bright ink. Heat, light, pressure, or a flow as one ink printed over another. Before and after, or two sides, one ink each. Culture and history. A level, a share, an amount, and big numbers. One main thing at a time, large |
| Shows badly | More than two meanings of color: there are two inks and their mix, so four parts of a machine can't each have a color of their own. Things known by their color: a ripe and an unripe fruit, a flag, a traffic light. Small detail: a shape under 80 pixels falls apart in a tone and must be solid, and a line in both inks under 14 pixels shows double. Steam, smoke, glass, and other pale things need a tone behind them to be seen at all. Faces with a feeling, a real person's likeness, photos, and maps as they are. Dark scenes: the paper is always light. Soft slow motion. The fonts have the Latin letters of English and Western Europe, and no Cyrillic, Greek, or Turkish letters |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **Two inks and paper.** There are three solids: the first ink `a`, the darker; the second ink `b`, the bright one; and `both`, the deep color of the two on each other. The paper is the only white. Nothing else has a color, and there is no black and no gray.
- **Flat shapes without an outline.** Build a thing from a few large simple shapes, each one swatch. No outline around it and no small drawing inside it. If a shape doesn't read as a silhouette, change the shape.
- **A rim of paper parts things.** What stands in front gets a line of bare paper around it, `rim` of 5 to 10, so a thing never sticks to one of its own color behind it. The same line parts an arm from a coat and a leg from a leg.
- **Tone is dots.** A lighter color is a share of an ink, `a.3`, and the press turns it into round dots. Use tones for what is large and lies behind: a sky, a hill, a floor, water, a disc behind the main thing. Keep to 0.2 to 0.6: less is nearly paper, more is nearly solid. A tone needs a shape at least 100 pixels wide. What is small, and what matters, is solid.
- **Printed over, the inks mix.** This is the style's own means, so give it something to do in most scenes: a crown of a tree over the sun, heat over water, a shadow over a coat. Write the ink with a plus, `+b.5`, or stamp a layer with `over`.
- **Give each ink a meaning.** The second ink goes to what the voice is about now, or to what is alive, hot, or new; the first to the rest. For "before and after" and for two sides, one ink each, and keep it so through the video. A solid of the second ink is loud: one or two on a sheet.
- **One main thing, large.** It takes 500 to 900 pixels of the width. Leave bare paper around it, and at most one large shape of a tone behind it.
- **Cut open.** The shell is a thick solid wall of one ink, the inside is paper, what fills it is a tone, and the part that works is a solid of the other ink.
- **People and animals.** A clear silhouette first, seen from the side when it moves, with large simple limbs. Skin is one solid ink, hair and shoes another; no tone on a face, it falls apart into dots. A profile needs a nose and no eye; a dog, one dot. A feeling is a pose. A crowd is the same few figures in both inks, one row in front of another, each with a rim.
- **Things without an edge.** Steam and smoke are bare paper over a tone, with a tone low along one side. Light, heat, and a glow are an ink that fades, `glow` or `fade`, printed over.
- **Marks of movement.** An arrow, a wave, a current: solid lines of one ink, 14 pixels thick or more, or a row of discs along a line, `along`. A thing that rushes leaves its second ink behind: `slip`.
- **Movement.** Drawing by drawing, ten a second: every pose comes from the `now` the press gives. A walk is about twelve drawings, a shake two or three. A slow thing still changes at least every fifth drawing. The press shakes the second ink a little four times a second by itself; the grain and the dots stay with the paper.
- **Ink by ink.** A new sheet is laid the way a press does it: the first ink goes down the page, the second after it, both inside about half a second, `lay`. A thing that joins a sheet comes as dots that grow until they close, `ink` of `stamp`. Don't make it soft: nothing is half transparent.
- **The sheet.** The print stops 26 pixels short of the frame's edge, as a press does. The captions' strip lies over the lower part of the picture, at 1390 to 1580: keep the thing above it and only a floor or a tone under it.
- **Words.** Words, numbers, charts, labels, and captions are the world's and the stage's own elements in the style's fonts: do not draw letters into the picture. The sheet covers the whole frame whatever the element's place is, so give the picture only the cells its thing takes, and the words the others: they stand on bare paper and need no block. Words that must lie on the picture need a block, `fill`, and `over` with the picture's id. A big number at size `display` takes four rows and three columns for two digits and a sign; a bar's name has room for eight letters.

## The base

What is the same in every video, and is never drawn again or changed for one video: the inks, the press, the fonts, and the look of every kind of text, in `look/`; the cover, in `cover/`.

**Swatches.** Every tool takes one of these names for a color. A color of your own breaks the style.

| Swatch | What it is |
|---|---|
| `"a"`, `"b"` | A solid of the first or the second ink |
| `"both"` | Both inks, solid: the deep color. `"ink"` is the same |
| `"paper"` | No ink: takes away what lay there |
| `"a.3"`, `"b.5"` | A tone: that share of the paper is covered with dots |
| `"a.3+b"` | A mix: a tone of one ink with the other |
| `"+a.4"`, `"+b"` | Printed over: adds this ink and leaves the other as it is |

**Palettes.** The pair of inks and the paper. Name one with `palette` in what `createWorld` returns; without it, blue and pink.

| Palette | Inks, paper | When |
|---|---|---|
| `blue-pink` | Blue and bright pink, warm paper; the mix is navy | The style's own: most topics |
| `teal-yellow` | Teal and yellow, warm paper; the mix is deep green | Sun, food, summer. Yellow is pale on paper: fine as a large solid, lost as a thin shape or a light tone |
| `blue-orange` | Deep blue and orange, cool paper; the mix is dark plum | Work, machines, the city, heat |
| `green-red` | Deep green and bright red, warm paper; the mix is dark brown | Gardens, food, holidays, history |
| `slate-aqua` | Slate and aqua, cool paper; the mix is deep blue | The quiet one: sleep, water, health |

**Text.** Three fonts: Anton, narrow heavy capitals, for headlines and numbers; Bricolage Grotesque for plain words; JetBrains Mono for a program's lines. All under the SIL Open Font License.

| Text | Look |
|---|---|
| Number, headline | Printed in both inks with their grain, the second a few pixels off |
| Plain words, notes | The deep color, clean. A note is small spaced capitals under a short bar of the second ink |
| Marked words | The deep color on a stroke of the second ink. A headline with a marked word is not printed in two inks |
| Bars, line, units | Solids of the first ink, the one that matters in the second. Empty units are a pale first ink |
| Windows, cards | The first ink's pale tint under a solid bar of it, tags on chips of the second |
| Captions | Up to four words at once in capitals, on a strip of the first ink; the current word on the second |
| Labels | Paper chips with an edge of the first ink |

**Tools.** A scene finds these in `kit.style`. They are for drawing, and hold no things. Everything is in pixels of the frame, 1080 by 1920. `ctx` and a layer are plain canvas drawing contexts: after `ink(ctx, swatch)` any path of the canvas's own draws in the style too.

| Name | What it does |
|---|---|
| `print(node, box, t, draw, { lay, shake, rate })` | Prints a sheet in a custom element: `draw(ctx, now)` draws on clean paper, and the press makes ink of it. `now` is the time held for a drawing, ten a second unless `rate` says: take every movement from it, never from `t`. `lay: { a, b }`, 0 to 1: how far down the sheet each ink has come. `shake: false`: the second ink stands still |
| `layer(ctx)` | A clear layer for one thing. Use as few as the scene needs: each is a whole sheet |
| `stamp(ctx, layer, { x, y, turn, scale, flip, about, rim, over, ink, slip })` | Puts a layer on the sheet, moved, turned in degrees, sized, or mirrored about the point `about`. `rim`: bare paper around it, in pixels. `over: true`: printed over what is there. `ink: [a, b]`, 0 to 1: how much of each ink has come. `slip: [x, y]`: its second ink lies that much further off |
| `inside(layer, draw)` | What `draw` paints lands only where the layer is already painted |
| `carve(layer, draw)` | What `draw(mask)` paints is cut out of the layer |
| `edge(layer, swatch, dx, dy)` | Paints one side of everything on the layer: `"+a.4", -24, -18` a shade low right |
| `ink(ctx, swatch)` | Sets the canvas to a swatch, for a path of your own |
| `fade(ctx, from, to, x0, y0, x1, y1)`, `glow(ctx, from, to, x, y, r)` | One tone going to another along a line, or out from a point: give it to any tool in place of a swatch. To print over, both have the plus: `"+b"` to `"+b.0"` |
| `rect`, `disc`, `ring`, `poly`, `line` | `(ctx, swatch, …)`: a block `x, y, w, h, r`; a circle or an oval `cx, cy, rx, ry`; a circle's edge `cx, cy, r, width`; a shape through `[[x, y], …]`; a line through them, `width` thick |
| `tube(ctx, swatch, [[x, y, r], …])` | A line with round ends, `r` to each side of each point: a limb, a branch, a hose |
| `curve(points, closed)`, `along(points, gap, from)` | A smooth line through points, for `poly`, `line`, or `tube`; points a steady step apart along a line |
| `held(t, rate)`, `cycle(t, n, rate)` | Time held for longer, for a slow thing; which drawing of a cycle of `n` is on now |
| `hash(a, b)`, `clamp(v, a, b)`, `W`, `H`, `MARGIN` | A steady random number, a limit, and the sizes |

`scene.js` of the style shows them at work on three sheets.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing drawn well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/riso/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, draw the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is drawn.** A thing with no preset is the usual case. Draw it in the manner above.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The paper of the videos behind the picture, and the hook in narrow heavy capitals of the first ink with the second ink's shadow, its marked words on the second ink, over one thick bar. It takes the video's palette. On the frame a cover is cut from, the print goes to the edge and nothing shakes: the base does both. Bare paper around the thing makes the best cover, so leave a floor or a sky of a tone out of that frame, when `kit.timing.cover` is set.
