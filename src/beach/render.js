import scene from "./scene.json" with { type: "json" };

// All scenery lives in the same 2200 × 1000 coordinate system as the cast.
function ground(items) {
  const towels = [
    [357, 492, 119, 59, 8, "#ec5458"],
    [439, 823, 137, 68, -12, "#38a9c1"],
    [578, 783, 113, 80, 14, "#ffb725"],
    [761, 957, 155, 57, -6, "#fa7356"],
    [1168, 819, 112, 67, 12, "#85bd55"],
    [1424, 827, 135, 71, -10, "#4d9dde"],
    [2074, 805, 128, 69, 10, "#f96853"],
    [332, 938, 110, 76, 11, "#2cc5b6"],
  ]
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
  return `<svg class="sand" viewBox="0 0 2200 1000" preserveAspectRatio="none" aria-hidden="true">
    <path d="M751 474L1289 410 1388 541 794 592Z" fill="#ffdc8838" stroke="#fff9e0" stroke-width="6"/>
    ${towels}<g fill="#974825" fill-opacity=".23">${shadows}</g></svg>`;
}

// One texture request for the TV. Phones only fetch the current cutout.
export function beachPieces({ items, target }) {
  const { atlasWidth: aw, atlasHeight: ah } = scene;
  return (
    ground(items) +
    items
      .map(
        ({ id, x, y, w, h, ax, ay }) =>
          `<div data-art="${id}" class="piece ${id === target ? "answer" : ""}" style="left:${x * 100}%;top:${y * 100}%;width:${w / 22}%;height:${h / 10}%;background-size:${(aw * 50) / w}% ${(ah * 50) / h}%;background-position:${(ax * 100) / (aw - w * 2)}% ${(ay * 100) / (ah - h * 2)}%"></div>`,
      )
      .join("")
  );
}
