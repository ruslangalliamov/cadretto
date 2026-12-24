// The frame of every video and the areas inside it, in pixels from the top left.
export const FRAME = { width: 1080, height: 1920 };

// The action area is where the picture shows its subject, above the captions. It starts at ACTION_TOP,
// and the camera's target lands at ACTION_CENTER, its middle.
export const ACTION_TOP = 120;
export const ACTION_CENTER = 710;

// Points that labels attach to must stay in the picture, above the captions.
export const ANCHOR_BOX = { left: 40, right: 1040, bottom: 1330 };

// Labels stay inside this box, clear of the captions and of what the apps lay over the video:
// the top bar above 220 and the column of like and share buttons right of about 930.
export const SAFE = { left: 60, right: 920, top: 220, bottom: 1370 };

// Areas of the frame that Instagram Reels and YouTube Shorts cover with their buttons and text, in pixels. The apps
// don't publish these: they are measured approximations of the current apps, and they shift a little between phones
// and app versions. No text may stand in them: the scene checks say so, and tools/overlay.mjs draws them on frames.
export const APPS = {
  instagram: {
    name: "Instagram Reels",
    zones: [
      { label: "top bar", x: 0, y: 0, w: 1080, h: 210 },
      { label: "like, comment, share, audio", x: 996, y: 1000, w: 84, h: 610 },
      { label: "name, caption, audio", x: 0, y: 1610, w: 1080, h: 310 },
    ],
  },
  youtube: {
    name: "YouTube Shorts",
    zones: [
      { label: "top bar", x: 0, y: 0, w: 1080, h: 120 },
      { label: "like, comment, share, remix", x: 930, y: 840, w: 150, h: 740 },
      { label: "channel, title, subscribe", x: 0, y: 1580, w: 1080, h: 340 },
    ],
  },
};

// The lowest a text in a place of the frame reaches: above the bottom 400 pixels, where the apps lay their text.
const LOWEST_PLACE = 1520;

// Places for text that stands on its own in the frame, not at a part, such as a big number or a board. Each place
// is a point of the frame and the point of the text's box that sits on it: align [0, 0] puts the box's top left
// corner there, [0.5, 1] the middle of its bottom edge. width: the widest the text may be there. Texts that share
// a place at the same moment stack away from that point, in the order the scene lists them. The bottom corners
// are where a counter's and a readout's plates stand.
function placesOf({ ACTION_CENTER: middle, SAFE: safe, captions }) {
  const center = FRAME.width / 2;
  // Text centered in the frame keeps clear of the column of app buttons on the right, as the captions do.
  const wide = 2 * (safe.right - center);
  // The bottom places stand a margin above the apps' own text, which may take more lines than measured.
  const low = Math.min(safe.bottom - 20, LOWEST_PLACE);
  const places = {
    top: { x: center, y: safe.top, align: [0.5, 0], width: wide },
    "top-left": { x: safe.left, y: safe.top, align: [0, 0], width: 460 },
    "top-right": { x: safe.right, y: safe.top, align: [1, 0], width: 460 },
    middle: { x: center, y: middle, align: [0.5, 0.5], width: wide },
    left: { x: safe.left, y: middle, align: [0, 0.5], width: 380 },
    right: { x: safe.right, y: middle, align: [1, 0.5], width: 380 },
    bottom: { x: center, y: low, align: [0.5, 1], width: wide },
    "bottom-left": { x: safe.left, y: low, align: [0, 1], width: 420 },
    "bottom-right": { x: safe.right, y: low, align: [1, 1], width: 420 },
    // The two halves of the frame, side by side under the top bar, for two things compared in one picture.
    "half-left": { x: (safe.left + center) / 2, y: safe.top, align: [0.5, 0], width: center - safe.left - 20 },
    "half-right": { x: (center + safe.right) / 2, y: safe.top, align: [0.5, 0], width: safe.right - center - 20 },
  };
  // A video without a voice has no captions, and their place is free for a line of text.
  if (!captions) places.captions = { x: center, y: 1485, align: [0.5, 0.5], width: 780 };
  return places;
}

// The areas of one video's frame. A video with a voice has captions, and the areas above leave room for them.
// A video without a voice has none, so its action area runs down to where the apps put their own text, at
// about 1580: it is centered at 850, and labels can stand lower.
const SILENT = {
  FRAME,
  ACTION_TOP,
  ACTION_CENTER: 850,
  ANCHOR_BOX: { ...ANCHOR_BOX, bottom: 1580 },
  SAFE: { ...SAFE, bottom: 1560 },
  captions: false,
};
SILENT.places = placesOf(SILENT);
const VOICED = { FRAME, ACTION_TOP, ACTION_CENTER, ANCHOR_BOX, SAFE, captions: true };
VOICED.places = placesOf(VOICED);
export const areas = (timing) => (timing.voiceless === true ? SILENT : VOICED);
