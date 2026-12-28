// Usage: node scripts/school-plates.js /path/to/originals
// Bake the fixed auditorium into the backdrop. Carpet runners, stairs and
// shadows move with the actual seats and actors in the browser.
import sharp from "sharp";
import { illustrations } from "../src/themes.js";
import { join } from "node:path";
const floor = `<svg xmlns="http://www.w3.org/2000/svg" width="3300" height="1500" viewBox="0 0 2200 1000">
<defs>
 <pattern id="tiles" width="160" height="100" patternUnits="userSpaceOnUse">
  <rect width="160" height="100" fill="#c3ded4"/>
  <path d="M0 0H80V50H160V100H80V50H0Z" fill="#b2d5cb"/>
  <path d="M0 0H160M0 50H160M0 0V100M80 0V100" stroke="#8fb8b3" fill="none" stroke-width="1.4"/>
  <path d="M80 44l9 6 -9 6 -9 -6z" fill="#83aca9"/>
 </pattern>
 <pattern id="lamps" width="100" height="40" patternUnits="userSpaceOnUse" y="414">
  <rect width="100" height="40" fill="#8d3930"/>
  <path d="M3 6H97V34H3Z" fill="#c76333" stroke="#612939" stroke-width="2"/>
  <path d="M8 11H92" stroke="#f49b4c" stroke-width="3"/>
  <path d="M13 20h74" stroke="#964631" stroke-width="3"/>
  <ellipse cx="50" cy="21" rx="14" ry="13" fill="#472337"/>
  <circle cx="50" cy="19" r="10" fill="#ffc935"/>
  <circle cx="50" cy="17" r="7" fill="#fff9be"/>
 </pattern>
</defs>
<rect y="438" width="2200" height="562" fill="url(#tiles)"/>
<rect y="450" width="2200" height="12" fill="#413047" opacity=".22"/>
<rect x="-5" y="414" width="2210" height="39" fill="url(#lamps)" stroke="#431e36" stroke-width="3"/>
<path d="M0 409h2200v9H0" stroke="#4a2633" fill="#ffa531" stroke-width="3"/>
<path d="M0 411h2200" stroke="#ffed94" stroke-width="3"/>
</svg>`;

for (const name of illustrations.School.plates) {
  const stage = await sharp(join(process.argv[2], name + ".png"))
    .resize(3300, 620, { fit: "fill" })
    .toBuffer();
  await sharp({
    create: { width: 3300, height: 1500, channels: 3, background: "#c4dfd5" },
  })
    .composite([
      { input: stage, top: 0, left: 0 },
      { input: Buffer.from(floor) },
    ])
    .webp({ quality: 91, smartSubsample: true })
    .toFile("public/school/" + name + ".webp");
}
