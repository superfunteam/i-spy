import { bearing } from "./target.js";

// The needle points right at zero radians. Rotate it directly so crossing the
// ±π boundary never sends it spinning the long way around.
export const compass = `<div class="compass" role="img">
  <svg viewBox="0 0 200 200" aria-hidden="true">
    <circle cx="100" cy="100" r="94" fill="#28164e" stroke="#16092f" stroke-width="9"/>
    <circle cx="100" cy="100" r="91" fill="none" stroke="#d88113" stroke-width="12"/>
    <circle cx="100" cy="98" r="91" fill="none" stroke="#ffda42" stroke-width="9"/>
    <path d="M22 55A89 89 0 0 1 126 12" fill="none" stroke="#fff590" stroke-width="4" stroke-linecap="round"/>
    <circle cx="100" cy="100" r="75" fill="#160b35" stroke="#513672" stroke-width="10"/>
    <circle class="distanceRing" cx="100" cy="100" r="75" fill="none" pathLength="100"
      transform="rotate(-90 100 100)" stroke-dasharray="100" stroke-linecap="round" stroke-width="10"/>
    <circle cx="100" cy="100" r="62" stroke="#9276cb" fill="none" pathLength="48" stroke-dasharray=".22 1.78" stroke-width="6"/>
    <path d="M100 35v9m0 112v9M35 100h9m112 0h9" stroke="#fff7d8" stroke-width="4" stroke-linecap="round"/>
    <g class="needle">
      <path d="M158 100 62 57l15 43-15 43Z" fill="#ffae13" stroke="#fff4bd" stroke-width="5" stroke-linejoin="round"/>
      <path d="m151 100-85-39 14 39Z" fill="#ffed54"/>
      <path d="m76 74 4 12" stroke="white" stroke-width="5" stroke-linecap="round"/>
    </g>
    <path class="lockCheck" d="m66 99 24 24 45-49" fill="none" stroke="#75ffac" stroke-linejoin="round" stroke-linecap="round" stroke-width="16"/>
  </svg>
  <div class="rangeReadout"></div>
</div>`;

const directions = [
  "right",
  "down right",
  "down",
  "down left",
  "left",
  "up left",
  "up",
  "up right",
];
export function pointCompass(el, zone, aim) {
  const { angle, away, locked } = bearing(zone, aim);
  const label = locked ? "On target!" : away + "% away";
  el.classList.toggle("onTarget", locked);
  el.style.setProperty("--bearing", angle + "rad");
  el.style.setProperty("--away", away);
  const readout = el.querySelector(".rangeReadout");
  if (readout.textContent !== label) readout.textContent = label;
  const direction = directions[(Math.round((angle * 4) / Math.PI) + 8) % 8];
  el.setAttribute(
    "aria-label",
    locked ? label : "Aim " + direction + ", " + label,
  );
}
