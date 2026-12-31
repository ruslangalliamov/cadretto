# Cadretto

[![Checks](https://github.com/ruslangalliamov/cadretto/actions/workflows/check.yml/badge.svg)](https://github.com/ruslangalliamov/cadretto/actions/workflows/check.yml)

Cadretto turns a topic into a finished short vertical video. You give the topic in chat, and Claude Code does the rest on your own computer: the script, the voice, the animated picture, the sound, the render, the cover, and the texts to post with it.

It is free and open, under the MIT license. There is no service behind it and no account to make with us: the system is a folder of instructions and tools that Claude Code follows.

## What it is

- **A topic in, a video out.** Claude Code writes the script and checks its facts, records the voice, builds the picture, makes the sound effects and the music, renders the video, checks it, and makes the cover.
- **The picture is code, not a generated film.** Every frame is a scene written for your topic, in 3D or flat, and rendered on your computer. That makes it exact and repeatable.
- **A look from your own words.** Thirteen system styles come with Cadretto. Five are 3D: Glass Mechanism, for how things work inside, and Clay, Toon, Voxel, and Hologram, which each build anything in a manner of their own. Eight are flat and each draw anything in a manner of their own: Pixel, Blueprint, Ink, Chalk, Paper Cut, Riso, Woodblock, and Isometric. For another look, describe it, and the agent makes a custom style for the video and keeps it. A new style comes out as a draft: see how it turned out, and say what to change.
- **Your channel is yours.** Whatever you want to hold for every video, you write in plain words in your channel folder. What you leave unsaid, the agent decides for each video and tells you at the end.

It is made for people who already use Claude Code and want short explainers about how things work.

## What you need

| What | Why |
|---|---|
| [Claude Code](https://claude.com/claude-code), with a Claude subscription or API billing | The agent that makes the video |
| An [ElevenLabs](https://elevenlabs.io) account and its API key | The voice, the sound effects, and the music are made through ElevenLabs. The integration is built in |
| Node.js 22 or later | Runs the tools |
| FFmpeg, with `ffmpeg` and `ffprobe` on your path | Mixes the sound and checks the video |
| Git | Gets this repository |

The video engine also needs a Chrome of its own for rendering. [Install](#install) finds one or downloads it.

Check what you have:

```bash
node --version
```

```bash
ffmpeg -version
```

```bash
ffprobe -version
```

On macOS with Homebrew, Node.js and FFmpeg install with one command:

```bash
brew install node ffmpeg
```

## Install

Get the repository and go into its folder:

```bash
git clone https://github.com/ruslangalliamov/cadretto.git cadretto
```

```bash
cd cadretto
```

Install what the tools need:

```bash
npm install
```

Find or download the Chrome the video engine renders with:

```bash
npx hyperframes browser ensure
```

Make the file that holds your key:

```bash
cp .env.example .env
```

Then open `.env` and put your ElevenLabs API key after `ELEVENLABS_API_KEY=`. The key stays in this file on your computer: `.gitignore` keeps it out of git.

Check that everything is in place:

```bash
node tools/doctor.mjs
```

It changes nothing on your computer. It looks for Node.js, FFmpeg, the installed packages, the Chrome for rendering, and the `.env` file, asks ElevenLabs whether it accepts your key, and names each thing that is missing with the command that fixes it.

### Or let Claude Code do it

Open Claude Code in the folder where you keep your projects and paste this line:

```text
Clone https://github.com/ruslangalliamov/cadretto.git into a new folder named cadretto, do the steps under "Install" in its README.md, and tell me what is left for me to do.
```

The agent gets the repository, installs what it needs, and makes the `.env` file. One thing is left for you: the key. Put it into `cadretto/.env` yourself, and don't paste it into the chat.

## Your first video

Start Claude Code inside the `cadretto` folder, so that it reads the system's instructions:

```bash
claude
```

Then say what the video is about, for example:

```text
Make a video about how a ballpoint pen clicks.
```

That is all. On the first run the agent makes a channel folder for you, `channels/my-channel/`, and goes from the topic to the finished video without stopping. It asks you one thing on the way only when no style it has would show your topic well: then it says so and offers looks it can make. It picks the voice from your ElevenLabs account, and at the end it lists what it decided for you and asks whether to keep those choices for the next videos.

You can say more than a topic: what the video must show, how long it should be, which voice to use, where to stop and show you the script. The more you say about what the viewer should see, the better the picture: from a bare topic the agent tends to take the simplest one.

When the video is ready, you can ask for changes in plain words. The agent redoes only what the change touches.

## The look

You can ask for a look in your own words, together with the topic:

```text
Make a video about how compound interest works, as 2D animation in pixel art.
```

To see the styles there are, type `/panel`, or ask the agent to show them. A page opens in your browser with a short clip of every style, all of them playing, and the page of a style says what it shows well and badly. The clips are pressed small to keep Cadretto light: ask the agent to show a style's clip at full size, and it shoots it on your computer. The page closes itself down half an hour after you leave it; `/panel` opens it again.

The agent makes a look of your own into a custom style, saves it in `library/custom-styles/`, and tells you its name. Any later video, in any of your channels, can be made in it: name it, or make it the style of your channel. A new custom style is a draft made for one video, so look at how it came out, and say what to change.

## What you get

Everything stays on your computer, in the video's project folder, `channels/<channel>/projects/<project>/`:

| File | What it is |
|---|---|
| `output/video.mp4` | The video: vertical, 1080×1920, 30 frames per second, with voice, captions, sound effects, and music |
| `output/cover.jpg` | The cover |
| `output/publish.md` | The title, the description, and the hashtags for YouTube Shorts and Instagram Reels, ready to paste |
| `script.md`, `facts.md` | The script and the facts it was checked against |
| `quality-report.md` | What the quality check looked at and found |
| `choices.md` | What the agent decided for you in this video |

You post the video yourself. The system doesn't upload anything.

## Where it has been tested

Cadretto has been built and used on macOS on Apple silicon. Linux and Windows are untested. If something doesn't work for you, please open an issue.

## The channel folder

A channel folder holds what makes your channel yours: `channels/<channel>/`. The agent makes it on the first run from `channel-template/`, and it starts as an empty template: eight sections with nothing written in them.

| Section | What it decides |
|---|---|
| `about.md` | What the channel is about and for whom, the tone, the language, the style |
| `ideas.md` | Where topics come from, and which the channel takes |
| `story.md` | How a video is told: its length, its course, its tone, how strict it is with facts |
| `voice.md` | Which voice, and how it speaks |
| `staging.md` | What the picture shows and how: the camera, the pace, the texts on it |
| `sound.md` | Music and sounds |
| `checks.md` | What a video of the channel must and must never do |
| `packaging.md` | The cover, titles, captions, hashtags |

Nothing there has to be filled: a video comes out of an empty channel folder too. There are no formats, niches, or story rules built into the system, so an empty channel has no taste of its own, and the agent decides everything from the topic. Write in a section, or tell the agent "always do it this way", once you know what you want every video to keep.

The folder also keeps the channel's history, its sound effects and music, and the release marks and views you tell the agent about. Your videos in `channels/*/projects/` stay out of git.

## Update

To get a newer version of Cadretto, start Claude Code in the `cadretto` folder and write:

```text
/update-system
```

Or ask in your own words: "Update Cadretto."

The agent gets the new version, keeps everything you made, checks that your custom styles work with it and fixes the ones that don't, and tells you what is new.

You can also do it yourself, inside the `cadretto` folder:

```bash
git pull --no-rebase
```

```bash
npm install
```

```bash
node tools/doctor.mjs
```

```bash
node tools/styles.mjs
```

The last command, `node tools/styles.mjs`, says whether a custom style needs a change after the update. If one does, ask Claude Code to bring it up to date.

Your channel folders and your custom styles, in `library/custom-styles/`, are not part of the repository, so an update leaves them as they are. A video started before the update builds the same after it, because its project keeps its own copy of what its picture is built on. New videos use the new version.

Don't run `git clean` in this folder: it deletes every file git doesn't keep, and your channels and custom styles are such files. If you keep them in git, `--no-rebase` joins your commits with the new version. If you changed the system's own files, git may stop and ask which version to keep: ask Claude Code to finish the update.

## How it works

[`AGENTS.md`](AGENTS.md) is what the agent reads first. [`ARCHITECTURE.md`](ARCHITECTURE.md) describes the stages, the channel folder, the tools, and what the picture is built on.

## License

Cadretto is released under the [MIT license](LICENSE).

It carries a few works of others, each under its own license:

| What | Where | License |
|---|---|---|
| three.js 0.180.0, three-gpu-pathtracer 0.0.24, and three-mesh-bvh 0.9.5, bundled in one file | `worlds/solid/vendor/three-path-tracer.min.js` | MIT: the notices are inside the file and in the `LICENSE.txt` files next to it. `README.md` there says how the file is built |
| glslSmartDeNoise | `worlds/solid/vendor/` | BSD 2-Clause: `glslSmartDeNoise.LICENSE.txt` |
| Inter Tight and JetBrains Mono, the fonts of the panel | `panel/page/fonts/` | SIL Open Font License 1.1: `OFL-InterTight.txt` and `OFL-JetBrainsMono.txt` |
| Inter Tight, the font of Glass Mechanism | `library/system-styles/glass-mechanism/look/fonts/` | SIL Open Font License 1.1: `OFL.txt` |
| The fonts of Blueprint, Ink, Chalk, Paper Cut, Riso, Woodblock, Isometric, Clay, Toon, Voxel, and Hologram | `library/system-styles/<style>/look/fonts/` | SIL Open Font License 1.1: the text of each license lies beside its font |

The video engine, [HyperFrames](https://www.npmjs.com/package/hyperframes), is installed by `npm install` under its own Apache 2.0 license. Claude Code and ElevenLabs are separate services with their own terms, which also say what you may do with the videos, voices, and music you make with them.
