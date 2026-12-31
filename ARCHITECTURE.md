# Architecture

The system turns a topic into a finished short vertical video. An AI agent runs the whole process by following the skills in this folder.

## How a video is made

The `make-video` skill runs these stages in order and tracks progress. When there is no channel folder yet, the `channel` skill makes one first.

| Stage | Skill | What it does | Result |
|---|---|---|---|
| 1. Intake | `intake` | Reads what the user brought and what the channel is about, and finds what's missing | The topic and title |
| 2. Direction | `direction` | Picks the style, the voice, and how the story is built, from the user's words, the channel's sections, and `channel.json`, and creates the project | `brief.json`, `direction.json` |
| 3. Script | `script` | Writes the script and scene plan, checks the facts, holds the settings of the story to the style, and compares the script with earlier videos | `script.md`, `scenes.json`, `facts.md`, the styles of the settings in `direction.json` |
| 4. Voice | `voice` | Creates the voiceover with word timing | `audio/`, `timing.json` |
| 5. Scenes | `scenes` | Builds the animated picture from the chosen style, with labels and claims, and checks what the apps' buttons cover. Then an independent reviewer compares every phrase of the voice with frames of the scene, and what it finds is fixed before the render. A scene whose picture is meant to add to its words or argue with them says so in its `counterpoint`, and the reviewer holds its phrases to that | `composition/assets/scene.js`, `review.md` |
| 6. Sound | `sound` | Reads the scene's sound events and makes the sound effects and music that don't exist yet | `sounds/` and `music/` of the channel, or of the project for this video alone |
| 7. Render | `render` | Runs the scene checks, then assembles the video with voice, captions, sound effects, and music. A change to the sound alone is mixed again over the picture already made | `output/video.mp4`, `output/build.json` |
| 8. Quality check | `quality-check` | Checks the file, sound, and scene, and reviews frames against the world's list and the channel's checks | `quality-report.md`, `output/review/` |
| 9. Package | `package` | Creates the cover with a hook, ready-to-paste texts for YouTube Shorts and Instagram Reels, and hashtags, and adds the video to the channel's history | `cover.json`, `output/cover.jpg`, `output/publish.md`, a line in `history.md` |

The `revise` skill handles changes after the video is ready. It redoes only the stages a change touches, then runs stages 7 and 8 again. After that it asks whether the change holds only there or always, and on "always" writes it into the channel's section.

## How the stages work together

- **No stops.** The agent goes from the topic to the finished video without waiting for the user, and asks only when the topic is missing or no style shows it well. It stops after a stage only when the user asked for that stop, in chat or in a channel's section. A voice nobody chose, it picks itself.
- **No style of the system's own to fall back on.** A style nobody chose is picked by whether its picture can show the topic. When none can, the agent says what each would show badly, and offers looks it would make for the topic, as the `direction` skill says.
- **An empty section never stops a video.** What the channel's sections are silent on, the agent decides for the video's topic, and notes in the project's `choices.md`. At the end it lists those choices and asks whether to record them. See "Empty sections".
- **Bring anything.** A stage is skipped when the user already supplied its result, such as a finished script.
- **Voice before the picture.** The voiceover sets the length of every scene, so picture and voice stay in sync.
- **A video can have no voice.** The channel's sections can ask for a video without one: its `direction.json` says `"voiceless": true`. The plan gives every scene a length, `timing.mjs` sets the timing from those lengths in place of the voice stage, and the picture has no captions, so the action area runs lower. Its sound is the scene's own, with music only when the plan asks for it. Each stage's skill says what changes for such a video.
- **One style, or one for each setting.** A video stands in one style. The Script stage holds that style to the settings the story goes to: when it can't show one of them, the agent first looks for another single style that shows them all, and only when there is none takes several. A user or a channel that asks for a style of its own for each setting gets that even when one style could show them all. With several, `style` in `direction.json` is the flat style of the frame, which draws the captions, the words and numbers on the picture, and the cover, and `styles` names the style of each setting. The settings are clips over the whole frame, each shot in its own style. A style the user or the channel named stays. How many styles a video has and how often they change is for the channel's sections to say.
- **Checks before rendering.** Before every preview and render the scene checks its claims and its texts, and the world checks what only it can. They look for defects, what is wrong in any video: a claim the picture doesn't keep, a text that covers another text, the captions, or a part of the object, that runs past its place or out of the picture or under the apps' buttons, or goes too soon to read, captions that don't fit their place, a label that points out of the frame, a number on screen that disagrees with the voice or isn't read from the picture, a step chain out of order, parts that pass through each other, stop short, or jump, faces that flicker, and what fades or merges on a phone; in the flat world also elements that don't fit their cells. Mistakes show up in seconds. A pass is recorded with what it was made on: the project's files, its copies of the stage, the world, and the look, the channel's checks, and the engine's version. While none of them changes, the next preview, render, review, or quality check gives that answer, warnings included, without running the checks again. What a channel wants of its pictures, such as movement in the first seconds, a full frame, or at most a few texts at once, is checked only when its `channel.json` asks, under `checks`, with its own numbers. The worlds' `scenes.md` list both.
- **Text is a set of techniques.** `stage/` draws labels with state words, counters, readouts, step numbers, and measures, and texts in places of the frame: a big number, a board, a scale, a title, a story line, a fact card, and two sides. None is required, and each has a place it takes when the scene names none; which ones a video shows, when, and where is the scene's choice, and the channel's `staging.md` may say what it wants.
- **Text outside code.** Label text, state words, counter, readout, and measure units, the words of texts in their own place, voiceover, and captions come from project files. Counters, readouts, measures, big numbers, boards, step numbers, and scales write their numbers, and pick the form of their unit's word, in the video's language from `brief.json`. The opening line of the voice is the hook. A fact card's lines are facts in `facts.md`, checked like the script. The scene is timed by marks in the script rather than by English words, so a video can be translated without touching the scene.
- **Sound from the scene.** The scene lists the physical events it shows, such as a click or a snap, so sound effects land exactly on the picture. A single sound starts on its strike: the quiet lead-in a made sound often has before it is cut once, so the strike plays at the moment the scene names. The sound effects and the music are the channel's, or the video's own when its project has them. With neither, the video carries the voice alone. A style's own `sounds.json` can only take the channel's sounds away.
- **The voice stays on top.** Voices come out of the voice service at different loudness, and so does music. The mix measures the voice and sets the music and the sound effects against it: the music plays well under it and dips while it speaks, and at a volume of 1 no sound effect is louder than the voice. How far under is the same for every video unless its `direction.json` gives `"musicLevel"`: how many dB quieter (below 0) or louder (above 0) than usual the music plays. The system has no level of its own for a kind of video: the `sound` stage takes it from the channel's sound section. Then the whole mix is brought to one loudness, the same for every video. The mix also measures how the voice stands over the rest while it speaks, and the quality check fails a video where the rest drowns the voice for half a second or more, or where no music is heard under it. It also fails a video that opens almost silent, or goes silent before its end, for a second or more, unless its plan has no sound there.
- **Made once, used again.** Each sound effect is made once from its description in the channel folder's `sounds/sounds.json` and kept next to it. The channel's music is made once from `music/music.json` and kept in its `music/`, so every video of the channel sounds the same. What is described in a project's own `sounds/` and `music/` is made and kept there, for that video alone.
- **Everything is a file.** Each stage writes its result to the project folder, so work can resume after an interruption.
- **Every result knows what it is made from.** The voice keeps a fingerprint of its words, voice, and language, and the word timing names the audio it came from. Each render writes `output/build.json`: the files the video was made from, clips in `composition/clips/` among them. A clip shot by `tools/clip.mjs` is recorded in the project's `clips.json` with what it was shot from, so it can be shot again: the quality check fails a clip whose file isn't the recorded one, and warns about one shot on parts the system has since changed. A clip that follows the voice is also recorded with the words, marks, and scenes it was shot on: when they have moved, the render and the quality check stop until it is shot again. The quality check compares them with the project's files and stops when a result is out of date, so an old video never passes after an edit. A video's music level counts among them. When only what the sound is made from changed, `render.mjs --sound-only` mixes the sound again and keeps the picture of `output/video.mp4`: it refuses when anything the picture is made from changed, and its record names the render whose picture it kept, so the visual review of that picture still holds.

## Library

The library holds the styles every channel can use. A style is how the picture looks: a card with the style's mood, what it shows well and badly, and its world; the look of the picture, its texts, and its cover; and a starter scene. Each style is a self-contained folder. A style can bring `presets/`, drawings worth using again that a scene copies and changes; its card says how. A channel keeps presets of its own in its folder, named in its `staging.md`.

| Folder | What styles |
|---|---|
| `library/system-styles/` | System styles: they come with the system and change with it |
| `library/custom-styles/` | Custom styles: the user's own, made from their words by the `make-style` skill. The folder is not in the repository, and an update never touches it. A custom style is taken before a system one with the same id |

### What the panel shows of a style

The panel shows every style on one page: see [The panel](#the-panel). A style is shown there by two files it keeps beside its `style.json`. The rule is the same for a system style and a custom one.

| File | What it is | What it has to be |
|---|---|---|
| `sample.jpg` | A still of the style. The library shows it until the clip plays | JPEG, vertical, 9 by 16, 720 by 1280 |
| `clip.mp4` | The style in motion. It plays in the library and on the style's page | MP4 with H.264 video and `yuv420p` pixels, vertical, 9 by 16, at least 720 wide, 3 to 20 seconds long, no sound track, about 3 MB |

- **The clip is recorded ahead.** The panel plays the file and makes nothing itself, so a style moves the moment the library is open.
- **Every clip on the screen plays at once.** One that is scrolled or filtered away stops, and so does the library under the page of a style. The page loads each clip whole before it plays: a browser holds only six connections to one address, and clips that play from the address would leave the rest without one. On a computer set to show less motion, the library stands still and a clip plays under the pointer.
- **The clip plays in a loop, without sound.** Its end should meet its start.
- **The clip is small, not sharp.** It is pressed to about 3 MB so the library stays light. That is an aim and not a limit: a clip a little heavier is fine, and the panel speaks up only past 4 MB.
- **The sample is the frame the clip starts on,** so the motion comes in without a jump.
- **A style without a clip** is shown as its sample alone, marked "No clip yet". A clip that is not what the table says still plays, and the style's page says what is off. `panel/library.mjs` checks a clip against the same numbers.
- **A style keeps the scene its clip is shot from,** in `clip/` in its folder: `clip/scene.js` and the files that lie beside it. It is written for the style's world, like a video's `scene.js`, has no voice, and exports `seconds`, how long the clip is. It may export `captions`, `[{ at, text }]`: the clip then has captions in the style's look, as a video with a voice does. A style without that folder is shot from its starter scene, for 10 seconds.
- **`node tools/style-clip.mjs <style-id>` shoots the clip** from that scene and saves it and its first frame as `clip.mp4` and `sample.jpg`. It says whether the loop closes and what the scene checks found, and stops for neither: a clip shows a style and tells no story, so the eye is its judge. `--frames` saves stills to look at while the scene is written.
- **The same clip at full size is shot when someone wants to see it:** `node tools/style-clip.mjs <style-id> --full` saves it as `clip-full.mp4` beside the small one, 1080 by 1920. That file stays on the user's computer, and the library goes on playing the small clip. The style's page gives the words to ask for it in chat.
- **A custom style gets its clip when it is made:** the `make-style` skill shoots it after the check. Until then `node tools/styles.mjs check` saves a frame of the starter scene as `sample.jpg`, so the style is in the library at once.

The system keeps no voices of its own. A video is read in a voice of the user's own ElevenLabs account: `node tools/voices.mjs` lists them, and the `direction` skill picks one when nobody has.

## Channel folder

Everything that makes a channel its own lives in its folder, `channels/<channel>/`. `CHANNELS` in `tools/lib.mjs` is the one place in the code that says where the channel folders are. A folder with a `channel.json` is a channel.

| Part | What it holds |
|---|---|
| Sections | `about.md`, `ideas.md`, `story.md`, `voice.md`, `staging.md`, `sound.md`, `checks.md`, `packaging.md`: what the channel wants at each stage, in free text. Each stage reads its sections in full, with the files they point to |
| `history.md` | The videos the channel has made, one line each. The agent keeps it |
| `results.md` | What the videos taught the channel, in free text: which number tells the user a video worked, and a line for each thing learned, naming its video as `` `<project>` ``. The user writes it, or the agent on the user's word. `intake` reads it when the user asks for topics |
| `releases.json` | The release marks: posted, planned, or not to be posted, with the day and the link on each platform, and the views the user named, each with its day. `tools/release.mjs` writes it, through `tools/marks.mjs`, the one place that reads and writes the file. No file: every video is in stock |
| `channel.json` | Settings for the tools: the style, the voice, the language, and under `checks` what the scene checks measure for this channel besides defects |
| The user's own files | Anything a section points to, such as story structures or lists of topics. The system reads them only through the sections |
| `projects/` | One folder per video |
| `sounds/`, `music/` | The channel's sound effects with their descriptions in `sounds.json`, and its music with its description in `music.json`, reused by every video of the channel |
| `cover/` | Optional: the channel's own cover layout, in place of the system's |

Who decides what: what the user says in chat comes first, then the channel's sections, then the agent's own choice for the video. A platform's rule or a defect check comes before a section. The style and the voice come from the user's words, the channel's sections, or `channel.json`, in that order.

### A new channel

`channel-template/` is a channel folder with nothing written in it: the eight sections, `history.md`, `results.md`, and `channel.json` without a style, a voice, a language, or checks. `node tools/channel.mjs new <channel>` copies it to `channels/<channel>/`. The `channel` skill does that on the first run, explains the sections, and fills them from the user's words when the user wants to.

### Empty sections

Every section starts with its title and a block of lines marked `>` that says what to write there. A section with nothing below that block, or with no file, is empty. `node tools/channel.mjs` names each channel's empty sections. No tool and no stage stops on one.

| Moment | What the agent does |
|---|---|
| First run | Explains the sections and gives two ways to go: the user tells about the channel and the agent fills the sections from those words, or the user gives a topic and the video is made at once |
| Making a video | Decides for the topic whatever the sections are silent on, and looks at how the channel's latest videos decided it. At the end lists what it decided and asks whether to record it |
| A remark on a finished video | Changes the video and asks "only here, or always?" On "always" writes it into the section |

The agent writes into a section only on the user's word. `history.md` and the project's `choices.md` it keeps itself. `results.md` starts with the same block of `>` lines, and the agent writes there only on the user's word too.

### Releases and views

The user says in chat that a video went out, or how many views it has on a platform, and the agent records it with `node tools/release.mjs posted` or `views`, through the `channel` skill. The day the user plans to post a video, or that it won't be posted, goes in with `planned` or `skip`. Each count keeps the day it was named, and a second count that day replaces the first; views need the platform's posted mark. The system keeps every count and knows no right one: which count tells whether a video worked is the author's to say in `results.md`. When the user asks for topics, `intake` reads `node tools/release.mjs` and names in one line the results it leans on. With no views and an empty `results.md`, topics are suggested without them.

The tools find a project by its name in every channel folder, and take the sound effects and music from the channel the project belongs to, or from the project itself when it has its own. `new-project.mjs` puts a new project into the only channel there is, or the one named with `--channel`, and takes the style from `channel.json` unless one is named.

## What the picture is built on

Every video's picture is built on three parts. A new style brings only its own look.

| Part | Folder | What it holds |
|---|---|---|
| Stage | `stage/` | What every video shares: the frame and its areas, the timing of scenes, marks, and words, captions and labels, shots, and the scene checks. It holds the ready elements, words, numbers, charts, icons, program windows, chats, and cursors, which the flat world draws as its picture and the solid world on a screen of a part, and it stands a window of them on a card in a place of the frame. It breaks the captions by the width of their words: a phrase stands on one row or on two even ones, and one that needs more room is said in two captions. In the flat world one more element plays a finished video file, such as a clip in another style, in a window of the frame or across all of it. A clip can follow the voice: its scene gets the words and marks of its own stretch of the video, and keeps clear of the captions the frame draws. A label can carry a state word, a counter, a readout, or a step number, or be a measure between two points: the stage works out the word and the number from the poses of the parts. Texts that belong to the whole picture, a big number, a board, a scale, a title, a story line, a fact card, and two sides, stand in places of the frame the scene chooses |
| World | `worlds/` | How a picture is drawn. `solid` is a 3D world: parts, with words printed on them and screens that show live windows of the ready elements, a camera that moves around them, and a floor for them to stand on. It draws a frame in one sharp pass, or, when a look asks for a film, in many passes it averages, for depth of field, motion blur, and soft shadows, and finishes with a grade or with the look's own drawing. A look's film can also draw parts stroke by stroke, and the frame can move over the finished picture without moving the camera, as over a printed sheet. `flat` is a flat picture on a page: a drawing of anything, made with the style's own tools, or words, numbers, charts, icons, program windows, chats, cursors, and source cards placed on a grid, with marked words, which the scene describes as data and the world draws. A style names its world in `style.json` |
| Look | `look/` of the style | How the style looks: its light, backdrop, and materials, the font and colors of captions and labels, and, if it likes, its own builders: tools a scene draws or models with, and in some styles ready shapes. `look.js` gives them as `builders(kit)`, and a scene finds them in `kit.style` |

- **Every project keeps its own copy.** `tools/new-project.mjs` copies the three parts into `composition/assets/`, as `stage/`, `world/`, and `look/`. The video's own picture is `composition/assets/scene.js`, next to them. A project builds the same after the system is updated.
- **Every part has a version.** It is written in `stage/stage.json`, in the world's `world.json`, and in the style's `style.json`, and it changes whenever the part changes. The first number of the stage's or a world's version goes up only when a style that worked needs a change, and `library/style-changes.json` then says what to change. A custom style names the versions it was made for, as `builtFor` in its `style.json`, so `tools/styles.mjs` can tell which are behind. `tools/new-project.mjs` and `tools/clip.mjs` check a style without it first, and make nothing in one that fails or is behind. A project records the versions it was made with in `composition/built-on.json`, and the quality report names them.
- **Nobody edits the copies.** The quality check fails when a copy no longer matches the record.
- **A world brings its own rules for scenes.** Each world has a `scenes.md`: how to write, check, review, and cover a scene in that world, and what no check sees. The solid world adds `kit.md`: how to build a scene with its parts, camera, liquid, and texts. The skills send the agent there for the style's world.

### What a world expects from a style

`tools/style-needs.mjs` lists the same by name, and `node tools/styles.mjs check` holds a style of the user's to it.

| Who asks | What the style gives |
|---|---|
| Stage | In `look.css`, the font and colors of every kind of text, and, if it likes, `--caption-words` on `.captions`, how many words of the voice stand on screen at once at most, from 1 to 5, the default: captions, label, state word, step number, big number, board, title, story line, fact card, two sides. A solid style also gives the counter, readout, measure, and scale: they read a moving part, its turns, speed, or size in metres, which a flat picture doesn't have, so a flat style isn't asked for them. A style whose picture is drawn in large pixels exports `pixel` from `look.js`, how many pixels of the frame one of them takes: the stage then puts every text, bar, and label's line on them, as `stage/pixels.js` says, and `--leader-edge` on `.leaders` gives those lines an edge |
| Cover | In `cover/cover.css`, the hook's font and colors, the cover's backdrop, and `--ground`: the plain color a cover's frame stands on. The layout in `tools/cover/` finds what the frame shows by it, on a dark studio as on light paper: a point is the picture's when it is clearly lighter or darker than the ground or of another color. A faint texture of the ground, such as a grid of dots, doesn't count. A video in one of the style's palettes gets a cover in it: the palette's variables are added after `cover.css`, so a color written as `var(--accent, #c026d3)`, `--ground` included, follows the video. A solid look's film leaves the vignette and the grain out of a cover's frame; a finish of the look's own does it itself. How low the picture can reach is the world's to say: one that stands it in the safe area, as `flat` does, has `"coverArea": "safe"` in its `world.json` |
| `solid` | `dress()` in `look.js`: light, backdrop, and floor (`surface`); `materials` with at least `steel` and `accent` and, for force marks, `flow`; `glass()` for housings; `webbing()` and `soft` for straps. Without `liquid` liquid is drawn in steel; without `current` its dashes take the force marks' material. `figure`, what a person and a robot are made of and their proportions: without it figures are drawn in steel, cloth, and the accent. In it, `parts`, a person's own shapes, and `wear`, what a person can wear: without them people are the world's toys. `worlds/solid/figure.js` lists what each shape gets. `.print` in `look.css`, the font and color of words printed on parts: without it they take the look's text. A material named `print`, if words on parts need one. `screen` in `look.js` and the look of `.screen` in `look.css`, for screens of parts and window cards: the material of the glass, how bright it shines, the window's grid, and the font, colors, edges, and corners of windows, chats, and the rest of the ready elements. Without them the style shows no screen and no window card, and a scene that asks for one stops with an error. `surface` with `cast: true`, a floor that takes the parts' shadows, with `material`, a floor of the style's own stuff, and with `edge: false`, one that runs on past the frame: without them the floor has a soft contact shadow and fades into the backdrop. `film`, how a frame is made, in `worlds/solid/film.js`: without it a frame is one sharp pass. With `drawn` in it, the look draws parts stroke by stroke: without it a part is in the picture whole as soon as any of it is drawn. A look that changes a material's shader gives the change a key with `patch()`. Any other material is the style's own |
| `flat` | `grid` and `motion` in `look.js`; in `look.css` the look of text in four sizes, the tones and solid blocks, numbers, bars, lines, units, icons, windows, source cards, dividers, and the slug. A style with one font uses it for all three faces; without its own marker, chat, or cursor the world draws a plain bar in the accent color, plain frames, and a plain arrow. `pane` in `look.js` sets how far inside a window the things it holds stand |

## The panel

The panel is a page on the user's computer that shows what the system has. It only shows: it writes nothing, starts no tool, and answers only on this computer. It reads the folders at each request, so it keeps nothing and shows a style as it is now.

The user opens it with `/panel`, or by asking to see the styles: the `panel` skill runs `node tools/panel.mjs`. One command is the whole of it:

- **It starts the panel apart from the chat,** opens it in the browser, and returns. Run again, it opens the same panel, at the screen `--at` names.
- **The panel stops by itself.** An open page asks the panel every few seconds whether it is up. Half an hour after the last request the panel stops, so nothing is left running. `--stop` stops it at once.
- **A page left open after that says so,** names `/panel` as the way back, and comes back by itself when the panel is started again.
- **The panel is one thing with screens in it.** A screen is an address inside the page, `#/<screen>/<the rest>`, and `panel.js` knows which screen an address shows. A new screen is a new entry there, not a new command.

Its first screen is the library. Every style, system and custom, is there as its sample, so the wall is whole at once. Two groups of filters narrow it, system or custom and flat or 3D, and they work together. Under the pointer a style's clip plays. The page of one style shows the clip large, with the mood and what the style shows well and badly from its card. It also says what the style still owes: a clip, a clip in the right format, or, for a custom style an update left behind, the changes that bring it up to date. Under the words that name the style in chat it gives the words that ask for its clip at full size, since the clip on the page is pressed small. What the sample and the clip have to be is in [What the panel shows of a style](#what-the-panel-shows-of-a-style).

| File or folder | What it holds |
|---|---|
| `panel/server.mjs` | The server: which address gives what, the answer that says a panel is up here, and the stop after half an hour with no request |
| `panel/library.mjs` | What the library screen shows: the styles, what their cards say, their samples and clips, and what is off in a clip |
| `panel/page/` | The page: its look and fonts, `panel.js` with the screens an address shows, `library.js` with the library screen, and `picture.js` with a style's sample and clip in a place of any size |
| `panel/words/` | The page's own words, one file per language |

## Technology

| Job | Current choice |
|---|---|
| Agent | Claude Code |
| Video engine | HyperFrames, which renders web pages to video |
| 3D picture (`solid` world) | Three.js |
| Flat picture (`flat` world) | The page itself: HTML for words and numbers, SVG for charts and icons, and a canvas or SVG for a style's drawings |
| Voice, word timing, sound effects, and music | ElevenLabs |
| Media checks | FFmpeg |

## Tools

| Tool | What it does |
|---|---|
| `doctor.mjs` | Checks that the computer has what the system needs: Node.js, FFmpeg, the installed packages, the Chrome for rendering, the `.env` file, and an ElevenLabs key the service accepts. Names each thing that is missing and how to fix it, and changes nothing |
| `channel.mjs` | Shows the channels and which of their sections are empty, or makes a new channel folder with empty sections |
| `new-project.mjs` | Creates a project folder in a channel folder, with its own copy of the stage, the style's world, and the style's look, and records their versions. With `--restyle`, changes the style of a project whose picture isn't built yet, or takes the look of its own style again after the style was changed |
| `styles.mjs` | Lists the styles, and which custom ones an update left behind. With `check`, checks the custom styles and saves a frame of each |
| `clip.mjs` | Shoots a clip for a flat video: a scene file of the project, in a style, into `composition/clips/`, and records what it was shot from in `clips.json`. With `--from`, the clip follows the voice from that place of the video. With `--frames`, saves frames of it and shoots nothing. Shoots a clip again from its record, or with `--moved` only those whose words have moved, and lists which clips are current |
| `repeats.mjs` | Shows a script next to the channel's earlier videos, and what it says again |
| `voices.mjs` | Lists the voices of the user's ElevenLabs account, each with its id, its name, and how the account describes it. With words, finds a voice by its name |
| `voice.mjs` | Creates the voiceover and word timing. Pauses, `{pause 2}` in a scene's text, and scenes without words, with `seconds` in place of `text`, are put into the timing and the mix, not into the recording: `audio/voice.mp3` stays as recorded, `pauses` in `timing.json` says what the plan asked for, and `silence` where the recording waits. Changing them costs nothing |
| `timing.mjs` | For a video without a voice (`"voiceless": true` in `direction.json`): writes the timing of its scenes from their lengths in `scenes.json` |
| `preview.mjs` | Runs the scene checks and captures still frames. For a video that changes clips over its whole frame, also makes a sheet of the frames on both sides of each change |
| `sound.mjs` | Makes the sound effects and the music a video needs |
| `render.mjs` | Runs the scene checks, renders the picture, mixes in the voice, sound effects, and music, and records what the video was made from. With `--sound-only`, mixes the sound again over the picture already made |
| `check.mjs` | Checks that the video is made from the current files, then checks the video and makes review sheets |
| `overlay.mjs` | Shows where Instagram Reels and YouTube Shorts lay their buttons and text over frames of the scene |
| `review.mjs` | Makes a sheet of frames of the scene for every phrase of the voice and every silence the plan asks for, or for every scene of a video without a voice, for the independent review before the render, and the same sheet of changes between clips |
| `package.mjs` | Makes the cover of a checked video: the hook over a frame of the video, in the channel's cover layout or the system's in `tools/cover/`, with the style's cover font and colors |
| `release.mjs` | Shows what is out with its views, what is planned, and `results.md`; writes that a video went out, its views, the day it is planned for, or that it won't be posted, as the user says in chat |
| `panel.mjs` | Opens the panel: starts it apart from the chat unless it is running, opens it in the browser, and returns. `--at` names the screen, `--no-open` only prints the address, `--stop` stops it, and `--serve` runs it in this window for an app that shows the page itself. It writes nothing |
| `style-clip.mjs` | Shoots the clip the library shows for a style, from `clip/scene.js` in the style's folder or from its starter scene, and saves it small with its first frame as the sample. With `--full`, shoots it at full size instead, to look at. With `--frames`, only stills of it. Without a style, lists what each style has for the library |

## Folder layout

```text
<this folder>/
├── AGENTS.md          entry point for the agent
├── ARCHITECTURE.md    this file
├── CHANGELOG.md       what changed in each version, newest first
├── .claude/skills/    one folder per skill
├── .claude/agents/    the independent reviewer, at its own effort whatever the session runs at
├── .github/           the checks GitHub runs on the system's own files at every push
├── library/           styles: the system's in system-styles/, the user's own in custom-styles/
├── stage/             what every video's picture shares: timing, captions, labels, scene checks
├── worlds/            how a picture is drawn; a style names one
├── channel-template/  a channel folder with empty sections; a new channel is made from it
├── panel/             the panel: a page that shows the styles, and its server
├── tools/             scripts for voice, sound, previews, rendering, and checks
└── channels/          one folder per channel
    └── <channel>/     sections, history.md, results.md, releases.json, channel.json, projects/, sounds/, music/, cover/, and the user's own files
```
