// The two seating areas have independent aisle positions. Keep the stair
// treads and carpet edges aligned even when their seat counts change.
function runner(x, i) {
  const front = i < 3;
  const stairs = front
    ? Array.from(
        { length: 3 },
        (_, n) =>
          `<path transform="translate(0 ${n * 15})" d="M${-45 - n * 4} 406h${90 + n * 8}l4 8v8H${-49 - n * 4}v-8Z" fill="#cb693a" stroke="#4f2434" stroke-width="2"/>
     <path transform="translate(0 ${n * 15})" d="M${-48 - n * 4} 414h${96 + n * 8}" stroke="#ffcc66" stroke-width="6"/>`,
      ).join("")
    : "";
  return `<g transform="translate(${x} 0)"><path d="M0 ${front ? 450 : 788}v215" stroke="#a15e41" stroke-width="114"/>
 <path d="M0 ${front ? 450 : 788}v215" stroke="#ffe2a2" stroke-width="109"/>
 <path d="M-48 ${front ? 450 : 788}v215m96 0v-215" stroke="#e1a15c" stroke-width="4"/>${stairs}</g>`;
}

function marquee() {
  const star = `<path d="M0 -25L7 -8 26 -7 11 5 16 24 0 13 -16 24 -11 5 -26 -7 -7 -8Z" fill="#ffdb42" stroke="#3b2039" stroke-width="3"/>`;
  return `<g transform="translate(1100 80)" stroke-linejoin="round">
 <path d="M-178 -8V-90M178 -8V-90" fill="none" stroke="#31243b" stroke-width="6"/>
 <path d="M-249 -37 Q0 -86 249 -37V47Q0 17 -249 47Z" fill="#9e2e44" stroke="#341932" stroke-width="5"/>
 <path d="M-249 -45 Q0 -94 249 -45V39Q0 9 -249 39Z" fill="#f59529" stroke="#341932" stroke-width="4"/>
 <path d="M-236 -32 Q0 -77 236 -32V25Q0 -5 -236 25Z" fill="#20335a" stroke="#301e34" stroke-width="3"/>
 ${Array.from({ length: 21 }, (_, i) => {
   const x = (i - 10) * 23;
   return `<circle cx="${x}" cy="${-61 + 21 * (x / 230) ** 2}" r="4.7" fill="#fffbc3"/><circle cx="${x}" cy="${17 + 13 * (x / 230) ** 2}" r="4.7" fill="#fffbc3"/>`;
 }).join("")}
 <g transform="translate(-224 -3) rotate(-14)">${star}</g>
 <g transform="translate(224 -3) rotate(14)">${star}</g>
 <text y="0" font-family="Allo,Arial,sans-serif" font-size="49" font-weight="875" text-anchor="middle" letter-spacing="2" fill="#fff2bd" stroke="#121b31" stroke-width="4" paint-order="stroke">TALENT SHOW</text>
 </g>`;
}

export function schoolGround(items, aisles) {
  const shadows = items
    .filter((p) => p.y > 0.15)
    .map(
      (p) =>
        `<ellipse cx="${p.x * 2200 + 3}" cy="${p.y * 1000 + p.h * 0.458}" rx="${p.w * 0.49}" ry="${p.h * 0.078}"/>`,
    )
    .join("");
  return `<svg class="ground" viewBox="0 0 2200 1000" preserveAspectRatio="none" aria-hidden="true">
 ${aisles.map(runner).join("")}
 <path d="M0 664H2200V790H0" stroke="#985238" fill="#ffe4a8" stroke-width="3"/>
 <path d="M0 672H2200M0 782H2200" stroke="#df9c54" stroke-width="4"/>
 <g fill="#422244" opacity=".22">${shadows}</g>
 ${marquee()}</svg>`;
}
