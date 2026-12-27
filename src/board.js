import { scenePieces } from "./illustrations.js";
import { illustrations } from "./themes.js";
import animated from "./animated.json" with { type: "json" };

// Keep the clip count bounded even in Chaos. Identical WebPs play in sync,
// so limit repetitions and distribute them across the board. The same board
// always gets the same allocation after a reconnect.
export function motionSlots(items, enabled) {
  const result = new Set();
  if (!enabled) return result;
  const counts = new Map();
  const order = items.map((p, index) => ({
    index,
    id: p.id,
    rank: (p.x * 137 + p.y * 43) % 1,
  }));
  order.sort((a, b) => a.rank - b.rank);
  for (const { index, id } of order) {
    if (!animated.includes(id)) continue;
    const used = counts.get(id) || 0;
    if (used >= 3 || (!used && counts.size >= 12)) continue;
    counts.set(id, used + 1);
    result.add(index);
  }
  return result;
}

export function culprit(id) {
  return `<span class="suspect"><img draggable="false" alt="" src="/emoji/${id}.webp"><img class="puff" draggable="false" alt="" src="/emoji/puff.svg"></span>`;
}

export function pieces(board, enabled) {
  if (illustrations[board.theme]) return scenePieces(board);
  const motion = motionSlots(board.items, enabled);
  return board.items
    .map((p, index) => {
      if (p.suspect)
        return `<span class="piece answer farter" style="left:${p.x * 100}%;top:${p.y * 100}%">${culprit(p.suspect)}</span>`;
      const src = "/emoji/" + p.id + (motion.has(index) ? "-a" : "") + ".webp";
      return `<img draggable="false" alt="" class="piece ${p.id === board.target ? "answer" : ""}" style="left:${p.x * 100}%;top:${p.y * 100}%;--rot:${p.angle}deg;--scale:${p.size / 100}" src="${src}">`;
    })
    .join("");
}
