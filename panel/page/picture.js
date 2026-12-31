// A style's picture in a place of any size: its sample.jpg, and over it its clip.mp4 while it plays.
import { esc, node, t } from "/words.js";

// Gives { el, play, pause, rest, drop }. The clip is loaded when it is first played.
export function picture(style) {
  const id = encodeURIComponent(style.id);
  const el = node(`<span class="pic">${style.sample ? `<img src="/sample/${id}" alt="" decoding="async">` : `<span class="none">${esc(t("styles.noPicture"))}</span>`}</span>`);
  let video = null;
  let wanted = false;

  // The clip is taken whole and played from memory. A browser holds only six connections to one address, and a video
  // that plays from the address keeps its own for as long as it plays: a wall of clips would leave some without one.
  async function load() {
    const mine = (video = document.createElement("video"));
    Object.assign(mine, { muted: true, loop: true, playsInline: true, tabIndex: -1 });
    mine.setAttribute("aria-hidden", "true");
    // The clip comes in over the sample once it moves, and never as an empty frame.
    mine.addEventListener("playing", () => wanted && el.classList.add("moving"));
    try {
      const answer = await fetch(`/clip/${id}`);
      if (!answer.ok) throw new Error(answer.statusText);
      const clip = await answer.blob();
      if (video !== mine) return;
      mine.src = URL.createObjectURL(clip);
      el.append(mine);
      if (wanted) mine.play().catch(() => {});
    } catch {
      // The sample stays, and the next play() tries again.
      if (video === mine) video = null;
      el.dispatchEvent(new CustomEvent("noclip", { bubbles: true }));
    }
  }

  const me = {
    el,
    play() {
      if (!style.clip) return;
      wanted = true;
      if (!video) load();
      else if (video.src && video.paused) video.play().catch(() => {});
    },
    // Holds the clip where it is.
    pause() {
      wanted = false;
      video?.pause();
    },
    // Back to the sample, and the clip to its start.
    rest() {
      me.pause();
      el.classList.remove("moving");
      if (video?.src) video.currentTime = 0;
    },
    drop() {
      me.rest();
      const { src } = video ?? {};
      video?.removeAttribute("src");
      video?.load();
      video?.remove();
      video = null;
      if (src) URL.revokeObjectURL(src);
    },
  };
  return me;
}
