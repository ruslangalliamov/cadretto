---
name: panel
description: Opens the panel, a page in the user's browser that shows what Cadretto has, starting with every style as a picture and a clip. Use when the user types /panel, asks to see the styles, to compare or choose a style, or to look at one style.
---

# Open the panel

The panel is a page on the user's computer. Its first screen is the library: every style, the system's and the user's own, each with its clip playing. The page of a style says what it shows well and badly.

1. **Run one command.** It starts the panel if it isn't running, opens it in the user's browser, prints the address, and returns at once:

```bash
node tools/panel.mjs
```

   To open the page of one style, name it: its id is its folder in `library/`, and `node tools/styles.mjs` lists them.

```bash
node tools/panel.mjs --at styles/<style-id>
```

2. **Say it in a line:** the panel is open in the browser, and its address. Nothing more: the page explains itself.

## What to know

- **The panel only shows.** The user still names a style in chat. The page of a style gives the words for it, with a button that copies them.
- **Don't run it in the background and don't wait for it.** The command starts the panel apart from this chat and comes back. The panel stays up while a page of it is open and stops by itself half an hour after the last one is closed. Run again, the command opens the same panel.
- **When the browser didn't open,** the command says so. Give the user the address to open themselves.
- **When the page says the panel has stopped,** run the command again. The page comes back by itself.
- **In an app with a browser of its own for local pages,** you may show the address there: add `--no-open`, and the command only prints it.
- **To stop it now:** `node tools/panel.mjs --stop`. There is rarely a reason to.

## Screens

| The user wants | `--at` |
|---|---|
| To see what there is, or the styles | nothing: the library is the first screen |
| One style | `styles/<style-id>` |
