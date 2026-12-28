// Bake three floor plans from one atrium and the twelve stores in two sheets.
// node scripts/mall-plates.js /path/to/originals
import sharp from "sharp";
import { join } from "node:path";
import {
  malls,
  storefronts,
  shopNames,
  floorHeight,
  atriumWidth,
} from "../src/mall/architecture.js";

const root = process.argv[2];
const scale = 1.5;
const px = (n) => Math.round(n * scale);
const ink = "#272237";
const swatches = ["#fff2c7", "#dbf5f6", "#ffeee7"];
const stores = [];
for (const sheet of ["shops", "court"]) {
  const file = join(root, sheet + ".png");
  const { width, height } = await sharp(file).metadata();
  for (let i = 0; i < 6; i++) {
    stores.push(
      sharp(file).extract({
        left: Math.round(((i % 2) * width) / 2) + 4,
        top: Math.round((Math.floor(i / 2) * height) / 3) + 4,
        width: Math.floor(width / 2) - 8,
        height: Math.floor(height / 3) - 8,
      }),
    );
  }
}

function facade({ shop, x, y, w }) {
  const color = shopNames[shop][1];
  const shade = swatches[shop % 3];
  const awning = Array.from({ length: 16 }, (_, i) => {
    const a = w / 16;
    return `<path d="M${i * a} 50 h${a}v6q${-a / 2} 16 ${-a} 0Z" fill="${i % 2 ? shade : color}" stroke="${ink}" stroke-width="1.4"/>`;
  }).join("");
  return `<g transform="translate(${x} ${y})">
 <path d="M0 202H${w}" stroke="${ink}" stroke-width="3"/>
 <rect y="3" width="${w}" height="49" fill="${color}" stroke="${ink}" stroke-width="4"/>
 <path d="M2 7H${w - 2}" stroke="#fff8dc" stroke-width="3" opacity=".6"/>
 <path d="M1 48H${w - 1}" stroke="#3b193a" stroke-width="5" opacity=".4"/>
 ${awning}
 <path d="M0 65V205M${w} 65V205" stroke="${ink}" stroke-width="18"/>
 <path d="M0 65V205M${w} 65V205" stroke="#ffddaa" stroke-width="13"/>
 <path d="M3 65V205M${w + 3} 65V205" stroke="#cc805b" stroke-width="4"/>
 <path d="M${w * 0.22} 67l-58 134h35l59 -134Zm54 0l-58 134h12l58 -134Z" fill="white" opacity=".12"/>
 </g>`;
}

function concourse(x, w, lower) {
  const palette = lower
    ? ["#ffedc0", "#fcdfa9", "#efbe89"]
    : ["#dbf1e9", "#c9eae8", "#acd3d1"];
  const stripe = lower ? "#ed8262" : "#3faabe";
  const slabs = Array.from(
    { length: 8 },
    (_, i) =>
      `<path d="M${(i * w) / 8} 210V470" stroke="${palette[2]}" stroke-width="1.5"/>`,
  ).join("");
  const rail = Array.from(
    { length: Math.floor(w / 110) },
    (_, i) =>
      `<path d="M${45 + i * 110} 431V469" stroke="${ink}" stroke-width="7"/><circle cx="${45 + i * 110}" cy="433" r="6" stroke="${ink}" fill="#ffbd34" stroke-width="2"/>`,
  ).join("");
  return `<g transform="translate(${x} ${lower ? floorHeight : 0})">
 <rect y="181" width="${w}" height="315" fill="${palette[0]}"/>
 <path d="M0 206h${w}v16H0zM0 305h${w}v51H0z" fill="${palette[1]}"/>
 <path d="M0 206H${w}M0 259H${w}M0 311H${w}M0 363H${w}M0 415H${w}M0 468H${w}" stroke="${palette[2]}" stroke-width="1.5" fill="none"/>
 ${slabs}
 <path d="M0 229H${w}M0 237H${w}" stroke="${stripe}" stroke-width="4" opacity=".55"/>
 ${
   lower
     ? ""
     : `<rect y="432" width="${w}" height="36" fill="#80def1" opacity=".45"/>
 ${rail}
 <path d="M0 432H${w}" stroke="${ink}" stroke-width="7"/>
 <path d="M0 431H${w}" stroke="#ffdd73" stroke-width="3"/>
 <path d="M0 467h${w}v41H0Z" fill="#266482" stroke="${ink}" stroke-width="4"/>
 <path d="M0 473H${w}" stroke="#4ed2ce" stroke-width="8"/>
 <path d="M0 502H${w}" stroke="#163458" stroke-width="8"/>
 <path d="M0 491H${w}" stroke="#fff1a8" stroke-width="6" stroke-dasharray="22 28" stroke-linecap="round"/>`
 }
 </g>`;
}

for (const [name, mall] of Object.entries(malls)) {
  const panels = storefronts(mall);
  const { left } = mall,
    right = left + atriumWidth;
  const atrium = await sharp(join(root, "atrium.png"))
    .resize(px(atriumWidth), px(1000), { fit: "fill" })
    .png()
    .toBuffer();
  const svg = (markup) =>
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="3300" height="1500" viewBox="0 0 2200 1000">${markup}</svg>`,
    );
  const layers = [
    { input: atrium, left: px(left), top: 0 },
    {
      input: svg(
        [false, true]
          .map(
            (lower) =>
              concourse(0, left, lower) + concourse(right, 2200 - right, lower),
          )
          .join(""),
      ),
    },
  ];
  for (const { shop, x, y, w } of panels) {
    const input = await stores[shop]
      .clone()
      .resize(px(x + w) - px(x), px(158), { fit: "fill" })
      .png()
      .toBuffer();
    layers.push({ input, left: px(x), top: px(y + 45) });
  }
  layers.push({
    input: svg(
      panels.map(facade).join("") +
        `<path d="M${left} 0v1000M${right} 0v1000" stroke="#31203a" stroke-width="8"/>
 <path d="M${left} 0v1000M${right} 0v1000" stroke="#ffcb77" stroke-width="4"/>`,
    ),
  });
  await sharp({
    create: { width: 3300, height: 1500, channels: 3, background: "#ffedc0" },
  })
    .composite(layers)
    .webp({ quality: 90, smartSubsample: true })
    .toFile("public/mall/" + name + ".webp");
}
