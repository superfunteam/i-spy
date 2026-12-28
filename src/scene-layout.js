import { illustrations } from "./themes.js";
import { stageMall } from "./mall/layout.js";
import { stageSchool } from "./school/layout.js";
import { stagePark, parkDestination } from "./park/layout.js";
// Stage coordinates are in design pixels. Only the finished board is normalized
// and sent over the wire. A reconnect never reruns the layout.
const W = 2200,
  H = 1000,
  step = 4,
  stride = Math.ceil(W / step) + 2;
const counters = new Set(["B8", "B10", "B13", "B14", "E6"]);
const foreground = new Set(["C4", "C12", "D4", "D6", "F9"]);
const footprints = new WeakMap();

// Cache both orientations of the silhouettes on a coarse collision grid.
// Include a small solid aiming area even for open shapes like a detector arch.
function footprint(p, rows, flip, desk) {
  if (!footprints.has(rows)) {
    const left = [],
      right = [];
    for (
      let y = -Math.ceil(p.h / (2 * step));
      y <= Math.ceil((p.h / 2 + (desk ? 40 : 0)) / step);
      y++
    )
      for (
        let x = -Math.ceil(Math.max(p.w, desk ? 102 : 0) / (2 * step));
        x <= Math.ceil(Math.max(p.w, desk ? 102 : 0) / (2 * step));
        x++
      ) {
        const dx = x * step,
          dy = y * step;
        const column = Math.floor((dx / p.w + 0.5) * 16),
          row = Math.floor((dy / p.h + 0.5) * 16);
        if (
          (column >= 0 && column < 16 && rows[row] & (1 << column)) ||
          (desk && Math.abs(dx) <= 50 && dy >= p.h / 2 - 8) ||
          dx * dx + dy * dy < 19 * 19
        ) {
          left.push(y * stride + x);
          right.push(y * stride - x);
        }
      }
    footprints.set(rows, [left, right]);
  }
  return footprints.get(rows)[Number(flip)];
}

function shuffle(list, random) {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

export function arrange(theme, scene, random = Math.random, variant) {
  const plates = illustrations[theme]?.plates;
  if (plates && !variant)
    variant = plates[Math.floor(random() * plates.length)];
  // Resample an unlucky layout before publishing it. A bounded retry keeps
  // round startup predictable even for a new, tightly packed set of artwork.
  let best;
  for (let attempt = 0; attempt < 5; attempt++) {
    const board = layout(theme, scene, random, variant);
    if (!best || board.visibility > best.visibility) best = board;
    if (best.visibility >= 0.92) break;
  }
  return best;
}
function layout(theme, scene, random, variant) {
  const park = theme === "Park";
  const beach = theme === "Beach";
  const between = (lo, hi) => lo + (hi - lo) * random();
  const coin = () => random() < 0.5;
  const mirror = beach && coin();
  const pool = new Map(scene.items.map((p) => [p.id, p]));
  const items = [];
  const occupied = new Uint8Array(stride * (Math.ceil(H / step) + 2));
  const center = (x, y) => Math.round(y / step) * stride + Math.round(x / step);
  const desk = (id) => theme === "Airport" && counters.has(id);
  function shape(p, flip) {
    const base = footprint(p, scene.masks[p.id], flip, desk(p.id));
    if (!p.angle) return base;
    const rad = (p.angle * Math.PI) / 180,
      c = Math.cos(rad),
      s = Math.sin(rad);
    // A rotated grid can round two samples onto the same cell.
    return [
      ...new Set(
        base.map((offset) => {
          const y = Math.round(offset / stride),
            x = offset - y * stride;
          return Math.round(y * c + x * s) * stride + Math.round(x * c - y * s);
        }),
      ),
    ];
  }
  function add(id, x, y, flip = coin(), angle) {
    const p = angle === undefined ? pool.get(id) : { ...pool.get(id), angle };
    pool.delete(id);
    const origin = center(x, y);
    for (const offset of shape(p, flip)) occupied[origin + offset] = 1;
    items.push({ ...p, x: x / W, y: y / H, flip });
  }
  // Each tableau moves and reverses as a unit so a chase still reads as a
  // chase. Vary spacing and individual heights inside each group too.
  function group(x, y, positions) {
    const reverse = coin(),
      scale = between(0.98, 1.12) * (reverse ? -1 : 1);
    for (const [id, dx, dy] of positions)
      add(id, x + dx * scale, y + dy + between(-10, 10), reverse);
  }

  if (theme === "Mall") {
    // Compare real silhouette intersections when filling the concourses.
    function overlap(id, x, y, flip) {
      const offsets = shape(pool.get(id), flip);
      const origin = center(x, y);
      let hits = 0;
      for (const offset of offsets) hits += occupied[origin + offset];
      return hits / offsets.length;
    }
    stageMall({
      variant,
      pool,
      add,
      coin,
      between,
      overlap,
      draw: (list) => shuffle(list, random),
    });
    return { ...finish(), plate: variant };
  }
  if (theme === "School") {
    const aisles = stageSchool({
      pool,
      add,
      coin,
      between,
      draw: (list) => shuffle(list, random),
    });
    return { ...finish(), plate: variant, aisles };
  }
  let security, gate;
  if (park) {
    stagePark({
      ride: variant,
      pool,
      add,
      group,
      between,
      coin,
      draw: (list) => shuffle(list, random),
    });
  } else if (beach) {
    const ocean = (id, x, y) => add(id, mirror ? W - x : x, y);
    ocean("A1", between(55, 85), between(63, 96));
    ocean("A2", between(150, 182), between(48, 90));
    ocean("F13", between(42, 82), between(164, 211));
    // Keep vessels clear of the jetty and the rocks. Random gaps create
    // clusters without making two hulls occupy the same water.
    function channel(ids, start, end, level, spread) {
      const widths = ids.map((id) => pool.get(id).w);
      const gaps = Array.from(
        { length: ids.length + 1 },
        () => random() ** 2 + 0.05,
      );
      const unit =
        (end - start - widths.reduce((a, b) => a + b, 0)) /
        gaps.reduce((a, b) => a + b, 0);
      let x = start;
      ids.forEach((id, i) => {
        const p = pool.get(id);
        x += gaps[i] * unit;
        ocean(
          id,
          x + p.w / 2,
          Math.max(p.h / 2 + 3, level + between(-spread, spread)),
        );
        x += p.w;
      });
    }
    const boats = shuffle(
      [...pool.keys()].filter(
        (id) =>
          id[0] === "A" ||
          ["B1", "B2", "I1", "I2", "I3", "I4", "I6"].includes(id),
      ),
      random,
    );
    const swimmers = shuffle(
      [...pool.keys()].filter(
        (id) => /^B([3-9]|1[0-4])$/.test(id) || ["F16", "H1"].includes(id),
      ),
      random,
    );
    channel(boats.slice(0, 9), 255, 1850, 61, 8);
    channel(boats.slice(9, 20), 201, 2178, 176, 8);
    channel(swimmers.slice(0, 12), 118, 2190, 261, 8);
    for (const id of [...boats, ...swimmers]) pool.delete(id);
    const back = between(426, 497),
      front = between(701, 807),
      swap = coin();
    group(between(370, 1830), swap ? front : back, [
      ["G3", 0, 10],
      ["C17", -246, 9],
      ["C18", -125, -8],
      ["C19", 122, -15],
      ["C20", 242, 24],
      ["H3", -39, -86],
    ]);
    group(between(386, 1814), swap ? back : front, [
      ["D7", -265, -4],
      ["G5", -169, 12],
      ["D9", -64, -9],
      ["D13", 48, 13],
      ["D12", 184, -2],
    ]);
  } else {
    // Move the security and boarding signs with their respective queues.
    security = between(215, 558);
    gate = between(1650, 1980);
    if (coin()) [security, gate] = [gate, security];
    add("H10", between(859, 1120), between(109, 151), false);
    add("H11", between(1305, 1443), between(104, 148), false);
    const aisle = between(606, 823);
    group(between(578, 1622), aisle, [
      ["D1", -402, 7],
      ["D2", -277, -16],
      ["D3", -165, 20],
      ["D4", -55, -7],
      ["D6", 63, 19],
      ["D7", 187, 5],
      ["D8", 315, 2],
      ["D9", 451, -11],
    ]);
    add("H3", between(852, 1340), between(350, Math.min(aisle - 224, 495)));
    add("H1", security, between(345, 450));
    add(
      "H2",
      security + (security < W / 2 ? 1 : -1) * between(148, 190),
      between(358, 446),
    );
    add("H4", gate, between(348, 459));
  }

  const top = park ? 422 : beach ? 290 : 220;
  const clusters = Array.from({ length: 4 }, (_, i) => [
    between(90, 460) + i * 550,
    between(top + 80, 905),
  ]);
  shuffle(clusters, random);
  const clearings = Array.from({ length: 2 }, (_, i) => [
    between(150, 950) + i * 1100,
    between(top + 120, 850),
  ]);
  const special = park
    ? [...pool.keys()].filter(
        (id) => id.startsWith("B") || ["H1", "H3", "H4"].includes(id),
      )
    : beach
      ? ["G1", "G2", "C15", "G4"]
      : ["G20", "H5", "E6"];
  const count = park ? 156 : beach ? 152 : 172;
  const selected = shuffle(
    [...pool.keys()].filter((id) => !special.includes(id)),
    random,
  )
    .slice(0, count - items.length - special.length)
    .concat(special);
  const priority = (id) => {
    const p = pool.get(id);
    if (park) return id[0] === "B" ? 100000 : p.w * p.h;
    if (beach && foreground.has(id)) return 100000;
    if ((beach ? ["G2", "G4", "G6"] : ["H5"]).includes(id)) return 70000;
    if (desk(id) || (beach && id === "C15")) return 60000;
    return p.w * p.h;
  };
  selected.sort((a, b) => priority(b) - priority(a));

  // Seek a spot near a scene partner or a crowd center. Other actors are
  // scattered across the whole floor. Keep some patches intentionally quiet.
  function destination(id) {
    let partner;
    if (park) {
      const dest = parkDestination(id, items, clusters, coin);
      if (Array.isArray(dest)) return dest;
      partner = dest;
    } else if (
      (beach &&
        ["D18", "D19", "D20", "E13", "E14", "E15", "E16", "E17"].includes(
          id,
        )) ||
      (!beach && ["C14", "C15", "C16", "C17", "C19", "G8"].includes(id))
    )
      return clusters[0];
    else if (beach) {
      if (id === "G6" || id === "H12") return clusters[0];
      if (["C15", "C16", "H6", "H20"].includes(id)) partner = "G2";
      if (["D8", "H4", "F17", "F18"].includes(id)) partner = "G5";
      if (["D1", "D2"].includes(id)) partner = "G3";
    } else {
      if (id === "G20") partner = "D1";
      if (["E5", "E6", "I11"].includes(id)) partner = "H5";
      if (id[0] === "B" || ["I1", "I2", "I3", "I4", "I6", "G2"].includes(id))
        partner = "H1";
      if (["C6", "C7", "C18", "H8"].includes(id)) partner = "H4";
      if (["C1", "C10", "C20", "I7", "I8", "I15", "J21"].includes(id))
        partner = "H3";
    }
    const anchor = partner && items.find((p) => p.id === partner);
    if (anchor) return [anchor.x * W, anchor.y * H];
    return random() < 0.62
      ? clusters[Math.floor(random() * clusters.length)]
      : null;
  }

  for (const id of selected) {
    const p = pool.get(id),
      flip = coin(),
      offsets = shape(p, flip);
    const aim = destination(id);
    const edge = beach && foreground.has(id);
    const margin = Math.max(p.w / 2, desk(id) ? 52 : 0) + 3;
    const bottom = H - p.h / 2 - (desk(id) ? 43 : 3);
    const minY = beach
      ? top + p.h / 2 - 10
      : Math.max(302 - p.h / 2, top + p.h / 2);
    let best = Infinity,
      bx,
      by;
    for (let trial = 0; trial < 400; trial++) {
      const nearby = aim && trial < 32 && !edge;
      const x = nearby
        ? aim[0] + between(-280, 280)
        : between(margin, W - margin);
      const y = edge
        ? H - p.h / 2
        : nearby
          ? aim[1] + between(-180, 180)
          : between(minY, bottom);
      if (x < margin || x > W - margin || y < minY || (!edge && y > bottom))
        continue;
      let cost = aim
        ? ((x - aim[0]) ** 2 + (y - aim[1]) ** 2) / 180000
        : random() * 0.2;
      for (const [cx, cy] of clearings)
        cost +=
          Math.max(0, 1 - ((x - cx) / 234) ** 2 - ((y - cy) / 146) ** 2) * 4;
      // Avoid piling people in the dark palms in the two lower corners.
      if (beach && y > 705 && Math.min(x, W - x) < (y - 665) * 0.49)
        cost += 1.5;
      const origin = center(x, y);
      if (occupied[origin]) cost += 50;
      if (cost >= best) continue;
      let overlap = 0;
      // Stop checking as soon as this candidate cannot beat the best spot.
      const limit = ((best - cost) * offsets.length) / 45;
      for (let i = 0; i < offsets.length; i++) {
        if (occupied[origin + offsets[i]] && ++overlap >= limit) break;
      }
      cost += (overlap / offsets.length) * 45;
      if (cost < best) {
        best = cost;
        bx = x;
        by = y;
      }
      if (
        (trial >= 15 && best < 0.24) ||
        (trial >= 65 && best < 1.8) ||
        (trial >= 140 && best < 4)
      )
        break;
    }
    add(id, bx, by, flip);
  }
  return { ...finish(), ride: park ? variant : undefined };

  function finish() {
    items.sort((a, b) => (a.y - b.y) * H + (a.h - b.h) / 2);
    // Walk from foreground to background and measure how much of each
    // silhouette remains visible after all nearer sprites are in place.
    occupied.fill(0);
    let visibility = 1;
    const obscured = new Set();
    for (let i = items.length - 1; i >= 0; i--) {
      const p = items[i],
        origin = center(p.x * W, p.y * H);
      const offsets = shape(p, p.flip);
      let covered = 0;
      for (const offset of offsets) {
        covered += occupied[origin + offset] || 0;
        occupied[origin + offset] = 1;
      }
      const fraction = 1 - covered / offsets.length;
      visibility = Math.min(visibility, fraction);
      if (fraction < 0.92) obscured.add(p.id);
    }
    return { items, mirror, visibility, obscured };
  }
}
