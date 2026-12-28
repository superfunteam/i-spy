// Import a transparent character sheet. Identify connected ink regions before
// splitting so outstretched hands and surfboards can cross a cell boundary.
// Example: node scripts/split-scene.js beach party /path/to/party.png
import sharp from "sharp";
import { readFileSync } from "node:fs";
const [, , scene, name, file] = process.argv;
if (!["airport", "beach", "park", "school", "mall"].includes(scene))
  throw Error(
    "Usage: node scripts/split-scene.js airport|beach|park|school|mall sheet file",
  );
const plan = readFileSync("src/" + scene + "/plan.txt", "utf8");
const sections = [...plan.matchAll(/\[(\w+) (\d+) (\d+)\]/g)];
const idx = sections.findIndex((m) => m[1] === name);
if (idx < 0) throw Error("Unknown sheet");
const [, , columns, rows] = sections[idx];
const {
  data,
  info: { width: w, height: h },
} = await sharp(file).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const labels = new Uint16Array(w * h);
const buckets = Array.from({ length: columns * rows }, () => ({
  l: w,
  t: h,
  r: 0,
  b: 0,
}));
const seen = new Uint8Array(w * h);
const queue = new Uint32Array(w * h);
const alpha = (i) => data[i * 4 + 3];
const cell = (x, y) =>
  Math.min(+columns - 1, Math.floor((x * columns) / w)) +
  Math.min(+rows - 1, Math.floor((y * rows) / h)) * columns;
const ink = (i, id) => {
  labels[i] = id + 1;
  const x = i % w,
    y = Math.floor(i / w),
    b = buckets[id];
  b.l = Math.min(b.l, x);
  b.t = Math.min(b.t, y);
  b.r = Math.max(b.r, x);
  b.b = Math.max(b.b, y);
};
for (let p = 0; p < w * h; p++) {
  if (seen[p] || alpha(p) < 95) continue;
  let n = 1,
    l = w,
    t = h,
    r = 0,
    b = 0;
  queue[0] = p;
  seen[p] = 1;
  for (let k = 0; k < n; k++) {
    const j = queue[k],
      x = j % w,
      y = Math.floor(j / w);
    l = Math.min(l, x);
    t = Math.min(t, y);
    r = Math.max(r, x);
    b = Math.max(b, y);
    for (const v of [j - w, j + w, j - 1, j + 1]) {
      if (
        v < 0 ||
        v >= w * h ||
        seen[v] ||
        Math.abs((v % w) - x) > 1 ||
        alpha(v) < 95
      )
        continue;
      seen[v] = 1;
      queue[n++] = v;
    }
  }
  if (n < 42) continue;
  const id = cell((l + r) / 2, (t + b) / 2);
  const merged = r - l > (w / columns) * 1.12 || b - t > (h / rows) * 1.13;
  if (merged) console.log("Review", name, id + 1, [l, t, r, b]);
  for (let k = 0; k < n; k++) {
    const i = queue[k];
    ink(i, merged ? cell(i % w, Math.floor(i / w)) : id);
  }
}
// Recover antialiasing along the cut edges.
for (let i = 0; i < labels.length; i++) {
  if (labels[i] || alpha(i) < 12) continue;
  const adj = [i - w, i + w, i - 1, i + 1].find(
    (j) => labels[j] && alpha(j) >= 95,
  );
  if (adj !== undefined) ink(i, labels[adj] - 1);
}
for (const [i, { l, t, r, b }] of buckets.entries()) {
  const width = r - l + 1,
    height = b - t + 1;
  const key = String.fromCharCode(idx + 65) + (i + 1);
  if (width < 40 || height < 40) {
    console.log("Missing", key);
    continue;
  }
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const j = (y + t) * w + x + l;
      if (labels[j] === i + 1)
        pixels.writeUInt32LE(data.readUInt32LE(j * 4), (y * width + x) * 4);
    }
  await sharp(pixels, { raw: { width, height, channels: 4 } })
    .webp({ quality: 94, alphaQuality: 95 })
    .toFile("public/" + scene + "/" + key + ".webp");
}
