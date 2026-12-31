// The scene checks every video gets, whatever its style and channel: claims, labels, step numbers, measures, texts
// in their own place, scales, two sides, numbers the voice says, text over the main part, text under the apps'
// buttons, movement that jumps, and parts that stop short of what should stop them. They look for defects: what is wrong in any video.
// The world measures the picture, and these checks judge what it measured. Then the world runs its own checks.
//
// Besides them the stage can measure what a channel may want of its pictures, and checks it only when the
// channel's channel.json asks, under "checks", with its own numbers. Without them nothing of this is checked:
//   opening     seconds: something moves within them, in a video with a voice.
//   firstFrame  a share: the whole object is in the first frame and fills at least this share of its width or
//               height, in a video with a voice.
//   wideShots   { height, both, for }: a shot that shows the whole object fills at least height of the picture's
//               height, or both of its width and height, unless it lasts less than for seconds.
//   still       { voice, silent }: seconds in which nothing in the picture may change, with a voice and without.
//   creep       true: a large part that moves too slowly to see while the camera holds, in a video with a voice.
//   texts       a number: at most this many texts on screen at once besides the captions.
//   apart       kinds of text in their own place, such as ["title", "story", "fact"], that are not all on screen
//               at once.
// A world may know more, such as the solid world's surface and main, and says so in its own checks.
import { APPS } from "./frame.js";
import { CAPTION_SLACK, labelNeeds } from "./overlay.js";

// What each kind of text in its own place is called in the checks' messages.
const KIND_NAMES = { number: "a big number", board: "a board", scale: "a scale", title: "a title", story: "a story line", fact: "a fact card", sides: "two sides" };
// A text that hides more than this share of the main part, as the camera sees it, gets a warning.
const MOST_COVER = 1 / 3;
// How often the stage looks for text over the main part, in seconds.
const COVER_STEP = 0.2;
// How often the movement of the parts is measured, in seconds.
const MOTION_STEP = 1 / 15;
// A part slower than this, in px per second, stands still.
const STILL_SPEED = 15;
// A scale may run past its full bar or below empty by this share of it, as a hand that bounces at each step does.
const SCALE_SLACK = 0.02;
// A scale's value that changes by less than this share of its full bar between two looks has not moved.
const SCALE_STILL = 0.005;
// A side's plate touches its part when a point of the part is this close to the plate, in pixels.
const SIDE_TOUCH = 12;
// How often the stage looks at two sides and their parts, in seconds.
const SIDE_STEP = 0.25;
// How long all the claims may take to test, in milliseconds. The page waits for the checks before its first frame.
const CLAIM_BUDGET = 20000;
// A measure shorter than this share of its longest is growing from nothing or closing: its line isn't checked then.
const MEASURE_NEAR_ZERO = 0.02;

const sample = (from, to, step = 0.1) => {
  const times = [];
  for (let t = from; t < to; t += step) times.push(Number(t.toFixed(3)));
  times.push(to);
  return times;
};
const at = (time) => `${time.toFixed(2)} s`;

// Checks the scene against what the narration says, and checks the text layout.
// Every problem is reported as an error, so `hyperframes check` fails and names it.
// display: the world in the page. pose(time): poses the world and the text layer.
export function audit({ timing: TIMING, world, overlay, display, pose, frame }) {
  const { ANCHOR_BOX } = frame;
  // A video without a voice. Nothing is said, so the picture and its sound are all there is. How it opens,
  // where the camera holds, and how slowly a part turns are the scene's choices there, and one thing is not:
  // a picture in which nothing moves.
  const SILENT = TIMING.voiceless === true;
  // What the channel asks of its pictures, besides the checks for defects.
  const CHANNEL = TIMING.checks ?? {};
  const number = (value) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);
  const OPENING = number(CHANNEL.opening);
  const MOST_TEXTS = number(CHANNEL.texts);
  const APART = Array.isArray(CHANNEL.apart) && CHANNEL.apart.length > 1 ? CHANNEL.apart : null;
  const frameExtent = display.extent;
  const openingMoves = () => display.openingMoves(OPENING);
  // The movement of the parts is measured once and shared by the checks that need it.
  let motion = null;
  const motionTrack = () => (motion ??= display.motionTrack(MOTION_STEP));
  const moving = Boolean(world.parts && Object.keys(world.parts).length && typeof display.motionTrack === "function");

  // Wide shots fill the picture. A shot is wide when the whole object is in the frame. The frame is tall, so
  // an object that takes less than half its height leaves most of it empty, however wide it is, and so does
  // one that is small both ways. Such a shot is reported when it lasts longer than a camera move passing
  // through it.
  const FRAMING_STEP = 0.25;
  const wide = CHANNEL.wideShots ?? {};
  const FRAMING_HOLD = number(wide.for) ?? 0;
  const FRAMING_HEIGHT = number(wide.height) ?? 0;
  const FRAMING_SMALL = number(wide.both) ?? 0;
  function framingAudit(warnings) {
    if (!FRAMING_HEIGHT && !FRAMING_SMALL) return;
    let run = null;
    const flush = () => {
      if (run && run.to - run.from >= FRAMING_HOLD) {
        const level = run.width > 0.75 ? " It lies level across the frame: look along it from higher, so it runs away from the camera on a diagonal, or move closer." : " Move the camera closer.";
        warnings.push(`From ${at(run.from)} to ${at(run.to)} the whole object fills ${Math.round(run.width * 100)}% of the width and ${Math.round(run.height * 100)}% of the height of the picture, so most of it is empty.${level}`);
      }
      run = null;
    };
    for (let time = 0; time <= TIMING.duration + 1e-6; time += FRAMING_STEP) {
      const frame = pose(time);
      const extent = frameExtent(frame.top);
      const small = extent && !extent.cut.length && (extent.height < FRAMING_HEIGHT || (extent.width < FRAMING_SMALL && extent.height < FRAMING_SMALL));
      if (!small) {
        flush();
        continue;
      }
      if (!run) run = { from: time, width: extent.width, height: extent.height };
      run.to = time;
      if (extent.height < run.height) Object.assign(run, { width: extent.width, height: extent.height });
    }
    flush();
  }

  // The moments the picture changes shot: camera cuts and the start of each scene.
  function shotBounds() {
    const bounds = [0, ...display.cuts().map((cut) => cut.at), ...TIMING.scenes.map((scene) => scene.start), TIMING.duration];
    return [...new Set(bounds.filter((time) => time >= 0 && time <= TIMING.duration).map((time) => Number(time.toFixed(3))))].sort((x, y) => x - y);
  }

  const spokenBetween = (from, to) => TIMING.words.filter((item) => item.start >= from - 0.05 && item.start < to).map((item) => item.text).join(" ");
  const quoteVoice = (from, to) => {
    const words = spokenBetween(from, to);
    return words ? ` The voice says: "${words.length > 90 ? `${words.slice(0, 90)}…` : words}"` : "";
  };

  // Whether nobody speaks from one moment to another because scenes.json asks for silence there.
  const waits = (from, to) => Boolean(TIMING.pauses?.length) && !TIMING.words.some((item) => item.start < to - 0.05 && item.end > from + 0.05);

  const HELD_CAMERA = 40; // px per second: the camera's slow drift; faster than this, the camera is moving
  const CREEP_SPEED = 60; // px per second: a part never faster than this, in a held shot, creeps
  const CREEP_TIME = 1; // seconds a part creeps before it counts
  const CREEP_TRAVEL = 0.35; // a creeping part moves less than this share of its own size on screen
  const CREEP_SIZE = 150; // px: smaller parts are left out
  // Seconds with nothing moving at all, with a voice and without, when the channel asks.
  const DEAD_TIME = number(CHANNEL.still?.voice);
  const DEAD_TIME_SILENT = number(CHANNEL.still?.silent);
  const JUMP_SPEED = 600; // px per second, about 20 px between two frames
  function motionAudit(warnings, { times, tracks, camera }) {
    const cuts = display.cuts().map((cut) => cut.at);
    const sounds = (world.sounds ?? []).filter((item) => typeof item.at === "number");
    const nearCut = (time) => cuts.some((when) => Math.abs(when - time) < MOTION_STEP * 1.5);
    const nearSound = (time) => sounds.some((item) => (item.until ? time >= item.at - 0.2 && time <= item.until + 0.2 : Math.abs(item.at - time) <= 0.2));
    const labelEdges = overlay.labels.flatMap((label) => [label.from, label.to]);
    const moves = (item, index) => item.shown[index] && (Number.isNaN(item.speed[index]) || item.speed[index] > STILL_SPEED);
    const held = (index) => camera[index] <= HELD_CAMERA && !nearCut(times[index]);

    // Creeping, when the channel asks: in a shot the camera holds, a large part moves for a while but so slowly
    // and so little that the viewer can hardly see it move. Without a voice no words wait on that movement.
    const bounds = shotBounds();
    for (let s = 0; CHANNEL.creep === true && !SILENT && s + 1 < bounds.length; s++) {
      const [from, to] = [bounds[s], bounds[s + 1]];
      const steps = times.map((_, index) => index).filter((index) => times[index] > from + 1e-6 && times[index] <= to + 1e-6 && held(index));
      const creeping = [];
      for (const item of tracks) {
        const moving = steps.filter((index) => moves(item, index));
        if (moving.length * MOTION_STEP < CREEP_TIME || moving.some((index) => Number.isNaN(item.speed[index]))) continue;
        const peak = Math.max(...moving.map((index) => item.speed[index]));
        const travel = moving.reduce((sum, index) => sum + item.speed[index] * MOTION_STEP, 0);
        const sizes = moving.map((index) => item.size[index]).sort((x, y) => x - y);
        const size = sizes[Math.floor(sizes.length / 2)];
        if (peak > CREEP_SPEED || size < CREEP_SIZE || travel >= CREEP_TRAVEL * size) continue;
        creeping.push({ name: item.name, first: times[moving[0]], last: times[moving.at(-1)], secs: moving.length * MOTION_STEP, travel, size });
      }
      if (!creeping.length) continue;
      const main = creeping[0];
      const names = creeping.slice(0, 3).map((item) => `"${item.name}"`).join(", ") + (creeping.length > 3 ? ` and ${creeping.length - 3} more` : "");
      const one = creeping.length === 1;
      warnings.push(`From ${at(main.first)} to ${at(main.last)} ${names} ${one ? "creeps" : "creep"} while the camera holds: ${one ? "it moves" : `"${main.name}" moves`} ${Math.round(main.travel)} px in ${main.secs.toFixed(1)} s, ${Math.round((main.travel / main.size) * 100)}% of its own size on screen, so the viewer can hardly see it move.${quoteVoice(from, to)} If the voice talks about this movement, make it bigger and quicker: move it faster or farther, or bring the camera closer. If the part should look still, hold it still. If moving slowly is the point, as when the voice says it hardly moves, keep it.`);
    }

    // Dead time, when the channel asks: no part moves, the camera only drifts, and no label comes or goes.
    // Without a voice a label doesn't count: the mechanism moves or the camera does.
    const deadTime = SILENT ? DEAD_TIME_SILENT : DEAD_TIME;
    let run = 0;
    for (let index = 1; deadTime && index < times.length; index++) {
      const time = times[index];
      const dead = !tracks.some((item) => moves(item, index) || item.look[index] !== item.look[index - 1]) && camera[index] <= HELD_CAMERA && (SILENT || !labelEdges.some((edge) => Math.abs(edge - time) <= 0.5));
      if (dead) run += MOTION_STEP;
      if ((!dead || index === times.length - 1) && run > 0) {
        if (run >= deadTime - 1e-6) {
          const end = dead ? time : times[index - 1];
          warnings.push(SILENT
            ? `From ${at(end - run)} to ${at(end)} nothing in the picture moves: no part and no camera move. This video has no voice, so a still picture is an empty moment. Keep the mechanism running through it, or move the camera.`
            : `From ${at(end - run)} to ${at(end)} nothing in the picture moves: no part, no camera move, no label.${quoteVoice(end - run, end)} ${waits(end - run, end) ? "The voice is silent there, so a still picture is an empty moment: let something happen in it, or make the silence shorter." : "Show what the voice is talking about: move the part it names, or move the camera to it."}`);
        }
        run = 0;
      }
    }

    // Jumps: a part or the camera moves far between two frames, from stillness to stillness, with no cut
    // and no sound there. A pop jumps out and straight back.
    const quiet = (value, now) => !Number.isNaN(value) && value < now / 4 && value < 300;
    const jumpAt = (series, index) => {
      const now = series[index];
      if (Number.isNaN(now) || now <= JUMP_SPEED || !quiet(series[index - 1], now)) return null;
      if (quiet(series[index + 1], now)) return "jump";
      const back = series[index + 1];
      if (back > JUMP_SPEED && index + 2 < series.length && quiet(series[index + 2], Math.min(now, back))) return "pop";
      return null;
    };
    const jumped = new Set();
    for (const item of tracks) {
      for (let index = 1; index + 1 < times.length; index++) {
        const time = times[index];
        const kind = item.shown[index] && !jumped.has(item.name) && !nearCut(time) && !nearSound(time) ? jumpAt(item.speed, index) : null;
        if (!kind) continue;
        jumped.add(item.name);
        const size = `about ${Math.round(item.speed[index] * MOTION_STEP)} px`;
        warnings.push(kind === "jump"
          ? `"${item.name}" jumps at ${at(time)}: it moves ${size} within a fifteenth of a second and stands still before and after, with no cut and no sound. If it snaps, give it its sound in sounds. If it shouldn't jump, ease the movement over a few frames.`
          : `"${item.name}" pops out of place at ${at(time)}: it moves ${size} for a moment and comes straight back. Look for a pose that is wrong for one moment, such as two steps of update() that overlap.`);
      }
    }
    for (let index = 1; index + 1 < times.length; index++) {
      const time = times[index];
      if (jumpAt(camera, index) !== "jump" || nearCut(time)) continue;
      warnings.push(`The camera jumps at ${at(time)} without a cut. Give the shot more time with move, or make it a cut with cut: true.`);
      break;
    }
  }

  // Parts that stop short. A part that goes from fast to still within a moment has hit something, and the
  // viewer looks right at the place. When the part comes to rest a little way from the part it was
  // heading for, the gap between them shows: a pawl that stops before the tooth it should rest against.
  // The world finds how the part stops and what is ahead of it. A part with nothing near ahead is left
  // alone: what stops it may be outside the picture, such as a hand.
  const STOP_FROM = 250; // px per second: a part at least this fast just before it stops
  function stopAudit(warnings, { times, tracks }) {
    const stops = [];
    for (const item of tracks) {
      for (let index = 1; index + 2 < times.length; index++) {
        const fast = item.speed[index];
        if (!(fast >= STOP_FROM) || !item.shown[index]) continue;
        // Still two steps later. The world then looks closely at how the part stops.
        if (!(item.speed[index + 2] <= Math.max(STILL_SPEED, 0.05 * fast))) continue;
        stops.push({ names: [item.name], from: times[index - 1], to: times[index + 2] });
      }
    }
    // Parts that stop within a moment of each other stop together.
    stops.sort((a, b) => a.to - b.to);
    const groups = [];
    for (const stop of stops) {
      const group = groups.at(-1);
      if (group && stop.to - group.to <= 2 * MOTION_STEP + 1e-6) {
        group.names.push(...stop.names);
        group.from = Math.min(group.from, stop.from);
        group.to = stop.to;
      } else groups.push(stop);
    }
    // A scene may put parts in a new place between shots, so a stop at a cut is not looked at.
    const cuts = shotBounds();
    const atCut = (group) => cuts.some((when) => when >= group.from - MOTION_STEP && when <= group.to + MOTION_STEP);
    // The same parts may stop the same way many times, as a ratchet does: one warning names every time.
    const reports = new Map();
    for (const group of groups.filter((item) => !atCut(item)).slice(0, 30)) {
      const stop = display.stop([...new Set(group.names)], group.from, group.to);
      if (!stop || stop.blocked || !stop.short?.mover || !stop.short.obstacle) continue;
      const key = `${stop.short.mover}|${stop.short.obstacle}`;
      if (reports.has(key)) reports.get(key).again.push(stop.time);
      else reports.set(key, { stop, group, again: [] });
    }
    for (const { stop, group, again } of reports.values()) {
      const { mover, obstacle, travel } = stop.short;
      const more = again.length ? ` The same happens at ${again.slice(0, 6).map(at).join(", ")}${again.length > 6 ? ` and ${again.length - 6} more times` : ""}.` : "";
      warnings.push(`"${mover}" stops dead at ${at(stop.time)}, ${travel.toFixed(2)} units short of "${obstacle}": nothing holds it where it stops, so a gap shows between the two.${more}${quoteVoice(group.from, group.to + 1)} If "${obstacle}" is what stops it, bring them together: the part comes to rest against the face that stops it, and stays there while it is held. If something outside the picture stops it, such as a hand, slow it to a stop instead.`);
    }
  }

  const errors = [...overlay.issues];
  const warnings = [];
  const once = new Set();
  const report = (list, key, message) => {
    if (once.has(key)) return;
    once.add(key);
    list.push(message);
  };

  // Claims: what the narration says the picture shows at a moment. The checks run each time the page loads, before
  // a frame can be captured, so claims that take too long to test stop where they are, with an error that says so.
  let claimTime = 0;
  for (const claim of world.claims ?? []) {
    if (typeof claim.holds !== "function" || typeof claim.at !== "number") {
      errors.push(`Claim "${claim.says}" needs a number "at" and a function "holds".`);
      continue;
    }
    if (claimTime > CLAIM_BUDGET) {
      errors.push(`Claim "${claim.says}" was not checked: the claims before it took more than ${CLAIM_BUDGET / 1000} s. Make them quicker to test, as below.`);
      continue;
    }
    const times = claim.until ? sample(claim.at, claim.until) : [claim.at];
    const started = performance.now();
    for (const [index, time] of times.entries()) {
      pose(time);
      if (!claim.holds(time)) {
        report(errors, `claim:${claim.says}`, `Claim is false at ${at(time)}: ${claim.says}`);
        break;
      }
      if (claimTime + performance.now() - started > CLAIM_BUDGET) {
        const spent = (claimTime + performance.now() - started) / 1000;
        errors.push(`Claim "${claim.says}" takes too long to check: the claims took ${spent.toFixed(0)} s by ${at(time)}, ${index + 1} of its ${times.length} moments tested, and the page must be ready to capture in well under a minute. Test less on each moment: gap() measures every face of the parts it is given, so between many parts, or a part and a whole figure, read the pose instead, a position, an angle, or the parts' boxes, or give gap() only the parts that can meet.`);
        break;
      }
    }
    claimTime += performance.now() - started;
  }

  // The opening, when the channel asks for movement in its first seconds. Without a voice a camera moving over a
  // mechanism at rest counts, and the dead-time check covers the opening from the first frame. A scene that
  // declares no parts has no such check, so it keeps this one.
  const tracked = Boolean(world.parts && Object.keys(world.parts).length);
  if (!OPENING || (SILENT && tracked)) {
    // Not asked, or checked with the rest of the movement, below.
  } else if (!openingMoves()) {
    warnings.push(SILENT
      ? `Nothing moves in the first ${OPENING} seconds, which the channel asks for. This video has no voice, so the first frame has to hold the viewer by itself: start with the mechanism already running.`
      : `Nothing moves in the first ${OPENING} seconds, which the channel asks for. Start the opening with something moving while the voice asks the question.`);
  }

  // The first frame, when the channel asks for the whole object, large, on it: it often becomes the cover. A video
  // without a voice names the moment of its cover and may open as close as it likes.
  const FIRST_FRAME = number(CHANNEL.firstFrame);
  const opening = pose(Math.min(0.2, TIMING.duration));
  const extent = SILENT || !FIRST_FRAME ? null : frameExtent(opening.top);
  if (extent?.cut.length) {
    const edges = extent.cut.length > 1 ? `${extent.cut.slice(0, -1).join(", ")} and ${extent.cut.at(-1)} edges` : `${extent.cut[0]} edge`;
    warnings.push(`On the first frame, which becomes the cover, the object runs past the ${edges}. The channel asks for the whole object there: open on it, then move in. For a long object, keep the part people recognize in the frame.`);
  } else if (extent && extent.width < FIRST_FRAME && extent.height < FIRST_FRAME) {
    warnings.push(`On the first frame, which becomes the cover, the object fills ${Math.round(extent.width * 100)}% of the width and ${Math.round(extent.height * 100)}% of the height of the picture, less than the ${Math.round(FIRST_FRAME * 100)}% the channel asks for. Move the camera closer.`);
  }

  // Labels: on screen long enough, pointing inside the picture, and not covering each other.
  for (const label of overlay.labels) {
    if (label.short) {
      report(warnings, `short:${label.text}`, `Label "${label.text}" is on screen ${(label.to - label.from).toFixed(2)} s from ${at(label.from)}. It needs ${label.needs.toFixed(2)} s to be read.`);
    }
    for (const time of sample(label.from + 0.3, Math.max(label.from + 0.3, label.to - 0.25))) {
      const frame = pose(time);
      const mine = frame.labels.find((item) => item.text === label.text && item.anchor === label.callout.anchor);
      if (!mine) continue;
      const { point } = mine;
      const outside = point.behind || point.x < ANCHOR_BOX.left || point.x > ANCHOR_BOX.right || point.y < frame.top - 20 || point.y > ANCHOR_BOX.bottom;
      if (outside) {
        const where = point.behind ? "behind the camera" : point.y > ANCHOR_BOX.bottom ? (frame.captions ? "down behind the captions" : "down behind the apps' own text") : point.y < frame.top - 20 ? "above the top of the frame" : "outside the frame";
        report(errors, `anchor:${label.text}:${label.from}`, `Label "${label.text}" points ${where} at ${at(time)}. Move the camera or the anchor "${label.callout.anchor}".`);
      }
      for (const other of frame.labels) {
        // A text in its own place is checked against labels below, with its own words.
        if (other === mine || other.placed || other.visible < 0.6 || mine.visible < 0.6) continue;
        // A label's own step number stands at the start of its leader.
        if (other.stepOf === label.callout.anchor) continue;
        const a = mine.box;
        const b = other.box;
        const overlap = a.left < b.right - 4 && b.left < a.right - 4 && a.top < b.bottom - 4 && b.top < a.bottom - 4;
        if (overlap) {
          const pair = [mine.text, other.text].sort().join("|");
          const measured = mine.measure !== undefined || other.measure !== undefined ? ", or the measure's side or offset" : "";
          report(errors, `overlap:${pair}`, `Labels "${mine.text}" and "${other.text}" cover each other at ${at(time)}. Change their dx, dy, or place${measured}.`);
        }
      }
    }
  }

  // State labels: the part is always in one of the states the label lists, and every state stays long enough
  // to be read before it changes or the label goes. Words shown too briefly are gathered per label, so a part
  // that flickers between states gives one warning, not one for every change.
  const brief = new Map();
  for (const label of overlay.labels.filter((item) => item.state)) {
    const known = Object.keys(label.state.words);
    const runs = [];
    for (const time of sample(label.from, label.to, 0.05)) {
      const shown = pose(time).labels.find((item) => item.text === label.text && item.anchor === label.callout.anchor);
      if (!shown) continue;
      if (!known.includes(shown.state)) {
        report(errors, `state:${label.text}:${shown.state}`, `Label "${label.text}" says the part is "${shown.state}" at ${at(time)}, but its states are ${known.join(", ")}. Add the state to "states" or fix state(t).`);
        continue;
      }
      const last = runs.at(-1);
      if (last?.state === shown.state) last.to = time;
      else runs.push({ state: shown.state, from: time, to: time });
    }
    for (const run of runs) {
      const word = label.state.words[run.state].textContent;
      if (run.to - run.from >= labelNeeds(word) - 0.06) continue;
      if (!brief.has(label.text)) brief.set(label.text, []);
      brief.get(label.text).push({ ...run, word });
    }
  }
  for (const [text, runs] of brief) {
    const [first, ...again] = runs;
    const more = again.length ? ` The same happens ${again.length} more time${again.length > 1 ? "s" : ""}: at ${again.slice(0, 6).map((run) => at(run.from)).join(", ")}${again.length > 6 ? " and later" : ""}.` : "";
    warnings.push(`Label "${text}" shows "${first.word}" for ${(first.to - first.from).toFixed(2)} s from ${at(first.from)}. A state needs ${labelNeeds(first.word).toFixed(2)} s to be read: hold the part in it longer, or show the label longer.${more}`);
  }

  // Step numbers. A chain counts 1 to n, each number once, and its numbers come on in their order, so the viewer
  // reads the order of the work from them.
  const chains = new Map();
  for (const label of overlay.labels.filter((item) => item.step)) {
    const { step } = label.callout;
    if (!Number.isInteger(step) || step < 1) {
      errors.push(`Label "${label.text}" has step ${JSON.stringify(step)}. A step is a whole number from 1: the place of the part in the order of the work.`);
      continue;
    }
    if (!chains.has(label.step.chain)) chains.set(label.step.chain, []);
    chains.get(label.step.chain).push(label);
  }
  for (const [chain, steps] of chains) {
    steps.sort((a, b) => a.callout.step - b.callout.step || a.from - b.from);
    const numbers = steps.map((label) => label.callout.step);
    const want = numbers.map((_, index) => index + 1);
    if (numbers.join() !== want.join()) {
      errors.push(`The step numbers of chain "${chain}" are ${numbers.join(", ")}. A chain counts ${want.length > 1 ? `1 to ${want.length}` : "1"}, each number once. Number the parts again, or give a separate chain its own chain name.`);
      continue;
    }
    for (let index = 1; index < steps.length; index++) {
      const [before, now] = [steps[index - 1], steps[index]];
      if (now.from >= before.from - 0.01) continue;
      errors.push(`Step ${now.callout.step} of chain "${chain}" ("${now.text}") comes on at ${at(now.from)}, before step ${before.callout.step} ("${before.text}") at ${at(before.from)}. Steps come on in their order: bring each on after the one before it.`);
      break;
    }
  }

  // Plates of counters and readouts stand in places of the frame, the bottom corners unless the label names
  // another in plate, and stay where they are whatever the camera does. Two plates in one place at the same time
  // are drawn over each other.
  const covers = (a, b) => a.left < b.right - 4 && b.left < a.right - 4 && a.top < b.bottom - 4 && b.top < a.bottom - 4;
  const plates = overlay.labels.filter((item) => item.count || item.reading).flatMap((item) => [
    ...(item.count ? [{ label: item, what: "counter", place: item.count.place, key: `count:${item.callout.anchor}` }] : []),
    ...(item.reading ? [{ label: item, what: "readout", place: item.reading.place, key: `read:${item.callout.anchor}` }] : []),
  ]);
  for (const [index, mine] of plates.entries()) {
    for (const other of plates.slice(index + 1)) {
      const from = Math.max(mine.label.from, other.label.from);
      const to = Math.min(mine.label.to, other.label.to);
      if (to <= from) continue;
      for (const time of sample(from + 0.3, Math.max(from + 0.3, to - 0.25))) {
        const drawn = pose(time).labels;
        const [a, b] = [mine, other].map((plate) => drawn.find((item) => (item.counter || item.readout) && item.anchor === plate.key));
        if (!a || !b || a.visible < 0.6 || b.visible < 0.6 || !covers(a.box, b.box)) continue;
        const where = mine.place === other.place ? `both stand in place "${mine.place}"` : `stand in places "${mine.place}" and "${other.place}"`;
        errors.push(`The ${mine.what} of label "${mine.label.text}" and the ${other.what} of label "${other.label.text}" ${where} and cover each other at ${at(time)}. Give one of them another place with plate, or show them at different times.`);
        break;
      }
    }
  }

  // Counters. A counter's plate must stay clear of the captions: in a video without a voice, of the apps' own text.
  const counters = overlay.labels.filter((item) => item.count);
  for (const mine of counters) {
    for (const time of sample(mine.from + 0.3, Math.max(mine.from + 0.3, mine.to - 0.25))) {
      const drawn = pose(time);
      const shown = drawn.labels.find((item) => item.counter && item.anchor === `count:${mine.callout.anchor}`);
      if (!shown || shown.visible < 0.6) continue;
      const { box } = shown;
      const below = drawn.bottomText;
      if (box.bottom <= below.top || box.top >= below.bottom) continue;
      const what = frame.captions ? "the captions" : "the apps' own text";
      report(errors, `counter-bottom:${mine.text}`, `The counter of label "${mine.text}" reaches ${Math.round(box.bottom)} px at ${at(time)}, down over ${what}, which start at ${Math.round(below.top)} px. The counter's plate must stand above them.`);
      break;
    }
  }

  // Readouts. A readout's plate must stay clear of the captions: in a video without a voice, of the apps' own
  // text. And the part it reads must move: a readout that shows 0 all the time it
  // is on screen says nothing, or follows the wrong point or axis.
  const readouts = overlay.labels.filter((item) => item.reading);
  for (const mine of readouts) {
    let moves = false;
    for (const time of sample(mine.from + 0.3, Math.max(mine.from + 0.3, mine.to - 0.25))) {
      const drawn = pose(time);
      const shown = drawn.labels.find((item) => item.readout && item.anchor === `read:${mine.callout.anchor}`);
      if (!shown || shown.visible < 0.6) continue;
      if (shown.reading) moves = true;
      const { box } = shown;
      const below = drawn.bottomText;
      if (box.bottom > below.top && box.top < below.bottom) {
        const what = frame.captions ? "the captions" : "the apps' own text";
        report(errors, `readout-bottom:${mine.text}`, `The readout of label "${mine.text}" reaches ${Math.round(box.bottom)} px at ${at(time)}, down over ${what}, which start at ${Math.round(below.top)} px. The readout's plate must stand above them.`);
      }
    }
    if (mine.reading.works && mine.reading.track && !moves) {
      const why = mine.callout.reads.what === "speed"
        ? "the point it follows does not move, or too little to show. Follow a point of a part that moves, or drop the readout."
        : "the point it follows does not go round the axis. Follow a point of a part that turns, off its axis, or drop the readout.";
      errors.push(`The readout of label "${mine.text}" shows 0 all the time it is on screen, from ${at(mine.from)} to ${at(mine.to)}: ${why}`);
    }
  }

  // Measures. Both ends are points of the object in the picture, apart from each other, and the measure's line
  // stays in the picture too, above the captions: in a video without a voice, above the apps' own text.
  const inPicture = (point, top) => !point.behind && point.x >= ANCHOR_BOX.left && point.x <= ANCHOR_BOX.right && point.y >= top - 20 && point.y <= ANCHOR_BOX.bottom;
  // A measure may grow from nothing or close to nothing, as a shadow that runs out or a gap that shuts: while it is
  // that short its line isn't looked at. One that is 0 all the time measures between two names of one point.
  for (const label of overlay.labels.filter((item) => item.measure?.works)) {
    const other = label.callout.measures.to;
    const seen = [];
    for (const time of sample(label.from + 0.3, Math.max(label.from + 0.3, label.to - 0.25))) {
      const drawn = pose(time);
      const mine = drawn.labels.find((item) => item.measure !== undefined && item.anchor === label.callout.anchor && item.text === label.text);
      if (mine && mine.visible >= 0.6) seen.push({ time, measure: mine.measure });
    }
    if (seen.length && seen.every((item) => item.measure === 0)) {
      report(errors, `measure-same:${label.text}`, `The measure of label "${label.text}" is 0 all the time it shows, from ${at(seen[0].time)}: anchors "${label.callout.anchor}" and "${other}" are at the same point. Put measures.to at the other end of what is measured.`);
      continue;
    }
    const longest = Math.max(0, ...seen.map((item) => item.measure));
    for (const { time } of seen) {
      const drawn = pose(time);
      const mine = drawn.labels.find((item) => item.measure !== undefined && item.anchor === label.callout.anchor && item.text === label.text);
      if (mine.measure < MEASURE_NEAR_ZERO * longest) continue;
      if (mine.length < 1) {
        report(errors, `measure-flat:${label.text}`, `The two ends of the measure of label "${label.text}" meet on screen at ${at(time)}: the camera looks along it. Turn the camera so the measure lies across the picture.`);
        continue;
      }
      const end = mine.ends.findIndex((point) => !inPicture(point, drawn.top));
      if (end >= 0) {
        const name = end === 0 ? label.callout.anchor : other;
        report(errors, `measure-out:${label.text}`, `The measure of label "${label.text}" has its end "${name}" outside the picture at ${at(time)}. Move the camera so both ends are in the frame, above the captions.`);
        continue;
      }
      if (mine.line.some((point) => !inPicture(point, drawn.top))) {
        report(errors, `measure-line:${label.text}`, `The line of the measure of label "${label.text}" runs out of the picture at ${at(time)}, ${frame.captions ? "or down over the captions" : "or down over the apps' own text"}. Stand it on the other side with measures.side, closer with measures.offset, or move the camera.`);
      }
    }
  }

  // Texts in their own place: on screen long enough to be read, wide enough for their place, and clear of the
  // captions — in a video without a voice, of the apps' own text — and of every other text: labels, plates, and
  // each other. A text in its own place stands still, so a label makes way for it; when there is no room for the
  // label, that is an error.
  for (const item of overlay.texts ?? []) {
    if (item.to - item.from < item.needs - 0.01) {
      report(warnings, `placed-short:${item.text}`, `Text "${item.text}" is on screen ${(item.to - item.from).toFixed(2)} s from ${at(item.from)}. It needs ${item.needs.toFixed(2)} s to be read.`);
    }
    for (const time of sample(item.firstFrame ? item.from : item.from + 0.3, Math.max(item.from + 0.3, item.to - 0.25))) {
      const drawn = pose(time);
      const mine = drawn.labels.find((other) => other.placed && other.anchor === `place:${item.slot}`);
      if (!mine || mine.visible < 0.6) continue;
      const { box } = mine;
      if (mine.fit < 0.75) report(errors, `placed-wide:${item.text}`, `Text "${item.text}" is ${Math.round(100 / mine.fit)}% of the width of place "${item.place}". Shorten its words.`);
      const below = drawn.bottomText;
      if (box.bottom > below.top && box.top < below.bottom) {
        const what = frame.captions ? "the captions" : "the apps' own text";
        report(errors, `placed-bottom:${item.text}`, `Text "${item.text}" reaches ${Math.round(box.bottom)} px at ${at(time)}, down over ${what}, which start at ${Math.round(below.top)} px. Put it in a place above them.`);
      }
      for (const other of drawn.labels) {
        if (other === mine || other.visible < 0.6) continue;
        const b = other.box;
        if (!(box.left < b.right - 4 && b.left < box.right - 4 && box.top < b.bottom - 4 && b.top < box.bottom - 4)) continue;
        const pair = [mine.text, other.text].sort().join("|");
        const plate = other.counter || other.readout;
        // In a video without a voice, a story line in the captions' place stands on the row of the plates and texts
        // at the bottom of the frame: one of the two shows at a time.
        const low = (item) => item.counter || item.readout || ["bottom", "bottom-left", "bottom-right"].includes(item.place);
        const inCaptions = (item) => item.kind === "story" && item.place === "captions";
        const story = (inCaptions(mine) && low(other)) || (inCaptions(other) && low(mine));
        const message = story
          ? `The story line and "${mine.kind === "story" ? other.text : mine.text}" meet at the bottom of the frame at ${at(time)}. Without a voice the story line stands in the captions' place, on the row of the counter, the readout, the scale and the big number: show one of the two at a time.`
          : other.stepOf !== undefined
          ? `Text "${mine.text}" covers step ${other.step} at ${at(time)}. The number stands on its part, so move the camera so the part stands elsewhere, or show them at different times.`
          : other.placed
          ? `Texts "${mine.text}" and "${other.text}" cover each other at ${at(time)}. Show them at different times, or leave one out.`
          : plate
            ? `Text "${mine.text}" and the ${other.text} cover each other at ${at(time)}. Both keep their places: show them at different times, or leave one out.`
            : other.measure !== undefined
              ? `Text "${mine.text}" covers the measure of label "${other.text}" at ${at(time)}. Stand the measure on another side with measures.side, or move the camera.`
              : `Label "${other.text}" has no room beside text "${mine.text}" at ${at(time)}. The text keeps its place and the label makes way for it, but here every way out leaves the safe box or meets another text. Move the label with dx, dy, or place, move the camera so its part stands elsewhere, or show the label at another time.`;
        report(errors, `overlap:${pair}`, message);
      }
    }
  }

  // Scales. The value of a scale is read from the pose, so the bar never runs past its full value, and it changes
  // only while a part moves: the one it names in part, or any part. A bar that fills while nothing moves is a value
  // written by time, not read from the picture.
  // A scale names the parts that fill it; a side names the thing in its half by its parts, or by an anchor on it
  // when it doesn't move.
  const partNames = (item, what, anchored = false) => {
    const names = [item.entry.part].flat().filter((name) => name !== undefined);
    const known = (name) => world.parts?.[name] || (anchored && world.anchors?.[name]);
    const unknown = names.filter((name) => !known(name));
    if (unknown.length) report(errors, `part:${item.text}`, `${what} names part ${unknown.map((name) => `"${name}"`).join(", ")}, which is not in parts${anchored ? " or anchors" : ""}. Parts: ${Object.keys(world.parts ?? {}).join(", ") || "none"}.`);
    return names.filter(known);
  };
  for (const item of (overlay.texts ?? []).filter((text) => text.kind === "scale" && text.scale?.track)) {
    const { max, track, valueAt } = item.scale;
    const what = `The scale "${item.text}"`;
    const past = track.values.findIndex((value) => max !== null && (value > max * (1 + SCALE_SLACK) || value < -max * SCALE_SLACK));
    if (past >= 0) {
      const value = track.values[past];
      errors.push(`${what} reads ${value.toFixed(2)} at ${at(track.from + past / 60)}, ${value > max ? "past its full bar" : "below empty"}, where max is ${max}. Give max the largest value it reaches, or hold the value between 0 and max.`);
    }
    if (!moving) continue;
    const names = partNames(item, what);
    const { times, tracks } = motionTrack();
    const watched = names.length ? tracks.filter((one) => names.includes(one.name)) : tracks;
    const still = [];
    for (let index = 1; index < times.length; index++) {
      const time = times[index];
      if (time <= item.from + 1e-6 || time > item.to + 1e-6 || max === null) continue;
      const change = valueAt(time) - valueAt(times[index - 1]);
      if (Math.abs(change) <= max * SCALE_STILL) continue;
      if (watched.some((one) => one.shown[index] && (Number.isNaN(one.speed[index]) || one.speed[index] > STILL_SPEED))) continue;
      still.push(time);
    }
    if (still.length) {
      const whose = names.length ? `${names.map((name) => `"${name}"`).join(" and ")} ${names.length > 1 ? "stand" : "stands"} still` : "no part moves";
      warnings.push(`${what} changes ${still.length > 1 ? `${still.length} times ` : ""}while ${whose}, first at ${at(still[0])}. Read its value from the pose of the part that fills it, so the bar moves when the part does.`);
    }
  }

  // Two sides. Each names the thing in its half, and that thing stands in that half while the names show, with its
  // top below its plate: a plate that touches the thing hides it in the moment it acts.
  for (const item of (overlay.texts ?? []).filter((text) => text.kind === "side")) {
    const what = `Side "${item.text}"`;
    const names = partNames(item, what, true);
    if (!names.length) {
      if (!item.entry.part) report(errors, `side-part:${item.text}`, `${what} names no part. Give the half its part: the name in parts of the thing that stands in it.`);
      continue;
    }
    const half = item.entry.half;
    for (const time of sample(item.firstFrame ? item.from : item.from + 0.3, Math.max(item.from + 0.3, item.to - 0.25), SIDE_STEP)) {
      const drawn = pose(time);
      const mine = drawn.labels.find((other) => other.placed && other.anchor === `place:${item.slot}`);
      if (!mine || mine.visible < 0.6) continue;
      const frames = names.filter((name) => world.parts?.[name]).map((name) => display.partFrame(name)).filter(Boolean);
      // An anchor stands for a thing that doesn't move: its point in the frame, with nothing to touch.
      for (const name of names.filter((one) => !world.parts?.[one])) {
        const point = display.project(name);
        if (!point.behind) frames.push({ box: { left: point.x, right: point.x, top: point.y, bottom: point.y }, share: () => 0 });
      }
      if (!frames.length) {
        report(warnings, `side-gone:${item.text}`, `${what} shows at ${at(time)}, but its part is not in the picture. Keep the thing of each half in the frame while the names show.`);
        continue;
      }
      const left = Math.min(...frames.map((one) => one.box.left));
      const right = Math.max(...frames.map((one) => one.box.right));
      const middle = (left + right) / 2;
      if ((half === "left") !== (middle < frame.FRAME.width / 2)) {
        report(errors, `side-half:${item.text}`, `${what} names the ${half} half, but its part stands in the other half at ${at(time)}. Swap the sides, or move the camera so each thing stands under its own name.`);
      }
      const near = { left: mine.box.left - SIDE_TOUCH, top: mine.box.top - SIDE_TOUCH, right: mine.box.right + SIDE_TOUCH, bottom: mine.box.bottom + SIDE_TOUCH };
      if (frames.some((one) => one.share(near) > 0)) {
        report(warnings, `side-touch:${item.text}`, `The plate of ${what.toLowerCase()} touches its part at ${at(time)}. The things compared stand below their names: hold the object lower in the frame, or bring the camera back.`);
      }
    }
  }

  // Numbers the voice says. A number on screen and the number in the voice must agree. A label with a counter or
  // a readout says in says when the voice gives its number: { value, at, within }, or a list of them. value is the
  // number as the voice says it, at the moment it finishes saying it, usually mark(key, { end: true }), and within
  // how far the number on screen may be from it: by default nothing for a counter, and for a readout half the step
  // of its last digit or a twentieth of the value, whichever is more. The plate must be on screen then and show
  // that number: otherwise it is an error, as a false claim is. And whenever the voice says a number in digits
  // just before a plate's unit word, such as "1,200 rpm" or "4 presses", while that plate is on screen, the
  // two are compared too: a number the scene didn't hold to the voice with says gets a warning when they differ.
  const plated = overlay.labels.filter((item) => item.count || item.reading);
  const plateOf = (label, drawn) => drawn.labels.find((item) => item.anchor === (label.count ? `count:${label.callout.anchor}` : `read:${label.callout.anchor}`));
  const plateName = (label) => (label.count ? `counter of label "${label.text}"` : `readout of label "${label.text}"`);
  const shownBy = (label, item) => (label.count ? item.count : item.reading);
  const slack = (label, value, within) => {
    if (typeof within === "number") return within;
    if (label.count) return 0;
    const decimals = label.reading.decimals ?? 0;
    const digit = label.callout.reads?.what === "turns" && Math.abs(value) >= 100 ? 10 ** (Math.floor(Math.log10(Math.abs(value))) - 1) : 10 ** -decimals;
    return Math.max(digit / 2, Math.abs(value) / 20);
  };
  const shownText = (label, value) => (label.reading ? label.reading.format(value) : String(value));
  const held = new Map();
  for (const label of overlay.labels.filter((item) => item.callout.says !== undefined)) {
    const list = [label.callout.says].flat();
    held.set(label, list);
    if (!label.count && !label.reading) {
      errors.push(`Label "${label.text}" has says, but no counter or readout to show the number. Give it counts or reads, or drop says.`);
      continue;
    }
    for (const said of list) {
      if (!said || typeof said.value !== "number" || typeof said.at !== "number") {
        report(errors, `says:${label.text}`, `says of label "${label.text}" needs { value, at }: the number the voice says and the moment it finishes saying it, such as mark("four", { end: true }).`);
        continue;
      }
      const item = plateOf(label, pose(said.at));
      if (!item || item.visible < 0.6) {
        errors.push(`The voice says ${said.value} at ${at(said.at)}, but the ${plateName(label)} is not on screen then. Bring the label on before the voice says its number.`);
        continue;
      }
      const shown = shownBy(label, item);
      const within = slack(label, said.value, said.within);
      if (shown === null || shown === undefined || Math.abs(shown - said.value) > within + 1e-9) {
        errors.push(`The ${plateName(label)} shows ${shown === null || shown === undefined ? "nothing" : shownText(label, shown)} at ${at(said.at)}, where the voice says ${said.value}.${quoteVoice(said.at - 2.5, said.at + 0.1)} Make the picture do what the voice says, such as one more press before that moment, or change the words, or give within for a voice that rounds.`);
      }
    }
  }
  // Numbers in digits just before a plate's unit word, while the plate is on screen.
  const clean = (text) => text.toLowerCase().replace(/[^\p{L}\p{N}/]+/gu, "");
  const marks = Object.fromEntries(new Intl.NumberFormat(TIMING.language ?? "en").formatToParts(12345.6).filter((part) => part.type === "group" || part.type === "decimal").map((part) => [part.type, part.value]));
  const parse = (text) => {
    const digits = text.match(/^[^\p{N}]*(\p{N}[\p{N}.,\s\u00a0\u202f']*)[^\p{N}]*$/u)?.[1];
    if (!digits) return null;
    const plain = digits.replaceAll(marks.group ?? ",", "").replace(/[\s\u00a0\u202f']/g, "").replace(marks.decimal ?? ".", ".");
    const value = Number(plain);
    return Number.isFinite(value) ? value : null;
  };
  for (const label of plated) {
    const units = label.count ? Object.keys(label.count.forms) : [label.reading.unitWord ?? ""];
    const unitWords = new Set(units.filter(Boolean).map(clean));
    if (!unitWords.size) continue;
    TIMING.words.forEach((word, index) => {
      const next = TIMING.words[index + 1];
      if (!next || !unitWords.has(clean(next.text))) return;
      const value = parse(word.text);
      if (value === null || word.end < label.from || word.start > label.to) return;
      if ((held.get(label) ?? []).some((said) => Math.abs((said?.at ?? -99) - next.end) < 1.5)) return;
      const item = plateOf(label, pose(Math.min(next.end, label.to - 0.05)));
      if (!item || item.visible < 0.6) return;
      const shown = shownBy(label, item);
      if (shown !== null && shown !== undefined && Math.abs(shown - value) <= slack(label, value) + 1e-9) return;
      report(warnings, `voice-number:${label.text}:${index}`, `The voice says "${word.text} ${next.text}" at ${at(word.start)}, while the ${plateName(label)} shows ${shown === null || shown === undefined ? "nothing" : shownText(label, shown)}. A number on screen and the number in the voice must agree: make the picture do what the voice says, or change the words. Then hold them together with says on the label.`);
    });
  }

  // Text over the object. The main part is the one the others ride on or work against, and the viewer has to see
  // it: a label or a plate that hides more than a third of it, as the camera sees it, gets a warning. A text that
  // stands in a place of the frame, and a counter's or a readout's plate, stays where it is whatever the picture
  // does, so it is held to every part the scene lists, not only the main one: a part it hides by a third is a text
  // over the object. A label stands at its own part and is held to the main part only. The world says which parts
  // are main and where each sits in the frame. Each text and part give one warning: the first stretch of time, how
  // much at most, and when it happens again. Moments less than a second apart make one stretch, so a text on the
  // edge of the limit doesn't flicker in and out of the warning.
  const mains = display.mainParts?.() ?? [];
  const allParts = [...new Set([...mains, ...Object.keys(world.parts ?? {})])];
  const fixed = (item) => item.placed || item.counter || item.readout;
  const hides = [];
  // Each label with its plates, and each text in its own place, over its own time.
  const covering = [
    ...overlay.labels.map((label) => ({ label: label.text, from: label.from, to: label.to, mine: (item) => [`count:${label.callout.anchor}`, `read:${label.callout.anchor}`, `step:${label.callout.anchor}`].includes(item.anchor) || (item.anchor === label.callout.anchor && item.text === label.text) })),
    ...(overlay.texts ?? []).map((text) => ({ label: text.text, from: text.from, to: text.to, mine: (item) => item.placed && item.anchor === `place:${text.slot}` })),
  ];
  for (const label of mains.length || allParts.length ? covering : []) {
    for (const time of sample(label.from + 0.3, Math.max(label.from + 0.3, label.to - 0.25), COVER_STEP)) {
      const shown = pose(time).labels.filter((item) => item.visible >= 0.6 && label.mine(item));
      if (!shown.length) continue;
      for (const name of shown.some(fixed) ? allParts : mains) {
        const part = display.partFrame(name);
        if (!part) continue;
        for (const item of shown.filter((one) => mains.includes(name) || fixed(one))) {
          const share = part.share(item.box);
          if (share <= MOST_COVER) continue;
          const kind = item.counter ? "counter" : item.readout ? "readout" : item.measure !== undefined ? "measure" : item.stepOf !== undefined ? "step" : item.placed ? "text" : "label";
          const last = hides.findLast((run) => run.text === item.text && run.part === name && run.kind === kind);
          if (last && time - last.to <= 1) {
            last.to = time;
            last.most = Math.max(last.most, share);
          } else hides.push({ text: item.text, label: label.label, part: name, kind, from: time, to: time, most: share });
        }
      }
    }
  }
  const hidden = new Map();
  for (const run of hides) {
    const key = `${run.kind}|${run.text}|${run.part}`;
    if (!hidden.has(key)) hidden.set(key, []);
    hidden.get(key).push(run);
  }
  for (const [run, ...again] of hidden.values()) {
    const when = run.to > run.from ? `from ${at(run.from)} to ${at(run.to)}` : `at ${at(run.from)}`;
    const what = run.kind === "label" ? `Label "${run.text}"` : run.kind === "text" ? `Text "${run.text}"` : run.kind === "step" ? `The step number of label "${run.label}"` : `The ${run.kind} of label "${run.label}"`;
    const most = Math.max(run.most, ...again.map((item) => item.most));
    const more = again.length ? ` It happens again at ${again.slice(0, 6).map((item) => at(item.from)).join(", ")}${again.length > 6 ? " and later" : ""}.` : "";
    const fix = {
      label: `Move the label with dx, dy, or place, so it stands beside the part, not over it.`,
      measure: `Stand the measure off the part, on its free side, with measures.side and measures.offset, so only the extension lines cross it.`,
      text: `The text keeps its place, so move the picture: hold the object where the text isn't, or bring the camera back.`,
      step: `The number stands on the label's anchor: put the anchor on the edge of the part, so the number sits on its rim, or number only the larger parts.`,
    }[run.kind] ?? `The ${run.kind}'s plate keeps its place, so move the picture: hold the object where the plate isn't, or bring the camera back. Or give the plate another place with plate.`;
    warnings.push(mains.includes(run.part)
      ? `${what} hides up to ${Math.round(most * 100)}% of "${run.part}", the main part, ${when}.${more} Keep at least two thirds of the main part in sight. ${fix}`
      : `${what} hides up to ${Math.round(most * 100)}% of "${run.part}", a part of the object, ${when}.${more} A text in a place of the frame stands over the picture: keep at least two thirds of every part in sight. ${fix}`);
  }

  // How much text at once, when the channel asks. Besides the captions, at most MOST_TEXTS texts stay on screen
  // together: each label, its state word included, each counter's and readout's plate, each measure, and each text
  // in its own place. A chain of step numbers is one text, with the names of its parts, and two sides are one. Only
  // the moments when their times allow more are posed. Each stretch of time with too many gives one warning: when,
  // how many, and which. The kinds the channel keeps apart, such as a title, a story line and a fact card, give a
  // warning when all of them are on screen at once, whatever else is there.
  const texts = (label) => (label.step ? 0 : 1) + (label.count ? 1 : 0) + (label.reading ? 1 : 0);
  const planned = (time) => {
    const groups = new Set();
    let sum = 0;
    for (const label of overlay.labels) {
      if (time < label.from || time >= label.to) continue;
      sum += texts(label);
      if (label.step) groups.add(`steps:${label.step.chain}`);
    }
    for (const item of overlay.texts ?? []) {
      if (time < item.from || time >= item.to) continue;
      if (item.pair !== undefined) groups.add(`sides:${item.pair}`);
      else sum += 1;
    }
    return sum + groups.size;
  };
  const ownKinds = APART ?? [];
  const wordy = (time) => APART !== null && ownKinds.every((kind) => (overlay.texts ?? []).some((item) => item.kind === kind && time >= item.from && time < item.to));
  const crowds = [];
  const busy = [];
  for (const time of sample(0, TIMING.duration).filter((item) => (MOST_TEXTS !== null && planned(item) > MOST_TEXTS) || wordy(item))) {
    const visible = pose(time).labels.filter((item) => item.visible >= 0.6);
    if (APART !== null && ownKinds.every((kind) => visible.some((item) => item.kind === kind))) {
      const last = busy.at(-1);
      if (last && time - last.to < 0.15) last.to = time;
      else busy.push({ from: time, to: time });
    }
    // One name for each group: a chain of steps by its numbers, two sides by both names.
    const named = new Map();
    for (const item of visible) {
      const key = item.group ?? `${item.anchor}|${item.text}`;
      if (!named.has(key)) named.set(key, []);
      named.get(key).push(item);
    }
    const shown = [...named.entries()].map(([key, items]) => {
      if (key.startsWith("steps:")) {
        const numbers = items.filter((item) => item.step !== undefined).map((item) => item.step).sort((a, b) => a - b);
        return `step numbers ${numbers[0]}–${numbers.at(-1)}`;
      }
      return key.startsWith("sides:") ? items.map((item) => item.text).join(" | ") : items[0].text;
    });
    if (MOST_TEXTS === null || shown.length <= MOST_TEXTS) continue;
    const last = crowds.at(-1);
    if (last && time - last.to < 0.15) {
      last.to = time;
      if (shown.length > last.most.length) last.most = shown;
    } else crowds.push({ from: time, to: time, most: shown });
  }
  for (const crowd of crowds) {
    const when = crowd.to > crowd.from ? `From ${at(crowd.from)} to ${at(crowd.to)}` : `At ${at(crowd.from)}`;
    const names = crowd.most.map((text) => `"${text}"`);
    const list = `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
    const besides = frame.captions ? " besides the captions" : "";
    warnings.push(`${when} ${crowd.most.length} texts are on screen at once${besides}: ${list}. Keep at most ${MOST_TEXTS}: take a label off sooner, bring one on later, or leave one of them out. A label counts as one text with its state word, and the counter's and the readout's plates, a measure, and each text in its own place count as one each; a chain of step numbers with its names is one, and so are two sides.`);
  }
  for (const run of busy) {
    const when = run.to > run.from ? `From ${at(run.from)} to ${at(run.to)}` : `At ${at(run.from)}`;
    const named = ownKinds.map((kind) => KIND_NAMES[kind] ?? kind);
    const words = ["one", "two", "three", "four", "five", "six", "seven"];
    const [most, all] = [ownKinds.length - 1, ownKinds.length].map((n) => words[n - 1] ?? String(n));
    warnings.push(`${when} ${named.slice(0, -1).join(", ")} and ${named.at(-1)} are on screen at once. The channel keeps them apart: show at most ${most} of the ${all} together, one after another has gone.`);
  }

  // Text under the apps. Instagram Reels and YouTube Shorts lay their buttons and text over the video, and a label,
  // a text, or a caption under them can't be read. Labels and texts are kept inside the safe box, but a step number
  // stands on its part's point, and a style may move the captions.
  const underApps = [];
  for (const time of sample(0, TIMING.duration, COVER_STEP)) {
    const drawn = pose(time);
    const shown = drawn.labels.filter((item) => item.visible >= 0.6).map((item) => ({ ...item, what: item.stepOf !== undefined ? `The step number of label "${item.text}"` : item.counter || item.readout ? `The ${item.counter ? "counter" : "readout"} "${item.text}"` : item.placed ? `Text "${item.text}"` : `Label "${item.text}"` }));
    if (drawn.captions) shown.push({ ...drawn.captions, what: "The captions", caption: true });
    for (const item of shown) {
      for (const app of Object.values(APPS)) {
        for (const zone of app.zones) {
          const inside = item.box.left < zone.x + zone.w - 4 && zone.x < item.box.right - 4 && item.box.top < zone.y + zone.h - 4 && zone.y < item.box.bottom - 4;
          if (!inside) continue;
          const key = `${item.caption ? "captions" : item.what}|${app.name}|${zone.label}`;
          const last = underApps.findLast((run) => run.key === key);
          if (last && time - last.to <= COVER_STEP * 1.5) last.to = time;
          else underApps.push({ key, what: item.what, text: item.text, caption: item.caption, app: app.name, zone: zone.label, from: time, to: time });
        }
      }
    }
  }
  const reported = new Set();
  for (const run of underApps) {
    if (reported.has(run.key)) continue;
    reported.add(run.key);
    const again = underApps.filter((other) => other.key === run.key && other !== run);
    const when = run.to > run.from ? `from ${at(run.from)} to ${at(run.to)}` : `at ${at(run.from)}`;
    const more = again.length ? ` It happens again at ${again.slice(0, 6).map((item) => at(item.from)).join(", ")}${again.length > 6 ? " and later" : ""}.` : "";
    const said = run.caption ? ` ("${run.text}")` : "";
    const fix = run.caption ? "Keep the captions where the stage puts them: the style's look.css moves them." : "Move the part's point, or the camera, so the text stands clear of the edge.";
    errors.push(`${run.what}${said} ${run.caption ? "stand" : "stands"} under ${run.app}' ${run.zone} ${when}, where the app covers it.${more} ${fix}`);
  }

  // Captions out of their place. The stage breaks a phrase into rows, and a long one into two captions, so that it fits.
  // What still doesn't is a single word wider than the place, or letters or rows too tall for it. Each caption is looked
  // at as it comes on: a short one can fall between the samples above.
  const outOfPlace = [];
  for (const time of overlay.captionTimes()) {
    const drawn = pose(time).captions;
    if (!drawn) continue;
    const { text, box, place } = drawn;
    if (box.left < place.left - CAPTION_SLACK || box.right > place.right + CAPTION_SLACK) outOfPlace.push({ time, text, how: `${Math.round(box.right - box.left)} px wide, and the place is ${Math.round(place.right - place.left)}` });
    else if (box.top < place.top - CAPTION_SLACK || box.bottom > place.bottom + CAPTION_SLACK) outOfPlace.push({ time, text, how: `${Math.round(box.bottom - box.top)} px tall, and the place is ${Math.round(place.bottom - place.top)}` });
  }
  if (outOfPlace.length) {
    const [first, ...others] = outOfPlace;
    const more = others.length ? ` So do ${others.length} more: ${others.slice(0, 6).map((item) => `"${item.text}" at ${at(item.time)}`).join(", ")}${others.length > 6 ? ", and so on" : ""}.` : "";
    errors.push(`The captions "${first.text}" at ${at(first.time)} stand out of their place in the frame: they are ${first.how}.${more} Set smaller captions in the style's look.css, or say a very long word another way.`);
  }

  framingAudit(warnings);
  if (moving) {
    motionAudit(warnings, motionTrack());
    stopAudit(warnings, motionTrack());
  }
  // What only this kind of world can check, such as parts passing through each other.
  display.check(errors, warnings, { pose, sample, at });

  for (const message of warnings) console.warn(`Scene check: ${message}`);
  for (const message of errors) console.error(`Scene check: ${message}`);
}
