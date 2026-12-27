// Bake the scenery once, sharing the exact car paths with the game server.
// node scripts/park-plates.js <directory containing the three original PNGs>
import sharp from "sharp";
import { tracks } from "../src/park/coasters.js";

const ink = "#32273a";
const schemes = {
  comet: ["#ef3b32", "#ffcb34", "#45778d", "#91c4c2"],
  rush: ["#b72f24", "#ffb321", "#b26a40", "#efa956"],
  serpent: ["#008797", "#52e4d0", "#46509e", "#a7b4d2"],
};
const line = (d, color, w) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}"/>`;
const beam = (d, color, w) => line(d, ink, w + 3) + line(d, color, w);
const dot = (x, y, r, fill) =>
  `<circle cx="${x}" cy="${y}" r="${r}" stroke="${ink}" stroke-width="1.6" fill="${fill}"/>`;
const xy = ({ x, y, angle }, offset = 0) =>
  [x - Math.sin(angle) * offset, y + Math.cos(angle) * offset]
    .map((v) => v.toFixed(2))
    .join(" ");

function draw(name, { points, spans }) {
  const [rail, trim, steel, light] = schemes[name];
  const timber = name === "rush";
  let supports = "",
    track = "";
  for (const section of spans) {
    const path = points.slice(
      Math.round(section.from),
      Math.round(section.to) + 1,
    );
    const curve = (offset) =>
      "M" +
      path
        .filter((_, i) => !(i % 3) || i === path.length - 1)
        .map((p) => xy(p, offset))
        .join("L");
    // Trestles extend down to the midway. The loops have open centers.
    let last;
    const gap = timber ? 73 : 137;
    for (const p of path) {
      if (section.loop || (last && p.x - last.x < gap)) continue;
      const x = p.x,
        y = p.y + 10,
        b = 439;
      if (last && timber) {
        const tiers = Math.ceil((b - Math.max(y, last.y)) / 79);
        for (let j = 0; j < tiers; j++) {
          const h = (b - Math.max(y, last.y)) / tiers;
          const l = last.x,
            top = b - h * (j + 1),
            bottom = top + h;
          supports += beam(
            `M${l} ${top}L${x} ${bottom}M${x} ${top}L${l} ${bottom}`,
            steel,
            4,
          );
          supports += beam(`M${l - 4} ${top}H${x + 4}`, light, 5);
        }
      }
      last = { x, y };
      if (y > 405) continue;
      const dx = Math.min((b - y) * 0.28, 61);
      if (!timber) {
        supports += beam(`M${x - dx} ${b}L${x} ${y}L${x + dx} ${b}`, steel, 10);
        supports += line(
          `M${x - dx - 2} ${b}L${x - 2} ${y}L${x + dx - 2} ${b}`,
          light,
          3,
        );
        if (b - y > 140)
          supports += beam(
            `M${x - dx * 0.57} ${y + (b - y) * 0.57}h${dx * 1.14}`,
            light,
            6,
          );
      } else {
        supports +=
          beam(`M${x} ${y}V${b}`, steel, 10) +
          line(`M${x - 2} ${y}V${b}`, light, 4);
      }
      for (const base of timber ? [x] : [x - dx, x + dx])
        supports += `<path d="M${base - 12} 445l4 -18h16l4 18Z" fill="#e1caac" stroke="${ink}" stroke-width="2"/>`;
    }
    // Two rails tied with a zigzag truss, steel edges and inset fairground lights.
    track += line(curve(11), ink, 23) + line(curve(11), rail, 19);
    let ties = "";
    for (let i = 0; i < path.length - 24; i += 24) {
      ties +=
        "M" +
        xy(path[i], 4) +
        "L" +
        xy(path[i + 12], 18) +
        "L" +
        xy(path[i + 24], 4);
    }
    track += line(ties, ink, 4.6) + line(ties, trim, 2.7);
    track +=
      beam(curve(20), rail, 5) +
      beam(curve(2), trim, 6) +
      line(curve(1), "#fff0a8", 2);
    for (let i = 12; i < path.length; i += 48) {
      const [x, y] = xy(path[i], 12).split(" ");
      track += dot(x, y, 3.6, "#fff9c2");
    }
  }
  // Draped strings of pennants in the gaps under the track.
  let bunting = "";
  for (let i = 0; i < 6; i++) {
    const x = -40 + i * 394,
      y = 324;
    bunting += beam(`M${x} 438V317`, light, 5) + dot(x, 316, 6, trim);
    bunting += line(`M${x} ${y}q197 92 394 0`, ink, 2);
    for (let j = 1; j < 12; j++) {
      const t = j / 12,
        shade = [rail, "#ffb52c", "#fff7ce", "#e83f45", "#1ea893"][(i + j) % 5];
      bunting += `<path transform="translate(${x + t * 394} ${y + 184 * t * (1 - t)}) rotate(${25 - 50 * t})" d="M-12 0L1 26L12 0Z" stroke="${ink}" stroke-width="1.6" fill="${shade}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="3300" height="1500" viewBox="0 0 2200 1000" stroke-linejoin="round" stroke-linecap="round">${supports}${bunting}${track}</svg>`;
}
for (const [name, data] of Object.entries(tracks)) {
  const base = await sharp(process.argv[2] + "/" + name + ".png")
    .resize(3300, 1500, { fit: "fill" })
    .toBuffer();
  await sharp(base)
    .composite([{ input: Buffer.from(draw(name, data)) }])
    .webp({ quality: 91, smartSubsample: true })
    .toFile("public/park/" + name + ".webp");
}
