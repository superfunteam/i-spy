// Scoring and the scramble indicator must agree on the entire hit area.
export function hitsTarget(zone, player) {
  if (zone.mask) return silhouetteHit(zone, player);
  const dx = (player.x - zone.x) * zone.cols;
  const dy = (player.y - zone.y) * zone.rows;
  // The gas cloud also counts, just below and to the right of its owner.
  return (
    Math.hypot(dx, dy) <= 0.54 ||
    (!!zone.puff && Math.hypot(dx - 0.28, dy - 0.24) <= 0.43)
  );
}

// Use the visible silhouette, including extended arms and props. Allow a little
// slack for thumb aiming, and always accept the center of a hollow silhouette.
function silhouetteHit({ x, y, w, h, flip, angle = 0, mask }, player) {
  const u = (player.x - x) * 2200,
    v = (player.y - y) * 1000;
  const rad = (angle * Math.PI) / 180;
  const dx = (u * Math.cos(rad) + v * Math.sin(rad)) * (flip ? -1 : 1);
  const dy = v * Math.cos(rad) - u * Math.sin(rad);
  if (Math.hypot(dx, dy) <= 19) return true;
  for (let row = 0; row < 16; row++) {
    const ry = dy - ((row + 0.5) / 16 - 0.5) * h;
    if (Math.abs(ry) > 14) continue;
    for (let col = 0; col < 16; col++) {
      if (!(mask[row] & (1 << col))) continue;
      const rx = dx - ((col + 0.5) / 16 - 0.5) * w;
      if (rx * rx + ry * ry <= 14 * 14) return true;
    }
  }
  return false;
}

// Aim is normalized to the board. Account for the TV's actual aspect ratio
// so diagonal bearings on the phone point in the same direction on the TV.
export function bearing(zone, aim) {
  const { aspect } = zone;
  const dx = (zone.x - aim.x) * aspect;
  const dy = zone.y - aim.y;
  const distance = Math.hypot(dx, dy) / Math.hypot(aspect, 1);
  const locked = hitsTarget(zone, aim);
  return {
    angle: Math.atan2(dy, dx),
    away: locked ? 0 : Math.max(1, Math.round(distance * 100)),
    locked,
  };
}
