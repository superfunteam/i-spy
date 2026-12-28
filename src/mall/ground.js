import {
  malls,
  shopNames,
  storefronts,
  stair,
  atriumWidth,
} from "./architecture.js";

function fascia({ shop, x, y, w }) {
  const name = shopNames[shop][0];
  const size = Math.min(38, (w - 52) / (name.length * 0.59));
  const style = shop % 2 === 0 ? "italic" : "normal";
  return `<g transform="translate(${x + w / 2} ${y + 38})" font-style="${style}" font-size="${size}" text-anchor="middle" font-weight="880">
 <text y="3" fill="#301c36" stroke="#301c36" stroke-width="3">${name}</text>
 <text fill="#fff3c4">${name}</text>
 <path transform="translate(${23 - w / 2} -10)" d="M-8 0l8 -10 8 10 -8 10Z" fill="#ffd653"/>
 <path transform="translate(${w / 2 - 23} -10)" d="M-8 0l8 -10 8 10 -8 10Z" fill="#ffd653"/></g>`;
}

function escalator() {
  const { x, y, dx, dy, count } = stair;
  const steps = Array.from(
    { length: count },
    (_, i) => `<g transform="translate(${x + dx * i} ${y + dy * i})">
  <path d="M0 0h30v27l-30 3Z" stroke="#1f2337" stroke-width="2" fill="#648399"/>
  <path d="M5 4v19m5 -19v19m5 -19v19m5 -19v19m5 -19v19" stroke="#2b4358" stroke-width="2"/>
  <path d="M0 0h30" stroke="#ffe34c" stroke-width="5"/></g>`,
  ).join("");
  return `<g stroke-linejoin="round">
 <path d="M0 186H600V224H0Z" fill="#80ddec" fill-opacity=".5"/>
 <path d="M0 185H600M100 185v39m100 -39v39m100 -39v39m100 -39v39m100 -39v39" stroke="#266482" stroke-width="7"/>
 <path d="M0 182H600" stroke="#ffce69" stroke-width="4"/>
 <path d="M0 221H600V348H0Z" fill="#d8eee5" stroke="#383147" stroke-width="3"/>
 <path d="M0 257H600M0 304H600M100 221L69 341M200 221L185 341M300 221V341M400 221L415 341M500 221L531 341" stroke="#acd3d1" stroke-width="2"/>
 <path d="M0 222H600" stroke="#266482" stroke-width="9"/>
 <path d="M0 218H600" stroke="#ffce69" stroke-width="4"/>
 <path d="M0 350H600V385H0Z" fill="#176785" stroke="#1c273c" stroke-width="4"/>
 <path d="M0 350H600M0 378H600" stroke="#4bc9c8" stroke-width="7"/>
 <path d="M0 340H600V351H0" fill="#ffe1a5" stroke="#925849" stroke-width="2"/>
 <path d="M0 833H600V1000H0Z" fill="#ffedc0"/>
 <path d="M0 880H600M0 933H600M0 982H600" stroke="#efbe89" stroke-width="2"/>
 <path d="M0 841H600" stroke="#db9370" stroke-width="4"/>
 <ellipse cx="310" cy="826" rx="284" ry="17" fill="#49203f" opacity=".16"/>
 <path d="M0 280H39L579 766H600V839H570L30 353H0Z" fill="#6de2ee" fill-opacity=".65" stroke="#272237" stroke-width="4"/>
 <path d="M0 280H39L579 766H600" stroke="#24233c" stroke-width="16" fill="none"/>
 <path d="M0 276H39L579 762H600" stroke="#7987aa" stroke-width="4" fill="none"/>
 <path d="M0 353H30L570 839H600V880H536L0 397Z" fill="#354a66" stroke="#1c2338" stroke-width="4"/>
 ${steps}
 <path d="M0 376H27L565 860H600" stroke="#142538" stroke-width="35" fill="none"/>
 <path d="M0 376H27L565 860H600" stroke="#3d96af" stroke-width="29" fill="none"/>
 <path d="M0 369H27L565 853H600" stroke="#a9ffef" stroke-width="5" fill="none"/>
 <path d="M5 378H25L563 862H600" stroke="#ffe189" stroke-width="4" stroke-dasharray="9 14" fill="none"/>
 </g>`;
}

// Comic sound bubbles sit in the open triangles beside the escalator.
function blast(x, y, word, angle, fill) {
  const points = Array.from({ length: 24 }, (_, i) => {
    const a = (i * Math.PI) / 12,
      r = i % 2 ? 0.73 : 1;
    return [Math.cos(a) * r * 99, Math.sin(a) * r * 59].join(",");
  });
  return `<g transform="translate(${x} ${y}) rotate(${angle})">
 <polygon points="${points.join(" ")}" fill="${fill}" stroke="#30203c" stroke-width="4"/>
 <text text-anchor="middle" y="13" font-style="italic" font-size="40" font-weight="900" fill="#fffde7" paint-order="stroke" stroke="#341831" stroke-width="8">${word}</text>
 </g>`;
}
function atrium(mall) {
  return `<g transform="translate(${mall.left} 0)">
 <g transform="${mall.reverse ? "translate(" + atriumWidth + " 0) scale(-1 1)" : ""}">${escalator()}</g>
 <g transform="translate(300 39) rotate(-3)" stroke-linejoin="round">
 <path d="M-173 0V-65M173 0V-65" stroke="#402240" stroke-width="6"/>
 <path d="M-202 -18H-266L-242 7 -266 36H266L241 7 266 -18H202" fill="#c52952" stroke="#391634" stroke-width="4"/>
 <rect x="-218" y="-31" width="436" height="66" rx="16" fill="#ffce32" stroke="#281937" stroke-width="5"/>
 <rect x="-211" y="-24" width="422" height="52" rx="10" fill="#ef334a" stroke="#aa1f3d" stroke-width="3"/>
 <text y="17" text-anchor="middle" fill="#fff5c9" font-size="47" font-weight="900" font-style="italic" stroke="#421734" stroke-width="6" paint-order="stroke">BLOWOUT SALE</text>
 </g>
 <g transform="translate(${mall.reverse ? 129 : 471} 458)">
 <path d="M-73 -27V-74M73 -27V-74" stroke="#292139" stroke-width="4"/>
 <rect x="-109" y="-31" width="218" height="62" rx="10" fill="#173e79" stroke="#28203c" stroke-width="4"/>
 <rect x="-103" y="-25" width="206" height="50" rx="6" fill="none" stroke="#8eddef" stroke-width="2"/>
 <text y="9" x="-21" font-size="26" text-anchor="middle" fill="white" font-weight="790">Restrooms</text>
 <path d="M60 0h26m-12-12 12 12-12 12" fill="none" stroke="#fff2ae" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
 </g>
 ${blast(mall.reverse ? 470 : 130, 675, "PFFFT!", -12, "#c6ed45")}
 ${blast(mall.reverse ? 109 : 491, 551, "TOOT!", 11, "#ffda4b")}
 </g>`;
}
export function mallGround(items, plate) {
  const mall = malls[plate];
  const shadows = items
    .filter((p) => !/^H([1-9]|1[0-2])$/.test(p.id))
    .map(
      (p) =>
        `<ellipse cx="${p.x * 2200 + 2}" cy="${p.y * 1000 + p.h * 0.46}" rx="${p.w * 0.41}" ry="${p.h * 0.064}"/>`,
    )
    .join("");
  return `<svg class="ground" viewBox="0 0 2200 1000" preserveAspectRatio="none" aria-hidden="true" font-family="Allo,Arial,sans-serif">
 ${storefronts(mall).map(fascia).join("")}${atrium(mall)}
 <g fill="#462244" opacity=".22">${shadows}</g></svg>`;
}
