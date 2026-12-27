import sharp from "sharp";

// Reject a clip if the silhouette shrinks too far, or changes abruptly
// between adjacent frames (including the loop seam).
export async function stableClip(file) {
  const { data, info } = await sharp(file, { animated: true })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const bytes = info.width * info.pageHeight * 4;
  let min = Infinity,
    max = 0,
    jump = 0;
  for (let frame = 0; frame < info.pages; frame++) {
    let area = 0,
      difference = 0;
    const next = (frame + 1) % info.pages;
    for (let offset = 3; offset < bytes; offset += 4) {
      const alpha = data[frame * bytes + offset];
      area += alpha;
      difference += Math.abs(alpha - data[next * bytes + offset]);
    }
    min = Math.min(min, area);
    max = Math.max(max, area);
    jump = Math.max(jump, difference);
  }
  return max > 0 && min >= 0.75 * max && jump <= 0.38 * max;
}
