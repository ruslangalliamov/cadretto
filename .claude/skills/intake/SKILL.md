---
name: intake
description: Reads what the user brought for a new video and creates the project brief. Use as the first stage of make-video.
---

# Intake

1. Find the topic. If there isn't one, ask for it in one short question. If the user asks you for topics, suggest some from what `about.md` and `ideas.md` say. When they are empty, go by what the user has told you about the channel and what it has made. Run `node tools/release.mjs --channel <channel>` too: it shows what is out, with the views the user named. When it shows views or `results.md` has lines, weigh them the way `results.md` says, and name in one line which results you lean on. When there are none, go on without them.
2. Note anything else the user brought: a script, images, a logo, a reference, a target length, a format they want.
3. Read the channel's `about.md` and `ideas.md` in full, and the files they point to. If the topic doesn't suit what they say the channel is about, tell the user in one line and suggest a sharper angle. Read `history.md` too, the videos the channel has made: if the topic is there, say so in one line and go on as the user wants.
4. Pick a short lowercase project name, such as `why-onions-make-you-cry`.
5. Write the title: it names the project and becomes the post title, and it is not shown in the video. Write it the way the channel's `packaging.md` says.
6. Save `brief.json` after the project is created in `direction`. Add anything the channel's sections ask the brief to record.

```json
{
  "topic": "Why onions make you cry",
  "title": "Why do onions make you cry?",
  "language": "en",
  "provided": []
}
```

`language` is the one the user asks for, or the one in `channel.json`. With neither, it is the language the user gave the topic in.
