// Stage and audience use the same 2200 x 1000 design grid as the TV.
// Every person owns their chair or instrument so the phone can show the
// complete silhouette even when the whole seating plan changes.
export function stageSchool({ pool, add, coin, between, draw }) {
  const pull = (pattern, n) =>
    draw([...pool.keys()].filter((id) => pattern.test(id))).slice(0, n);
  const place = (id, x, feet, flip) =>
    add(id, x, feet - pool.get(id).h / 2, flip);
  const reverse = coin();
  const chase = ["G5", "G3", "G2", "G4", "G1"];
  if (reverse) chase.reverse();
  const onStage = coin();

  // Give narrow groups less room between members, then divide up the rest
  // unevenly. A guest with a large instrument always gets its full width.
  function row(ids, left, right, baseline, jitter) {
    const widths = ids.map((id) => pool.get(id).w);
    const gaps = Array.from({ length: ids.length + 1 }, (_, i) =>
      chase.includes(ids[i - 1]) && chase.includes(ids[i])
        ? 0.12
        : 0.08 + between(0, 1) ** 2,
    );
    const slack = right - left - widths.reduce((a, b) => a + b, 0);
    const unit = slack / gaps.reduce((a, b) => a + b, 0);
    let x = left;
    ids.forEach((id, i) => {
      x += gaps[i] * unit;
      const dx = x + widths[i] / 2;
      const inChase = chase.includes(id);
      const y = baseline + between(-jitter, jitter) * (inChase ? 0.4 : 1);
      place(id, dx, y, inChase ? reverse : coin());
      x += widths[i];
    });
  }
  function insert(line, group) {
    const at = Math.floor(between(0, line.length + 1));
    line.splice(at, 0, ...group);
    return line;
  }

  // Band and talent acts trade sides. The conductor follows the band.
  const band = pull(/^E/, 16),
    talent = pull(/^F/, 16);
  const bandLeft = coin();
  const split = between(1010, 1190);
  const west = bandLeft ? band : talent,
    east = bandLeft ? talent : band;
  const n = split < 1100 ? 9 : 10;
  row(west.splice(0, n), 22, split - 12, 274, 10);
  row(east.splice(0, 19 - n), split + 12, 2178, 274, 10);
  const roaming = draw([
    ...pull(/^G([7-9]|1\d|2[0-4])$/, 14),
    ...pull(/^H/, 18),
  ]);
  insert(band, ["G6"]);
  const apron = [...west, ...east];
  row(insert(apron, onStage ? chase : roaming.splice(0, 5)), 15, 2185, 395, 13);

  // Airborne mischief surrounds the show banner without covering the title.
  const airborne = pull(/^I([1-9]|1[0-8])$/, 13);
  const first = coin() ? 6 : 7;
  row(airborne.splice(0, first), 12, 823, 106, 34);
  row(airborne, 1377, 2188, 106, 34);

  // Four banks of seats with changing widths. The two halves can move
  // independently, leaving a clear cross aisle for the chase.
  const audience = pull(/^[ABCD]/, 80);
  const aisles = [];
  for (const back of [false, true]) {
    const banks = draw([3, 5, 5, 7]);
    if (coin()) {
      banks[banks.indexOf(3)]++;
      banks[banks.indexOf(7)]--;
    }
    const pitch = between(88, 91);
    const gap = (2170 - pitch * 20) / 3;
    const start = back ? 889 : 551;
    let x = 15;
    for (const [index, count] of banks.entries()) {
      for (let seat = 0; seat < count; seat++) {
        const cx = x + pitch / 2;
        const curve = 10 * (1 - ((cx - 1100) / 1100) ** 2);
        for (let r = 0; r < 2; r++) {
          const id = audience.pop();
          const offset = (r - 0.5) * between(2, 10);
          place(
            id,
            cx + offset,
            start + curve + r * 96 + between(-2, 2),
            coin(),
          );
        }
        x += pitch;
      }
      if (index === 3) break;
      const mid = x + gap / 2;
      aisles.push(mid);
      for (let r = 0; r < 2; r++) {
        const id = roaming.pop();
        place(
          id,
          mid + between(-7, 7),
          start + 5 + r * 99 + between(-2, 2),
          coin(),
        );
      }
      x += gap;
    }
  }
  const hall = onStage ? roaming : insert(roaming, chase);
  const clutter = pull(/^I(19|2[0-4])$/, 5);
  for (const prop of clutter) {
    // Keep the goose and its pursuers together.
    const gaps = Array.from({ length: hall.length + 1 }, (_, i) => i).filter(
      (i) => !(chase.includes(hall[i]) && chase.includes(hall[i - 1])),
    );
    hall.splice(draw(gaps)[0], 0, prop);
  }
  row(hall, 10, 2190, 779, 9);
  return aisles;
}
