# Voxel

Anything built of small matte cubes of one size. A thing is known by its silhouette and its color, as in pixel art with depth, and it stands in warm sun and light air. The style is a manner of building, not a subject: a gadget cut open, an animal, a person, a street, a heap of coins. It has no theme and no list of things it can show. Every video builds what it shows from scratch, in the manner below. It stands on the `solid` world: how to write a scene, with its camera, texts, people, and screens, is in `worlds/solid/kit.md`.

| | |
|---|---|
| Mood | Friendly, bright, tidy: a model on a sunny table, as serious or as playful as the video is |
| Shows well | A thing that is put together, taken apart, filled, or emptied before one's eyes. Amounts as heaps, rows, and levels one can count. Simple household things and gadgets, cut open too. Places, plants, animals, and people as simple whole figures. Boiling, steam, and glow as cubes that change |
| Shows badly | Exact and fine shapes: gear teeth turn into uneven steps, and threads, thin wires, and small print are lost. A round or slanting thing has a stepped edge. Hands: a hand is a plain block with no fingers, so it can point, hold up, or carry, and never grip or press a small thing. Faces: eyes and a mouth, five of them, which read close up and hardly at all in a full figure. A real person's likeness. Cloth that folds, and a thin stream or a splash. Dark and gloomy moods: the light is always day. Long text on the picture |

## The manner

Hold to these in every scene. They are what makes two videos look like one style.

- **One cube.** Everything is drawn on one grid, and a cube is always 0.125 units. Never scale a drawing: a larger thing has more cubes, not larger ones.
- **Large enough to read.** The main thing is 25 to 45 cubes across. A part that matters is at least 3 cubes thick, and a gap that matters is at least 2. What can't be told at that size is shown larger, by itself, and not in finer cubes.
- **Silhouette first.** Pick the side from which the outline alone says what the thing is, and turn that side to the camera. Then make its telling parts larger than life: a dog's ears and muzzle, a kettle's spout.
- **Few colors.** A thing is two or three colors, plus `chalk`, `steel`, or `ink` for what is plain. Give a color a meaning in a video and keep it. `accent`, cobalt, is only for what the voice is about.
- **Large faces are alive.** Grass, a coat, a crown of leaves is a loose mix of a color and its next tone, `mix`, with 10 to 30 of 100 cubes lighter. What is made by people is one plain color.
- **Cut open.** Take away the front half with `carve.where`, and paint the row at the cut in the light tone, such as `"teal.0"`, so the wall's thickness shows. Draw what is inside in bright colors. A part that matters may stand out of the cut, whole.
- **Movement goes by cubes.** A level rises row by row. What boils, burns, or flows is drawn anew 8 to 12 times a second with `change`. Legs and wings are two to four drawings shown in turn. A whole thing that travels may glide, as the camera does.
- **Putting together.** `build` brings the cubes to their places from above, or from a heap that lies on the floor; run back, it takes the thing apart. It suits the main thing, not everything in the frame.
- **Things without an edge.** Steam, smoke, and clouds are cubes of `steam` or `chalk` in clumps, thinner toward the end. Fire and heat are `hot` with some `lamp`.
- **Ground.** An empty light floor with a soft shadow. A place is a piece of land one or two cubes thick, with a cut edge, that stands on that floor.
- **Turned things.** A thing stands along the grid or is turned as a whole. Small turns look right; for a quarter turn, draw it turned, with `add` and `turn`.
- **Words.** Words, numbers, charts, and labels are the stage's and the screens' own elements in the style's font. Don't build words from cubes. One large sign or digit may be, with `rows`, when it is a thing in the scene.

## The base

What is the same in every video, and is never changed for one video: the cube, the colors, the light, the font, and the look of every kind of text and of people, in `look/`; the cover, in `cover/`.

**Colors.** Each has three tones: `"teal"`, `"teal.0"` lighter, `"teal.2"` darker. Keep to them: a color of your own breaks the style.

| Kind | Names |
|---|---|
| Plain | `chalk`, `stone`, `steel`, `ink` |
| Bright | `tomato`, `tangerine`, `sun`, `leaf`, `teal`, `sky`, `lilac`, `rose`, and `accent` |
| Skin, wood, earth, fur | `sand`, `honey`, `cocoa`, `umber` |
| Give light | `hot` orange red, `lamp` warm yellow, `cool` blue |
| Seen through | `water`, `juice`, `oil`, `wine`, `glass`, `steam` |

The plain and bright names, and the four after them, are also materials of the kit: `materials.teal`.

**Two ways to build.** Draw on the grid with `kit.style.drawing()`: this is the usual way, and the outline is stepped. The kit's own shapes, such as `rodGeometry` or `springGeometry`, get the same cubes' seams on their faces and keep a smooth outline. Take them only for what has to turn exactly, such as a wheel, a spring, or a thin rod, and never for the main thing. A shape of the kit can also be cut into cubes, with `shape`.

**Tools.** A scene finds these in `kit.style`. Places and sizes are in cubes. A cell's middle stands at whole `x` and `z`; `y` counts rows up from the floor, and row 0 stands on it.

| Name | What it does |
|---|---|
| `drawing()` | A new empty drawing. Its shapes fill cells and return the drawing, so they chain. A shape's color is a name, or a function `(x, y, z)` that gives one |
| `.box(color, from, to, { round })` | A block, both corners filled. `round`: how far its edges are cut back |
| `.ball(color, at, r)` | A ball, or an egg with `[rx, ry, rz]` |
| `.turned(color, at, [[r, h], …], { axis, squash })` | A turned thing: a pot, a wheel, a bottle |
| `.tube(color, points, r)` | A round line: a pipe, a branch, a limb. A point may carry its own radius, `[x, y, z, r]` |
| `.plate(color, outline, z0, z1, { axis })` | A flat shape with a drawn outline |
| `.rows(rows, key, at, { deep, axis })` | A picture given as rows of letters, each letter a color |
| `.shape(color, geometry, matrix)` | A closed shape of the kit, cut into cubes |
| `.fill(color, from, to, test)`, `.where(color, test)` | The cells for which `test` is true: of a block, or of what is already filled |
| `.carve.…`, `.paint.…` | The same shapes: `carve` empties cells and takes no color, `paint` gives a new color to filled cells |
| `.add(other, at, { turn })`, `.mirror(axis)`, `.get(x, y, z)` | Another drawing put in, by quarter turns; one side copied to the other; a cell's color |
| `.thing({ ground })` | The thing for the scene, a group. `ground: false` for what doesn't stand on the floor |
| `thing.build(k, { order, from, heapAt, flight })` | Puts it together, `k` from 0 to 1. `order`: `up`, `down`, `left`, `right`, `front`, `out`, `any`, or a function. `from`: how far the cubes come from, or `"heap"` |
| `thing.change(state, (x, y, z, name) => color)` | Changes cubes as the video goes; `null` takes a cube away. It is drawn again only when `state` changes, so step it: `Math.floor(t * 10)` |
| `thing.cell(x, y, z)`, `thing.count` | Where a cell is in the scene, for a label; how many cubes there are |
| `mix(a, b, share)`, `weave(a, b, size)`, `rise([…], low, high)` | Colors by the cell: a loose mix, a check, tones from low to high |
| `snap(value)`, `cycle(t, n, rate)`, `curve(points)`, `hash(x, y, z)` | A place moved to whole cubes; which of `n` drawings is on; a smooth line for `tube`; a steady random number |
| `CUBE`, `COLORS` | The size of a cube, and the colors |

A shape fills only what is drawn in its cells, so a drawing may begin below the floor by accident: a tube at the ground does. Empty it with `carve.where((x, y) => y < 0)`.

**People.** `figure()` gives a toy of cubes with a large head and thick limbs. Everything about figures in the kit works: poses, walking, holding.

| Choice | Values |
|---|---|
| `skin` | 0 to 3: `sand`, `honey`, `cocoa`, `umber` |
| `top` | 0 to 7: `tangerine`, `teal`, `lilac`, `sky`, `tomato`, `sun`, `leaf`, `rose` |
| `hair` | 0 to 4: `umber`, `ink`, `tangerine`, `sun`, `stone` |
| `cut` | `short`, `bun`, `long`, `none` |
| `wear` | 0 a shirt, 1 a jacket, 2 a dress |
| `face()` | `calm`, `smile`, `wow`, `shut`, `sad` |
| Robot's `body` | 0 to 3: `chalk`, `teal`, `tangerine`, `lilac` |

In a full figure a feeling is a pose; a face is for a head that fills a third of the frame. Height 4 suits a scene of a person and things. Animals have no blank: draw them.

**Liquid and cloth.** Water in a cut vessel is best drawn on the grid and moved with `change`. The kit's liquids come in the style's colors: `water`, `juice`, `oil`, `wine`, `milk`. `strap()` gives a smooth woven band: a belt, a sling. Cloth laid flat is a drawing in `weave`.

**Text.** One font, Rubik Bold. It has Latin letters with accents, Cyrillic, and Hebrew, and the signs `% ° × − €`. It has no arrows: draw those.

| Text | Look |
|---|---|
| Big number, title | Cobalt digits, navy words, a light outline, no plate |
| Labels, counters, boards, cards | Milk plates with a navy edge and a corner missing at each side, as if one cube was taken; numbers cobalt |
| Imagined part's label | The same with a crimson edge |
| Captions | Navy when said, cobalt for the current word, gray blue for the rest, on light |
| Screens | A pale blue page; bars and fields made of square blocks, cobalt for the one that counts |

Keep a number off the drawing: on the empty air above it, it reads at once.

`scene.js` of the style shows all of it at work on plain things.

## Presets

A preset is a drawing worth using again: a figure that comes back in a channel's videos, a thing built well once. There are two places for them, and both may be empty:

| Where | Whose |
|---|---|
| `presets/` in this folder | The style's own: they come with it. Never save here: an update would take the style as changed |
| `channels/<channel>/presets/voxel/` | The channel's own. The channel's `staging.md` names the folder, so every video of the channel reads it |

- **A preset is a blank, not a limit.** First decide what the video has to show. Then look whether a preset is that very thing. If it is, copy its code into the video's `scene.js` and change it as the scene needs. If it is only close, build the thing from scratch. Never change what a video shows so that a preset fits.
- **What is not there is built.** A thing with no preset is the usual case. Build it in the manner above.
- **Saving is rare, and the user's to say.** Offer to save a drawing only when the same thing has come back in a second video, or when the user asks. Save on their yes, into the channel's folder, and add a line about it to the channel's `staging.md` if there is none. How a preset is written is in `presets/README.md`.

## Cover

The light air of the videos behind one thing of cubes, large, and the hook in Rubik Bold, navy with cobalt words. A thing half put together makes a good cover: it says at once what the style is.
