import { mallGround } from "./mall/ground.js";
import { schoolGround } from "./school/ground.js";
// All scenery lives in the same 2200 × 1000 coordinate system as the cast.
function beachGround(items) {
  const net = items.find((p) => p.id === "G3");
  const colors = {
    C14: "#ec5458",
    E6: "#38a9c1",
    E7: "#ffb725",
    F3: "#fa7356",
    E12: "#85bd55",
    E14: "#4d9dde",
    E19: "#f96853",
    E20: "#2cc5b6",
  };
  const towels = items
    .filter((p) => colors[p.id])
    .map((p) => [
      p.x * 2200,
      p.y * 1000 + p.h * 0.3,
      p.w * 1.25,
      p.h * 0.48,
      p.flip ? 10 : -10,
      colors[p.id],
    ])
    .map(
      ([
        x,
        y,
        w,
        h,
        angle,
        fill,
      ]) => `<g transform="translate(${x} ${y}) rotate(${angle}) skewX(-20)">
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="4" fill="${fill}" stroke="#743022" stroke-width="2"/>
    <path d="M${10 - w / 2} ${-h / 2}v${h} M${w / 2 - 10} ${-h / 2}v${h}" stroke="ivory" stroke-width="7"/></g>`,
    )
    .join("");
  const shadows = items
    .filter(
      (p) =>
        p.y > 0.29 &&
        ![
          "H3",
          "H17",
          "F17",
          "F18",
          "F19",
          "I18",
          "F20",
          "C4",
          "D6",
          "D4",
          "F9",
        ].includes(p.id),
    )
    .map(
      (p) =>
        `<ellipse cx="${p.x * 2200 + 6}" cy="${p.y * 1000 + p.h * 0.46}" rx="${p.w * 0.45}" ry="${p.h * 0.077}"/>`,
    )
    .join("");
  return `<svg class="ground" viewBox="0 0 2200 1000" preserveAspectRatio="none" aria-hidden="true">
    <path transform="translate(${net.x * 2200} ${net.y * 1000}) scale(${net.flip ? -1 : 1} 1)" d="M-314 -47L224 -111 323 20 -271 71Z" fill="#ffdc8838" stroke="#fff9e0" stroke-width="6"/>
    ${towels}<g fill="#974825" fill-opacity=".23">${shadows}</g></svg>`;
}

// Hanging airport signs and the counters stay fixed to their own row.
function sign(x, y, label, wide) {
  const w = wide ? 230 : 174;
  return `<g transform="translate(${x} ${y})">
   <path stroke="#1d2334" stroke-width="4" d="M20 2V-65 M${w - 21} 2V-65"/>
   <rect y="4" width="${w}" height="55" rx="6" fill="#202036" stroke="#182234" stroke-width="3"/>
   <rect width="${w}" height="53" rx="5" stroke="#182234" stroke-width="3" fill="#ffcc32"/>
   <path d="M4 4H${w - 4}" stroke="#fff597" stroke-width="4"/>
   <path d="M16 40L42 14M19 14H42V37" stroke="#17203b" stroke-width="6" fill="none" transform="${wide ? "rotate(180 29 27)" : ""}"/>
   <text x="56" y="39" font-size="35" font-weight="860" font-family="Allo,Arial,sans-serif" fill="#17203b">${label}</text></g>`;
}
function counter({ x, y, h, id }) {
  return `<g transform="translate(${x * 2200 - 51} ${y * 1000 + h / 2 - 5})" stroke="#182339" stroke-width="2" stroke-linejoin="round">
   <ellipse cx="54" cy="39" rx="52" ry="6" stroke="none" fill="#383258" opacity=".2"/>
   <rect x="5" width="93" height="38" fill="#1c4675" rx="3"/>
   <path fill="${id === "E6" ? "#a1442a" : "#317fc0"}" d="M6 6H90V33H6Z"/>
   <rect x="1" y="2" width="101" height="6" rx="2" fill="#f2e1b9"/>
   <path fill="#f8fbff" d="M1 2L9 -5H95L102 2Z"/>
   <path d="M10 27H86" stroke="#ffcf3b" stroke-width="3"/>
   <path d="M40 15H57 M40 20H57" stroke="#e7ffff" stroke-width="2"/>
 </g>`;
}
function terminalGround(items) {
  const pos = (id) => items.find((p) => p.id === id);
  const panel = pos("H10");
  const clock = pos("H11");
  const signX = (id, width) =>
    Math.max(10, Math.min(2190 - width, pos(id).x * 2200 - width / 2));
  // The suspended clock and departures board sit above the floor.
  const shadows = items
    .filter((p) => !["H10", "H11"].includes(p.id))
    .map(
      ({ x, y, w, h }) =>
        `<ellipse cx="${x * 2200 + 4}" cy="${y * 1000 + h * 0.45}" rx="${w * 0.46}" ry="${h * 0.085}"/>`,
    )
    .join("");
  return `<svg class="ground" viewBox="0 0 2200 1000" preserveAspectRatio="none" aria-hidden="true">
  <path transform="translate(${panel.x * 2200} 0)" d="M-43 28V${panel.y * 1000 - 23} M43 28V${panel.y * 1000 - 23}" stroke="#23233a" stroke-width="4"/>
  <path d="M${clock.x * 2200} 28V${clock.y * 1000}" stroke="#23233a" stroke-width="5"/>
  ${sign(signX("H1", 230), 74, "Security", true)}
  ${sign(signX("H4", 174), 79, "B25", false)}
  <g fill="#244069" fill-opacity=".22">${shadows}</g>
  ${items
    .filter((p) => ["B8", "B10", "B13", "B14", "E6"].includes(p.id))
    .map(counter)
    .join("")}</svg>`;
}

function parkGround(items) {
  const booth = items.find((p) => p.id === "B1");
  const shadows = items
    .filter((p) => !["A", "G"].includes(p.id[0]))
    .map(
      (p) =>
        `<ellipse cx="${p.x * 2200 + 4}" cy="${p.y * 1000 + p.h * 0.465}" rx="${p.w * 0.46}" ry="${p.h * 0.08}"/>`,
    )
    .join("");
  const ropes = Array.from(
    { length: 4 },
    (_, i) => `<g transform="translate(${i * 150} 0)">
 ${i === 3 ? "" : '<path d="M0 -31 Q75 0 150 -31" stroke="#962135" stroke-width="6" fill="none"/><path d="M0 -32 Q75 -1 150 -32" stroke="#ff5d53" stroke-width="3" fill="none"/>'}
 <ellipse rx="11" ry="4"/><path d="M-3 0v-32h6V0" /><circle cy="-34" r="6"/></g>`,
  ).join("");
  return `<svg class="ground" viewBox="0 0 2200 1000" preserveAspectRatio="none" aria-hidden="true"><g fill="#a44a24" opacity=".23">${shadows}</g><g transform="translate(${booth.x * 2200} ${booth.y * 1000 + booth.h / 2 - 10}) scale(${booth.flip ? -1 : 1} 1) translate(92)" fill="#ffba24" stroke="#4b2932" stroke-width="2">${ropes}</g></svg>`;
}

// One texture request for the TV. Phones only fetch the current cutout.
export function scenePieces({
  theme,
  plate,
  aisles,
  items,
  target,
  atlasWidth: aw,
  atlasHeight: ah,
}) {
  return (
    (theme === "Mall"
      ? mallGround(items, plate)
      : theme === "School"
        ? schoolGround(items, aisles)
        : theme === "Park"
          ? parkGround(items)
          : theme === "Airport"
            ? terminalGround(items)
            : beachGround(items)) +
    items
      .map(
        ({ id, x, y, w, h, ax, ay, flip, angle }) =>
          `<div data-art="${id}" class="piece ${flip ? "mirrored " : ""}${id === target ? "answer" : ""}" style="${angle ? `rotate:${angle}deg;` : ""}left:${x * 100}%;top:${y * 100}%;width:${w / 22}%;height:${h / 10}%;background-size:${(aw * 50) / w}% ${(ah * 50) / h}%;background-position:${(ax * 100) / (aw - w * 2)}% ${(ay * 100) / (ah - h * 2)}%"></div>`,
      )
      .join("")
  );
}
