import sharp from "sharp";
import { stableClip } from "./motion.js";
import { unlinkSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { themes } from "../src/themes.js";
const queue = Object.values(themes).flat(),
  animated = [];
async function fetchEmoji() {
  while (queue.length) {
    const id = queue.shift();
    for (const ext of ["png", "webp"]) {
      const motion = ext === "webp";
      let bytes;
      try {
        bytes = execFileSync(
          "curl",
          [
            "-fsL",
            "--retry",
            "2",
            "https://fonts.gstatic.com/s/e/notoemoji/latest/" +
              id +
              "/512." +
              ext,
          ],
          { maxBuffer: 12000000, stdio: ["ignore", "pipe", "ignore"] },
        );
      } catch {
        if (!motion) console.error("Missing", id);
        continue;
      }
      const asset = sharp(bytes, { animated: motion });
      if (motion && !((await asset.metadata()).pages > 1)) continue;
      await asset
        .resize(motion ? 96 : 144)
        .webp({ quality: 86, effort: 2, loop: 0 })
        .toFile("public/emoji/" + id + (motion ? "-a" : "") + ".webp");
      if (motion) {
        const file = "public/emoji/" + id + "-a.webp";
        if (await stableClip(file)) animated.push(id);
        else unlinkSync(file);
      }
    }
  }
}
await Promise.all(Array.from({ length: 4 }, fetchEmoji));
writeFileSync("src/animated.json", JSON.stringify(animated.sort()));
console.log("Animations", animated.length);
