// Compile the stage directions into TV sprites, geometry and small hit masks.
// Run after changing a placement or replacing a transparent cutout.
import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
const name = process.argv[2];
if (!["airport", "beach"].includes(name))
  throw Error("Usage: node scripts/map-scene.js airport|beach");
const dir = "src/" + name + "/";
const root = "public/" + name + "/",
  W = 2200,
  H = 1000,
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
  const [x, y, mw, mh] = line.split(" | ")[0].split(" ").map(Number);
  const img = sharp(root + id + ".webp");
  const { width, height } = await img.metadata();
  const scale = Math.min(mw / width, mh / height);
  const w = Math.round(width * scale),
    h = Math.round(height * scale);
  const left = Math.round(x - w / 2),
    top = Math.round(y - h / 2);
  const { data } = await img
    .clone()
    .resize(w, h, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  art.push({ id, x, y, w, h, left, top, data, img });
}
art.sort((a, b) => a.top + a.h - b.top - b.h);
const owner = new Uint8Array(W * H);
for (const [i, p] of art.entries()) {
  let total = 0;
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      if (p.data[(y * p.w + x) * 4 + 3] < 128) continue;
      total++;
      const u = p.left + x,
        v = p.top + y;
      if (u >= 0 && v >= 0 && u < W && v < H) owner[v * W + u] = i + 1;
    }
  p.total = total;
}
const hidden = [];
for (const [i, p] of art.entries()) {
  let visible = 0;
  const rows = Array(16).fill(0);
  for (let y = 0; y < p.h; y++)
    for (let x = 0; x < p.w; x++) {
      const u = p.left + x,
        v = p.top + y;
      if (u < 0 || v < 0 || u >= W || v >= H || owner[v * W + u] !== i + 1)
        continue;
      visible++;
      rows[Math.floor((y * 16) / p.h)] |= 1 << Math.floor((x * 16) / p.w);
    }
  masks[p.id] = rows;
  if (!p.total || visible / p.total < 0.82) hidden.push(p.id);
  if (visible / p.total < 0.93)
    console.log(p.id, Math.round((100 * visible) / p.total) + "%");
}
if (hidden.length) throw Error("Too much hidden: " + hidden.join(", "));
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
const items = art.map(({ id, x, y, w, h, ax, ay }) => ({
  id,
  x: x / W,
  y: y / H,
  w,
  h,
  ax,
  ay,
}));
writeFileSync(
  dir + "scene.json",
  JSON.stringify({ atlasWidth, atlasHeight, items }, null, 2) + "\n",
);
writeFileSync(dir + "masks.json", JSON.stringify(masks) + "\n");
