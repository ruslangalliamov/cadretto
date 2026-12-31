# Scenes in the flat world

Read this when the style's `style.json` says `"world": "flat"`. A flat picture is a page: the world gives it no 3D parts and no camera that goes round them. This file holds what the `scenes`, `quality-check`, `package`, and `revise` skills and the reviewer leave to the world. Everything else in those skills holds.

The style's `style.md` says which of two ways its pictures are made:

- **From the ready elements.** Words, numbers, charts, icons, and windows stand on the grid, and come in and go.
- **As a drawing.** The picture of a scene is one `custom` element that takes the whole grid, drawn with the style's tools: a person, a place, a thing cut open, whatever the video shows. The ready elements give only the words, numbers, and charts over it.

What follows holds for both, and says so where they differ. Where it speaks of the voice, a video without one goes by [A video without a voice](#a-video-without-a-voice).

## What a scene is

`composition/assets/scene.js` describes the picture as data. `createWorld(kit)` returns:

| Field | What it holds |
|---|---|
| `elements` | Everything on screen: a list of elements, each with its type, its place on the grid, and its time |
| `claims` | What the voice says the screen shows, checked before every preview and render. Make them with `kit.claimShows(...)` |
| `callouts` | Labels with a leader line, as in every world: the fields that place them, such as `dx` and `dy`, are in the table of labels in `worlds/solid/kit.md`. A drawing takes them for the names of its parts; a picture of ready elements rarely needs them, as the words are on screen already |
| `anchors` | Optional points for labels: `{ name: { element, x, y } }`, x and y from 0 to 1 across the element's place |
| `sounds` | Sound events, from the sound effects the video can use: the channel's and the video's own. With none, `sounds: []` |
| `palette` | Optional: the name of one of the style's palettes, for the whole video. Without it, the style's own colors |

The kit gives the scene:

- `beat(id)`: a scene's `start`, `end`, and `length`, in seconds.
- `mark(key)`, `mark(key, { end: true })`: when a marked moment of the voice starts or ends. Marks are written in the `text` of `scenes.json` as `{key|spoken words}`. Time everything from marks: they cost nothing and keep working when the words are translated. `{pause 2}` there is not a mark but a silence of 2 seconds, and a scene without words has no marks: time it from `beat(id)`.
- `word(text, { scene, nth, end })`: when a word is said. A mark is safer: a word changes when the script does.
- `timing`: the whole timing, with `timing.duration`, the length of the video.
- `shows(id, t)` and `claimShows(id, expected, at, { until, within })`: see [Numbers](#numbers).

The fields of every element are described at the top of `stage/elements.js`: read it before writing a scene. In short:

| Element | Shows | Its own fields |
|---|---|---|
| `text` | A phrase from `labels` | `label`, `size` |
| `number` | A value that can count up or down | `value`, or `from` and `to` with `count: [start, end]`; or `values: [{ at, value, over, caption }]`; `prefix`, `suffix`, `decimals`, `caption`, `size` |
| `chart`, kind `bars` | Two to four amounts side by side | `bars: [{ label, value, at }]`, `accent`, `grow`, `prefix`, `suffix` |
| `chart`, kind `line` | One amount over time | `values`, `start`, `end`, `grow: [start, end]`, `prefix`, `suffix` |
| `chart`, kind `units` | A share of a whole as squares: 79 of 100 | `total`, `across`, and `follows`: the id of a number it fills with; or its own `from`, `to`, `count` |
| `icon` | One simple shape | `name`: `coin`, `cup`, `clock`, `calendar`, `house`, `briefcase`, `card`, `cart`, `person`, `percent`, `arrow-up`, `arrow-down`, `check`, `cross`, `power`, `file`, `chat`, `picture`, `terminal`, `table`, `mail` |
| `window` | A program's window: a file, a terminal | `title`, `icon`, `lines: [{ kind, label, stub, at, type, strike, mark, tag, tagAt, tone, cursor, changes, press }]` |
| `window`, kind `chat` | A chat of two sides, and the field a message is written in | `title`, `icon`, `messages: [{ side, name, label, icon, stub, at, wait, type, marks }]`, `draft: { label, type, sent }` |
| `window`, kind `pane` | An empty window that other elements stand in | `title`, `icon`, `grid: { columns, rows }` |
| `cursor` | A pointer with a name that goes from thing to thing and rides the words it works on; or a caret that jumps from line to line | `label`, `side`, `kind`, `stops: [{ at, over, to, line, span, draft, send, edge, x, y, click }]` |
| `slug` | The story's short name and the part of the story, across the top for the whole video | `label`, `parts: [{ at, label }]` |
| `video` | A finished video file in a window, such as a clip in another style | `src`, its path in `composition/`; `start`, `shape`, `focus`, `zoom`, `round`; `place: "frame"` for the whole frame. See [Clips](#clips) |
| `custom` | The whole picture, in a style that draws; elsewhere, anything the others can't make | `draw(node, t, box)`, which draws into `node` at time `t`; words of its own in nodes marked `data-words` |

A `text` also takes `face` (`head`, `body`, or `code`: the style's font for headlines, plain words, or a program's text), `kind` (`source` for a source card with a small `tag` word, `divider` for a rule with words on it; where along the rule they stand is the style's look), and `marks`: see [Marked words](#marked-words).

Every element has `place: { row, rows, col, cols }` on the grid, `at` (or `scene` with `delay`) for when it comes in, and `until` (or `duration`) for when it goes; by default it goes at the end of its scene. Any element can lean (`tilt`), lie over another (`over`), and stand in a window (`on`): see [Windows that lean, lie over one another, and hold things](#windows-that-lean-lie-over-one-another-and-hold-things). A cursor has no place of its own. Words never live in `scene.js`: every phrase, caption, and bar name is a key of `labels` in `scenes.json`.

The grid is the safe part of the frame, clear of the captions and of what the apps lay over the video, cut into the columns and rows the style's `look.js` sets. Rows and columns count from 0 at the top left. No element stands outside the grid, so nothing lands under the captions or the apps' buttons. A drawing may paint on past its place, to the edges of the frame, where its style says so: past the grid goes only the ground, such as the sky, a wall, or grass, and what matters stays inside.

**Palettes.** A style may give other colors of its look by name, as `palettes` in its `look.js`; its `style.md` lists them and what each suits. `palette: "<name>"` in what `createWorld` returns paints the whole video in one: the page, the elements, the labels, the captions, and the cover. Pick it by the topic, and by what the channel's sections say. A name the style doesn't have stops the scene with an error that lists the names it has. Without it, the video has the style's own colors.

## Clips

A `video` element plays a finished video file in a window: a clip the system made beforehand in another style, so one video can show several styles while its own frame stays in its style. The file lies in the project's `composition/clips/`, and `src` names it from `composition/`, as `"clips/pixel.mp4"`. A clip at 30 frames a second, the rate the system renders at, goes frame for frame. It holds its last frame when it runs out, and its sound never plays. A video can also show the places of its story each in a style of its own, one clip after another over the whole frame, with the flat frame holding the captions and the words on the picture: see [Places in other styles](#places-in-other-styles).

- **The window.** `shape`, width over height, sets it inside the element's place: the largest window of that shape stands in its middle. A vertical clip in a window of another shape is cut: `focus` keeps a point of it in view, the middle by default. In a video without a voice the action stands a little above the middle, at about `{ y: 0.44 }`.
- **The whole frame.** `place: "frame"` gives the clip the whole frame, past the grid and under the apps' buttons, as any video's picture: a vertical clip fills it uncut. Everything else on screen lies over it, and a later clip of the whole frame lies over an earlier one, so one can fade in over another. The frame's own words over it need a solid block, `fill`, to read on every clip.
- **Words inside a clip are its picture.** The checks don't measure them, and what lies over the window may cover them. In a small window they shrink with the clip: look at its frames in a preview, and make sure the words that matter would read on a phone.
- **Only in the flat world.** A window on a screen of a part or on a card can't hold a video.
- **Shooting a clip.** `node tools/clip.mjs <project-name> <clip-name> <style-id> <scene> <seconds>` shoots a scene in a style into `composition/clips/<clip-name>.mp4`, with a key frame every 10 frames, so the video renders fast. The scene is a scene file of the project written for the style's world, by its path from the project folder. The project's `clips.json` records what each clip was shot from. `--again` shoots a clip again from its record, and the project's name alone lists which clips are current. A file of the author's own, such as a screen recording, goes into `composition/clips/` as it is.
- **A clip that follows the voice.** `--from <place>` tells the tool where in the video the clip stands, and the clip's scene gets the voice of that stretch: `mark()`, `word()`, and `beat()` answer in the clip's own seconds, as in any scene. So time what happens in it from marks, never from numbers copied out of `timing.json`. A place is a second of the video, a scene, or a mark where it starts, `sore:end` where it ends, with seconds added or taken away, such as `sore-0.15`. `--to <place>` in place of the length runs the clip up to there. Name both by marks and scenes, as the element's `at` and `until` are, and the clip finds its stretch again when the voice changes:

```bash
node tools/clip.mjs <project-name> ankles <style-id> clip-scenes/ankles.js --from sore-0.15 --to enough
```

  A scene of the voice that the clip catches in part is cut at the clip's edges, so `beat()` of it starts at 0 or ends with the clip, and `beat("clip")` is the whole clip. A mark outside the stretch is an error that names the marks inside. The captions' place is kept free in the clip, as in any video with a voice: the checks hold its labels and texts clear of the captions, which the frame draws over it.
- **When the words move.** A clip that follows the voice remembers the words, marks, and scenes it was shot on. When they are no longer where they were, `preview`, `review`, `render`, and the quality check stop and name it, and `node tools/clip.mjs <project-name> --moved` shoots again the clips that moved and no others. A mark added for something else leaves a clip as it is.
- **Looking before shooting.** `--frames 0.5 1.7` at the end of the command checks the clip's scene and saves those seconds of it as stills in `preview/clips/<clip-name>/`, in a fraction of the time, and shoots nothing. For a clip already shot, its name and `--frames` are enough.
- **Files clips share.** A clip's scene may import files that lie beside it, such as `import { pill } from "./pill.js"`, and files in folders there. Write a thing several clips show once, in a file of its own. When it changes, every clip that uses it is out of date.
- **A clip is a file the video is made from.** The render records it with the rest of `composition/`, so a clip changed after the render makes the video out of date. The quality check fails a clip whose file isn't the one `clips.json` records, and warns about one shot on parts the system has since changed: it still plays as it was shot.

### Places in other styles

`styles` in `direction.json` lists the places of the story that other styles show. Each is a clip, or several, with `place: "frame"`, written for the world of its own style and shot with `--from`.

- **The frame holds what stays the same:** the captions, the words and numbers on the picture, and the sounds, which are timed from marks in `scene.js` as ever. A clip has no sound. Give the frame's words a solid block, `fill`, so they read over every clip. A label on a part belongs in the clip, where the part is.
- **One clip ends where the next begins.** Write the moment once, `const cuts = { inside: beat("down").start }`, and give it to the `until` of one and the `at` of the next, with `enter: "none"` and `exit: "none"` for a plain cut, and shoot the clip with the same place. A clip that stands at another moment than it was shot for is an error, and so is one that runs out before it leaves. When a clip is meant to stop on its last frame, add `hold: true` to its element.
- **What goes across a seam stays itself.** The same thing in two styles is drawn by two kinds of light, so the same color number doesn't come out the same color: hold it by eye, in the frames of both clips. Let it stand in about the same part of the frame on both sides, and move the same way.
- **The sheet of seams.** `preview.mjs` makes `preview/seams.jpg`: for each change of clip the frame before and the frame after, side by side, with a ruler of ten steps between them. `node tools/preview.mjs <project-name> --seams` makes it alone. Check on it that what carries the story across keeps its color, its size, and its place, and that a viewer knows at once where they are now. The tool warns when a clip starts or ends on a frame that is nearly empty or nearly black, and when the page flashes by between two clips. An empty frame of a style with a pattern on its page it can't tell from a full one: that is for you to see.

## Writing the scene

1. **Read the style and the channel's staging.** The style's `style.md` says which elements and sizes it uses and how color works. The channel's `staging.md`, and the files it points to, say what the channel wants of the picture.
2. **Sketch each scene on the grid first.** For every scene of `scenes.json`, write down which elements are on screen at its fullest, and the rows each one takes. For a drawing, write down what is drawn, how large it is, and where the words stand clear of it. One idea per screen. The `visual` of the scene says what the viewer sees: build that.
3. **Bring each thing in on its words.** An element comes in at the mark of the words it shows, or a moment before. Within a scene, things can come in one after another as the voice reaches them. A drawing can be there from the start of the scene: then what happens in it, a part that lights up, a thing that starts to move, comes on the words.
4. **Fill the grid at every moment.** A drawing takes the whole grid by itself: how large its main thing is, and how much empty ground it keeps, is the style's to say. For ready elements, the things on screen together reach from the top rows to the bottom rows, from the first moment of a scene, not only once everything is in. A thing that comes in late gets room that the earlier ones don't leave empty for long: start the scene with the large element low on the grid, or give the first element more rows. A line that grows over many seconds leaves its place empty until it climbs: give it fewer rows, or put what the voice is saying above it. The checks warn about a band of empty paper when the channel asks for it.
5. **Keep it moving.** Something comes in, goes, counts, grows, or moves at least every few seconds, on the voice. A scene that holds one still screen for longer than a sentence needs a second thing to come in.
6. **Mark the words the picture reacts to,** such as `{year|eighteen hundred and twenty-five dollars}`, in the `text` of `scenes.json`. New marks need no new voiceover.
7. **Hold every number to the voice.** See [Numbers](#numbers).
8. **Leave room to read.** A phrase stays on screen at least 0.7 s plus 0.3 s a word. The checks warn when it doesn't.
9. **Use `custom` as the style does.** In a style that draws, it is the picture: start with it. In a style of ready elements it comes last, when they can't show something the voice needs, and it draws that into its own place. Either way keep to the style's colors and font. A style can give tools and drawings for it, such as a brush or a photo in its print: its `look.js` exports `builders(kit)`, and the scene finds them in `kit.style`, as `const { halftone } = kit.style`. The style's `style.md` lists them. Use them as they are, and don't copy their code into `scene.js`. To the checks a drawing is a picture, not words: a thing with a plate may lie over it, and a cursor's name may rest on it. Words the drawing must keep in view, such as a sign in a photo, go in a node of the drawing marked `data-words`: nothing may cover them, and they stay in the grid when it leans. Words it draws without the mark are part of the picture.

```js
export function createWorld(kit) {
  const { beat, mark } = kit;
  const save = beat("save");
  return {
    elements: [
      { id: "head", type: "text", label: "head", size: "note", place: { row: 0 }, at: 0, until: kit.timing.duration },
      { id: "rent", type: "number", from: 0, to: 1400, prefix: "$", caption: "perMonth", place: { row: 1, rows: 4 },
        scene: "rent", count: [mark("rent"), mark("rent", { end: true })] },
      { id: "split", type: "chart", kind: "bars", prefix: "$", place: { row: 6, rows: 6 }, scene: "save",
        bars: [{ label: "rentBar", value: 1400 }, { label: "saveBar", value: 300, at: mark("save") }], accent: [1] },
    ],
    claims: [kit.claimShows("rent", 1400, mark("rent", { end: true }), { until: beat("rent").end - 0.3 })],
    sounds: [],
  };
}
```

## A video without a voice

- **The plan in place of the voice.** Show what the `visual` of each scene says, and take the times from `beat(id)`: there are no marks. Where this file says "on the voice", read "when it happens in the picture", and where a style keeps a color for what the voice is about, give it to what the scene is about at that moment.
- **More room.** There are no captions, so the grid reaches lower. An element that takes every row fills it.
- **Claims.** A number on screen still gets its claim: the value is the one the plan states, and `at` is the moment it lands, counted from `beat(id).start`.

## Marked words

A text's label, a chat's message, and a number's caption can mark words for the style's marker: `==words==` stand on a solid bar of the accent color, and `**words**` stand out in the strong color. `marks` gives the moment each marked phrase is drawn, left to right, one time per phrase in the order they come; `null`, or no time, means it is already drawn when the text comes in. A caption takes no `marks`: its marker is there when it comes in. A window's line shows its words as the program does, `==` and all: it is marked whole, with `mark`.

- **Break marked lines by meaning.** Write the line breaks into the label with `\n`; an empty line starts a new paragraph. A text with breaks never wraps on its own, and a marked phrase never breaks across lines: a line too long for its place is an error, so the marker never lands on one short word or tears a phrase in two.
- **Mark one thing.** The style says how much marker a frame may take. When its look sets `marker`, the checks warn when the solid marker on screen covers more of the frame than that.
- **A marker can travel.** A window's line with `mark: { at, from: "<text id>" }` takes the marker of that text's last marked phrase (or phrase `span`, counting from 0): the bar lifts off the phrase, flies, and lands as the marked line at `at`. It leaves `motion.carry` seconds earlier, while the text is still on screen. Time it to the turn of the voice from what a thing is to what was done to it: the text lifts away (`exit: "rise"`) just after the new scene starts, and the window rises in as it goes.

## Windows

A `window` draws a program's window: a top bar with the file's name and lines in the style's program font. Every line keeps its row from the start, so nothing jumps as lines come in.

- **Show only what the source shows.** A line's words are a label, exactly as the source gives them. A line the source doesn't give is `stub`: blank bars, their widths in characters, never invented words. Not even a paraphrase in brackets: the voice may say what the line did, the window doesn't put words in its mouth.
- **Type on the voice.** `type: [start, end]` types a line letter by letter with a cursor. Time it from marks, so the line lands on the words that tell it. A line still being typed half a second before the window goes is an error.
- **Kinds.** `command` has `$` in the gutter, `added` `+`, `removed` `−`; `output` and `plain` have none; `gap` is half an empty row; `button` is a button, see below. `strike` strikes a removed line through; `mark` marks a line; `tag` puts a short word at its right end; `cursor` leaves a blinking cursor on a waiting prompt.
- **A line can change.** `changes: [{ at, label, tag, tone }]` turns the line into something else at `at`: a status from DOWN to OK, a file's name into the name it is locked under. A new `tag` pops in; `tag: ""` takes it away. New words are there at once, or typed with `type: [start, end]`; a `stub` turns into words when the source gives them. Time each change to the words that tell it. The checks warn when the words before a change, or after it, aren't on screen long enough to be read.
- **A full window scrolls.** Give a window as many lines as the story has: when a line comes in below the last row there is room for, the lines move up and the top ones leave, as a log does. A line that has left is not on screen: a claim about it fails, and nothing covers it. Give the window the rows its lines need at once, and let the rest scroll.
- **Buttons.** A line of kind `button` is a button in the window, its words a label, as "Cancel". It gives under a press at `press`, or when a cursor clicks on it, and stays pressed. It answers with a change of the button or of another line at the same moment: `changes: [{ at, label: "cancelled" }]`.

- **The story goes on in the window.** What happens there is the picture: a line typed, struck, or marked, a message sent, an answer waited for, a thing that comes in. Time each to the words of the voice, so the voice doesn't have to be written large beside it.

### Windows that lean, lie over one another, and hold things

- `tilt` leans an element, in degrees, up to 6 either way; 1 to 3 is enough. Every word of it stays in the grid: give a leaning thing a place a row smaller than the grid. The plate of a card, and the corners of a window or a drawing, may reach a little past it.
- `over: "<id>"`, or a list of them, lets an element lie on another. Only a thing with a plate of its own can: a window, a text on a solid block, a source card. It may cover the other's plain parts, never a word, a message, or a thing in it; of a drawing, never the words it marks. List what lies on top later.
- `on: "<window id>"` stands an element in a window: it leans, comes, and goes with the window, and whatever lies over the window lies over it. Its place is on the window's own grid, 6 columns by 6 rows under the bar, or the window's `grid`. A window of kind `pane` has nothing else in it: a number and its field of units, an icon, a drawing of the scene's own.
- One window can stay through several scenes: give it `until`. The next thing then comes into a window the viewer already knows.

### Chats

- `messages` come in order, each on its `side`; a `name` says whose it is. Every message keeps its room from the start, so a chat holds as many as fit its window: about five short ones in a full-height window.
- `wait` runs three dots before an answer; `type` brings its words in letter by letter. `icon` shows a thing sent, with `label` as its name.
- `draft` is typed in the field at the bottom and goes at `sent`: bring in the message it becomes at that moment.
- **Show only what was said.** What a real person or program wrote is a label exactly as the source gives it. An answer the source doesn't give is `stub`: blank bars. A message written for the video, such as the request a viewer could type, is the scene's own, and says nothing about a real one.
- A chat has no brand: never draw a real program's window, name, or sign.

### Cursors

- A stop names what the cursor goes to and when it gets there; it stays with it until it leaves for the next. On a line being typed it goes with the last letter; `edge: "mark"` and `edge: "strike"` go with the front of a marker or a strike.
- `draft: true` and `send: true` are a chat's field and its button; `x`, `y` a point of the element's place. `click: true` clicks as it arrives. A stop at a `button` line goes to its middle, and a click presses it.
- **A caret.** `kind: "caret"` makes the cursor a text caret instead of an arrow: it stands after the words of its stop, as tall as they are, and at each stop it is at the new place at once, a jump from line to line, with no way between. Resting, it blinks. A program at work moves a caret; a person points with an arrow.
- A cursor acts: it writes, marks, sends, or points at what the voice names. One that only wanders takes the eye from the words.
- On its way it may pass over words. Where it rests, its name stands clear of them: use `side`.

## Numbers

A number on screen and the number in the voice must agree, and a number on screen is read as a fact.

- **A number counts to the value the voice says, and lands by the end of those words.** Set `count: [mark(key), mark(key, { end: true })]`.
- **A caption belongs to the value it describes.** It shows only while the number rests on that value; while the number counts, the number stands alone. The world does this for you: a number's `caption` comes in when it lands on its last value. For a number that steps through several values, give each step its own caption in `values`.
- **Never put a final value in a separate text next to a number that is still counting,** and never a caption in a `text` element under a `number`: use the number's own `caption`.
- **A bar's amount appears once the bar has grown.** It is always the bar's own value.
- **Every number gets a claim:** `kit.claimShows(id, value, at, { until })`. `value` is the number the voice says, as the screen shows it; `at` is the moment the voice finishes saying it, usually `mark(key, { end: true })`. Give `until` to hold it for a stretch. For a voice that rounds, such as "about a hundred and seventy-two thousand" over $172,393, give `within`, such as `{ within: 1000 }`. The claim fails when the number is still counting, shows another value, or isn't on screen. The checks warn about a number with no claim.
- **A line's head value** counts as the line grows: it is the value of the line at that point, so it is true as it moves. Claim its final value at the words that say it.
- **Write the numbers the voice says** in `facts.md`, with the sum that makes each one when it is worked out.
- **A field of units counts with its number.** Give it `follows: "<number id>"`: it fills square by square as the number counts and lands with it. Claim it too: `kit.claimShows("<field id>", 79, at)` holds when 79 squares are filled.
- `kit.shows(id, t)` tells what an element shows at a moment: `{ visible, text, value, settled, caption }`; a window's `lines` too. Use it inside a claim's `holds(t)` for anything `claimShows` doesn't cover.

## What the checks report

`node tools/preview.mjs <project-name>` runs them. Errors:

- A claim that is false, and when: what the screen showed instead.
- An element that doesn't fit its place: its words or digits need more room than its cells. Give it more rows or columns, or a smaller size.
- A clip that follows the voice, when its words have moved since it was shot, when it stands at another moment than it was shot for, or when it runs out before it leaves the screen.
- Two elements that cover each other, when neither lies over the other by `over` or stands in it by `on`; and words under a thing that lies over them. Of a `custom` drawing, only the nodes marked `data-words` are words; a `video` has none.
- A leaning element whose words reach out of the grid, or a leaning window or drawing whose corners reach far past it, a thing that doesn't stand inside its window, and a cursor whose name rests on words or outside the grid.
- A cursor that goes to something that isn't on screen, or to a line before it shows; a cursor that clicks a button at another moment than its `press`.
- A label key with no text in `scenes.json`, and a mark that `scenes.json` doesn't have.
- A number whose caption never shows, because it is still counting when it leaves.
- A marked phrase that doesn't close on its line, a window line or a change of one that comes in after the window has gone or is still being typed half a second before it goes, a marker carried from something that isn't a marked text on screen, and a field of units that follows no number.

Warnings:

- A phrase, a caption, or a chat's message on screen too short to read; the words or tag of a line, before or after a change, too short to read.
- A number with no claim.
- Too much of the frame in the marker color, when the style sets a limit.

These are defects in any video. What a channel wants of its pictures is checked only when its `channel.json` asks, under `checks`, with its own numbers:

| Check | What it warns about |
|---|---|
| `band` | `{ middle, edge, for }`: a band of empty paper, at least `middle` of the grid's height between things, or `edge` at the top or bottom, for `for` seconds or more |
| `empty` | No element on screen for that many seconds |
| `still` | `{ voice, silent }`: nothing comes in, goes, counts, or grows for that many seconds, with a voice and without |
| `opening` | Nothing moves in that many first seconds |
| `texts` | More than that many of the stage's texts on screen at once besides the captions: labels and texts in their own place |
| `apart` | A list of kinds of text in their own place, such as `["title", "fact"]`, all on screen at once |

The checks about a camera, parts in motion, framing an object, and parts passing through each other don't apply to a flat picture, and stay quiet. Read every warning: fix it, or say in `quality-report.md` why it stays.

## Looking at the frames

When you look at preview frames, and in step 3 of `quality-check`, check each scene against this list. What the channel's `checks.md` asks holds too.

- **Reads on a phone.** Every word and digit is large and clear on the frame at half size. Nothing is cut off at the edge of its place.
- **Fills the frame.** The main thing of a drawing is as large as `style.md` asks, and the empty ground round it is on purpose. Ready elements spread down the grid: no wide band of paper sits between the picture and the captions, at any moment, not only when the scene is complete.
- **Numbers are true.** Every number on screen matches the voice at the moment it is said, and matches `facts.md`. No caption or label sits under a number that hasn't landed. A bar's amount matches its length.
- **Shows what the voice says.** While the voice says a thing, the screen shows it: the thing itself, the number, the phrase, the bar, or the line.
- **One thing has the accent.** The style's accent color marks the one thing the voice is about now, as `style.md` says.
- **Moves on the voice.** Across a sheet the frames differ: something came in, counted, grew, or moved. Three nearly identical frames in a row is a problem.
- **On the grid.** Elements line up on the grid's columns, and nothing covers anything else, except a thing that lies over another's plain parts on purpose.
- **Every seam holds.** In a video that changes its style, the sheet of seams shows what [Places in other styles](#places-in-other-styles) asks.
- **Words in clips read.** A clip in a window is smaller than the frame it was made for: its labels and numbers still read at half size, or the scene shows it larger.
- **Clear of the apps.** On the button-zone sheets, no number, phrase, or caption sits under a red area.
- **The style's textures as the style shows them.** A grain, a torn edge, or a worn mask that comes out black or solid in the frames, though the page in a browser shows it right, is an SVG inside a `url("data:…")` of the style's CSS that refers to its own filter, as `filter='url(%23n)'`. The engine rewrites every `url(…)` of a CSS file to the file's folder, the one inside the picture too, so the filter is lost and its shape is drawn plain black. In the look's CSS, write the brackets of such an inner reference as `url%28%23n%29`, or make the texture a picture file of its own.

## Changing a flat video

What `revise` says holds, with these for a flat picture:

| Change | Redo |
|---|---|
| A number the voice says | Edit the `text` in `scenes.json`, the element's value in `scene.js`, its claim, and `facts.md`. Then `voice` and `render` |
| A word on screen | Edit `labels` in `scenes.json`, then `render`. Check that it still fits its place |
| Where something stands or when it comes in | Edit `scene.js`, then `render` |
| A clip | Shoot it again: `node tools/clip.mjs <project-name> <clip-name> --again`, or with another style, scene, or length; or replace its file in `composition/clips/`. Then `render`, unless the clip came out the same, byte for byte. The quality check stops while the video was made from the old file |

## Reviewing a flat video

The reviewer judges the video from the frames, the way a viewer would. For a flat picture it adds these to its points about the whole video:

1. **The first seconds.** Something comes in within 1.5 seconds, and the first screen says what the video is about: the first thing, number, or phrase the voice names is on screen while it is said.
2. **The numbers.** Every number on screen matches the number the voice says, at the moment it says it, and matches `facts.md`. A number that is still counting carries no caption that states a fact. A comparison shows its sides together.
3. **Accuracy.** Nothing on screen contradicts the voice or `facts.md`: a bar's length matches its amount, a line rises where the amount grows.
4. **The picture.** Text is large enough to read on a phone and nothing covers anything else. The things on screen fill the frame as the style asks: outside a drawing's own ground, no wide band of empty paper sits between the picture and the captions for long.
5. **Pace.** The screen changes with the voice. Several phrases in a row with nearly the same frame is a problem.

A Must fix here: a number on screen disagrees with the voice or the facts, a caption states a value the number hasn't reached, a phrase can't be read, the thing the voice names isn't on screen when it is named, or a stretch of the video stands still.

## The cover

A flat video's cover is a frame from the video, under the hook, in the cover layout of the channel or the system, with the style's cover font and colors. The frame comes without captions. On it a style may also hide the slug and note-size texts: what the cover must show is never a note. There may be nothing on screen before the voice starts, so always pass `tools/package.mjs` the time of the frame the channel's `packaging.md` names, after its number or chart has landed or its drawing is whole. Check that the thing, number, or chart on the cover is whole, large, and true without the voice, and that nothing is cut off in the grid crop.
