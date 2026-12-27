// Side elevations in stage pixels. Each section has an arc-length lookup
// shared by the rail painter and the server positioning the cars.
function loop(x) {
  return [
    [x + 145, 413, x + 177, 308, x + 177, 221],
    [x + 177, 16, x - 177, 16, x - 177, 221],
    [x - 177, 308, x - 145, 413, x + 80, 413],
  ];
}
const rides = {
  comet: [
    [-60, 353],
    [
      [145, 353, 144, 111, 351, 111],
      [549, 111, 537, 413, 1020, 413],
    ],
    loop(1100),
    [
      [1472, 413, 1519, 145, 1763, 145],
      [1974, 145, 2014, 359, 2260, 359],
    ],
  ],
  rush: [
    [-60, 383],
    [
      [156, 383, 254, 99, 497, 99],
      [678, 99, 611, 398, 899, 398],
    ],
    [
      [1116, 398, 1109, 195, 1302, 195],
      [1474, 195, 1460, 390, 1630, 390],
    ],
    [
      [1802, 390, 1792, 123, 2008, 123],
      [2129, 123, 2186, 231, 2260, 231],
    ],
  ],
  serpent: [
    [-60, 154],
    [[161, 154, 190, 413, 464, 413]],
    loop(544),
    [
      [874, 413, 882, 134, 1100, 134],
      [1318, 134, 1326, 413, 1576, 413],
    ],
    loop(1656),
    [[2015, 413, 2000, 152, 2260, 152]],
  ],
};
export const coasters = Object.keys(rides);

function sample([start, ...sections]) {
  const points = [];
  let [x, y] = start,
    distance = 0;
  const add = (nx, ny) => {
    const angle = Math.atan2(ny - y, nx - x);
    distance += Math.hypot(nx - x, ny - y);
    points[Math.round(distance)] = { x: nx, y: ny, angle };
    x = nx;
    y = ny;
  };
  const spans = sections.map((section) => {
    const from = distance;
    for (const [a, b, c, d, e, f] of section) {
      const x0 = x,
        y0 = y;
      for (let i = 1; i <= 2048; i++) {
        const t = i / 2048,
          u = 1 - t;
        const coord = (p, q, r, s) =>
          u ** 3 * p + 3 * t * u * u * q + 3 * t * t * u * r + t ** 3 * s;
        add(coord(x0, a, c, e), coord(y0, b, d, f));
      }
    }
    return { from, to: distance, loop: section.length === 3 };
  });
  return { points, spans };
}
export const tracks = Object.fromEntries(
  coasters.map((id) => [id, sample(rides[id])]),
);

export function passengers(ride, between) {
  const { points, spans } = tracks[ride];
  // Leave room for heads on the insides of bends and keep trains well
  // away from the crossover and from the two cropped ends of the rail.
  const seats = [];
  for (const { from, to, loop } of spans) {
    const end =
      ride === "serpent" && !loop && (from === 0 || to >= points.length - 2);
    const count = end ? 2 : loop ? 4 : ride === "serpent" ? 4 : 5;
    const pitch = loop ? 118 : 97;
    const inset = loop ? 300 : from === 0 ? 195 : 120;
    const outset = loop ? 300 : to >= points.length - 2 ? 195 : 120;
    const start = between(from + inset, to - outset - pitch * (count - 1));
    for (let i = 0; i < count; i++)
      seats.push(points[Math.round(start + i * pitch)]);
  }
  return seats;
}
