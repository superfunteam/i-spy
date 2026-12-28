import {
  malls,
  floorHeight,
  atriumWidth,
  stair,
  galleryEdge,
  shopHeight,
} from "./architecture.js";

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
  function traveler(kind = /^[ABF]/) {
    const at = cast.findIndex((id) => kind.test(id));
    return cast.splice(at, 1)[0];
  }
  const across = (x) => left + (reverse ? atriumWidth - x : x);
  for (let i = 0; i < 6; i++) {
    const step = i * 3 + 1;
    feet(
      i === 2 ? traveler(/^A/) : traveler(),
      across(stair.x + (step + 0.5) * stair.dx),
      stair.y + step * stair.dy,
      reverse,
    );
  }

  // A sprint past the fountain, and pets escaping below the handrail.
  const sprint = [traveler(/^B/), traveler(/^C/)];
  const pets = [traveler(/^G([1-9]|1[0-2])$/), traveler(/^G([1-9]|1[0-2])$/)];
  for (let i = 0; i < 2; i++) {
    feet(
      sprint[i],
      across(460 + i * 92 + between(-3, 3)),
      i === 0 ? between(651, 658) : between(709, 740),
      reverse,
    );
    feet(
      pets[i],
      across(454 + i * 94 + between(-6, 6)),
      between(984, 995),
      reverse,
    );
  }

  // Both landings use the same open floor as the shop wings. Reserve the
  // sloped strip occupied by the escalator, including the rounded ends.
  function landing(n, lower) {
    const ids = Array.from({ length: n }, () => traveler());
    ids.push(flyers.pop());
    const focus = lower ? [140, 850] : [between(175, 455), between(192, 341)];
    for (const id of ids) {
      const { w, h } = pool.get(id);
      const flip = coin();
      place(id, flip, focus, () => {
        const x = between(w / 2 + 7, (lower ? 402 : atriumWidth) - w / 2 - 7);
        const min = lower
          ? Math.max(603 + h, 454 + ((x + w / 2) * stair.dy) / stair.dx + h)
          : Math.max(180, 107 + h);
        const max = lower ? 993 : x - w / 2 < 126 ? 305 : galleryEdge;
        return [across(x), between(min, max) - h / 2, x];
      });
    }
  }
  landing(15, false);
  landing(9, true);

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
      centers: draw([0.22, 0.78]).map((side, j) => [
        x0 + (x1 - x0) * (side + between(-0.095, 0.095)),
        y0 + (j ? between(325, 408) : between(178, 269)),
      ]),
    };
  });
  const wing = wings[zone];
  const cx = between(wing.x0 + 178, wing.x1 - 178),
    cy = wing.y0 + between(242, galleryEdge - 10);
  for (const [i, id] of chase.entries())
    feet(id, cx + (flip ? -1 : 1) * (i - 1) * 106, cy + between(-9, 9), flip);
  wing.quota -= chase.length;

  // On the other side of the mall three runners follow the restroom
  // arrow in a staggered pack, leaving the kiosk queues to flow around it.
  const race = wings[zone ^ 1];
  const lane = between(race.x0 + 172, race.x1 - 172);
  const end = race.y0 + between(239, 382);
  for (let i = -1; i <= 1; i++)
    feet(traveler(/^C/), lane + i * 96, end + i * 24 + between(-18, 18), false);
  race.quota -= 3;

  for (const [i, w] of wings.entries()) {
    w.ids.push(...flyers.splice(0, 2));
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

  // Pull each crowd toward two diagonal hubs. A few passersby take a
  // different route. Follow the actual outlines to keep the gaps irregular.
  function fillWing({ x0, x1, y0, ids, centers }) {
    const area = (id) => pool.get(id).w * pool.get(id).h;
    ids.sort((a, b) => area(b) - area(a));
    for (const id of ids) {
      const { w, h } = pool.get(id);
      const flip = id.startsWith("C") ? false : coin();
      const aim =
        between(0, 1) < 0.14
          ? [between(x0, x1), y0 + between(155, 408)]
          : centers[coin() ? 0 : 1];
      const airborne = /^H([1-9]|1[0-2])$/.test(id);
      const min = y0 + (airborne ? 99 + h : Math.max(shopHeight + 22, 95 + h));
      const max = y0 + (y0 ? 993 - floorHeight : galleryEdge);
      place(id, flip, aim, () => [
        between(x0 + w / 2, x1 - w / 2),
        between(min, max) - h / 2,
      ]);
    }
  }

  function place(id, flip, aim, sample) {
    let best = Infinity,
      bx,
      by;
    for (let trial = 0; trial < 550; trial++) {
      const [x, y, localX = x] = sample();
      // A brush of sleeves is fine. Penalize deeper overlaps sharply.
      const covered = overlap(id, x, y, flip);
      const cost =
        covered * 3 +
        Math.max(0, covered - 0.015) * 60 +
        Math.hypot(localX - aim[0], y - aim[1]) / 1000;
      if (cost < best) {
        best = cost;
        bx = x;
        by = y;
      }
      if (best < 0.045 || (trial > 102 && best < 0.55)) break;
    }
    add(id, bx, by, flip);
  }
}
