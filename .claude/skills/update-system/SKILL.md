---
name: update-system
description: Updates Cadretto itself to the newest version, keeps everything the user made, and brings their custom styles up to date. Use when the user asks to update Cadretto or the system, or asks what is new in it.
---

# Update the system

Everything the user made stays as it is: `channels/`, `library/custom-styles/`, `.env`, and any change of theirs to the system's own files.

**Never run `git clean`, `git reset --hard`, `git checkout` over changed files, or `git stash` with `-u` here.** Git doesn't keep the user's folders, so what they delete is gone.

1. **Look first.** Keep the version there is now for step 6, and see what the user changed:

```bash
git rev-parse HEAD
```

```bash
git status --short
```

   `channels/` and `library/custom-styles/` in that list as new are normal. A new folder in `library/system-styles/` is a custom style in the wrong place: move it to `library/custom-styles/`. Check with `git remote -v` that `origin` is where the system came from. When the user has put it on a remote of their own, pull from the one that is Cadretto's.

2. **Get the new version:**

```bash
git pull --no-rebase --autostash
```

   "Already up to date" means there is nothing to do: say so and stop. `--autostash` sets the user's changes to the system's files aside and puts them back after.

3. **Settle what clashes,** when git names files both sides changed. Don't ask the user to do it.
   - Keep what the user's change does, and put it into the new version of the file. When the new version does the same, take the new one.
   - Changes to a system style in `library/system-styles/`: put the user's version into `library/custom-styles/` under the same id, and take the new one in `library/system-styles/`. The custom one comes first, so their videos look as before.
   - Finish what git began. After a merge that stopped, that is `git add` of those files and `git commit --no-edit`. When the changes were set aside and clashed on the way back, they are also kept in `git stash list`: `git stash drop` that one only when everything of it is in place.
   - Keep note of each decision for step 6.

4. **Install and check:**

```bash
npm install
```

```bash
node tools/doctor.mjs
```

   Fix what `doctor` names, as "Setup" in `AGENTS.md` says.

5. **Check the custom styles:**

```bash
node tools/styles.mjs check
```

   One that is behind or fails, bring up to date yourself, as "Bringing a style up to date" in the `make-style` skill says. When a system style came with the id of a custom one, videos go on taking the custom one. Tell the user, and if they want the system one too, copy it into `library/custom-styles/` under another id.

6. **Tell the user,** in their language and plain words:
   - which version of Cadretto they have now: `version` in `package.json`;
   - what is new for them, from `CHANGELOG.md`: every section above the version they had, which `git show <the version before>:package.json` names. Start with what is to do on their side, if anything. Say what they can do now, not which files changed;
   - what you decided where versions clashed;
   - which of their styles you changed, and what in them;
   - that videos already started are made as before, and new ones use the new version. The skills in this chat are the old ones, so the next video is best started in a new chat.
