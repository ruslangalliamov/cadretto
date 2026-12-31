---
name: direction
description: Picks the style, the voice, and the way the story is built for the video, and creates the project. Use after intake in make-video.
---

# Direction

1. Read the channel's `about.md`, `story.md`, and `voice.md` in full, the files they point to, and `channel.json`.
2. Pick the style. What the user asked for comes first, then what `about.md` says suits this video, then `style` in `channel.json`. When the channel has several styles and nothing says which suits this topic, pick one of them yourself, without a question. When the user or `about.md` describes a look in words and no style has it, make it: follow the `make-style` skill. When none of these gives a style, follow [No style chosen](#no-style-chosen).
3. Pick how the story is built. When `story.md` names several ways, such as formats, pick the one it says suits this topic. What the user asked for comes first. When it names none, how the story is built is for `script` to decide.
4. Pick the voice. What the user asked for comes first, then what `voice.md` says, then `voice` in `channel.json`. Every voice is one of the user's ElevenLabs account: `node tools/voices.mjs` lists them, each with its id, its name, and how the account describes it, and `node tools/voices.mjs <words>` finds one by its name. A voice given by its id needs no lookup. When two voices of the account answer to the name asked for, take the first and say so in the line of step 5. When nothing gives a voice, follow [No voice chosen](#no-voice-chosen). Fill `voice` in `direction.json` with the voice's `id` and `name`. When the user or the channel's sections say this video has no voice, skip the voice and tell the user the video will have none.
5. Tell the user in one line what you picked, and why where it isn't plain.
6. Create the project:

```bash
node tools/new-project.mjs <project-name> <style-id> --channel <channel>
```

7. Save `brief.json` and `direction.json` in the project. `direction.json` holds the style, the voice, and anything the channel's sections ask it to record, such as the format:

```json
{
  "style": "<style-id>",
  "voice": { "id": "<id>", "name": "<name>" }
}
```

`voice` may also carry `model`, `stability`, and `similarity`, when the user or `voice.md` asks for other than the tools' own.

For a video without a voice, `"voiceless": true` takes the place of `voice`:

```json
{
  "style": "<style-id>",
  "voiceless": true
}
```

The style is picked by the topic, before there is a story. `script` looks again once the scenes are written, and may change it or give settings of the story styles of their own, as [The settings of the story](../script/SKILL.md#the-settings-of-the-story) says. A style the user, `about.md`, or `channel.json` named stays.

## No style chosen

Nobody has chosen a style: not the user in chat, not `about.md`, not `channel.json`. No style is the default.

Judge by what this video has to show. Put down for yourself what a viewer must see to get this topic: which things, settings, people, or numbers, and what happens to them. `node tools/styles.mjs` lists the styles, system and custom. Read the `style.md` of each and hold that list against what it says the style shows well and badly. A style shows the topic well when what the topic can't do without is what the style shows well, and none of it is what it shows badly. Judge only whether the picture can show this topic. Don't turn the topic into something the style can show, such as gears that stand for money: that hides a bad fit.

1. **The channel has made videos, and the style of the latest one shows this topic well.** Take it, without a question, so the channel keeps its look. The last line of `history.md` names it. When that line names several, look at each. That the channel's videos are in a style is no reason to take it for a topic it shows badly.
2. **Otherwise, another style shows it well.** Take that one, without a question. Between two that show it equally well, take the one whose `status` in `style.json` is `ready`.
3. **None does.** Never take the nearest one in silence, nor the latest video's. Tell the user in a few plain lines, then ask which they want and wait for the answer:
   - each style there is, by its name, and what of this topic it would show badly;
   - one to three looks you would make yourself for this topic, the one you'd take first. For each, one line on what the viewer would see.

   They may also describe a look of their own, or take a style that is there all the same. A look nobody has made yet is made as the `make-style` skill says.
4. **None does, and the user told you to decide, or nobody is there to answer.** Make the look you'd take, as the `make-style` skill says, and say so.

Name the style in the line of step 5. The style you picked or made without the user's word is a line in `choices.md`, as any other choice.

## No voice chosen

Nobody has chosen a voice: not the user in chat, not `voice.md`, not `channel.json`. Don't ask: pick it.

- **The channel has made videos.** Take the voice of the latest one, from `direction.json` in its project.
- **Otherwise** run `node tools/voices.mjs` and pick the voice whose character, as the account describes it, suits how this video should sound, in the video's language.

Name the voice in the line of step 5. It is a line in `choices.md`, as any other choice.
