import { malls, stair, atriumWidth } from "./architecture.js";

function escalator() {
  const { x, y, dx, dy, count } = stair;
  const steps = Array.from(
    { length: count },
    (_, i) => `<g transform="translate(${x + dx * i} ${y + dy * i})">
  <path d="M0 0h30v26H0Z" fill="#718c90"/>
  <path d="M5 4v19m5 -19v19m5 -19v19m5 -19v19m5 -19v19" stroke="#3b515c" stroke-width="1.5"/>
  <path d="M0 0h30" stroke="#ffcb5c" stroke-width="5"/></g>`,
  ).join("");
  return `<g stroke="#41343a" stroke-width="2.3" stroke-linejoin="round">
 <ellipse cx="519" cy="909" rx="94" ry="11" stroke="none" fill="#28685a" opacity=".16"/>
 <path d="M0 410V369Q0 339 34 344L572 812Q600 812 600 845V882L562 885L27 413Z" fill="#93d9df" fill-opacity=".85"/>
 <path d="M0 398V369Q0 339 34 344L572 812Q600 812 600 845V867" fill="none" stroke-width="11" stroke-linecap="round"/>
 <path d="M0 391V369Q0 339 34 344L572 812Q600 812 600 845V860" fill="none" stroke-width="3.5" stroke="#c48972"/>
 <path d="M0 410H30L570 878H600V908H541L0 442Z" fill="#55757d"/>
 ${steps}
 <path d="M25 407 L568 877H586Q612 877 604 903Q601 914 587 914H542Q533 914 522 904L-1 452Q-23 433 -9 416Q0 404 25 407Z" fill="#70c0be"/>
 <path d="M-5 438Q-12 414 22 414L565 885H587Q600 885 596 899" stroke="#eaffeb" stroke-width="6" fill="none"/>
 <path d="M4 444L533 901Q538 906 547 906H588" stroke="#32838d" stroke-width="6" fill="none"/>
 <path d="M24 429L554 890" stroke="#fff3bf" stroke-width="4" stroke-dasharray="10 9"/>
 <circle cx="10" cy="430" r="8" fill="#f6bc65"/><circle cx="584" cy="896" r="8" fill="#f6bc65"/>
 </g>`;
}

function atrium(mall) {
  return `<g transform="translate(${mall.left} 0)">
 <g transform="${mall.reverse ? "translate(" + atriumWidth + " 0) scale(-1 1)" : ""}">${escalator()}</g>
 <g transform="translate(${mall.reverse ? 141 : 459} 488)">
 <rect x="-111" y="-27" width="222" height="54" rx="12" stroke="#3d2933" stroke-width="3" fill="#15517a"/>
 <rect x="-105" y="-21" width="210" height="42" rx="7" stroke="#bbebe2" stroke-width="1.8" fill="none"/>
 <text x="-21" y="10" font-size="28" font-weight="780" text-anchor="middle" fill="#fff6dc">Restrooms</text>
 <path d="M61 0h27m-12-12 12 12-12 12" fill="none" stroke="#fff2ae" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
 </g></g>`;
}

// The third rider always trails a puff. Put the sound in the open
// triangle below the staircase and keep the type upright on the return trip.
function sounds(mall) {
  const x = mall.left + (mall.reverse ? 472 : 128);
  return `<g transform="translate(${x} 561) rotate(${mall.reverse ? 11 : -11}) scale(1.42)">
      <path d="M-45 -6l10 4 -3 -15 15 10 -1 -15 18 12 11 -16 6 15 22 -12 -3 15 16 -5 -10 14 13 11 -18 -3 7 13 -22 -7 -4 12 -14 -11 -15 11 -2 -13 -22 6 5 -12 -12 4Z" fill="#f9df68" stroke="#523333" stroke-width="1.8"/>
      <text y="8" text-anchor="middle" font-style="italic" font-size="22" fill="#512937" font-weight="900">PFFT!</text></g>`;
}

export function mallGround(items, plate) {
  const shadows = items
    .filter((p) => !/^H([1-9]|1[0-2])$/.test(p.id))
    .map(
      (p) =>
        `<ellipse cx="${p.x * 2200 + 2}" cy="${p.y * 1000 + p.h * 0.46}" rx="${p.w * 0.39}" ry="${p.h * 0.067}"/>`,
    )
    .join("");
  return `<svg class="ground" viewBox="0 0 2200 1000" preserveAspectRatio="none" aria-hidden="true" font-family="Allo,Arial,sans-serif">
 ${atrium(malls[plate])}${sounds(malls[plate])}<g fill="#583334" opacity=".20">${shadows}</g></svg>`;
}
