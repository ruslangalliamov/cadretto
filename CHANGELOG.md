# Changelog

What changed in Cadretto, newest first. The version you have is in `package.json`. Its first number goes up when you have something to do yourself, the second when Cadretto learns something new, the third for fixes.

## 0.2.0 (2026-12-31)

### New

- **Twelve more styles,** thirteen in all. Flat: Pixel, Blueprint, Ink, Chalk, Paper Cut, Riso, Woodblock, Isometric. 3D: Clay, Toon, Voxel, Hologram.
- **The panel:** type `/panel` to see every style in your browser, each with a short clip.
- **Presets:** a drawing that comes back in your videos, such as a character, can be saved in your channel folder and used again.

### Changed

- **Glass Mechanism** is now lime and graphite instead of gold and blue. Videos you already made stay as they are. To keep the gold look, ask the agent to save the style from version 0.1.0 as your own.

### Fixed

- **Captions:** a long phrase stands on two even rows, and a word lights up exactly when it is said.
- **Sound:** every video with a voice comes out at the same loudness, and music no longer goes silent before the video ends.

## 0.1.0 (2026-12-25)

First build.

- One system style, Glass Mechanism, for videos about how things work inside.
- Custom styles: describe a look in your own words, and the agent makes it into a style in `library/custom-styles/`. Updates never touch that folder.
- No default style: the agent picks the style that shows your topic well, and says so when none of them does.
- `/update-system` gets a newer version, keeps everything you made, and checks that your custom styles still work.
- Tested on macOS on Apple silicon. Linux and Windows are untested.
