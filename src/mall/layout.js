import { malls, floorHeight, atriumWidth, stair } from "./architecture.js";

// Quotas keep every gag in play. Each draw is without replacement, including
// the little clues carried by the escalator and the debris above the crowd.
export function stageMall({
  variant,
  pool,
  add,
  coin,
  between,
  draw,
  overlap,
}) {
  const { left, reverse } = malls[variant];
  const right = left + atriumWidth;
  const take = (letter, n, required = [], first = 1, last = 24) => {
    const options = Array.from(
      { length: last - first + 1 },
      (_, i) => letter + (first + i),
    );
    return draw(
      draw(options.filter((id) => !required.includes(id)))
        .slice(0, n - required.length)
        .concat(required),
    );
  };
  const feet = (id, x, y, flip) => add(id, x, y - pool.get(id).h / 2, flip);
  const chase = ["D1", "A2", "A1"];
  const cast = draw(
    [
      ...take("A", 19, ["A1", "A2"]),
      ...take("B", 18),
      ...take("C", 19),
      ...take("D", 18, ["D1"]),
      ...take("E", 19),
      ...take("F", 17),
      ...take("G", 18),
    ].filter((id) => !chase.includes(id)),
  );
  const flyers = take("H", 10, [], 1, 12);
  const lost = take("H", 10, [], 13, 24);
  // Always have two air-care counters upstairs and six food stands below.
  const food = draw(
    Array.from({ length: 12 }, (_, i) => "I" + (i + 1)).filter(
      (id) => !["I4", "I8", "I1"].includes(id),
    ),
  ).slice(0, 5);
  const counters = draw(["I4", "I8"]);
  const vendors = draw([...food, "I1"]);

  // Take people from the same pool as the galleries. Leave servers available
  // for the food court. The passenger's shoes land on the middle of a tread.
  function traveler() {
    const at = cast.findIndex((id) => /^[ABCF]/.test(id));
    return cast.splice(at, 1)[0];
  }
  const across = (x) => left + (reverse ? atriumWidth - x : x);
  for (let i = 0; i < 6; i++) {
    const step = i * 3 + 1;
    feet(
      traveler(),
      across(stair.x + (step + 0.5) * stair.dx),
      stair.y + step * stair.dy,
      reverse,
    );
  }

  // The upper landing, lower landing and space beneath the skylight.
  function landing(n, start, end, y) {
    const pitch = (end - start) / n;
    for (let i = 0; i < n; i++) {
      const id = traveler();
      feet(
        id,
        across(start + (i + 0.5) * pitch + between(-4, 4)),
        y + between(-4, 4),
      );
    }
  }
  landing(5, 14, 586, 242);
  landing(5, 109, 594, 346);
  landing(4, 7, 446, 882);
  landing(6, 6, 594, 987);
  for (let i = 0; i < 4; i++)
    add(flyers.pop(), left + between(60, 125) + i * 134, between(101, 113));

  // The bean, its chef and the spray team stay in order even on a reversed run.
  const zone = Math.floor(between(0, 4));
  const flip = coin();
  const wings = [0, 1, 2, 3].map((i) => {
    const x0 = i % 2 ? right + 8 : 8,
      x1 = i % 2 ? 2192 : left - 8;
    const y0 = i >= 2 ? floorHeight : 0;
    const quota = Math.round((30 * (i % 2 ? 2200 - right : left)) / 800);
    return {
      x0,
      x1,
      y0,
      quota,
      ids: [],
      centers: Array.from({ length: 2 }, () => [
        between(x0 + 65, x1 - 65),
        y0 + between(180, 395),
      ]),
    };
  });
  const wing = wings[zone];
  const cx = between(wing.x0 + 178, wing.x1 - 178),
    cy = wing.y0 + between(300, 450);
  for (const [i, id] of chase.entries())
    feet(id, cx + (flip ? -1 : 1) * (i - 1) * 106, cy + between(-9, 9), flip);
  wing.quota -= chase.length;

  // One airborne clue in six of the eight shop windows. These are extra
  // pieces within the ten flyers, separate from the 120 gallery occupants.
  for (const slot of draw([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 6)) {
    const { x0, x1, y0 } = wings[Math.floor(slot / 2)];
    const w = (x1 - x0) / 2;
    add(
      flyers.pop(),
      x0 + (slot % 2) * w + between(50, w - 50),
      y0 + between(90, 112),
    );
  }
  for (const [i, w] of wings.entries()) {
    w.ids.push(...(i < 2 ? [counters.pop()] : vendors.splice(0, 3)));
    // Concentrate vendors downstairs and the perfume squad upstairs.
    const kind = i < 2 ? "D" : "E";
    for (let j = 0; j < 7; j++) {
      const at = cast.findIndex((id) => id[0] === kind);
      if (at !== -1) w.ids.push(cast.splice(at, 1)[0]);
    }
    w.ids.push(...lost.splice(0, i < 2 ? 2 : 3));
  }
  for (const w of wings) {
    w.ids.push(...cast.splice(0, w.quota - w.ids.length));
    fillWing(w);
  }

  // Pack the real silhouettes, not their bounding boxes. Two crowd centers per
  // wing create small knots of shoppers, with more space in between them.
  function fillWing({ x0, x1, y0, ids, centers }) {
    const area = (id) => pool.get(id).w * pool.get(id).h;
    ids.sort((a, b) => area(b) - area(a));
    for (const id of ids) {
      const { w, h } = pool.get(id),
        flip = coin();
      const stall = id[0] === "I";
      const aim = centers[coin() ? 0 : 1];
      const min = y0 + Math.max(stall ? 245 : 163, 72 + h) - h / 2;
      const max = y0 + (y0 ? 487 : 464) - h / 2;
      let best = Infinity,
        bx,
        by;
      for (let trial = 0; trial < 560; trial++) {
        const x = between(x0 + w / 2, x1 - w / 2),
          y = between(min, max);
        const cost =
          overlap(id, x, y, flip) * 80 +
          Math.hypot(x - aim[0], y - aim[1]) / 1000;
        if (cost < best) {
          best = cost;
          bx = x;
          by = y;
        }
        if (best < 0.15 || (trial > 42 && best < 0.85)) break;
      }
      add(id, bx, by, flip);
    }
  }
}
