import { passengers, tracks } from "./coasters.js";

// Train wheels touch the rail. The center and hit mask turn with the car.
export function stagePark({ ride, pool, add, group, between, coin, draw }) {
  const seats = passengers(ride, between);
  const take = (sheet, count, required = []) => {
    const ids = [...pool.keys()].filter((id) => id[0] === sheet);
    const chosen = draw(ids.filter((id) => !required.includes(id)))
      .slice(0, count - required.length)
      .concat(required);
    for (const id of ids) if (!chosen.includes(id)) pool.delete(id);
    return draw(chosen);
  };
  const cars = take("A", seats.length, ["A9"]);
  const sky = [];
  seats.forEach(({ x, y, angle }, i) => {
    const id = cars[i],
      offset = pool.get(id).h / 2 - 3;
    const cx = x + Math.sin(angle) * offset,
      cy = y - Math.cos(angle) * offset;
    add(id, cx, cy, false, (angle * 180) / Math.PI);
    sky.push([cx, cy, 94]);
  });

  // Keep flying prizes and gulls off both the cars and the empty rails.
  const rail = tracks[ride].points;
  for (const id of take("G", 18, ["G1", "G13"])) {
    let spot,
      best = -Infinity;
    for (let trial = 0; trial < 100; trial++) {
      const x = between(42, 2158),
        y = between(39, 354);
      let room = Infinity;
      for (const [cx, cy, gap] of sky)
        room = Math.min(room, ((x - cx) ** 2 + (y - cy) ** 2) / gap ** 2);
      if (room < best) continue;
      for (let i = 0; i < rail.length; i += 15) {
        const p = rail[i];
        room = Math.min(room, ((x - p.x) ** 2 + (y - p.y) ** 2) / 52 ** 2);
      }
      if (room > best) {
        best = room;
        spot = [x, y];
      }
      if (best > 1.3) break;
    }
    add(id, ...spot);
    sky.push([...spot, 80]);
  }

  // A ticket queue can run either direction, with all six guests on the same baseline.
  const reverse = coin(),
    dir = reverse ? -1 : 1;
  const slot = Math.floor(between(0, 3));
  const left = slot * 730 + between(20, 90);
  const x = left + (reverse ? 548 : 88),
    baseline = between(530, 569);
  take("B", 10, ["B1", "B5"]);
  add("B1", x, baseline - pool.get("B1").h / 2, reverse);
  const line = draw([...pool.keys()].filter((id) => id.startsWith("D"))).slice(
    0,
    6,
  );
  line.forEach((id, i) =>
    add(
      id,
      x + dir * (128 + i * 76),
      baseline - pool.get(id).h / 2 + between(-3, 3),
      !reverse,
    ),
  );
  const booths = draw([...pool.keys()].filter((id) => id.startsWith("B")));
  // Four more stalls flank the queue, leaving gaps below for games and snacks.
  for (let i = 0; i < 3; i++)
    if (i !== slot) {
      for (const dx of [165, 540]) {
        const id = booths.pop();
        add(id, i * 730 + dx + between(-58, 58), between(493, 541));
      }
    }
  group(between(365, 1835), between(673, 829), [
    ["C2", -241, -4],
    ["C5", -142, 18],
    ["C1", -37, -6],
    ["C3", 65, 14],
    ["C4", 156, -4],
    ["C6", 254, 8],
  ]);
}

export function parkDestination(id, items, clusters, coin) {
  if (id[0] === "C") return clusters[0];
  if (id === "H1" || id === "H3" || id === "H4") return "C1";
  const booths = items.filter((p) => p.id[0] === "B" && p.id !== "B1");
  if ((id[0] === "E" || id[0] === "F") && coin()) {
    const partners = booths.filter(
      ({ id: booth }) => /^B[5-8]$|^B11$/.test(booth) === (id[0] === "F"),
    );
    if (partners.length)
      return partners[Number(id.slice(1)) % partners.length].id;
  }
}
