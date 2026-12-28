import { icon } from "./icons.js";
import { goal, initial, onClue, clues, columns, rows } from "./practice.js";
import { trackPad } from "./drag.js";

export const hand = `<svg class="coachHand" viewBox="0 0 76 90" aria-hidden="true">
  <g stroke="#220e43" stroke-width="4.5" stroke-linejoin="round" stroke-linecap="round">
    <path fill="#fff9ef" d="M24 41V11C24 1 38 1 38 11L39 30Q48 24 53 33Q63 30 66 39Q74 39 73 50L70 63L63 76L33 78L8 54Q1 45 11 40Q15 38 24 47Z"/>
    <path fill="#d3b9eb" stroke="none" d="M11 50L35 68L60 66Q68 59 70 47L68 62L62 74L34 76Z"/>
    <path d="M39 30V42M53 33V45M66 39V48"/>
    <rect x="29" y="69" width="39" height="17" rx="6" fill="#ffcb28"/>
  </g>
</svg>`;

const emoji = (id) => `<img alt="" draggable="false" src="/emoji/${id}.webp">`;
const sight = (number) => `<div class="sight"><i></i><b>${number}</b></div>`;
function field() {
  return `<div class="drillBoard">${clues.map(emoji).join("")}</div>`;
}
function cursor(p, number) {
  return `<div class="drillCursor" data-spy="${p.id}" style="--color:${p.color}">${sight(number)}</div>`;
}

function position(el, pos) {
  el.style.left = pos.x * 100 + "%";
  el.style.top = pos.y * 100 + "%";
}
export function tvTraining(players, local) {
  return `<section class="warmup">
    <div class="drillLabel">${icon("target")} Practice <span>${local ? "Click" + emoji(goal(local.avatar).id) : icon("phone") + " Drag to aim"}</span></div>
    <div class="range">${field()}${players.map((p, i) => cursor(p, i + 1)).join("")}</div>
  </section>`;
}

export function showPractice(player, pos) {
  const el = document.querySelector(`.range [data-spy="${player.id}"]`);
  if (!el) return;
  el.hidden = !pos || pos.done || !player.online;
  if (pos) position(el, pos);
  document
    .querySelector(`.agent[data-id="${player.id}"]`)
    ?.classList.toggle("trained", !!pos?.done);
}

export function trainLocal(player, send) {
  const range = document.querySelector(".range");
  range.classList.add("clickable");
  range.onpointerdown = (e) => {
    const box = range.getBoundingClientRect();
    if (player.practice?.done) send({ ...initial(player.avatar), reset: true });
    send({
      x: (e.clientX - box.left) / box.width,
      y: (e.clientY - box.top) / box.height,
      fire: true,
    });
  };
}

export function trainingCard(player, number) {
  const clue = goal(player.avatar);
  return `<div class="lesson">
    <div class="drillLabel">${icon("tv")} <strong aria-live="polite">Practice</strong> <span>${icon("target")} ${number}</span></div>
    <div class="mirror">${field()}${cursor(player, number)}</div>
    <div class="drillPad" tabindex="0" aria-label="Drag to aim or use the arrow keys">
      <div class="drillClue">${emoji(clue.id)}</div>
      <div class="swipeHint"><div class="trail">${hand}</div></div>
      <div class="drillHint"></div>
    </div>
    <button class="button drillFire" type="button">${icon("target")}Found it!${hand}</button>
    </div>`;
}

export function trainPhone(player, sensitivity, send) {
  const root = document.querySelector(".lesson");
  const pad = root.querySelector(".drillPad");
  const fire = root.querySelector(".drillFire");
  const marker = root.querySelector(".drillCursor");
  const heading = root.querySelector("strong");
  const hint = root.querySelector(".drillHint");
  const target = goal(player.avatar);
  let pos = player.practice || initial(player.avatar);
  let lastSent = -Infinity;
  function paint(miss = false) {
    const ready = onClue(player.avatar, pos);
    position(marker, pos);
    root.classList.toggle("lockedOn", ready);
    root.classList.toggle("complete", pos.done);
    root.classList.toggle("offTarget", miss);
    const label = pos.done
      ? "Spy ready!"
      : miss
        ? "Keep trying!"
        : ready
          ? "On target!"
          : "Practice";
    if (heading.textContent !== label) heading.textContent = label;
    hint.textContent = pos.done
      ? "Watch the TV"
      : ready
        ? "Tap Found it!"
        : "Drag to aim";
    const angle = Math.atan2(
      (target.y - pos.y) * rows,
      (target.x - pos.x) * columns,
    );
    pad.style.setProperty("--way", angle + "rad");
    if (pos.done) fire.innerHTML = icon("verified") + "Practice again";
    else if (!fire.querySelector(".coachHand"))
      fire.innerHTML = icon("target") + "Found it!" + hand;
  }
  function shift(dx, dy) {
    if (pos.done) return;
    // Keep both directions equally sensitive on the short practice board.
    const clamp = (n) => Math.min(1, Math.max(0, n));
    pos = {
      x: clamp(pos.x + dx),
      y: clamp(pos.y + (dy * 0.65 * columns) / rows),
      done: false,
    };
    paint();
    if (performance.now() - lastSent > 34) {
      lastSent = performance.now();
      send(pos, true);
    }
  }
  trackPad(pad, sensitivity, shift);
  pad.addEventListener("lostpointercapture", () => {
    if (!pos.done) send(pos);
  });
  pad.onkeydown = (event) => {
    const delta = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!delta) return;
    event.preventDefault();
    shift(delta[0] / columns / 2, delta[1] / columns / 1.3);
    send(pos);
  };
  fire.onclick = () => {
    if (pos.done) {
      pos = initial(player.avatar);
      send({ ...pos, reset: true });
      paint();
      return;
    }
    pos = { ...pos, done: onClue(player.avatar, pos) };
    send({ ...pos, fire: true });
    paint(!pos.done);
    navigator.vibrate?.(pos.done ? [65, 45, 85] : 45);
  };
  paint();
}

// One miniature TV and controller show the same target and gesture on each page.
const pages = [
  [
    "Join the squad",
    "Host on the TV. Scan its code with your phone or type the three digits.",
  ],
  [
    "Pick your spy",
    "Tap a face, then tap Join the squad. Your spy already has a name!",
  ],
  ["Spot the match", "Find your phone’s clue on the TV."],
  ["Drag to aim", "Slide a thumb on your phone. Your sight moves on the TV."],
  [
    "Tap Found it!",
    "First earns the most points. Keep looking during the five-second scramble!",
  ],
];
export function guide(index, code) {
  const [title, copy] = pages[index];
  const first = index === 0;
  const last = index === pages.length - 1;
  const scan = code ? "<canvas></canvas>" : icon("qr");
  const tv =
    [
      `<div class="demoRoom">${scan}<div><img class="demoLogo" src="/art/logo.webp">${code ? `<b>${code}</b>` : "Host game"}</div></div>`,
      `<div class="demoAgent"><img src="/spies/0.webp">${icon("check")}</div>`,
    ][index] || field() + sight(1);
  const phone =
    [
      `<div class="scanner">${icon("qr")}</div><b>${code || icon("phone")}</b>`,
      `<div class="demoPicker">${[0, 3, 1, 7].map((i) => `<img src="/spies/${i}.webp">`).join("")}</div><b>${icon("verified")}</b>`,
    ][index] || `<div>${emoji(goal(0).id)}</div><b>${icon("target")}</b>`;
  return `<section class="guide" data-page="${index}">
    <header>${icon("folder")} Spy school <small>${index + 1} / ${pages.length}</small></header>
    <div class="theatre" aria-hidden="true">
      <div class="demoTV">${tv}</div>
      <div class="demoPhone">${phone}${first ? "" : hand}</div>
      ${last ? `<div class="bonus">${icon("trophy")} +5s</div>` : ""}
    </div>
    <div class="caption" aria-live="polite"><h2>${title}</h2><p>${copy}</p></div>
    <footer>${first ? "" : `<button class="previous" data-do="lesson" data-step="${index - 1}" aria-label="Previous step">${icon("back")}</button>`}
      <button autofocus class="button" data-do="${last ? "close" : "lesson"}" data-step="${index + 1}">${last ? "Got it!" : "Next"} ${icon(last ? "verified" : "play")}</button>
    </footer>
    </section>`;
}
