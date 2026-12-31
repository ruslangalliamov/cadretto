// A small flat, in metres from the inner corner at the top left, y down. The numbers of the captions are counted from
// these sizes, so the words and the drawing can't part.
export const WIDE = 5;
export const LONG = 6;
export const WALL = 0.25;

// What takes the floor, each a block: [x, y, width, height].
export const BATH = [0, 3.9, 1.9, 2.1];
export const HALL = [2, 3.9, 1.4, 2.1];
export const PIECES = {
  desk: [2.15, 0, 1.1, 0.55],
  seat: [2.45, 0.62, 0.45, 0.45],
  bed: [0, 0.75, 2, 1.6],
  night: [0, 2.4, 0.4, 0.45],
  wardrobe: [0, 3.2, 1.6, 0.6],
  sofa: [4.15, 0.45, 0.85, 1.7],
  table: [4.3, 2.45, 0.7, 0.9],
  chair: [3.8, 2.68, 0.42, 0.43],
  kitchen: [4.4, 3.6, 0.6, 2.4],
};
// The inner walls: over the bathroom, between it and the hall, and between the hall and the kitchen.
export const INNER = [[0, 3.8, 2, 0.1], [1.9, 3.9, 0.1, 2.1], [3.4, 3.9, 0.1, 2.1]];
// The floor of the one room, before anything stands on it.
export const ROOM = [[0, 0], [5, 0], [5, 6], [3.5, 6], [3.5, 3.9], [3.4, 3.9], [2, 3.9], [2, 3.8], [0, 3.8]];

const size = ([, , w, h]) => w * h;
const sum = (list) => list.reduce((all, item) => all + size(item), 0);
export const AREAS = { whole: WIDE * LONG, bath: size(BATH), hall: size(HALL), things: sum(Object.values(PIECES)), walls: sum(INNER) };
AREAS.free = AREAS.whole - AREAS.bath - AREAS.hall - AREAS.things - AREAS.walls;
