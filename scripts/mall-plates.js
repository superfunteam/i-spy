// Bake the hand-lettered storefronts and common marble floors once per mall.
// node scripts/mall-plates.js /path/to/originals
import sharp from "sharp";
import { join } from "node:path";
import {
  malls,
  storefronts,
  floorHeight,
  atriumWidth,
  shopHeight,
  galleryEdge,
} from "../src/mall/architecture.js";

const root = process.argv[2];
const px = (n) => Math.round(n * 1.5);

async function panels(sheet, columns, rows) {
  const image = sharp(join(root, sheet + ".png"));
  const { width, height } = await image.metadata();
  return Array.from({ length: columns * rows }, (_, i) =>
    image.clone().extract({
      left: Math.round(((i % columns) * width) / columns) + 3,
      top: Math.round((Math.floor(i / columns) * height) / rows) + 4,
      width: Math.floor(width / columns) - 6,
      height: Math.floor(height / rows) - 8,
    }),
  );
}
const stores = [
  ...(await panels("shops", 2, 3)),
  ...(await panels("court", 2, 3)),
];
const arcades = await panels("arcade", 1, 4);

// A single perspective grid runs the full length of each gallery. Linework
// grows fainter away from the wall to leave clear space behind the cast.
function marble(y, base, seam, inlay) {
  const tiles = Array.from({ length: 30 }, (_, i) => {
    const x = (i - 15) * 90;
    return '<path d="M' + (1100 + x) + " 0 l" + x * 0.15 + ' 355"/>';
  }).join("");
  return `<g transform="translate(0 ${y + shopHeight})">
 <rect width="2200" height="355" fill="${base}"/>
 <path d="M0 0h2200v22H0Z" fill="${seam}" opacity=".27"/>
 <g fill="none" stroke="${seam}" stroke-width="1.3" opacity=".65">
 ${tiles}<path d="M0 22H2200M0 66H2200M0 116H2200M0 173H2200M0 236H2200M0 308H2200"/>
 </g>
 <path d="M0 4H2200" stroke="#765843" stroke-width="7" opacity=".23"/>
 <path d="M0 16H2200M0 23H2200M0 283H2200M0 290H2200" stroke="${inlay}" stroke-width="2.5" opacity=".58"/>
 <path d="M0 0H2200" stroke="#744339" stroke-width="2"/>
 </g>`;
}

function railing() {
  const posts = Array.from(
    { length: 21 },
    (_, i) => `
  <g transform="translate(${i * 110})">
  <path d="M-3 1h6v35h-6Z M-7 33h14v5h-14Z" fill="#f2c275"/>
  <circle r="5" fill="#ffe695"/>
  <path d="M10 3h14L9 31H-5Z M30 3h5L20 31h-5Z" fill="#fff" stroke="none" opacity=".55"/>
  </g>`,
  ).join("");
  return `<g transform="translate(0 ${galleryEdge})" stroke="#503b44" stroke-width="1.8">
 <rect width="2200" height="35" fill="#b3dfda"/>
 ${posts}
 <path d="M0 0H2200" stroke-width="8"/><path d="M0 -1H2200" stroke="#f5be69" stroke-width="4"/>
 <path d="M0 35H2200V61H0Z" fill="#f3b188"/>
 <path d="M0 42H2200M0 53H2200" stroke="#ae624a" stroke-width="3"/>
 <path d="M0 38H2200M0 45H2200" stroke="#fff3bf" stroke-width="4"/>
 <path d="M0 57H2200" stroke="#895340" stroke-width="6"/>
 </g>`;
}
const svg =
  Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="3300" height="1500" viewBox="0 0 2200 1000">
${marble(0, "#fff3d8", "#edccaa", "#d89168")}
${marble(floorHeight, "#e3f4ec", "#a7d4ca", "#66bdb0")}
${railing()}
</svg>`);
for (const [name, mall] of Object.entries(malls)) {
  const layers = [];
  async function panel(sheet, x, y, w) {
    const input = await sheet
      .clone()
      .resize(px(x + w) - px(x), px(shopHeight), { fit: "fill" })
      .png()
      .toBuffer();
    layers.push({ input, left: px(x), top: px(y) });
  }
  for (const { shop, x, y, w } of storefronts(mall))
    await panel(stores[shop], x, y, w);
  await panel(arcades[mall.skylight], mall.left, 0, atriumWidth);
  await panel(arcades[3], mall.left, floorHeight, atriumWidth);
  layers.push({ input: svg });
  await sharp({
    create: { width: 3300, height: 1500, channels: 3, background: "#fff0cd" },
  })
    .composite(layers)
    .webp({ quality: 91, smartSubsample: true })
    .toFile("public/mall/" + name + ".webp");
}
