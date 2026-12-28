// Cells are shared by the TV, the phone's miniature screen and the server.
export const clues = [
  "1f680",
  "1f436",
  "1f353",
  "1f60e",
  "1f419",
  "1f369",
  "1f438",
  "1f366",
  "1f43c",
  "1f349",
  "1f984",
  "1f433",
  "1f355",
  "1f431",
];
export const columns = 7;
export const rows = 2;

// Each of the twelve agents gets a distinct clue.
export function goal(avatar) {
  const cell = (5 + 3 * avatar) % clues.length;
  return {
    id: clues[cell],
    x: ((cell % columns) + 0.5) / columns,
    y: (Math.floor(cell / columns) + 0.5) / rows,
  };
}

export function initial(avatar) {
  const { x, y } = goal(avatar);
  return { x: x > 0.5 ? 0.21 : 0.79, y, done: false };
}

export function onClue(avatar, { x, y }) {
  const target = goal(avatar);
  return Math.hypot((target.x - x) * columns, (target.y - y) * rows) <= 0.56;
}
