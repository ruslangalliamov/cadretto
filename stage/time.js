// Time helpers for every video: easing, the timing of scenes, marks, and words, and shots played over time.
// Everything is computed from time, so every frame can be drawn on its own.

const clamp01 = (value) => Math.min(Math.max(value, 0), 1);

export const lerp = (a, b, p) => a + (b - a) * p;

export const smooth = (a, b, t) => {
  const p = clamp01((t - a) / (b - a || 1e-6));
  return p * p * (3 - 2 * p);
};

export const easeInOut = (a, b, t) => {
  const p = clamp01((t - a) / (b - a || 1e-6));
  return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
};

// The voice's timing as scene.js reads it: beat() for a scene, mark() for a marked moment, word() for a word.
export function createClock(timing) {
  // A clip that follows the voice of the video it is made for has the words, marks, and scenes of its own stretch, in its
  // own seconds. What it catches in part is cut at its edges, and "clip" is the whole of it.
  const where = timing.clip ? " in the part of the video this clip is shot for" : "";
  // Timing of a scene from scenes.json, driven by the real voiceover.
  function beat(id) {
    const found = timing.scenes.find((item) => item.id === id) ?? (timing.clip && id === "clip" ? { start: 0, end: timing.duration } : undefined);
    if (!found) throw new Error(`Unknown scene: ${id}. Scenes${where}: ${timing.scenes.map((item) => item.id).join(", ")}`);
    const { start, end } = found;
    return {
      start,
      end,
      length: end - start,
      progress: (t) => clamp01((t - start) / (end - start)),
      ease: (t) => easeInOut(start, end, t),
      active: (t) => t >= start && t < end,
    };
  }

  // When a marked moment in the voice happens, in seconds. Marks are written in scenes.json
  // as {key} or {key|spoken words}, so the scene keeps working when the words are translated.
  function mark(key, { end = false } = {}) {
    const found = timing.marks?.[key];
    if (!found) {
      const known = Object.keys(timing.marks ?? {});
      throw new Error(`No mark "${key}"${where}. Add {${key}} around a word in scenes.json${where ? ", or shoot the clip from an earlier place or longer" : ""}. Marks now: ${known.join(", ") || "none"}`);
    }
    return end ? found.end : found.start;
  }

  // When a word is spoken, in seconds. Case and punctuation are ignored.
  // word("cam"), word("stops", { scene: "parts" }), word("deep", { nth: 1 }), word("out", { end: true })
  function word(text, { scene: id, nth = 0, end = false } = {}) {
    const clean = (value) => value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
    let pool = timing.words;
    if (id) {
      const { start, end: stop } = beat(id);
      pool = pool.filter((item) => item.start >= start - 0.01 && item.start < stop - 0.01);
    }
    const hits = pool.filter((item) => clean(item.text) === clean(text));
    if (!hits[nth]) {
      const where = id ? ` in scene "${id}"` : "";
      const which = nth ? ` (occurrence ${nth + 1})` : "";
      throw new Error(`No word "${text}"${where}${which}. Words there: ${pool.slice(0, 80).map((item) => item.text).join(" ")}`);
    }
    return end ? hits[nth].end : hits[nth].start;
  }

  return { beat, mark, word };
}

// How much slower than in life the picture runs at each moment. A scene that shows a fast movement slowed down
// says so in slow: a number, the whole video slowed that many times, or a list of stretches,
// [{ from, to, times }], each slowed `times` times; outside them the picture runs as in life. times above 1 is
// slower than life, below 1 faster. Returns at(t), the factor at time t, 1 where nothing is slowed; stretches,
// the list; and problems, what is wrong with slow, for the scene checks. A readout multiplies what it sees by
// at(t), so it shows the real speed, and a text that says how much the picture is slowed takes the same number.
export function slowness(slow) {
  const problems = [];
  const fine = (value) => typeof value === "number" && Number.isFinite(value) && value > 0;
  if (slow === undefined || slow === null) return { at: () => 1, stretches: [], problems };
  if (typeof slow === "number") {
    if (!fine(slow)) problems.push(`slow is ${slow}. Give how many times slower than in life the picture runs, a number above 0, such as 40.`);
    const times = fine(slow) ? slow : 1;
    return { at: () => times, stretches: [{ from: 0, to: Infinity, times }], problems };
  }
  if (!Array.isArray(slow)) {
    problems.push("slow is neither a number nor a list. Give a number, such as 40, or a list of stretches: [{ from, to, times }].");
    return { at: () => 1, stretches: [], problems };
  }
  const stretches = [];
  slow.forEach((item, index) => {
    const ok = item && typeof item.from === "number" && typeof item.to === "number" && item.to > item.from && fine(item.times);
    if (!ok) {
      problems.push(`Stretch ${index + 1} of slow needs from and to, in seconds, to after from, and times, a number above 0: { from, to, times }.`);
      return;
    }
    const clash = stretches.find((other) => item.from < other.to && other.from < item.to);
    if (clash) problems.push(`Stretches of slow overlap from ${Math.max(item.from, clash.from).toFixed(2)} s to ${Math.min(item.to, clash.to).toFixed(2)} s. Each moment is slowed once.`);
    else stretches.push({ from: item.from, to: item.to, times: item.times });
  });
  stretches.sort((a, b) => a.from - b.from);
  const at = (t) => stretches.find((item) => t >= item.from && t < item.to)?.times ?? 1;
  return { at, stretches, problems };
}

// Shots played over time. Each shot eases from the pose before it over `move` seconds, 1.2 by default,
// or cuts to it with `cut: true`. A field a shot leaves out keeps its value from the shot before.
// start: the pose before the first shot. It names the fields a shot can set: numbers, and lists of numbers.
// Returns at(t), the pose at a time, and cuts, the moments the picture cuts to a new shot.
export function sequence(list, start) {
  const keys = [...list].sort((a, b) => a.at - b.at);
  if (!keys.length) throw new Error("shots() needs at least one shot.");
  const cuts = keys.slice(1).filter((key) => key.cut).map((key) => ({ at: key.at, on: key.on }));
  const fields = Object.keys(start);
  function at(t) {
    const pose = Object.fromEntries(fields.map((field) => [field, Array.isArray(start[field]) ? [...start[field]] : start[field]]));
    keys.forEach((key, index) => {
      const p = index === 0 ? 1 : key.cut ? (t >= key.at ? 1 : 0) : easeInOut(key.at, key.at + (key.move ?? 1.2), t);
      if (p === 0) return;
      for (const field of fields) {
        if (Array.isArray(start[field])) {
          if (key[field]) pose[field] = pose[field].map((value, axis) => lerp(value, key[field][axis], p));
        } else if (key[field] !== undefined) pose[field] = lerp(pose[field], key[field], p);
      }
    });
    return pose;
  }
  return { at, cuts };
}

// Shows a text, or what holds texts, at this share of its full opacity. While it comes on or goes off, the
// engine's checks leave it out: they judge a text by its full color against the half-shown plate behind it, and
// read too little contrast, where the engine forgives its own fades. Once fully shown it is checked as before.
export function showText(node, visible) {
  node.style.opacity = String(visible);
  node.toggleAttribute("data-layout-ignore", visible > 0 && visible < 1);
}

// A count of events, as a counter or a scale shows it. What to count is one of:
//   counts(t)   whether the part is past the point of its event at time t. Each turn from false to true counts one.
//   a list      of moments and parts, each counted once. A number is a moment in seconds: it counts when the time
//               reaches it. A function (t) => true or false is one part: it counts the first time it turns true,
//               such as a domino once it leans past a third of the way down, and never again.
//   { turns, zero, each }   a turning part. turns(t) is its angle in radians, read from its pose. A turn counts
//               each time the part comes round to the angle zero again, either way round: by default zero is the
//               angle the part has when the count starts. each is the share of a turn counted at a time: 1 by
//               default, 0.5 for half turns, 0.25 for quarters. A part that turns back doesn't count again.
// Returns a function the stage calls on even steps through the time the count shows, after posing the picture for
// that time: it gives how many events happened so far, and the count never goes down. Returns null for anything
// else. Something that holds at the first step doesn't count: it didn't happen while the count showed.
export function tally(what) {
  if (typeof what === "function") return parts([what], true);
  if (Array.isArray(what) && what.every((item) => typeof item === "function" || Number.isFinite(item))) {
    return parts(what.map((item) => (typeof item === "function" ? item : (t) => t >= item)));
  }
  const each = what?.each ?? 1;
  if (typeof what?.turns !== "function" || !(each > 0) || (what.zero !== undefined && !Number.isFinite(what.zero))) return null;
  const TURN = 2 * Math.PI;
  const step = TURN * each;
  let start = null;
  let last = 0;
  let angle = 0;
  let most = 0;
  return (t) => {
    const now = what.turns(t);
    // The angle as it runs on: the scene may give it wrapped round, so the stage follows the shortest way between steps.
    angle = start === null ? now : angle + (now - last) - TURN * Math.round((now - last) / TURN);
    if (start === null) start = now;
    last = now;
    const zero = what.zero ?? start;
    const ahead = Math.floor((angle - zero) / step) - Math.floor((start - zero) / step);
    const back = Math.ceil((start - zero) / step) - Math.ceil((angle - zero) / step);
    most = Math.max(most, ahead, back);
    return Math.round(most * each * 1e6) / 1e6;
  };
}

// Parts counted once each, the first time they turn true; or, with again, every time, as counts(t) above.
function parts(list, again = false) {
  const was = list.map(() => null);
  const done = list.map(() => false);
  let count = 0;
  return (t) => {
    list.forEach((yes, index) => {
      if (done[index]) return;
      const now = Boolean(yes(t));
      if (was[index] === false && now) {
        count++;
        done[index] = !again;
      }
      was[index] = now;
    });
    return count;
  };
}
