// The checks only a flat world needs: elements that don't fit their place, elements that cover each other, words
// under a thing that lies over them, a leaning element that reaches out of the grid, text too short on screen to read,
// a window's line that changes too soon to be read, a number with no claim to hold it to the voice, and, when the look sets a
// limit, too much of the frame in the marker color. The stage's own checks for framing and parts in motion are
// about a camera and moving parts, which a flat picture doesn't have.
//
// Besides them, what a channel may want of its flat pictures, checked only when its channel.json asks under
// "checks", with its own numbers:
//   empty   seconds the frame may stay with no element on it.
//   band    { middle, edge, for }: the largest share of the grid's height that may stay empty in one band, between
//           two things on screen or, at the edge, between one and the top or bottom of the grid, for longer than
//           for seconds. A band at the edge joins the margin and the captions beyond it and reads larger.
//   still   { voice, silent }: seconds in which nothing on the frame may change, with a voice and without.
import { changing, leaned, liesOn } from "../stage/elements.js";

const STEP = 0.1;
// Seconds a text needs on screen to be read: one second, plus 0.3 s for each word after the first, as labels.
const readTime = (text) => 0.7 + 0.3 * String(text).trim().split(/\s+/).filter(Boolean).length;
const positive = (value) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null);

// How close, in pixels, the edge of a thing lying over another may come to the words under it, and how far the
// corners of a leaning window or drawing may reach past the grid: its words never do.
const CLEAR = 4;
const LEAN = 24;

// How long the marker color may stay over its limit before the checks warn: a marker passing over on its way in
// is not a problem.
const MARKER_TIME = 0.3;

export function createChecks({ mounted, issues, timing, grid, claimed, marker, frame, sample, at }) {
  // What the channel asks of its pictures, besides the checks for defects.
  const asked = timing.checks ?? {};
  const EMPTY_TIME = positive(asked.empty);
  const STILL_TIME = positive(asked.still?.voice);
  const STILL_TIME_SILENT = positive(asked.still?.silent);
  const BAND_SHARE = positive(asked.band?.middle);
  const EDGE_SHARE = positive(asked.band?.edge);
  const BAND_TIME = positive(asked.band?.for) ?? 0;
  return function check(errors, warnings) {
    errors.push(...issues);
    const once = new Set();
    const report = (list, key, message) => {
      if (once.has(key)) return;
      once.add(key);
      list.push(message);
    };
    const pose = (t) => mounted.map((item) => ({ item, state: item.pose(t) }));

    // Every element fits its place: no text runs past the cells it stands in. Measured all the time it
    // is on screen, since a number grows as it counts.
    for (const { element, el, content, parts } of mounted) {
      if (element.type === "icon" || element.type === "custom" || element.type === "cursor" || element.kind === "units") continue;
      for (const time of sample(element.from + 0.01, element.until - 0.01, 0.25)) {
        pose(time);
        if (el.style.display === "none") continue;
        // The value over a line stands on its own, so it is measured against the whole place.
        const loose = element.kind === "line";
        const wide = loose ? content.offsetWidth : content.scrollWidth;
        const room = loose ? el.clientWidth : content.clientWidth;
        // The height its content takes in the layout: the glyphs of large tight type reach a little past their
        // lines, and that is not a misfit.
        const kids = [...el.children];
        const style = getComputedStyle(el);
        const laid = kids.length ? Math.max(...kids.map((kid) => kid.offsetTop + kid.offsetHeight)) - Math.min(...kids.map((kid) => kid.offsetTop)) + parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) : 0;
        // A window with more lines than room scrolls them: only the width of its lines must fit.
        const high = loose ? el.scrollHeight : parts.scrolls?.() ? Math.min(laid, el.clientHeight) : laid;
        if (wide > room + 2 || high > el.clientHeight + 2) {
          const what = element.text ?? content.textContent;
          report(errors, `fit:${element.id}`, `"${element.id}" doesn't fit its place at ${at(time)}: "${what}" needs ${Math.ceil(wide)} by ${Math.ceil(high)} px, and its place has room for ${Math.round(room)} by ${Math.round(el.clientHeight)}. Give it more columns or rows, or a smaller size.`);
          break;
        }
      }
    }

    // Elements on screen together don't cover each other.
    const boxes = (a, b) => a.left < b.right - 2 && b.left < a.right - 2 && a.top < b.bottom - 2 && b.top < a.bottom - 2;
    const byId = new Map(mounted.map((item) => [item.element.id, item.element]));
    const corners = (element, box, grow = 0) => [[box.left - grow, box.top - grow], [box.right + grow, box.top - grow], [box.right + grow, box.bottom + grow], [box.left - grow, box.bottom + grow]].map(([x, y]) => leaned(element, { x, y }, byId));
    // Two leaning boxes meet when no side of either parts them.
    const meet = (a, b, slack = 2) => ![a, b].some((shape) => shape.some((point, i) => {
      const next = shape[(i + 1) % shape.length];
      const length = Math.hypot(next.x - point.x, next.y - point.y) || 1;
      const [nx, ny] = [(next.y - point.y) / length, (point.x - next.x) / length];
      const reach = (corner) => corner.x * nx + corner.y * ny;
      const [pa, pb] = [a.map(reach), b.map(reach)];
      return Math.max(...pa) <= Math.min(...pb) + slack || Math.max(...pb) <= Math.min(...pa) + slack;
    }));
    const leans = (element) => Boolean(element.tilt || (element.on && byId.get(element.on)?.tilt));
    const touching = (a, b) => (leans(a) || leans(b) ? meet(corners(a, a.box), corners(b, b.box)) : boxes(a.box, b.box));
    for (const time of sample(0, timing.duration, STEP)) {
      const shown = pose(time).filter(({ state }) => state.visible > 0.6);
      for (let i = 0; i < shown.length; i++) {
        for (let j = i + 1; j < shown.length; j++) {
          const [a, b] = [shown[i].item.element, shown[j].item.element];
          // A cursor goes over anything: it has a check of its own.
          if (a.type === "cursor" || b.type === "cursor") continue;
          if (!touching(a, b)) continue;
          const pair = [a.id, b.id].sort().join("|");
          const top = liesOn(a, b, byId) ? shown[i].item : liesOn(b, a, byId) ? shown[j].item : null;
          if (top) {
            // A thing that lies over another covers only its plain parts. Every word under it stays in view. What
            // stands in a window covers it with its words, a drawing with all of it.
            const under = top === shown[i].item ? shown[j].item : shown[i].item;
            const held = top.element.on === under.element.id && top.element.type !== "custom";
            const plates = held ? top.words().map((box) => corners(top.element, box, CLEAR)) : [corners(top.element, top.element.box, CLEAR)];
            if (!held && once.has(`under:${pair}`)) continue;
            if (under.words().some((box) => plates.some((plate) => meet(plate, corners(under.element, box), 0)))) {
              report(errors, `under:${pair}`, `"${top.element.id}" covers words of "${under.element.id}" at ${at(time)}. What lies over another may cover only its plain parts: move one of them.`);
            }
            continue;
          }
          report(errors, `overlap:${pair}`, `"${a.id}" and "${b.id}" cover each other at ${at(time)}. Give them different cells of the grid, or let one leave before the other comes in.`);
        }
      }
    }

    // What leans stays in the grid with every word, and the corners of a window or a drawing reach only a little
    // past it. A card is measured by its words, not by its plate. What stands in a window stays inside it, under its
    // bar.
    const area = grid.box;
    const outside = (points, room) => points.some(({ x, y }) => x < area.left - room || x > area.right + room || y < area.top - room || y > area.bottom + room);
    for (const item of mounted) {
      const { element } = item;
      const middle = (element.from + element.until) / 2;
      if (leans(element) && element.type !== "cursor") {
        pose(middle);
        const reaches = (element.type === "window" || element.type === "custom") && outside(corners(element, element.box), LEAN);
        if (reaches || item.words({ plates: false }).some((box) => outside(corners(element, box), 2))) {
          report(errors, `lean:${element.id}`, `"${element.id}" leans out of the grid${reaches ? "" : " with its words"}. Give it a place a row or a column smaller, or less tilt.`);
        }
      }
      const holder = element.on && mounted.find((other) => other.element.id === element.on);
      if (holder) {
        const bar = holder.el.querySelector(".bar")?.offsetHeight ?? 0;
        const box = holder.element.box;
        if (element.box.left < box.left || element.box.right > box.right || element.box.top < box.top + bar || element.box.bottom > box.bottom) {
          report(errors, `held:${element.id}`, `"${element.id}" doesn't stand inside window "${element.on}", under its bar, ${Math.round(bar)} px high. The look sets how much of a window is its bar and its edges: pane in look.js.`);
        }
      }
    }

    // A cursor may pass over words, but when it rests its name stands clear of them, and inside the grid.
    for (const item of mounted) {
      const { element, parts } = item;
      if (element.type !== "cursor" || !parts.tag) continue;
      for (const time of sample(element.from + 0.01, element.until - 0.01, 0.25)) {
        const shown = pose(time);
        if (!parts.tag.dataset.rests) continue;
        const frame = item.el.parentElement.getBoundingClientRect();
        const scale = frame.height / grid.frameHeight;
        const rect = parts.tag.getBoundingClientRect();
        const name = { left: (rect.left - frame.left) / scale, top: (rect.top - frame.top) / scale, right: (rect.right - frame.left) / scale, bottom: (rect.bottom - frame.top) / scale };
        const plain = [[name.left, name.top], [name.right, name.top], [name.right, name.bottom], [name.left, name.bottom]].map(([x, y]) => ({ x, y }));
        if (outside(plain, 2)) report(errors, `name-out:${element.id}`, `The name of cursor "${element.id}" stands outside the grid at ${at(time)}. Put it on the other side of the arrow, with side, or stop somewhere else.`);
        const under = shown.find(({ item: other, state }) => other !== item && state.visible > 0.6 && other.element.type !== "cursor" && other.words().some((box) => meet(plain, corners(other.element, box), 3)));
        if (under) report(errors, `name-on:${element.id}:${under.item.element.id}`, `The name of cursor "${element.id}" covers words of "${under.item.element.id}" at ${at(time)}, while the cursor rests. Put it on the other side of the arrow, with side, or stop somewhere else.`);
      }
    }

    // Text stays long enough to be read. A number's caption is read from the moment the number lands.
    for (const element of mounted.map((item) => item.element)) {
      const words = element.type === "text" ? element.text : element.type === "number" ? element.caption : null;
      if (!words) continue;
      let from = element.from;
      if (element.type === "number") {
        const landed = sample(element.from, element.until, 0.05).find((time) => element.captionAt(time).text === element.caption);
        if (landed === undefined) {
          report(errors, `landed:${element.id}`, `The caption of "${element.id}", "${words}", never shows: the number is still counting when it leaves at ${at(element.until)}. End the count sooner, or keep the number longer.`);
          continue;
        }
        from = landed;
      }
      const needs = readTime(words);
      if (element.until - from < needs - 0.01) {
        warnings.push(`"${element.id}" is on screen ${(element.until - from).toFixed(2)} s from ${at(from)}${element.type === "number" ? ", when its number lands" : ""}. "${words.replace(/\s+/g, " ")}" needs ${needs.toFixed(2)} s to be read.`);
      }
    }

    for (const { element } of mounted) {
      (element.messages ?? []).forEach((message, i) => {
        if (!message.text) return;
        const from = message.typed ? message.typed[1] : message.at;
        const needs = message.typed ? 0.5 : readTime(message.text);
        if (element.until - from < needs - 0.01) warnings.push(`Message ${i + 1} of "${element.id}" is on screen ${(element.until - from).toFixed(2)} s from ${at(from)}. "${message.text.replace(/\s+/g, " ")}" needs ${needs.toFixed(2)} s to be read.`);
      });
    }

    // A line of a window that changes is read before the change and after it: each of its words and tags stays long
    // enough, until the next change, until it scrolls out of the window, or until the window goes.
    for (const { element, parts } of mounted) {
      (element.lines ?? []).forEach((line, i) => {
        if (line.states.length < 2) return;
        const leaves = parts.leavesAt?.(i) ?? null;
        line.states.forEach((state, n) => {
          const said = [state.text, state.tag].filter(Boolean).join(" ");
          if (!said) return;
          const from = Math.max(state.typed ? state.typed[1] : state.at, n ? state.at : line.at);
          const next = line.states[n + 1]?.at ?? element.until;
          const until = leaves !== null && leaves < next ? leaves : next;
          const needs = state.typed ? Math.max(0.5, readTime(said) - (state.typed[1] - state.typed[0])) : readTime(said);
          if (until - from < needs - 0.01) {
            const what = next === until ? (line.states[n + 1] ? "changes" : "goes") : "scrolls away";
            warnings.push(`Line ${i + 1} of "${element.id}" shows "${said.replace(/\s+/g, " ")}" for ${Math.max(0, until - from).toFixed(2)} s from ${at(from)}, then ${what}. It needs ${needs.toFixed(2)} s to be read: change it later, or keep it longer.`);
          }
        });
      });
    }

    // Every number is held to the voice: a claim says what it shows when the voice says it.
    for (const element of mounted.map((item) => item.element)) {
      if (element.type !== "number" || claimed.has(element.id)) continue;
      warnings.push(`Number "${element.id}" has no claim. Add kit.claimShows("${element.id}", <the value the voice says>, <the moment it says it>) to claims, so the number on screen is checked against the voice.`);
    }

    // The picture fills the grid, when the channel asks: no wide band of empty paper stays on screen for long,
    // between the things on screen or between them and the top or bottom of the grid. Measured on the ink, not on
    // the places.
    const host = mounted.find((item) => !item.holder)?.el.parentElement;
    const top = grid.box.top;
    const bottom = grid.box.bottom;
    const rowOf = (y) => Math.min(grid.rows - 1, Math.max(0, Math.floor((y - top) / (grid.row + grid.gutter))));
    let band = null;
    const closeBand = (time) => {
      if (band && time - band.from >= BAND_TIME) {
        const share = Math.round((band.size / (bottom - top)) * 100);
        const where = band.end >= bottom - 1 ? `from row ${rowOf(band.start)} to the bottom of the grid` : band.start <= top + 1 ? `from the top of the grid to row ${rowOf(band.end)}` : `from row ${rowOf(band.start)} to row ${rowOf(band.end)}`;
        report(warnings, `band:${band.from}`, `From ${at(band.from)} to ${at(time)} the picture leaves at least ${share}% of the grid's height empty, ${where}. Spread the elements of this moment down the grid, give the largest one more rows, or bring the next one in sooner.`);
      }
      band = null;
    };
    if (host && BAND_SHARE && EDGE_SHARE) {
      for (const time of sample(0, timing.duration, STEP)) {
        const shown = pose(time).filter(({ state }) => state.visible > 0.6);
        if (!shown.length) {
          closeBand(time);
          continue;
        }
        const frame = host.getBoundingClientRect();
        const scale = frame.height / grid.frameHeight;
        const spans = shown
          .flatMap(({ item }) => item.ink())
          .map((box) => [(box.top - frame.top) / scale, (box.bottom - frame.top) / scale])
          .map(([a, b]) => [Math.max(a, top), Math.min(b, bottom)])
          .filter(([a, b]) => b > a)
          .sort((a, b) => a[0] - b[0]);
        // The emptiest band, as a share of what it may be: over 1 is too empty.
        let reach = top;
        let widest = { over: 0 };
        for (const [a, b] of [...spans, [bottom, bottom]]) {
          const edge = reach <= top + 1 || a >= bottom - 1;
          const over = (a - reach) / ((edge ? EDGE_SHARE : BAND_SHARE) * (bottom - top));
          if (over > widest.over) widest = { over, size: a - reach, start: reach, end: a };
          reach = Math.max(reach, b);
        }
        if (widest.over > 1) {
          if (!band) band = { from: time, ...widest };
          // The message gives the band at its smallest: empty all the time from start to end.
          else if (widest.over < band.over) Object.assign(band, widest);
        } else closeBand(time);
      }
      closeBand(timing.duration);
    }

    // The marker color stays a mark: the solid marker on screen at once covers no more of the frame than the look
    // allows. Measured on what is drawn, a bar only as far as it has been drawn.
    if (marker?.most && host) {
      const whole = frame.FRAME.width * frame.FRAME.height;
      let over = null;
      const closeOver = (time) => {
        if (over && time - over.from >= MARKER_TIME) {
          report(warnings, `marker:${over.from}`, `From ${at(over.from)} to ${at(time)} the marker color covers ${Math.round(over.most * 100)}% of the frame, more than the ${Math.round(marker.most * 100)}% the style allows: ${over.ids.join(", ")}. Mark fewer words, or fewer squares, or give the marked thing less room.`);
        }
        over = null;
      };
      for (const time of sample(0, timing.duration, STEP)) {
        const shown = pose(time).filter(({ state }) => state.visible > 0);
        const scale = host.getBoundingClientRect().height / frame.FRAME.height;
        let area = 0;
        const ids = [];
        for (const { item } of shown) {
          const parts = item.marker();
          if (!parts.length) continue;
          ids.push(item.element.id);
          for (const part of parts) area += part.area ?? (part.box.width * part.box.height * part.share) / (scale * scale);
        }
        const share = area / whole;
        if (share > marker.most) {
          over ??= { from: time, most: share, ids };
          over.most = Math.max(over.most, share);
        } else closeOver(time);
      }
      closeOver(timing.duration);
    }

    // The frame is never empty for long, and something on it changes often enough, when the channel asks.
    const silent = timing.voiceless === true;
    const stillTime = silent ? STILL_TIME_SILENT : STILL_TIME;
    // Whether nobody speaks from one moment to another because scenes.json asks for silence there.
    const waits = (from, to) => Boolean(timing.pauses?.length) && !timing.words.some((item) => item.start < to - 0.05 && item.end > from + 0.05);
    let empty = null;
    let still = null;
    const elements = mounted.map((item) => item.element);
    const times = sample(0, timing.duration, STEP);
    times.forEach((time, index) => {
      const last = index === times.length - 1;
      const nothing = !elements.some((element) => element.shownAt(time));
      if (nothing && !last) empty ??= time;
      if ((!nothing || last) && empty !== null) {
        if (EMPTY_TIME && time - empty >= EMPTY_TIME) warnings.push(`From ${at(empty)} to ${at(time)} the frame is empty: no element is on screen. Bring the next element in sooner, or keep the last one longer.`);
        empty = null;
      }
      const quiet = !elements.some((element) => changing(element, time));
      if (quiet && !last) still ??= time;
      if ((!quiet || last) && still !== null) {
        if (stillTime && time - still >= stillTime) {
          warnings.push(`From ${at(still)} to ${at(time)} nothing in the picture changes: no element comes in, goes, counts, or grows.${silent ? " This video has no voice, so a still picture is an empty moment." : ""} ${waits(still, time) ? "The voice is silent there: let something happen in it, or make the silence shorter." : "Bring in what the voice is talking about at its word."}`);
        }
        still = null;
      }
    });
  };
}
