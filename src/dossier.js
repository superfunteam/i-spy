import { icon } from "./icons.js";

// A pair of eyes in a winged badge, shared by the file cover and agent passes.
export const badge = `<svg class="agency" viewBox="0 0 184 86" aria-hidden="true">
  <g stroke="#230e43" stroke-width="5" stroke-linejoin="round" fill="#ffcd22">
    <path d="M75 29 4 20Q5 35 21 39L15 40Q19 51 33 53L28 54Q36 67 72 67M109 29l71-9q-1 15-17 19l6 1q-4 11-18 13l5 1q-8 13-44 13"/>
    <path d="m20 38 39 6m-27 9 26 2m106-17-39 6m27 9-26 2" stroke-width="4" stroke-linecap="round"/>
    <path d="M92 3Q74 15 54 14L57 45Q60 69 92 83Q124 69 127 45L130 14Q110 15 92 3" fill="#fff4a4"/>
    <path d="M92 12Q77 22 63 21L65 43Q68 62 92 74Q116 62 119 43L121 21Q106 22 92 12" fill="#ffbc19" stroke="none"/>
    <path fill="#230e43" d="M61 27Q74 23 92 29Q109 23 123 27L119 47Q114 64 92 51Q70 64 65 47Z"/>
  </g>
  <g fill="white"><ellipse cx="79" cy="41" rx="10" ry="11"/><ellipse cx="105" cy="41" rx="10" ry="11"/></g>
  <g fill="#230e43" class="eyes"><circle cx="82" cy="42" r="5"/><circle cx="108" cy="42" r="5"/></g>
</svg>`;

const caseNumber = (round) => String(round).padStart(2, "0");
export const stamp = (text) => `<div class="inkStamp">${text}</div>`;
export function evidence(target, round, label) {
  return `<div class="evidence">
    <div class="photo">${target}</div>
    <div class="photoLabel">${icon("search")} ${label || `Clue ${caseNumber(round)} <i class="barcode"></i>`}</div>
  </div>`;
}

export function briefing(state, target, art, elapsed) {
  const { round, players } = state;
  const agents = players
    .map(
      (p, i) =>
        `<img alt="" src="/spies/${p.avatar}.webp" style="--agent:${p.color};--slot:${i}">`,
    )
    .join("");
  return `<div class="countdown ${round === 1 ? "opening" : ""}" style="--elapsed:${-elapsed}ms">
    <div class="radar" aria-hidden="true"></div>
    <section class="caseFile">
      <div class="fileTab">${icon("folder")} Round ${caseNumber(round)}${art?.title ? `<span>· ${art.title}</span>` : ""}</div>
      <div class="caseSheet">
        ${evidence(target, round, art?.label)}
        <div class="assignment">
          ${stamp(art?.stamp || "Top secret")}
          <h1>${art?.prompt || "Find this emoji!"}</h1>
          <div class="countMedal"><strong id="count"></strong></div>
        </div>
      </div>
      ${
        round === 1
          ? `<div class="frontPage" aria-hidden="true">
        ${badge}
        ${stamp("Spy mission")}
        <div class="rollCall">${agents}</div>
        <h2>Spot the clue first!</h2>
      </div>`
          : ""
      }
    </section>
  </div>`;
}
