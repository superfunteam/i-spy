// Compile every possible clue into the TV texture and an unoccluded hit mask.
// Positions, depth order and mirroring are decided once per round on the server.
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
const name = process.argv[2];
if (!["airport", "beach", "park", "school", "mall"].includes(name))
  throw Error(
    "Usage: node scripts/map-scene.js airport|beach|park|school|mall",
  );
const dir = "src/" + name + "/";
const root = "public/" + name + "/",
  atlasWidth = 3072;
const art = [],
  parts = [],
  masks = {};
let sheet = 64,
  n = 0;
for (const line of readFileSync(dir + "plan.txt", "utf8").split("\n")) {
  if (line.startsWith("[")) {
    sheet++;
    n = 0;
    continue;
  }
  if (!line.includes("|") || line.startsWith("#")) continue;
  const id = String.fromCharCode(sheet) + ++n;
  const [, , mw, mh] = line.split(" | ")[0].split(" ").map(Number);
  const img = sharp(root + id + ".webp");
  const { width, height } = await img.metadata();
  const scale = Math.min(mw / width, mh / height);
  const w = Math.round(width * scale),
    h = Math.round(height * scale);
  const { data } = await img
    .clone()
    .resize(w, h, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  art.push({ id, w, h, img });
  const rows = Array(16).fill(0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] >= 128)
        rows[Math.floor((y * 16) / h)] |= 1 << Math.floor((x * 16) / w);
    }
  if (!rows.some(Boolean)) throw Error("Empty cutout: " + id);
  masks[id] = rows;
}
let ax = 4,
  ay = 4,
  line = 0;
for (const p of [...art].sort((a, b) => b.h - a.h)) {
  const width = p.w * 2,
    height = p.h * 2;
  if (ax + width + 4 > atlasWidth) {
    ay += line + 8;
    ax = 4;
    line = 0;
  }
  parts.push({
    input: await p.img
      .clone()
      .resize(width, height, { fit: "fill" })
      .png()
      .toBuffer(),
    left: ax,
    top: ay,
  });
  p.ax = ax;
  p.ay = ay;
  ax += width + 8;
  line = Math.max(line, height);
}
const atlasHeight = ay + line + 4;
await sharp({
  create: {
    width: atlasWidth,
    height: atlasHeight,
    channels: 4,
    background: "#0000",
  },
})
  .composite(parts)
  .webp({ quality: 87 })
  .toFile(root + "cast.webp");
const items = art.map(({ id, w, h, ax, ay }) => ({ id, w, h, ax, ay }));
writeFileSync(
  dir + "scene.json",
  JSON.stringify({ atlasWidth, atlasHeight, items }, null, 2) + "\n",
);
writeFileSync(dir + "masks.json", JSON.stringify(masks) + "\n");
