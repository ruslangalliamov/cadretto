# The solid world's kit

Read this with `scenes.md` when the style's world is `solid`. It says how to build a scene in this world: the files, what `scene.js` returns, the kit's shapes, the camera, and the texts the stage draws. How each thing looks is the style's, in its `style.md`. When and why to use one is the channel's, in its sections, and the agent's choice for the video.

## Files

| File | Who changes it |
|---|---|
| `composition/assets/scene.js` | You, for each video. You can add modules next to it, such as a solver for the mechanism |
| `stage/`, `world/`, and `look/` in `composition/assets/`, and `composition/index.html` | Nobody. They are the project's copies of the stage, the world, and this style's look, made when the project was created. The quality check fails when one is changed |
| `composition/built-on.json` | Nobody. It records the versions of those copies |
| `composition/assets/timing.js` | The tools. They rewrite it before every preview and render |

## Marks

A mark ties the picture to a moment in the voice. Write it in the `text` of a scene in `scenes.json`:

- `{cam}` marks the word "cam".
- `{tipOut|the tip stays out}` marks several words under the key `tipOut`.

The voice reads only the words, so adding marks costs nothing and needs no new voiceover. In `scene.js`, `mark("cam")` gives the time the word starts, and `mark("cam", { end: true })` the time it ends.

Use marks, not words, for every move, label, and claim. A translated script keeps the same keys around different words, such as `{cam|leva}`, so the scene works unchanged. Each key can be used once.

`{pause 2}` in the text is not a mark: the voice is silent there for 2 seconds. What happens in the silence starts from the end of the mark before it, such as `mark("cam", { end: true })`. A scene without words has no marks: its time comes from `beat(id)`.

## What scene.js returns

`scene.js` exports `createWorld(kit)`, which returns:

| Field | Meaning |
|---|---|
| `update(t)` | Poses everything for time `t` in seconds, including the camera |
| `anchors` | Named `THREE.Vector3` points that labels attach to. Update them in `update` |
| `callouts` | Labels that point at anchors |
| `texts` | Texts that stand in their own place in the frame, not at a part: a big number, a board, a scale, a title, a story line, a fact card, two sides, or a window card. See [Measures, big numbers, and boards](#measures-big-numbers-and-boards) and [Step numbers, scales, titles, story lines, fact cards, and two sides](#step-numbers-scales-titles-story-lines-fact-cards-and-two-sides) |
| `claims` | What the narration says the picture shows. They are checked before every preview and render |
| `parts` | The moving parts by name, each an object or a list of objects. They are checked for passing through each other and for how they move |
| `contacts` | Optional pairs of part names that may overlap, such as `[["key", "plug"]]` |
| `main` | Optional: the main part, a name in `parts` or a list of names. Without it, the parts in the material the channel names under `checks.main` in its `channel.json`, if it names one. The checks warn when a label or a plate hides more than a third of it |
| `sounds` | The sound of each physical event, in time with the picture |
| `reveal` | When the housings turn from solid to glass: the moment the video goes inside the object. See [Reveal](#reveal) |
| `slow` | How much slower than in life the picture runs, when the scene slows a fast movement down: a number for the whole video, such as `40`, or stretches, `[{ from, to, times }]`, each slowed `times` times. A readout then shows the real speed |
| `scale` | How many metres one unit of the scene is, worked out from the object's real size in `facts.md`. Name that fact in a comment next to it. A readout of speed and a measure need it |

### Callouts

| Field | Meaning |
|---|---|
| `anchor` | The name of a point in `anchors` |
| `label` | The key of the label's text in `labels` in `scenes.json` |
| `at` | When the label appears, in seconds. Usually `mark("cam")` |
| `until` or `duration` | When it disappears, or how long it stays. By default it stays until just before its scene ends |
| `dx`, `dy` | Where the label sits, in pixels from the anchor. Positive `dy` is down |
| `place` | Which side of the line's end the label sits on: `above`, `below`, `left`, or `right`. By default `above` |
| `plate` | Where the plate of the label's counter or readout stands: a place of the frame, as in [Places](#places). By default the bottom right corner for a counter and the bottom left for a readout |
| `imagined` | `true` for the label of an imagined part, drawn in the style's color for it. See [Imagined parts](#imagined-parts) |
| `states`, `state(t)` | The states the part can take, such as `["locked", "free"]`, and which one it is in at time `t`. A second line under the name shows it. See [State words, counters, and readouts](#state-words-counters-and-readouts) |
| `counts` | What a counter counts: `counts(t)`, whether the part is past the point that makes its event, such as a button pressed past half its travel; a list of moments and parts, each counted once; or `{ turns }`, the turns of a part. See [Counting](#counting) |
| `reads` | What a readout follows: `{ what: "turns", point(), around: { origin, axis } }`, a point of a turning part and the axis it turns around, and the readout shows how fast it turns; or `{ what: "speed", point() }`, a point of a moving part, and the readout shows how fast it goes along its path, in metres per second |
| `step`, `chain` | A step number: the part's place in the order of the work, 1 for the part that acts first, in a round plate on the anchor. Without `label`, the number stands alone. `chain` names a chain of steps when a scene has two. See [Step numbers, scales, titles, story lines, fact cards, and two sides](#step-numbers-scales-titles-story-lines-fact-cards-and-two-sides) |
| `measures` | Makes the label a measure between two points: `{ to, unit, side, offset }`, the anchor of the other end, `mm`, `cm` or `m`, the side the line stands on, and how far off the points. See [Measures, big numbers, and boards](#measures-big-numbers-and-boards) |
| `says` | When the voice says the number of the label's counter or readout: `{ value, at, within }`, or a list of them. `at` is the moment the voice finishes saying it, such as `mark("four", { end: true })`. The check fails when the plate shows another number then |
| `scene`, `delay` | The start counted from a scene: `delay` seconds after scene `scene` starts. In place of `at` |

Keep each label on screen for at least one second, plus 0.3 seconds for each word after the first.

A label slides out from its anchor over its first 0.3 seconds. The stage keeps it inside the side margins and clear of the captions, and slides it and its line inward when needed.

Label text lives in `scenes.json`, never in code, so a video can be translated:

```json
"labels": { "cam": "Cam", "stop": "Stop", "tipOut": "Tip stays out" }
```

### Places

Every kind of text the stage draws is a technique the scene may use: none is required, and none belongs to one moment of a video. Which ones a video shows, when, and where is the scene's choice; the channel's `staging.md` may say what it wants. Each kind below says what it draws, what it takes from the scene, and where it stands when the scene says nothing.

A label stands by its part, on the side `place` names, moved off with `dx` and `dy`. A step number and a measure stand on the part. Captions stand at the bottom of the frame, and two sides over its halves. Every other text, the plates of counters and readouts, and the texts in `texts`, stands in one of the frame's places, all inside the part of the frame the apps leave free:

| Place | Where |
|---|---|
| `top`, `top-left`, `top-right` | Under the apps' top bar: across the middle, or in a corner |
| `middle`, `left`, `right` | Halfway down the action area: across the middle, or at a side |
| `bottom`, `bottom-left`, `bottom-right` | Just above the captions: across the middle, or in a corner |
| `captions` | In a video without a voice, where captions would stand. A video with a voice has captions there |

A text in `texts` takes another place with `place`, a counter's or a readout's plate with the label's `plate`. Texts in `texts` that share a place at the same moment stack away from its point, in the order the scene lists them. A plate doesn't stack: two plates in one place, or a plate and a text there, cover each other, and the checks fail. Labels of parts make way for the texts in `texts`.

### State words, counters, and readouts

A label can carry more than the part's name: a word for the state the part is in, a counter, or a readout.

| Kind | What the viewer gets |
|---|---|
| State word | A second line under the part's name, such as Locked or Free. It rolls over when the part changes |
| Counter | A number on a plate, by default in the bottom right corner, that goes up by one each time the part's event happens, with the word for what is counted |
| Readout | A number on a plate, by default in the bottom left corner, that follows how fast a part turns, in turns per minute, or how fast it goes, in metres per second |

The scene says what to watch, and the stage works out what to show:

```js
// A state word: the states, and which one the part is in, read from its pose.
{ anchor: "plug", label: "plug", at: mark("plug"), states: ["locked", "free"], state: () => (pinsAcross() ? "locked" : "free") },
// A counter: whether the part is past the point of its event.
{ anchor: "button", label: "button", at: mark("press"), counts: () => button.position.y < BUTTON.top - BUTTON.travel / 2 },
// A counter of many parts, each counted once: a domino once it leans past a third of the way down.
{ anchor: "row", label: "row", at: mark("tip"), counts: dominoes.map((d) => () => -d.rotation.z > 0.5) },
// A counter of turns: each time the gear's mark comes round to the top.
{ anchor: "gear", label: "gear", at: mark("turn"), counts: { turns: () => gear.rotation.z + MARK, zero: Math.PI / 2 } },
// A readout: the point to follow and the axis it turns around.
{ anchor: "balls", label: "balls", at: mark("faster"), reads: { what: "turns", point: () => ball.getWorldPosition(centre), around: { origin: [0, CENTER, 0], axis: [0, 0, 1] } } },
```

- **State word.** List the states in `states` and say which one the part is in with `state(t)`. Read it from the pose, a position or an angle, as a claim does; `gap()` is too slow to run on every frame. The stage learns when the part changes state before anything is drawn and rolls the word over at that moment. Keep the part in each state for at least a second, so its word can be read. A state word doesn't replace a claim: the claim still checks the same state.
- **Counter.** Say in `counts` what to count, as [Counting](#counting) says. The stage counts from the moment the label comes on, so bring the label on before the first event. Take the same moment the event's sound comes from, so the number and the sound land together.
- **Readout.** Say in `reads` which point of the part to follow, off its axis, and the axis it turns around. The stage follows that point and works out the turns per minute on every frame. For speed along the path, `{ what: "speed", point() }`, the stage needs the object's real size: give the scene's `scale`, metres in one unit, from the size in `facts.md`, such as `scale: 0.052 / (2 * BEARING.outer)` for a bearing 52 mm across. A speed readout without a scale is an error, never a guess. Turns per minute need no size.
- **Slow motion.** When the scene shows a movement slower than it runs in life, say so in `slow`: how many times slower, for the whole video or for each stretch, `[{ from, to, times }]`. A readout multiplies what it sees by that number, so it shows the real speed, and any text that says how much the picture is slowed takes the same number. Nothing else can tell that a movement is slowed: no check notices a missing `slow`, and the readout then shows the slowed speed as if it were real. The number runs with the part, like a speedometer: while the part speeds up or slows down, only its tens can be read; while it runs steadily, it stands still; when the part stops, it shows 0.

The scene never writes a number. The stage counts and measures from the poses, so what the viewer reads is what the picture does. A number the picture can't measure stays in the voice.

When the voice says the number a plate shows, such as "after four presses" or "at 1,200 rpm", the two must agree. Hold them together with `says` on the label: `says: { value: 4, at: mark("four", { end: true }) }`. The check fails when the plate shows another number at that moment, or isn't on screen. A readout may differ from the voice by half its last digit or a twentieth of the value; for a voice that rounds more, give `within`. The checks also compare on their own any number the voice says in digits just before the plate's unit word, such as "4 presses", and warn when they differ.

Every word is in `labels` in `scenes.json`, never in code: a state's word under `<label>.<state>`, a counter's under `<label>.count.<form>` for each plural form of the video's language (`language` in `brief.json`: `one` and `other` in English, `one`, `few`, `many`, and `other` in Russian; the checks name any that is missing), and a readout's unit under `unit.rpm` for turns or `unit.mps` for metres per second, such as "m/s". The stage formats the numbers. A translation changes `scenes.json` only:

```json
"labels": { "plug": "Plug", "plug.locked": "Locked", "plug.free": "Free", "button": "Button", "button.count.one": "press", "button.count.other": "presses", "balls": "Steel balls", "unit.rpm": "rpm" }
```

- The state word, the counter, and the readout belong to their label: they come and go with it.
- The counter's and the readout's plates stand in places of the frame, as [Places](#places) says, and stay there whatever the camera does. Their places keep them clear of the captions.

#### Counting

A counter counts events, and a scale can fill with a count: give the scale `value: { counts }`, such as how many germs have come off a tooth. Either way `counts` is one of three:

| `counts` | What counts | Such as |
|---|---|---|
| `(t) => true or false` | Each time the part gets past the point of its event: the function turns from false to true. The same part counts again and again | A button pressed past half its travel, a pendulum's ball at the bottom of its swing |
| A list of parts and moments | Each one once. A function `(t) => true or false` is one part: it counts the first time it turns true. A number is a moment in seconds, from the scene's own timing: it counts when the time reaches it | `dominoes.map((d) => () => -d.rotation.z > 0.5)`; `stacks.map((s) => s.done)` |
| `{ turns, zero, each }` | Turns of a part. `turns(t)` is its angle in radians, read from its pose; a turn counts each time the part comes round to the angle `zero` again, either way round, by default the angle it starts at. `each` is the share of a turn counted at a time: 1 by default, `0.5` for half turns, with the number in halves, 0.5, 1, 1.5. A part that turns back doesn't count again | `{ turns: () => gear.rotation.z }` |

- **Read it from the pose.** A part's function reads a position or an angle after the picture is posed, as `state(t)` does. Give moments only when the scene already keeps them for its own motion, such as when each coin lands; never a window of time around the event.
- **Every part counts.** Many parts at once are no problem: two dominoes that pass their point in the same frame count two, and the number goes up by two.
- **Fast counts run.** The number rolls over at each event, as a drum does. When events come closer together than the roll, it rolls faster, so the number never lags behind the picture. A count that changes faster than about once a second can't be read on the way: the viewer reads the number it stops at, so let it stop and hold for a second or more. When each number matters, as for three turns, leave a second between them; when only the total does, as for 240 pennies, count what the voice names, such as the stacks, or let a scale fill.

### Measures, big numbers, and boards

| Kind | What the viewer gets |
|---|---|
| Measure | A dimension line, as on a technical drawing, between two points of the object: extension lines out to one side, the line with an arrowhead at each end off the object, and the real size on it, such as 52 mm. The number follows the points, so a gap that closes shows a smaller number |
| Big number | One large number with its unit and a short note, over the picture without a plate, such as 100,000 keys, only one opens it. By default just above the captions |
| Board | A plate with one or two short lines that hold for the whole shot, such as ×40 slower and −30 °C. By default in the top left corner |

The scene says what to show, and the stage works out the numbers and places them:

```js
// A measure: a label whose anchor is one end, and measures.to the other. The number comes from scale.
{ anchor: "outer-a", label: "outer", at: mark("across"), measures: { to: "outer-b", unit: "mm", side: "up", offset: 330 } },
```

```js
texts: [
  // A big number: a fact of the script, with its words under "keys" in labels.
  { kind: "number", text: "keys", value: 100000, from: 0, to: mark("one", { end: true }) },
  // A board: a line for each key. "slow" is how many times slower the picture runs, taken from slow.
  { kind: "board", text: ["slow", "cold"], value: { slow: "slow", cold: -30 }, from: mark("inside"), to: mark("out") },
],
```

- **Measure.** Give the label `measures`: its anchor is one end, `measures.to` names the anchor of the other. Both are points of the object, updated in `update` like any anchor, so a measure of a gap follows the parts. The stage takes the distance between them in the world on every frame and gives it in real units with the scene's `scale`, the same scale a speed readout uses, from the object's real size in `facts.md`. A measure without a scale is an error, never a guess. Say the unit in `unit`, `mm`, `cm` or `m`, and stand the line off the object on its free side with `side`, `up`, `down`, `left` or `right`, and `offset`, how far in pixels, so only the thin extension lines cross the object and the number is clear of it. The number sits on the line between the arrowheads; a gap too short for it has the number just beside the line, and a gap too short for the arrows has them outside, pointing in, as on a drawing. From 10 up the number is whole, below it has one decimal, and one measure keeps the same count all the time it shows: a gap that opens from 0.8 to 1 mm reads 1.0 mm. The plate shows the number and the unit only; the label's word names the measure in the checks' messages.
- **Big number.** `value` is a number from `facts.md`, the same one the voice says. The stage writes it large, with its unit, under `<key>.unit`, or `<key>.unit.<form>` for each plural form, and the note under `<key>`, the note in a few words. On the first frame it stands from the start without fading in, since that frame becomes the cover.
- **Board.** One key per line in `text`; `{n}` in a line's words is where its number goes, from `value`: one number, or one per key. For how many times slower the picture runs, give `"slow"` in place of the number: the stage takes it from the scene's `slow`, the number a readout of the same shot uses, so the board and the readout always agree. The board must stay within one stretch of `slow`; a board in a shot that isn't slowed is an error. Labels of parts make way for it: a label whose place lands on it moves just clear of it. When a label has no room left, the checks fail.
- `from` and `to` set when a big number or a board shows, usually from marks, or `scene`, `delay`, and `duration`, as for a label. Without them it shows through the whole video. `place` sets where, as [Places](#places) says.

Every word is in `labels` in `scenes.json`: a measure's unit under `unit.mm`, `unit.cm` or `unit.m`, a big number's note and unit, each line of a board. Write the numbers through `value`, never in the words, so the stage formats them for the video's language, with a true minus sign:

```json
"labels": { "outer": "Outer diameter", "unit.mm": "mm", "keys": "only one opens it", "keys.unit.one": "key", "keys.unit.other": "keys", "slow": "×{n} slower", "cold": "{n} °C" }
```

### Step numbers, scales, titles, story lines, fact cards, and two sides

| Kind | What the viewer gets |
|---|---|
| Step number | A number in a round plate on a part, 1, 2, 3, in the order the parts do their work. The part's name stands on its label as usual, or the number stands alone |
| Scale | A plate: how full, as a large share in per cent, the word for what fills, and a bar that fills. By default in the bottom left corner |
| Title | Large words without a plate, such as the video's name or the name of a part of the story. By default at the top |
| Story line | A short phrase in the captions' size, without a plate. By default in the captions' place, which only a video without a voice has free |
| Fact card | A plate: the thing's name, and short lines about it, such as where it is used or when it was made. By default in a top corner |
| Two sides | A plate over each half of the frame with the name of the thing standing there, and, from the moment of the outcome, what happens to each under its name. The winner's outcome stands out |

The scene says what to show, and the stage works out the numbers and places them:

```js
callouts: [
  // Step numbers: each part's place in the order of the work. The name stands on its label as usual.
  { anchor: "lever", label: "lever", step: 1, at: mark("lever") },
  { anchor: "chain", label: "chain", step: 2, at: mark("chain") },
  // A step without a label key: the number stands alone on the part.
  { anchor: "valve", step: 3, at: mark("valve") },
],
texts: [
  // A scale: how full, read from the pose, the value of the full bar, and the part that fills it.
  { kind: "scale", text: "wound", value: () => spring.turns, max: 6, part: "spring", from: mark("wind"), to: mark("let") },
  // A title: the video's name on its first frame.
  { kind: "title", text: "name", from: 0, to: mark("open") },
  // A story line, in a video without a voice.
  { kind: "story", text: "turn", scene: "lock" },
  // A fact card: its name under "drive", its lines under "drive.1" and "drive.2".
  { kind: "fact", text: "drive", scene: "whole" },
  // Two sides: the thing in each half by its part, what happens to each, when that shows, and who wins.
  { kind: "sides", left: { text: "nail", outcome: "nail.out", part: "nail" }, right: { text: "screw", outcome: "screw.out", part: "screw" }, at: nailClears, wins: "right", scene: "pull" },
],
```

- **Step number.** Give the label `step`: 1 for the part that acts first. The number stands in a round plate on the label's anchor, in place of its dot, and the leader runs from it to the part's name. Leave out `label` for a number alone, when the voice names the parts or the order is all that matters. The steps of one scene make one chain; a scene with two chains names each in `chain`. A chain counts 1 to n, each number once, and its numbers come on in their order: the checks fail otherwise. The plate sits on the part, so put the anchor where it leaves the part in sight: on the edge of a small part, or number only the larger parts. The checks warn when a plate hides more than a third of the main part.
- **Scale.** `value(t)` reads how full the scale is from the pose, as `state(t)` does: how far a spring is wound, how high a weight has risen. A scale that fills with a count of parts or events takes `value: { counts }`, as [Counting](#counting) says. `max` is the value of the full bar, and `part` names the parts that fill it, names in `parts`. The stage shows the share of `max`: when the value steps, as at each click of a ratchet, the number rolls over to the next one; when it runs on smoothly, the number follows it. The checks fail when the value runs past `max` or below 0, and warn when it changes while its part stands still: a value written by time instead of read from the picture. By default the scale stands where a readout's plate does: to show both, give one of them another place.
- **Title.** A title on the first frame stands from the start without fading in, since that frame becomes the cover. A long title breaks into balanced lines within its place.
- **Story line.** Its words break into balanced lines within its place. The captions' place is free only in a video without a voice: in a video with a voice the captions stand there, so give a story line another `place`. In the captions' place it stands on the row of the counter, the readout, the scale, and the big number in their own places: the checks fail when they meet.
- **Fact card.** Each line is a fact of the script: it is in `facts.md`, with its source, and confirmed like a line of the voice. The name names the thing, under the card's key; the lines are under `<key>.1`, `<key>.2`, and on. By default the card stands in the top left corner, or in the top right one when another text holds the left corner while the card shows. Lines take a while to read: the checks warn when the card goes sooner.
- **Two sides.** One entry for both halves. `left` and `right` are each `{ text, outcome, value, part }`: the name of the thing in that half, what happens to it, the number for `{n}` in the outcome, and the thing itself, by its name in `parts`, or by an anchor on it when it doesn't move. `at` is the moment the outcomes show, worked out from the pose, such as the moment a nail clears the board; `wins` is `"left"` or `"right"`, or left out when nobody wins. The checks fail when a thing stands in the other half, and warn when a plate touches its thing: hold the things below their names, or bring the camera back.

Every word is in `labels` in `scenes.json`: a title, a story line, a scale's word, a fact card's name and lines, each side's name and outcome. The stage writes the step numbers and the scale's share in the video's language. A number in an outcome goes through `value` and `{n}`, so the stage formats it; a number on a fact card, such as a year, is part of its words and is written as the language writes it, and the stage colors it as the style colors numbers.

```json
"labels": { "lever": "Lever", "wound": "Wound", "name": "Inside a quartz watch", "turn": "The disc holds the cross between steps.", "drive": "Geneva drive", "drive.1": "Steps the film in projectors", "drive.2": "Named for Geneva watchmakers", "nail": "Nail", "nail.out": "Slides out", "screw": "Screw", "screw.out": "Holds" }
```

Labels of parts make way for all of them, as for a board. `place` puts a scale, a title, a story line, or a fact card elsewhere, as [Places](#places) says.

### Claims

A claim is `{ at, until, says, holds }`. Before every preview and render, the stage poses the scene at `at`, and every 0.1 seconds until `until` if you give it, and calls `holds(t)`. If `holds` returns false, the check fails with the text of `says` and the time.

Write a claim for every state the narration describes, such as a part that is out, hidden, locked, turned, or stuck. Test the solved positions of parts, not the labels, and not a flag of your own calculation: a claim that only repeats "locked" from the code that poses the parts stays true while the picture is wrong. For parts that meet, `gap(a, b)` gives the distance between them as they are posed:

```js
{ at: mark("tipOut") + 0.2, until: beat("again").start, says: "The tip stays outside the pen", holds: () => tip.position.y < NOSE_Y }
```

### Parts

List every part that moves in `parts`, so the scene checks can catch parts passing through each other. On every 0.2 seconds of the video they look for a part sitting deep inside another one. Parts that only touch, such as a pin resting on a cam, are not reported. Housings made with `shell()` are skipped, because parts sit inside them.

```js
parts: { button, cam, stops, spring },
contacts: [["key", "plug"]],
```

A part can be one object or a list of objects, such as every tooth of one row. Meshes of the same part are not checked against each other. Two parts are two things the viewer tells apart, and the checks warn when they meet on screen with no contrast between them: the pieces of one thing, such as a tower, its battlements, and its roof, are one part. Add a pair to `contacts` only when the real object overlaps there too, such as a key inside a plug whose keyway the scene leaves out.

The check sees inside closed shapes only. The kit's shapes are closed. A part made only of open surfaces or flat shapes is skipped, and the check says so.

The scene checks also follow how each part moves on screen, apart from the camera: `scenes.md` lists what they warn about. Each of those warnings quotes the voice at that moment. A part missing from `parts` is invisible to these checks.

### Reveal

Every housing made with `shell()` is solid until the reveal, and then turns to clear glass over a second:

```js
reveal: mark("inside"), // or { at: mark("inside"), over: 1.5 } for a slower change
```

A plain `BoxGeometry` or a flat `ExtrudeGeometry` without a bevel passed to `shell()` gets rounded edges of its own, in the same size and place. Without `reveal` the housings are clear from the first frame. The frame a cover is cut from shows the housings clear, so the cover shows what is inside.

### Sounds

List the sound events in `sounds`, so the video has sound in time with the picture:

```js
sounds: [
  { sound: "tick", at: mark("stop") + 0.15, until: beat("hub").start + 0.6 },
  ...snaps.map((t) => ({ sound: "click", at: t })),
  { sound: "click", at: lockTime, volume: 0.85 },
],
```

| Field | Meaning |
|---|---|
| `sound` | One of the sound effects the video can use, listed in `sounds/sounds.json` in the channel folder, or in the project for this video alone |
| `at` | When it sounds, in seconds |
| `until` | When a looping sound stops. Required for loops |
| `volume` | 0 to 2, 1 by default |
| `fade` | For a looping sound: `[in, out]`, the seconds it fades in and out, such as `[0.01, 0.05]` for a short sharp burst |
| `tone` | In place of `sound`: a plucked steel note, by its pitch in hertz, 20 to 8000. For a part that rings at a pitch of its own, such as a tooth of a music box's comb |
| `ring` | With `tone`: how many seconds the note takes to fade to about a third, up to 4. Lower notes ring longer by default |
| `pan` | From -1, left, to 1, right: where the sound sits between the two speakers |

`createWorld` also runs outside the page to read the sounds, so it must not use `document` or `window`.

The music is the channel's, in `music/music.mp3` in the channel folder, or the video's own, in its project. It plays quietly under the voice and dips while the voice speaks. The scene doesn't control it.

## The kit

| Name | Use |
|---|---|
| `THREE` | The three.js r180 core: every geometry (such as `LatheGeometry`, `TubeGeometry`, `ExtrudeGeometry`, `CapsuleGeometry`, `Shape`, `Curve`), every material, and the math classes. Add-ons from `three/examples` are not included |
| `scene`, `camera` | The 3D world, already lit. The camera has a 26° vertical field of view |
| `lights` | `key`, the main light, and the style's others by name, such as `back` or `sky`: its `look.js` returns them |
| `materials` | The style's materials by name. Every solid style gives `steel`, `accent`, and `flow`, for force marks; most also give `soft` for cloth, `liquid` with `current` for the dashes that show it flowing, and `warn` and `ghost` for imagined parts. Some give more than one of a kind, such as several cloths, plastics, or paints: see [The style's choices](#the-styles-choices). The style's `style.md` lists them all and how each looks |
| `shell(geometry, parent, options)` | A housing: solid until the reveal, clear glass after it. Options: `edge` and `tint` colors, `strength` and `power` of the bright edges, the body's `opacity`, and `reflection` of the studio's strips, 1 by default and 0 for none, in a style whose glass reflects them; `skin`, the name of one of the style's materials the housing is made of in life, such as a plastic, in place of the style's own skin |
| `shots(list, { drift })` | Camera moves, and when the surface shows. Returns `aim(t)`, which you call in `update` |
| `sun(list)` | The sun's height and side over the video, in a style with a sun. See [Sun](#sun) |
| `path(points)` | A camera that travels through its points without stopping. See [A video without a voice](#a-video-without-a-voice) |
| `surface({ y, at, radius })` | The floor the object stands on in its wide shots. See [Surface](#surface) |
| `orbit({ azimuth, elevation, distance, target, roll, screenY })` | Places the camera directly |
| `mark(key, { end })` | When a marked moment in the voice happens |
| `word(text, { scene, nth, end })` | When a word is spoken. Fine for a quick test, but use marks in a finished scene |
| `beat(id)` | Scene timing: `start`, `end`, `length`, `progress(t)`, `ease(t)`, `active(t)` |
| `gap(a, b)` | How far apart two parts are now, in units: the smallest distance between their surfaces. Each is an object or a list of objects. For claims about parts that meet |
| `blockGeometry(width, height, depth, { bevel })` | A block with rounded edges, in place of `BoxGeometry`. See [Shapes](#shapes) |
| `plateGeometry(shape, depth, { bevel, curveSegments })` | A flat part cut from a `THREE.Shape`, such as a plate, gear, pawl, cam, or lever |
| `rodGeometry(radius, length, { bevel, segments })` | A rod, pin, or axle along y, in place of `CylinderGeometry` |
| `turnedGeometry(profile, { segments, smoothAngle, bevel })` | A turned part with clean steps and notches. See below |
| `springGeometry({ radius, coils, wire, height })` | A coil spring standing on y=0, with closed end coils. Squeeze it with `scale.y` |
| `spiral({ width, thickness, segments }, material)` | A strip wound into a spiral, such as a tape measure's blade or a clock spring. Wind it in `update` |
| `strap({ width, thickness, cloth })` | A flat strap of webbing, with its weave, in the style's own cloth or the one `cloth` names. Set its length in `update` with `run()`. See [Straps](#straps) |
| `flowMarks({ along, size, fast })` | The marks of a pull or a push: three chevrons that run the way it acts. See [Force marks](#force-marks) |
| `liquidLevel({ radius, liquid })` | Liquid standing in a vessel up to a level, the style's own or the one `liquid` names. Set the level in `update` with `fill()`. See [Liquid](#liquid) |
| `liquidColumn({ along, radius, dash, fast, liquid })` | Liquid in a channel or a pipe, filling it part of the way or all of it, with dashes that run while it flows. Run it in `update` with `run()`. See [Liquid](#liquid) |
| `throughLiquid(part)` | A part that works inside liquid, such as a valve ball: shows at its own color through the liquid. See [Liquid](#liquid) |
| `figure({ kind, height })` | A person or a robot, with poses, a walk, and hands that reach a point. See [Figures](#figures) |
| `print(key, { size, width, lines })` | Words printed on a part, such as a sign or a card. See [Words on parts](#words-on-parts) |
| `picture(source, { width, height, fit })` | A picture on a part, such as a label, an emblem, a screenshot, or a painting: from a file in the video's folder or drawn in code. See [Pictures on parts](#pictures-on-parts) |
| `screen(elements, { width, height, pixels })` | A screen on a part, such as a laptop's or a phone's: a window of the ready elements that lives on it, timed by the voice. See [Screens and window cards](#screens-and-window-cards) |
| `shows(id, t)`, `claimShows(id, expected, at, options)` | What an element of a screen or a window card shows at a time, and a claim that it shows what the voice says. See [Screens and window cards](#screens-and-window-cards) |
| `focus(point, aperture)` | Keeps a point in focus in this frame, in a style with a film. See [Focus](#focus) |
| `drawn(what, how)` | How far a part, the floor, or the backdrop is drawn, in a style that draws its parts stroke by stroke. See [Drawing](#drawing) |
| `lerp`, `smooth`, `easeInOut` | Motion helpers |
| `timing` | `words`, `marks`, `scenes`, `duration`, and `labels` |
| `style` | The style's own builders: shapes, things, and helpers its `look.js` makes, such as `const { phone } = kit.style`. The style's `style.md` lists them. Empty when the style has none. See [The style's own builders](#the-styles-own-builders) |

### Shots

```js
const aim = shots([
  { at: 0, azimuth: 0.5, elevation: 0.2, distance: 30, roll: 0.5 },
  { at: mark("spring") - 0.4, move: 0.8, distance: 14, target: [0, -2.5, 0], roll: 0 },
  { at: beat("payoff").start, cut: true, azimuth: -0.3, distance: 12 },
]);
```

Each shot eases from the pose before it over `move` seconds, 1.2 by default, or cuts to it with `cut: true`. A field you leave out keeps its earlier value. `roll` tilts the frame; use it only while the surface is hidden. `surface` fades the surface in (1) or out (0) with the move, and starts at 1. `screenY` is where the target appears in the frame, in pixels from the top. A slow drift keeps held shots alive; `drift: 0` turns it off.

`aim(t)` returns the pose it used, so you can hide parts in close shots: `clip.visible = pose.distance > 14`.

### Sun

```js
sun([{ at: 0, elevation: 62 }, { at: beat("evening").start, move: 4, elevation: 12, turn: -40 }]);
```

In a style with a sun, a scene whose story is the time of day moves it with one call in `createWorld`, keyed like shots: `elevation` is its height over the ground in degrees, 1 to 90, and `turn` the degrees it goes round from the style's own side of the sky, counterclockwise seen from above. A field you leave out keeps its earlier value; the first key starts from the style's own sun. The world poses it with each frame: don't set it in `update`. It returns `at(t)`, the sun's `{ elevation, turn }` at a time, for a shadow's length in a claim or a measure. The style says what the sun does as it moves: some keep the ground as bright at any height and whiten a high sun. A style whose key light is no sun, such as a lamp, has none to move.

A style that says it has a sun, and any scene that moves one, gets the sun's shadows fitted to the frame: on a close shot they are as sharp as the light makes them, on a wide one they still reach every part, however large the place and wherever the scene puts the sun or its target. Don't size the sun's shadow camera yourself: the world sets it for each frame.

### Sheet

`sheet` in a shot or a point of a path moves the frame over the picture the camera has taken, without moving or turning the camera, the way one looks over a printed page: `x` and `y` are the picture's point that comes to the middle of the frame, in pixels, and `zoom` is how many times closer. What is left out is the picture's middle and 1. It stays until a shot names another; `sheet: null` is the whole picture again.

```js
const aim = shots([
  { at: 0, azimuth: 0.3, distance: 30, sheet: { x: 360, y: 900, zoom: 1.8 } },   // close, on the left of the picture
  { at: mark("all") - 0.4, move: 2, sheet: null },                                // and back to the whole of it
], { drift: 0 });
```

- Nothing in the picture turns, so lines, grain, and shadows stay where they are. In a style of fine lines this is the calmest move there is, and it compresses best: use it for a push in, a pull out, and a look along the picture, and turn `drift` off.
- `orbit({ ..., sheet: [x, y, share] })` is the same in numbers: `share` is 1 / `zoom`.
- Two shots can change the camera and the sheet at once. A cut can change the camera while the sheet stays.

### Focus

Some styles have a film: their frames have depth of field, motion blur, or soft shadows, and `style.md` says which. In such a style a shot is sharp at its target. `focus: [x, y, z]` in a shot or a point of a path names another point, and stays until a shot names a target or another focus; `focus: null` goes back to the target. `aperture` is how wide the lens is open, in units: more blurs what is near and far more, and 0 keeps everything sharp. The style's own is the default.

```js
{ at: mark("coin") - 0.3, move: 0.6, focus: [2, 1, 4] },   // the camera stays, and the focus moves to the front
```

For a part that moves, call `focus()` in `update`, after the camera is aimed:

```js
aim(t);
focus(chip.position);
```

- Blur comes from the distance to the point in focus, as with a real lens: the same `aperture` blurs more from close by. What the voice names is in focus.
- A frame is drawn many times, at moments around its own, so `update(t)` is called with times between frames. It must depend only on `t`, as always.
- Scene checks look at the picture with the lens and the shutter closed: they say nothing about what a blur hides. Look at the frames.
- A style without a film takes these fields and shows everything sharp.

### Drawing

Some styles draw a picture stroke by stroke; `style.md` says which. In such a style `drawn(what, how)` says how far a thing is drawn: the outlines first, then the shade, and the color last. Less than before takes it back the same way.

```js
// in update(t): the robot is drawn over a second, and taken back at the end of the scene
drawn(robot, easeInOut(start, start + 1, t) * (1 - easeInOut(end - 0.6, end, t)));
drawn(butter, { lines: 1, shade: 1, color: easeInOut(say, say + 0.4, t) });   // the color comes when the voice says it
drawn("floor", easeInOut(0, 1.2, t));
```

- `what`: a part, a list of them, `"floor"`, or `"backdrop"`. A part inside another one drawn can be drawn on its own: the nearest one counts.
- `how`: one number, 0 for nothing and 1 for all of it, or `{ lines, shade, color }`, each from 0 to 1.
- Call it on every frame, like everything in `update`. A part with nothing drawn is out of the picture, and casts no shadow: `drawn()` sets its `visible`.
- A part starts as a blank shape that covers what is behind it. Draw what is in front first, and the background last: so a picture is engraved.
- A part stays half drawn only while it changes: finish it or take it back. The scene checks warn about one that stays between.
- In a style that doesn't draw, a part is in the picture whole as soon as any of it is drawn.

### Surface

Create the floor the object stands on once, at the bottom of the object as it stands:

```js
surface({ y: -2.8, at: [3, 0], radius: 10 }); // y: the bottom of the object; at: [x, z] under its middle; radius: about its length
```

Fade it out as the camera moves inside, and back in for the closing shot, with `surface` in `shots`. A shot with only `surface` changes nothing else:

```js
{ at: mark("reel") - 0.4, move: 1.4, distance: 19, surface: 0 },
{ at: beat("payoff").start, cut: true, azimuth: -1.0, elevation: 0.5, distance: 50, surface: 1 },
```

- Keep `roll` at 0 while the surface shows, or the floor tilts against the backdrop.
- The frame a cover is cut from has no floor, so the cover shows only the object.
- A style can have a floor of its own: one that takes the parts' shadows, is made of the style's own stuff, or runs on past the frame instead of fading into the backdrop. The scene calls `surface()` the same way.

#### Mirror floors and shadows

The style says these, in its `look.js`; the scene only calls `surface()`. The style's `style.md` says which it does.

| The style's `surface` | What the scene gets |
|---|---|
| `mirror: { strength, steep, power, gain, blur, streak, size, brightest, far }` | The floor mirrors what stands on it: `strength` at most, `steep` of that seen from straight above, rising toward a glancing look by `power` and `gain`; softened by `blur`, and streaked toward the viewer by `streak`. The mirror shows only while the surface does. The fields are told in the comment over `MIRROR` in `world.js` |
| `cast: true` | The floor takes the shadows of the parts the scene sets `castShadow` on |
| `cast: "all"` | Every solid part casts the lights' shadows and takes the others', with no code in the scene. What is see-through or is light itself casts none |

A scene changes this for its own part, or a group and everything in it, with `userData.shadow`. In a style with `cast: "all"` it wins over the rule:

```js
glassDome.userData.shadow = true;   // casts and takes shadows, though it is see-through
screenFace.userData.shadow = false; // casts and takes none
```

- In a style with `cast: "all"` don't set `castShadow` or `receiveShadow` yourself: the rule sets them again on every frame. Use `userData.shadow`.
- A mirror floor mirrors everything over it, the figures too, so a part floating over the floor shows a gap in its mirror image as well.

#### Air and the backdrop

Air is everything round the object that is no part of it: the haze of distance, the sky, a hall or a room behind the scene, a beam of light in the haze. It is drawn, but never measured: the scene checks, the floor's soft shadow, `cast: "all"`, and the film's form leave out whatever is marked `userData.air`, and everything in it. The style says how its air looks, as `air` in its `look.js`; it shows only in the video, never on a cover.

| The style's `air` | What the scene gets |
|---|---|
| `haze: { color, near, far }` | What is far off fades into `color`, from `near` units from the camera until `far`, where it hides everything |
| `sky: { horizon, low, top, band, rise }` | A dome round the camera: the horizon's color at the horizon and below (the haze's by default), turning to `low` over `band` radians up, then to `top`, whole at `rise` |
| `backdrop: { glsl, uniforms, update }` | A hall or a room drawn behind everything: the style's GLSL gives the color seen in each direction. It takes no room in the world |
| `beams: [{ light, strength }]` | The spotlight's beam shows in the haze, and follows the light wherever the scene moves it |

A scene adds a ray of its own with `beam()`, and marks its own wall, sky, or room as air:

```js
const ray = beam({ from: [0, 9, 0], to: target, radius: 0.6, color: "#fff1d6", strength: 0.1 }); // from and to are read every frame
farWall.userData.air = true; // drawn, never measured, casts no shadow
```

- Don't mark the floor as air: the floor is the `surface()` and the checks need it.
- Something the viewer should look at is a part, not air, even if it glows: a lit sign, a screen, a lamp the video is about.

### Shapes

Build every part from the kit's shapes, not from plain `BoxGeometry`, `CylinderGeometry`, or `ExtrudeGeometry`. The kit's shapes round their edges a little, about a sixth of the part's thinnest size and never more than 0.05, and keep curved surfaces smooth. Each shape keeps the size and place of the three.js shape it replaces.

```js
const pad = new THREE.Mesh(blockGeometry(0.9, 0.3, 1.2), materials.steel); // like BoxGeometry(0.9, 0.3, 1.2)
const pin = new THREE.Mesh(rodGeometry(0.14, 0.6), materials.nickel); // a rod along y, centered on y=0
const gear = new THREE.Mesh(plateGeometry(gearShape, 0.15), materials.brass); // a THREE.Shape extruded along z, centered on z=0
```

- `plateGeometry` rounds only the edges of the two faces. The corners of the shape stay crisp, so the tip of a ratchet tooth or the corner of a slanted bolt keeps its working edge.
- Round parts need round geometry. Use `rodGeometry`, `turnedGeometry`, or `plateGeometry`, or give a three.js shape enough segments that its outline looks round in a close shot. Never build a curve out of straight boxes.
- `bevel` sets the round. Pass `bevel: 0` for an edge that must be razor sharp, such as a knife.
- A plate with a large opening and more holes beside it, such as a ring with slots, can come out with long thin wedges stretched across the opening. Cut such slots open into the opening, as forks, so the shape has one inner edge. The scene checks warn about a plate whose faces reach across one of its holes.
- The scene checks warn about parts built from plain three.js boxes, extrusions, or cylinders.

#### Shapes the kit doesn't make

Some parts need a shape of their own, such as a curved blade that rises gently along its length so it can lie over the next one. Build it as a `BufferGeometry`:

- Make it a closed solid, with faces on every side, so the scene checks can see inside it.
- Turn the normals along every edge outward, about halfway toward the side wall. The edge then catches a line of light as the kit's rounded edges do. Without it, parts of one material that overlap read as one flat patch.
- Give it texture coordinates. `materials.brushed` needs them for its brushing lines.
- On thin parts stacked over each other, such as blades or plates, set `castShadow` and `receiveShadow`. Each part's thin shadow on the one below outlines it.
- When parts must cover an area together or stack without touching, such as the blades of an iris, check that with a short calculation in a module next to `scene.js` before you build the picture. The scene checks are coarse for parts this thin.

#### The style's own builders

A style can give every scene tools of its own, such as a way to press clay or to cut a thing open, and some give ready shapes, such as a phone or a faceted tree: its `look.js` exports `builders(kit)`, which returns them by name, and the scene finds them in `kit.style`. Use them as they are, and don't copy their code into `scene.js`. A part the style has no builder for is the scene's own. To give a style a new builder, add it to the look's `builders()` with a line in its `style.md`, and change the style's version.

#### Wound strips

A tape measure's blade on its reel, a clock spring, or a roll of film is one `spiral`. Build it once, then set how far it is wound in `update(t)`:

```js
const coil = spiral({ width: 1.9, thickness: 0.05, segments: 900 }, materials.nickel);
scene.add(coil);
// in update(t): the inner end on the drum, the outer end at the top, where the blade leaves the reel
coil.wind([1.3, Math.PI / 2 + turns * 2 * Math.PI], [1.3 + 0.1 * turns, Math.PI / 2]);
```

Each end is `[radius, angle]` at the middle of the strip's thickness. Angles are in radians, counterclockwise seen from +z. Between the ends the radius changes evenly with the angle, as it does in a wound strip. The width runs along z, centered on z=0. Give it about 100 segments for each turn. `wind()` is the one change to a shape that `update` may make.

#### Straps

Flat webbing, such as a seat belt, a tie-down, or a bag strap, is `strap()`: the soft material with a herringbone weave and a darker selvage along each edge. It reads as cloth at a glance, and the weave shows it moving. In a style with several cloths, `cloth` names the one the strap is made of: `strap({ width: 2.4, cloth: "clothBlack" })`.

```js
const belt = strap({ width: 2.4, thickness: 0.05 });
scene.add(belt);
belt.position.set(1.4, 0, 0); // its lower end: where the belt leaves the reel
// in update(t): 3 units long at the start, and `paid` more since then
belt.run(3 + paid, paid);
```

- The strap stands on its lower end and runs up along +y, thin along x and wide along z. Place and turn it as a whole.
- `run(length, paid)` sets how long it is now and how much of it has come out past its lower end since the start. The weave then travels with the webbing instead of stretching. `run()` is the one change to a strap that `update` makes besides placing it.
- The part of a belt wound on a reel is a `spiral` in `materials.soft`, or in the material its `cloth` names.
- Other cloth parts, such as a pad, a sleeve, or a bag, are built from the kit's shapes in `materials.soft`, or in one of the style's cloths.

### Imagined parts

What would go wrong without the trick is imagined. The kit shows it in the style's colors for imagined parts:

- A part that was taken away shows as a ghost: the same shape in `materials.ghost`, where the part would be. The viewer sees exactly what is missing. The real part stays hidden while the ghost shows.
- A part that stands in for the real one, such as a plain notch where the slanted one was, uses `materials.warn`.
- Its label takes `imagined: true`.
- Build the failing version as a separate part and switch to it with `visible`. Switch back to the real part before the explanation goes on.

```js
// The imagined reel has no catch: a ghost shows where the catch would be.
const missing = new THREE.Mesh(catchPlate.geometry, materials.ghost);
missing.visible = false;
pivot.add(missing);
// in update(t)
catchPlate.visible = !imagined;
missing.visible = imagined;
// in callouts
{ anchor: "gone", label: "noCatch", at: mark("noCatch"), imagined: true },
```

### Force marks

A pull or a push shows as `flowMarks()`: three chevrons in `materials.flow` that point the way it acts and run that way as the part moves. The faster the part moves, the farther apart they stand.

```js
const pull = flowMarks({ along: [0, 1, 0] }); // the way the belt is pulled
scene.add(pull);
pull.position.set(2.9, 3, -1.3); // beside the belt, in clear space
// in update(t), after aim(t): how far the belt has come out, and how fast it runs now, in units a second
pull.run({ travel: paid, speed });
```

- Put the marks beside the part the force acts on, in clear space. They run from just behind their position to about 7 × `size` ahead of it. Look at a frame: nothing covers them, and they stay inside the action area.
- Call `run()` after the camera is aimed, because the marks turn to face it. They hide while `speed` is 0 or less, so a belt that has stopped shows none.
- `size` is half the width of a chevron, 0.36 by default. `fast` is the speed at which the chevrons stand farthest apart, 7 units a second by default.
- They are marks, not parts. Leave them out of `parts`.

### Liquid

Liquid in a vessel or a pipe, such as soap in a pump, water in a pipe, or oil in a cylinder, is `materials.liquid`. A style with several liquids lets the scene name the one that flows: `liquidLevel({ radius: 1.2, liquid: "oil" })`, and the same in `liquidColumn()`; see [The style's choices](#the-styles-choices). Build it from the kit's two liquid shapes, inside clear parts from `shell()`:

```js
// Liquid in a bottle, up to its level. It stands on its bottom: place it on the bottle's floor.
const pool = liquidLevel({ radius: 1.2 }); // a square vessel: { width, depth }
pool.position.set(-1, -3.1, 0);
scene.add(pool);
// Liquid in a channel, along a curve from the pump to the nozzle. radius: the inside of the channel.
const column = liquidColumn({ along: channelCurve, radius: 0.15, fast: 4.2 });
scene.add(column);
// in update(t), after aim(t), from the mechanism: the level now, how much of the channel is full,
// how far the liquid has moved along it, and how fast it moves now, in units a second
pool.fill(level);
column.run({ fill: 0.6, travel, speed });
```

- `fill(height)` sets the level in units above the vessel's floor. Only the top moves: the shape keeps its rounded edges at any level. A level of 0 hides it.
- `run({ fill, travel, speed })` sets how much of the curve is full, from its start, 0 to 1. Short of 1, the column ends in a rounded front, and the front moving shows where the liquid goes. At 1 the pipe is full: nothing ends in it, so short light dashes run along the middle with the liquid instead, and a full pipe shows it flowing too. Set `fill: 1` for a pipe that is always full.
- The dashes run while the liquid moves and fade out as it comes to rest, so still liquid shows none. From one frame to the next they move less than a third of the space between them, so they never flicker or seem to run backwards: when `fast`, the liquid's top speed in that pipe, is too fast for that, they run slower than the liquid. Give `fast` for a narrow pipe with a quick flow.
- The dashes take their size from the pipe's radius. When one picture has pipes of different widths, give them all the same `dash`, such as the widest pipe's radius, so their dashes look alike.
- Derive the liquid from the mechanism. What a piston or a plunger pushes out goes into the channel, and what it draws in leaves the vessel: the column grows by the volume moved divided by the channel's cross section, and the level drops by it divided by the vessel's. Liquid doesn't squeeze: a closed chamber stays full up to its piston.
- Liquid is what is held by a vessel, a channel, or a pipe. Liquid that has left them, such as a stream from a nozzle, a drop, or a splash, is not drawn: the liquid ends at the outlet.
- Under liquid a part loses its color and shows only as a faint shape. Put what the viewer must see on a part that touches the liquid from outside, such as a valve seat, and an imagined part beside the liquid, not in it. The scene checks warn about a part inside liquid.
- A part that works inside the liquid, such as a valve ball or a float, is passed to `throughLiquid()` once its material is set: it then shows at its own color, as if the liquid in front of it were thin. Without it, it shows only as a faint shape.
- Force marks stay outside the liquid, beside the pipe, and show only while something pushes. The dashes inside are the liquid's own movement.
- Liquid and its dashes are not parts. Leave them out of `parts`, as glass and force marks are.

### The style's choices

A style may give more than one of a kind where things differ in life: several liquids, cloths, plastics, or paints. Its `style.md` lists them, each by its name and what it suits. Pick by what the thing is and is made of: the oil in a jack, the blood in a heart valve, a black seat belt, a white plastic case. What the channel's sections say comes first. Without a name, the scene gets the style's own.

| Kind | How a scene names it |
|---|---|
| Liquid | `liquid: "<name>"` in `liquidLevel()` and `liquidColumn()`. The dashes of its flow come with it |
| Cloth | `cloth: "<name>"` in `strap()`; `materials.<name>` for any other cloth part, such as a cuff, a pad, or the belt wound on a reel |
| Plastic, paint, and any other material | `materials.<name>` for a part; `skin: "<name>"` in `shell()` for a housing before the reveal |
| What a figure wears | `figure({ top: "<name>", legs: "<name>" })`, and the same for `skin`, `shoes`, `hair`, and a robot's `body` |

A name the style doesn't have stops the scene with an error that lists the names it has. The colors that carry a meaning, such as the accent, `warn`, `ghost`, and `flow`, stay what they are: a choice is never one of them.

### Figures

A person or a robot is `figure()`. Its pose and its place tell what it does and feels, and a person's face too, where the style gives faces. The style dresses it, and can give a person shapes of its own, such as a sculpted body in clothes, and faces, and a robot shapes of its own: see [Robots](#robots); `style.md` says so. One skeleton carries both kinds and every style, so every pose fits.

```js
const maker = figure({ kind: "person", height: 4, skin: 1, top: materials.clothNavy, hair: 0, cut: "bun" });
maker.position.set(-2, 0, 0); // the floor under its feet
maker.rotation.y = Math.PI / 2; // it faces +z, so now +x
scene.add(maker);
// in update(t): the pose first, then a hand on a thing
maker.pose("stand", "work", easeInOut(start, start + 0.5, t));
maker.reach("right", lever.getWorldPosition(at), easeInOut(grab, grab + 0.4, t));
```

| What | How |
|---|---|
| Wear | `wear`: a number of what a person can wear, in a style that has clothes of its own; `style.md` lists them |
| Look | `kind`: `"person"` or `"robot"`. `height` in units, 4 by default; a robot's lamp stands above it. A person's `skin`, `top`, and `hair` and a robot's `body` are a number in the style's list or a material, and a person's `legs` and `shoes` a material. `cut`: `"short"`, `"bun"`, `"long"`, or `"none"`. The same choices make the same figure in every scene |
| `pose(one)`, `pose(one, other, k)` | A pose, or what is between two, `k` from 0 to 1. Whatever the pose, the figure rests on its own floor, y=0, by what of it is lowest. See [Lying, kneeling, slopes](#lying-kneeling-slopes) |
| Poses | `stand`, `sit`, `work`, `hold`, `point`, `wave`, `think`, `cheer`, `slump`, `startle`, `push`, `crouch`, `kneel`, `lie`, `lieFront`, `lieSide`. Or your own, angles in degrees over a named one: `{ from: "stand", head: [10, 30, 0], rightArm: [60, 10, 0, 20] }`. The fields are listed in `world/figure.js`, the project's copy of `worlds/solid/figure.js`. `mirrored(one)` exchanges left and right |
| `walk(distance, { k, over, way })` | Posed by how far it has come, in units. Move it by the same distance the way it goes, and its feet don't slide. `k` from 0 to 1 starts and stops the walk; `over: "hold"` walks with what it carries. `way`, in degrees toward its left, 0 by default: at 90 or -90 it steps aside |
| `turn(angle, { k, over })` | Turning on the spot, posed by how far it has turned, in degrees toward its left. Turn the figure by the same angle about its y, and its feet don't slide |
| `steps` | `steps.aside`, how far two steps aside take it, and `steps.turn`, how far two steps on the spot turn it. A move that ends on a whole number of them ends with the feet together |
| `reach(side, point, k)` | After the pose, puts the middle of a hand on a point of the world. Returns how far off it stays: a claim can test it. `armLength` is how far an arm reaches, and `handSize` how far off a surface the middle of a hand stops |
| `hold(side, thing, k, grip)` | After the pose, a hand takes a thing of the scene: the palm turns to it and the fingers close round it. With `carry` the thing goes with the hand. See [Things in hand](#things-in-hand) |
| `face(name)` | Shows that face of a person, from this frame on: see [Faces](#faces). `faces` lists the names; `face()` says which one shows |
| `hands.left`, `hands.right`, `chest`, `head` | Add a thing to one of them and it goes with the figure. `head` is the joint the head hangs on, in its middle, +z the way the face looks |
| `seat` | How high the top of a seat stands for this figure to sit on it |
| `spot(name)` | A point of it in the world, for a label or a camera: `head`, `eyes`, `chest`, `leftHand`, `rightHand` |
| `light(on)` | A robot's light, lit or off: the world's bar and lamp, or what the style's robot lights |

- List each figure in `parts` as one object. A hand on a thing overlaps it a little: add the pair to `contacts`.
- A figure that only stands still looks like a statue. Let its head or hands follow what happens.
- About 200 pixels tall in the frame, a pose still reads; smaller, only that somebody is there.
- Everything in a pose comes from its numbers, so `update(t)` depends only on `t`.

#### Lying, kneeling, slopes

The figure knows what it rests on: its own floor, the plane through its y=0. In every pose, and between any two, it lies on that floor by what of it is lowest now: its soles, a knee, its back, its face, a hand. So a scene doesn't turn a figure to lay it down, or work out how high to set it: it poses it, and sets the figure where its floor is, as for standing.

```js
// in update(t): he slips and falls flat on his back, and never goes into the floor
man.position.set(x, 0, z);
man.pose("stand", "lie", easeInOut(slip, slip + 0.5, t));
```

| Field of a pose | Meaning |
|---|---|
| `body` | `[forward, side]`, degrees: the whole figure turned forward, face down at 90, on its back at -90, and toward its left side, lying on it at 90. It turns about the point under its feet, so a body that falls over goes over its feet: set the figure where its feet are. `lie`, `lieFront`, and `lieSide` are poses with it |
| `pelvis` | Degrees: the hips tipped up on their left side. The chest keeps upright over them, and the leg under the lower hip bends: the weight stands on the other leg |
| `slope` | `[ahead, left]`, degrees: how steeply the figure's own floor rises ahead of it and to its left. The body keeps upright, the soles lie on the slope, and the leg on the higher side bends. Set the figure on the slope at the point under it. `walk()` walks up a slope that rises ahead, the distance along it |
| `ankle` | `[left, right]`, degrees: each foot bent down at its ankle, from where `heel` leaves it. `kneel` bends the back foot so it lies along the floor |

- A pose between two moves its feet from where one pose sets them to where the other does. A foot that stays on the floor between two poses that set it in different places slides: walk, turn, or step aside to move the feet.
- The floor is a plane. A thing under one part, such as a pillow under the head, is the pose's work: nod the head onto it.
- Cloth that hangs to the floor, a long robe or a cape, isn't laid on it: it may go into the floor when the figure kneels or its legs spread.

#### Faces

A style can give its people faces: `style.md` names them. A person shows one at a time, the first until the scene sets another, and the scene sets it with one call in `update(t)`, as it sets a pose:

```js
// in update(t): calm, then wide eyes on the bang, then a grin once it is safe
man.face(t < BANG ? "calm" : t < SAFE ? "shock" : "grin");
```

- A face changes in one frame, as a comic or a clay film swaps faces: two faces don't blend. Let the pose move on the same beat, a head that jerks back or a body that jumps, and the new face reads as the reaction. For a slower change, show a face between the two for a few frames.
- A face is read at about 200 pixels of the figure's height and better closer: a face that tells the moment wants a close shot, or a panel where the style has them.
- A figure of a style with no faces, and a robot, has none: `face(name)` changes nothing. A scene can give a person faces of its own, `figure({ faces })`: a function of the figure's measures that returns them by name, `{ calm: shapes, shock: shapes }`, each a list of shapes in the head's space as a style's part is, see `world/figure.js`.
- What a person rests on is the same whatever face it shows: a new face never moves it.

#### Robots

A style can give its robots shapes of its own, as it gives its people: a body cut from its own facets, a head of its own with its own screen and lamp. The style keeps them in its own place for a robot's shapes, `robotParts` beside a person's `parts`, see `world/figure.js`; `style.md` says so. A scene asks for a robot as always, `figure({ kind: "robot", body })`, and gets the style's.

- A robot of the style's own keeps everything the world's robot can do: every pose, `walk`, `turn`, `reach`, `hold`, `spot`, `head`, and `light(on)`, which lights what the style's robot lights: a bar, an eye, a lamp, a core.
- The shapes may be a few: only a body and a head, say. Whatever part the style leaves out is the world's own.
- The skeleton and its measures are the world's, so a robot of one height stands, reaches, and sits the same in every style.
- A style with no robots of its own draws the world's: blocks with round limbs and joints.

#### Things in hand

`hold()` puts a hand on a part or a group of the scene, as `reach()` puts it on a point. The hand comes to it by `k`, its palm turns to it, and its fingers lie along the face to the edge and curl round it, as tight as the thing is thick and as far as the style's hand lets them. With `carry` the thing leaves where the scene has put it and goes with the hand.

```js
// in update(t): the cup is on the table; the hand comes to it, lifts it to the pose, and puts it down on the shelf
cup.position.copy(t < put ? ON_TABLE : ON_SHELF);
maker.pose("stand", "hold", easeInOut(start, start + 0.5, t));
maker.hold("right", cup, easeInOut(grab - 0.5, grab, t), { at: [0.2, 0.3, 0], carry: t < put ? easeInOut(grab, grab + 0.6, t) : 1 - easeInOut(put, put + 0.6, t) });
```

| Field of `grip` | Meaning |
|---|---|
| `at` | The point of the thing the palm lies on, in its own space. The middle of its top by default |
| `palm` | The way the palm faces, into the thing, in its own space. From `at` toward the thing's middle, or down |
| `fingers` | The way the fingers point, in its own space. Across the face, along its shorter side, by default. Give it so the hand comes from the figure's side: fingers that point back at the figure turn its wrist round |
| `close` | How far the fingers go round the thing, from 0, along its face, to 1, the default |
| `carry` | From 0 to 1: the thing goes with the hand, which goes back to where it was before this call: its pose, or where an earlier `reach()` or `hold()` put it. Back from 1 to 0 the hand brings it to where the scene has put it now: so it is put down |

- Set the thing where it lies, and its turn, before the call, every frame. While it is carried it keeps the turn the scene gives it, and only its place goes with the hand: to turn it with the figure, turn it in the scene.
- The hand comes to where the thing is, and while it carries, the thing comes to where the hand is. So a thing on two hands rides on one hand that carries it and the other holds it; to pass it from one figure to another, the second carries it from where the first holds it. No figure has to be posed twice to know where its hands will be.
- It returns how far the hand stays from its grip, as `reach()` does: a claim can test it, and a hand that falls short draws the thing to itself as it starts to carry. Place the figure so that its arm reaches.
- A new pose lets go: call `hold()` again every frame the hand holds. A second `hold()` or `reach()` with the same hand goes on from where the first left it, so a hand moves from one thing to the next.
- A thing in hand overlaps the hand a little: add the pair to `contacts`.

### Words on parts

`print(key, options)` is a flat sheet of words to lay on a face of a part: a line on a card, a sign, a key, a screen. The words turn with the part, stand in its light, and blur with it. A label, which the stage draws over the picture, names a part; printed words are part of the thing itself. The words come from `labels` in `scenes.json`, and their look is the style's.

```js
const sign = new THREE.Mesh(blockGeometry(4, 1.4, 0.4), materials.steel);
const words = print("sign.hours", { size: 0.6, width: 3.6 }); // "labels": { "sign.hours": "Open until ten" }
words.position.z = 0.206; // just off the face, which is at 0.2
sign.add(words);
```

| Option | Meaning |
|---|---|
| `size` | The height of a letter's line, in units, 0.5 by default. A capital letter is about 0.7 of it |
| `width`, `lines` | How wide the sheet is, 4 units by default, and how many lines it has room for, 1 by default. A longer text wraps. Set both in code: they don't come from the words |
| `align` | `"center"`, `"left"`, or `"right"` |
| `color` | In place of the style's color of printed words: for words on another material |
| `material` | The name of one of the style's materials to print in, such as one that glows |

- The sheet faces +z, with its middle at its origin. Set it 0.005 to 0.01 units off the face it lies on while the camera stays within about 40 units of it. Farther, the picture can't tell so small a step apart and the face shows through in a staircase: set it about the square of the farthest camera distance over 400,000 off, such as 0.025 at 100 units and 0.06 at 150.
- The sheet isn't a part: leave it out of `parts`.
- Words that don't change only. A number that changes is a counter, a readout, or a big number. Words that come in, are typed, or change, such as a chat or a program's window, go on a screen.
- Words are read slower on a turning part than on a still one. The voice says what matters; printed words support it.

### Pictures on parts

`picture(source, options)` is a flat sheet with a picture, to lay on a face of a part as printed words are: a label on a box, an emblem on a sign, a screenshot on a phone, a painting on a wall. It turns with the part, stands in its light, and blurs with it. The picture is the video's own:

- **A file** in the video's `composition/assets/` folder, named as a path from it: `"label.png"`, `"pictures/sign.svg"`. PNG, JPG, or SVG; an SVG needs a `viewBox` and is drawn 2048 pixels along its longer side.
- **Drawn in code.** `{ size: [w, h], pixels }`: the red, green, blue, and alpha bytes of each pixel, rows from the top. `{ size: [w, h], draw(ctx, w, h) }`: a drawing on a canvas that big, made when the page loads.

```js
const box = new THREE.Mesh(blockGeometry(1, 1.4, 0.6), materials.steel);
const label = picture("label.svg", { width: 0.9, height: 1.1 });
label.position.z = 0.306; // just off the face, which is at 0.3
box.add(label);
```

| Option | Meaning |
|---|---|
| `width`, `height` | The sheet's size, in units |
| `fit` | `"contain"`, by default: the whole picture, and the sheet takes its shape within that size. `"cover"`: the sheet's whole size, the picture's edges cut. `"fill"`: the picture stretched to the sheet |
| `glow` | How bright the picture shines as its own light, as a screen does: 1 is its own colors. 0 by default |
| `material` | The name of one of the style's materials to lay the picture in, such as a screen's glass. Without it, the style's `picture` material, or matte paint |

- The sheet faces +z, with its middle at its origin. Set it off the face as printed words: 0.005 to 0.01 units within about 40 units of the camera.
- The sheet isn't a part: leave it out of `parts`. Where the picture's pixels are see-through, the face shows through.
- The page loads every picture before the scene checks and the first frame. A file that is missing or isn't a picture stops the video with an error that names it.
- A picture that changes, such as an app's screen that is typed on, is a screen. A picture is a still thing of the object, as its label is.
- Only pictures the video may show: drawn for it, or the author's own.

### Screens and window cards

`screen(elements, options)` is a screen on a part, such as a laptop's or a phone's: a sheet of the style's glass that shows a window of the ready elements as its own light. The window is the same as in the flat world: a chat whose messages come in and are typed letter by letter, a program's window with lines and a cursor, text, numbers, charts, and icons. It is timed by the voice, and it turns, blurs, and is hidden with the part. A window card is the same window flat over the picture, in a place of the frame, as a fact card stands.

Only a style that has a look for screens shows them: its `style.md` says so. In any other style `screen()` and a window card stop the scene with an error.

```js
const lid = new THREE.Group();
// ...the lid's body and its black glass...
const chat = screen([
  { type: "window", id: "chat", kind: "chat", title: "app", icon: "chat", place: { row: 0, rows: 6, col: 0, cols: 6 }, at: 0, until: timing.duration, enter: "none",
    messages: [
      { side: "right", label: "ask", at: 0 },
      { side: "left", id: "reply", label: "answer", type: [mark("answer"), mark("answer", { end: true })] },
    ],
    draft: [] },
], { width: 5.1, height: 3.2 });
chat.position.set(0, 1.9, 0.07); // just off the lid's face
lid.add(chat);
```

| Option | Meaning |
|---|---|
| `width`, `height` | The size of the glass, in units |
| `pixels` | How wide the screen's page is, in pixels, 1000 by default. The window is laid out on a page this wide, so a smaller page makes its words larger on the glass. A phone's screen takes about 600 |
| `grid` | `{ columns, rows, gutter }` of the page, over the style's: by default six columns and six rows, edge to edge |
| `glow` | How bright the screen shines, over the style's |

- **The elements.** Each is a ready element of the flat world, with the same fields: `stage/elements.js` describes them at its top, and `worlds/flat/scenes.md` how to write them. `place` is on the screen's own grid. Words come from `labels` in `scenes.json`, as everywhere. Time them with marks, as the rest of the scene: `at`, `type: [start, end]`, `wait`, a cursor's `stops`. As in the flat world, an element leaves at the end of its scene: give `until` for a window that stays on the screen.
- **The sheet.** It faces +z, its middle at its origin: set it 0.005 to 0.01 units off the face it lies on while the camera stays within about 40 units of it. Farther, the picture can't tell so small a step apart and the face shows through in a staircase: set it about the square of the farthest camera distance over 400,000 off, such as 0.025 at 100 units and 0.06 at 150. Leave it out of `parts`.
- **What the voice says is on the screen.** `claimShows(id, expected, at, { until, within, says })` is a claim that the element named `id` shows `expected`: a number for a number, a label key for a text, or for a window one of its messages or lines, whole. Put it in `claims`. It holds only while the words can be read: the screen in the frame, facing the camera, not turned too far, and its capital letters at least 20 pixels tall in the frame. `shows(id, t)` gives what an element shows, for a claim of your own. Give the elements the voice talks about their own `id`: an element without one is named by its type and number on its own screen, and two screens can then share a name.
- **Words a phone can read.** A screen's words read on a phone when a capital letter is at least 20 pixels tall in the frame. The checks warn about every stretch in which a screen shows words that are smaller, or that are turned too far to read, or face away. A screen in a wide shot may stay small as part of the object, but the shot in which the viewer reads it must be close.
- **Cost.** A screen's picture is drawn once a frame, before the film's passes, and only when what it shows has changed. It adds a few milliseconds a frame.

A **window card** stands in `texts`, as a fact card does: `{ kind: "window", id, elements, size, grid, place, from, to }`. Its elements are ready elements on the card's own grid; `size` is the card's `[width, height]` in pixels, by default as wide as its place and 300 tall; `place` is a place of the frame, `top` by default. It is flat to the viewer and always sharp, over the picture: a message or a notification the viewer reads as itself, not on a thing. `claimShows` holds an element of a card to the voice the same way.

```js
texts: [
  { kind: "window", id: "note", place: "top", size: [760, 240], scene: "reply", elements: [
    { type: "window", kind: "chat", title: "app", icon: "chat", place: { row: 0, rows: 6, col: 0, cols: 6 }, scene: "reply", enter: "none",
      messages: [{ side: "left", id: "sent", label: "answer", at: mark("answer") }] },
  ] },
],
```

### Turned parts

`turnedGeometry` spins a profile of `[radius, y]` points around the y axis, like a lathe. List the points from the axis at the bottom, outward and up, and back to the axis at the top. Corners sharper than `smoothAngle` degrees, 30 by default, get a small round, so steps and shoulders keep clean edges that catch the light. `bevel: 0` keeps them sharp:

```js
// A shaft with a groove: base, shoulder, groove, and a flat top.
turnedGeometry([[0, -4], [0.7, -4], [0.7, -2.5], [0.45, -2.5], [0.45, -2], [0.7, -2], [0.7, 0], [0, 0]])
```

## Rules

- The style draws the backdrop, the light, and the floor. Don't add a background, a floor, or a backdrop of your own.
- Text and labels come from the stage and the style. Do not restyle them.
- Build every object once in `createWorld`. In `update`, change only positions, rotations, scales, visibility, and materials, wind spirals with `wind()`, run straps, force marks, and liquid columns with `run()`, and set liquid levels with `fill()`.
- `update(t)` depends only on `t`. Do not use `Date.now`, timers, `Math.random`, or values left over from an earlier frame. Frames are drawn out of order by several workers. Visibility starts every frame as `createWorld` left it: set `visible` in `update` only for the moments it differs.
- Some mechanisms depend on what happened before, such as a ratchet or a counter. Simulate them once in `createWorld`, at a fixed step over the whole video. Store the results and look them up by `t` in `update`.
- Derive motion from the mechanism itself. If a key lifts a pin, compute the pin from the key's shape.
- A part that is stopped is seen to be stopped. It comes to rest against the part that stops it, face to face, and stays there for as long as it is held: no gap opens between them. Work out the resting pose from the two shapes, and if the part settles after it is caught, keep it against the face while it does. The scene checks warn when a part stops dead just short of another. A part that stops for a reason outside the picture, such as a hand letting go, slows to a stop instead.
- Two solid faces never lie in one plane, such as a floor plate and a part standing on it whose base is flush with the plate's top. In one plane they flicker in patches as the camera moves. Set one 0.01 units off the other. Glass from `shell()` gives way to a solid face on its own. Faces that share a plane but don't lie over each other, such as round coins side by side, don't flicker; nor do two faces of one plain material, or of materials the look shifts apart in depth with `polygonOffset`, such as layers of paint on a floor. The scene checks warn about solid faces that lie over each other in one plane.

## Framing

The frame is 1080x1920 pixels.

| Area | From the top, in pixels |
|---|---|
| Action | 120 to 1300, centered at 710 |
| Captions | 1390 to 1580, and 150 to 930 across, clear of the apps' buttons on the right |

The camera's target appears at y=710 by default, the middle of the action area. `screenY` moves it up or down.

Leave 60 pixels on each side. While a label shows, its anchor must stay in the action area. The scene checks report any that don't.

### Scale

Build the main object 5 to 15 units long, centered near (0, 1, 0).

- The frame shows a height of about 0.46 × the camera's distance, and a width of about 0.26 × the distance.
- To fill the action area with an object of height H, aim at its middle and place the camera about 3.5 × H away. For an object of width W, place it about 4.3 × W away.
- The key light is brightest within about 3 units of (0, 1, 0) and fades out by about 6 units. To light a part farther away, move `lights.key.target.position` to it.
- **The scene's `scale` is the style's too.** A style whose hall, room, grid, haze, or light stands at a real size reads the `scale` the scene returns, so a scene in millimetres and one in metres get the same room round them. The style's `style.md` says what takes it, and what a unit stands for without one.
- **The camera sees as far as the parts.** It sees 300 units, or farther when a part stands farther from it, as in a scene in millimetres with the camera far back: build in whatever unit the object reads best in, with no group shrunk to fit. A haze hides what is past its far end, and the floor fades out at its edge, as always.

A look reads the scale with `metre()`, given to its `dress()`: how many units of the scene a metre is, or `null` when the scene gives no `scale`. It is known only once the scene is built, so the look reads it as it draws, in a backdrop's `update` or its film, and keeps its own size in units when it is `null`.

## A video without a voice

A video whose `direction.json` says `"voiceless": true` has no voice, no captions, and no marks. The picture and its sound carry everything. The rest of this file holds for it, except where this section says otherwise. Where a rule above leans on the voice or the narration, the plan in `script.md` and `scenes.json` stands in its place.

### Time

`timing.words` is empty, and `mark()` and `word()` have nothing to find. `beat(id)` gives each scene's `start`, `end`, and `length`, from the lengths in the plan.

Take the moments inside a scene from the mechanism. Simulate it once in `createWorld`, and read from the simulation when a tooth drops, a pin lets go, or a hammer lands. Camera points, labels, claims, and sounds start from those moments, so the picture and the sound land together.

### Camera

The kit has three ways to place the camera, and a scene can use any of them:

- `shots()` arrives at each view and holds it. A slow drift keeps a held view alive.
- `path()` travels through its points along one smooth curve and never arrives.
- `orbit()` puts the camera in one place. Call it in `update` with the same values for a camera that doesn't move at all.

```js
const route = path([
  { at: 0, azimuth: 0.6, elevation: 0.6, distance: 50, target: [0, 0, 0], surface: 1 },
  { at: 2.4, azimuth: 1.1, elevation: 0.4, distance: 15, target: [5, 1, -1], surface: 0 },
  { at: beat("gears").end, azimuth: 1.6, distance: 9, target: [7, 2, -1] },
  { at: beat("gears").end, cut: true, on: "escapement", azimuth: -0.4, elevation: 0.9, distance: 12, target: [2, 3, 0] },
  { at: beat("escapement").end, azimuth: -0.1, distance: 11 },
]);
// in update(t):
const pose = route.fly(t);
```

The camera is at each point at that point's `at` and moves on through it. A field a point leaves out keeps its value from the point before. The fields are those of `shots()`, without `move`. The camera stands still only where two points in a row are the same, before the first point, and after the last, so put the first point at 0 and the last at the end of the video.

A point with `cut: true` is a cut: the picture jumps to it at its time, and a new curve starts there. It can share its time with the point before it, the last point of the view the picture leaves.

`route.fly(t)` places the camera and fades the surface, and returns the pose it used. `route.at(t)` is the pose at a time, `route.eye(t)` where the camera stands, and `route.slowest(from, to)` the camera's slowest speed in a span, in units a second.

One video can use `shots()` in one scene and a path in another: in `update`, call the one that owns that moment.

### Reveal and labels

`reveal` can be a time in seconds, or `{ at, over }` for a slower change. Without it the housings are clear from the first frame. A label's `at` is a time in seconds. The places of the frame stand above the apps' own text, and the captions' place is free.

### Music

The video has music only when its `direction.json` says `"music": true`.

### Framing

There are no captions, and no dark shade behind them, so the picture has the room they took:

| Area | From the top, in pixels |
|---|---|
| Action | 120 to 1580, centered at 850 |
| The apps' own text | Below about 1580: the name, the caption, the title. Nothing that matters goes there |

The camera's target appears at y=850 by default. Labels stay above 1560 and left of 920, clear of the apps' buttons, and a label's anchor stays above 1580.
