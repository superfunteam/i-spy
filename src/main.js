import "./style.css";
import "./agency.css";
import "./report.css";
import "./training.css";
import "./compass.css";
import { compass, pointCompass } from "./compass.js";
import { trackPad } from "./drag.js";
import {
  guide,
  tvTraining,
  showPractice,
  trainLocal,
  trainingCard,
  trainPhone,
  hand,
} from "./training.js";
import { metrics, printReport, shareReport } from "./report.js";
import { badge, briefing, stamp, evidence } from "./dossier.js";
import "./decor.js";
import { io } from "socket.io-client";
import QRCode from "qrcode";
import confetti from "canvas-confetti";
import {
  defaults,
  options,
  spies,
  illustrations,
  waldoThemes,
  waldoCount,
  readyMs,
  openingMs,
  scrambleMs,
  whodunit,
} from "./themes.js";
import { pieces, culprit } from "./board.js";
import { icon } from "./icons.js";
import { audio, sound, syncMusic, unlock, roundMusic } from "./audio.js";

const $ = (s) => document.querySelector(s);
const app = $("#app"),
  modal = $("#modal");
const escape = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const button = (id, label, glyph = "", cls = "") =>
  `<button data-do="${id}" class="button ${cls}">${glyph ? icon(glyph) : ""}${label}</button>`;
const circle = (id, label, glyph = id) =>
  `<button type="button" data-do="${id}" class="circle" aria-label="${label}" title="${label}">${icon(glyph)}</button>`;
const logo =
  '<img class="logo" src="/art/logo.webp" draggable="false" alt="My Spies">';
const illustration = () => illustrations[state.theme];
const mystery = () => state.theme === whodunit;
const caseNotes = {
  title: "The Silent Stinker",
  stamp: "Whodunit?",
  label: "Gas cloud",
  prompt: "Find the farter!",
};
const target = () =>
  mystery()
    ? '<img class="target" alt="Look for a little green puff" src="/emoji/puff.svg">'
    : illustration()
      ? `<img style="${state.angle ? `rotate:${state.angle}deg;scale:.88` : ""}" class="target clue${state.flip ? " mirrored" : ""}" draggable="false" alt="${illustration().prompt}" src="/${illustration().folder}/${state.target}.webp">`
      : `<img class="target" alt="Find this emoji" src="/emoji/${state.target}.webp">`;
const countdown = () => {
  const left = state.paused || state.deadline - now();
  const duration = readyMs + (state.round === 1 ? openingMs : 0);
  return briefing(
    state,
    target(),
    mystery() ? caseNotes : illustration(),
    Math.max(0, duration - left),
  );
};
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
function savedConfig() {
  const saved = JSON.parse(localStorage.gameOptions || "{}");
  // Older hosts may have saved Beach or Airport as a single-scene game.
  return {
    ...defaults,
    animate: !reduced,
    ...saved,
    mode: options.mode.includes(saved.mode) ? saved.mode : defaults.mode,
    theme: options.theme.includes(saved.theme) ? saved.theme : defaults.theme,
  };
}
let config = savedConfig();
let session = JSON.parse(sessionStorage.spy || "null"),
  state = null,
  host = false,
  me,
  canRun = false;
let origin = location.origin,
  offset = 0,
  toastTimer,
  entering = false,
  synced = false,
  missUntil = 0,
  lastTick = 0;
let aim = { x: 0.5, y: 0.5 },
  sensitivity = Number(localStorage.speed || 1),
  wakeLock;
// Start with ordinary HTTPS, then upgrade in place when the network allows it.
// Both transports use the TV's site origin, regardless of the phone's network.
const socket = io({
  transports: ["polling", "websocket"],
  tryAllTransports: true,
  reconnectionDelay: 300,
  reconnectionDelayMax: 2500,
  timeout: 9000,
  autoConnect: false,
});
const now = () => Date.now() + offset;
// Never replay stale taps (especially Leave and Pause) after reconnection.
function act(action, value) {
  if (synced && socket.connected) socket.emit("act", action, value);
}
const muted = () => !audio.music && !audio.effects;
function toast(text, ms = 2500) {
  clearTimeout(toastTimer);
  $("#toast").textContent = text;
  toastTimer = setTimeout(() => ($("#toast").textContent = ""), ms);
}
function tools(settings = true) {
  return `<div class="tools">${circle("audio", muted() ? "Unmute" : "Mute", muted() ? "mute" : "audio")}${settings ? circle("settings", "Game settings") : ""}${document.fullscreenEnabled ? circle("full", "Toggle fullscreen", document.fullscreenElement ? "exit" : "full") : ""}</div>`;
}
function screen(mode, html) {
  document.body.className = mode + (config.animate ? "" : " still");
  app.innerHTML = html;
}
const modeIcons = { Emoji: "smile", Waldo: "search", Shuffle: "shuffle" };
function modePicker() {
  return `<fieldset class="modePicker"><legend class="sr-only">Game mode</legend>
    ${options.mode
      .map(
        (mode) => `<label>
      <input class="sr-only" type="radio" name="mode" value="${mode}" ${config.mode === mode ? "checked" : ""}>
      <span>${icon(modeIcons[mode])}${mode}</span>
    </label>`,
      )
      .join("")}
  </fieldset>`;
}
function home(intro = false) {
  screen(
    intro ? "home intro" : "home",
    tools() +
      `<section class="title pop">${logo}
    ${modePicker()}
    <div class="actions">${button("host", "Host game", "tv")}${button("join", "Join game", "phone", "light")}</div>
    <button data-do="help" class="link help">${icon("help")} How to play</button></section>`,
  );
}
const portrait = (p) =>
  `<img class="portrait" src="/spies/${p.avatar}.webp" alt="${spies[p.avatar]}">`;
let chosen = Number(localStorage.avatar || 0);
function picker(taken = []) {
  if (!spies[chosen] || taken.includes(chosen))
    chosen = spies.findIndex((_, i) => !taken.includes(i));
  if ($("#name")) $("#name").placeholder = spies[chosen] || "Agent";
  return (
    '<div class="picker" role="group" aria-label="Select your agent">' +
    spies
      .map(
        (name, i) =>
          `<button type="button" data-do="pick" data-index="${i}" aria-label="${name}" title="${name}" aria-pressed="${chosen === i}" ${taken.includes(i) ? "disabled" : ""}>${portrait({ avatar: i })}${icon("check")}</button>`,
      )
      .join("") +
    "</div>"
  );
}
function ensureConnection() {
  // A page restore can fire while the initial Socket.IO handshake is in flight.
  // Repeating connect() then sends a second CONNECT and invalidates the session.
  if (!socket.active) socket.connect();
}
function watch() {
  const code = $("#code")?.value;
  if (!code || code.length !== 3) {
    if ($(".picker")) $(".picker").outerHTML = picker();
    return;
  }
  if (socket.connected) socket.emit("watch", code);
  else ensureConnection();
}
socket.on("taken", (code, ids) => {
  if ($("#code")?.value === code && $(".picker"))
    $(".picker").outerHTML = picker(ids);
});
const school = () => circle("help", "How to play");
function join(code = "") {
  screen(
    "joining",
    `<div class="left">${circle("home", "Back", "back")}</div><div class="tools">${school()}</div><form class="paper join pop" id="join">
    <div class="fileHeading">${badge}<b>Agent file</b><i class="barcode"></i></div>
    <h1>Select your agent</h1>
    <div class="details"><label>Room code<input id="code" required inputmode="numeric" pattern="[0-9]{3}" autocomplete="off" placeholder="000" maxlength="3" value="${escape(code)}"></label>
    <label>Code name<input id="name" maxlength="14" autocomplete="nickname" placeholder="${spies[chosen] || "Agent"}" value="${escape(localStorage.player || "")}"></label></div>
    ${picker()}
    <div role="alert" id="error"></div>${button("submit", "Join the squad", "verified")}</form>`,
  );
  $("#code").oninput = (e) => {
    e.target.value = e.target.value.replace(/\D/g, "");
    watch();
  };
  watch();
  $("#join").onsubmit = (e) => {
    e.preventDefault();
    localStorage.player = $("#name").value.trim();
    if (chosen < 0) {
      $("#error").textContent = "Room full. Up to eight agents can join.";
      return;
    }
    localStorage.avatar = chosen;
    connect("join", {
      code: $("#code").value,
      name: localStorage.player || spies[chosen],
      autoName: !localStorage.player,
      avatar: chosen,
    });
  };
}
function openModal(title, contents) {
  modal.innerHTML =
    circle("close", "Close") + "<h2>" + title + "</h2>" + contents;
  if (!modal.open) modal.showModal();
}
modal.addEventListener("close", () => {
  if (!modal.open && modal.querySelector(".guide")) modal.replaceChildren();
});
function help(step = 0) {
  const code = state?.code;
  modal.innerHTML = circle("close", "Close") + guide(step, code);
  const qr = modal.querySelector("canvas");
  if (qr) drawRoomCode(qr);
  if (!modal.open) modal.showModal();
  modal.querySelector("footer .button").focus();
}
function settings() {
  const labels = {
    mode: "Game mode",
    rounds: "Rounds",
    seconds: "Round time",
    theme: "Emoji theme",
    density: "Difficulty",
    animate: "Animated emoji",
    music: "Music",
    effects: "Sound effects",
  };
  const row = (key, values, selected) =>
    `<div class="setting"><label for="${key}">${labels[key]}</label>${
      typeof selected === "boolean"
        ? `<button id="${key}" data-pref="${key}" role="switch" aria-checked="${selected}" class="toggle"></button>`
        : `<div class="dial"><select id="${key}" data-pref="${key}">${values.map((value) => `<option ${selected === value ? "selected" : ""} value="${value}">${key === "theme" && value === "Shuffle" ? "All" : value}${key === "seconds" ? " sec" : ""}</option>`).join("")}</select>${icon("down")}</div>`
    }</div>`;
  openModal(
    "Game settings",
    Object.keys(options)
      .filter((key) => key !== "mode" || host)
      .filter(
        (key) => config.mode !== "Waldo" || !["theme", "animate"].includes(key),
      )
      .map((k) => row(k, options[k], config[k]))
      .join("") +
      Object.keys(audio)
        .map((k) => row(k, null, audio[k]))
        .join("") +
      button("close", "Done") +
      '<a class="credits" target="_blank" href="/credits.txt">Art &amp; music credits</a>',
  );
}
function changePref(key, value) {
  if (key in audio) {
    audio[key] = value;
    localStorage[key] = value ? "on" : "off";
    syncMusic();
    refreshAudio();
  } else {
    config[key] = value;
    localStorage.gameOptions = JSON.stringify(config);
    document.body.classList.toggle("still", !config.animate);
    if (host) act("set", config);
    if (key === "mode" && modal.open) {
      settings();
      $("#mode").focus();
    }
  }
}
function refreshAudio() {
  const el = $("[data-do=audio]");
  if (el)
    el.outerHTML = circle(
      "audio",
      muted() ? "Unmute" : "Mute",
      muted() ? "mute" : "audio",
    );
}
const cachedArt = new Map();
function lobby(arriving) {
  const drawn = waldoCount(config);
  for (const theme of drawn ? waldoThemes : []) {
    const { folder, plate, plates } = illustrations[theme];
    for (const asset of [...(plates || [plate]), "cast"]) {
      const src = "/" + folder + "/" + asset + ".webp";
      if (cachedArt.has(src)) continue;
      const img = new Image();
      img.src = src;
      cachedArt.set(src, img);
    }
  }
  const stages = [
    [config.rounds - drawn, "Emoji"],
    [drawn, "Waldo"],
  ]
    .filter(([count]) => count)
    .map(
      ([count, mode]) =>
        `<span>${icon(modeIcons[mode])}${count} × ${mode}</span>`,
    )
    .join("→");
  const online = state.players.filter((p) => p.online).length;
  const slots = Array.from({ length: 8 }, (_, i) => {
    const p = state.players[i];
    if (!p) return `<div class="vacant">${icon("fingerprint")}</div>`;
    return `<button title="Remove ${escape(p.name)}" data-do="remove" data-id="${p.id}" class="agent ${p.online ? "" : "away"}" style="--color:${p.color}">${portrait(p)}<span>${escape(p.name)}</span>${icon("close")}</button>`;
  }).join("");
  screen(
    arriving ? "lobby briefing arriving" : "lobby briefing",
    `<div class="left">${circle("leave", "Close room", "back")}${school()}</div>${tools()}
  <div class="radar" aria-hidden="true"></div>
  <section class="brief">
  ${logo}
  <div class="room">
    <div class="paper invite">
     <h1>Scan to join</h1><canvas id="qr"></canvas>
     <button class="link" data-do="copy">${icon("link")} ${escape(origin.split("//")[1])}</button>
     <div class="tear"></div><p>Room code</p><strong>${state.code
       .split("")
       .map((n) => "<span>" + n + "</span>")
       .join("")}</strong>
    </div>
    <div class="team">
      <header><h2>Spy squad <small>${online}/8</small></h2>${!me && state.players.length < 8 ? '<button data-do="local" class="link">' + icon("tv") + " Join on TV</button>" : ""}</header>
      <div class="agents">${slots}</div>
      ${tvTraining(state.players, me)}
      <div class="matchOptions">
        <div class="roundOrder">${stages}</div>
        <button data-do="settings" class="summary">${icon("settings")} ${config.rounds} rounds · ${config.seconds}s · ${config.mode} · ${config.density}</button>
      </div>
      ${online ? button("start", "Start mission", "play") : '<div class="standby"><i></i>Waiting for agents…</div>'}
    </div>
  </div></section>`,
  );
  for (const p of state.players) showPractice(p, p.practice);
  if (me) trainLocal(me, sendPractice);
  drawRoomCode($("#qr"));
}
function drawRoomCode(canvas) {
  QRCode.toCanvas(canvas, origin + "/?room=" + state.code, {
    width: 512,
    margin: 2,
    color: { dark: "#210c43" },
  });
}
let selectedAgent, reportFile;
function scoreboard(fresh) {
  const roster = state.report;
  const first = roster[0];
  if (fresh) {
    const mine = roster.findIndex((p) => p.id === me?.id);
    selectedAgent = host ? 0 : Math.max(0, mine);
  }
  const title = !first.score
    ? "No clues found"
    : roster[1]?.score === first.score
      ? "It’s a tie!"
      : escape(first.name) + " wins!";
  const rows = roster
    .map(
      (
        p,
        index,
      ) => `<button class="standing" data-do="agentReport" data-index="${index}" aria-pressed="${selectedAgent === index}" style="--color:${p.color}">
      <b>${p.score ? p.place : "–"}</b>${portrait(p)}<span>${escape(p.name)}</span><strong>${p.score}</strong></button>`,
    )
    .join("");
  return `<section class="scores ${fresh && config.animate && !reduced ? "unseal" : ""}">
    <div class="reportFolder">
      <div class="folderTab">${icon("folder")} Final scores</div>
      <div class="printout"></div>
      ${fresh ? `<div class="folderLid" aria-hidden="true">${badge}${stamp("Case closed")}</div>` : ""}
    </div>
    <div class="scoreDesk">
      <header><div class="fileTag">${icon("trophy")} Mission complete</div><h1>${title}</h1></header>
      <div class="standings" aria-label="Final scores">${rows}</div>
      <div class="reportActions">
        <button class="button light" data-do="share" disabled>${icon("share")} Share card</button>
        ${canRun ? button("start", "Play again", "play") : ""}
        <button class="button light" data-do="standings" aria-expanded="false">${icon("trophy")} Scores</button>
      </div>
      ${host ? '<button data-do="lobby" class="link">Back to room</button>' : !canRun ? "<p>Waiting for the next mission…</p>" : ""}
    </div>
  </section>`;
}
function showReport(index) {
  const p = state.report[index];
  selectedAgent = index;
  const share = $('[data-do="share"]');
  share.disabled = true;
  reportFile = null;
  document
    .querySelectorAll(".standing")
    .forEach((el, i) => el.setAttribute("aria-pressed", String(i === index)));
  const paper = $(".printout");
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  canvas.setAttribute("role", "img");
  const stats = metrics(p, state.report.length, config.rounds);
  canvas.setAttribute(
    "aria-label",
    `${p.name}, ${stats.standing}, ${p.score} points. Clues found ${stats.clues}. Accuracy ${stats.accuracy}. Fastest find ${stats.time}.`,
  );
  paper.replaceChildren(canvas);
  printReport(canvas, p, state.report.length, config)
    .then((file) => {
      if (!canvas.isConnected) return;
      reportFile = file;
      share.disabled = false;
    })
    .catch(() => {
      if (!canvas.isConnected) return;
      paper.textContent = canvas.getAttribute("aria-label");
      toast("Couldn’t create the image. Select the agent to retry.");
    });
}
function toggleStandings(open) {
  $(".scores").classList.remove("unseal");
  $(".scores").classList.toggle("showList", open);
  const toggle = $('[data-do="standings"]');
  toggle.setAttribute("aria-expanded", String(open));
  toggle.innerHTML = open
    ? icon("folder") + " Card"
    : icon("trophy") + " Scores";
}
const ordinal = (n) => n + (["", "st", "nd", "rd"][n] || "th");
const finishFor = (player) => state.finishes?.find((f) => f.id === player?.id);
const scrambling = () => state.phase === "hunt" && !!state.winner;
function roundLabel() {
  if (!scrambling())
    return `${icon("folder")}Round ${state.round}<small> / ${config.rounds}</small>`;
  if (!host) return "Scramble!";
  const w = state.winner;
  return `${portrait(w)}<span>${escape(w.name)}</span> <strong>1st!</strong>`;
}
function hud() {
  return `<div class="hud"><div class="roundLabel">${roundLabel()}</div><div class="find${mystery() ? " mystery" : ""}">${icon("search")} ${mystery() ? whodunit : "Find"} ${target()}</div>
  <div class="time">${host ? '<strong class="scrambleCall">Scramble!</strong>' : ""}${icon("clock")}<b id="clock"></b>${host ? circle("pause", "Pause game") : canRun ? circle("pause", "Pause game") : ""}</div></div>`;
}
function measureField() {
  if (!host || !["ready", "hunt"].includes(state?.phase)) return;
  const box = $(".field")?.getBoundingClientRect();
  if (!box?.height) return;
  const aspect = box.width / box.height;
  if (state.compass) {
    state.compass.aspect = aspect;
    refreshBearing();
  }
  if (socket.connected) socket.emit("aspect", { round: state.round, aspect });
}
window.addEventListener("resize", measureField);
socket.on("aspect", ({ round, aspect }) => {
  if (state?.round !== round || !state.compass) return;
  state.compass.aspect = aspect;
  refreshBearing();
});
function refreshBearing() {
  const dial = $(".compass");
  if (dial && state?.compass) pointCompass(dial, state.compass, aim);
}
function hostGame() {
  const { cols, rows, answer } = state.board;
  const art = illustration();
  const size =
    "--cols:" +
    cols +
    ";--rows:" +
    rows +
    (art
      ? `;--plate:url('/${art.folder}/${state.board.plate || state.board.ride || art.plate}.webp');--cast:url('/${art.folder}/cast.webp')`
      : "");
  const reveal = state.phase === "reveal";
  const winner = state.winner;
  const pos = (p) => "left:" + p.x * 100 + "%;top:" + p.y * 100 + "%";
  const cursors = state.players
    .filter((p) => p.online && !finishFor(p))
    .map(
      (p) =>
        `<div class="sight" id="p${p.id}" style="${pos(p)};--color:${p.color}"><i></i><b>${state.players.indexOf(p) + 1}</b></div>`,
    )
    .join("");
  const title = mystery()
    ? `${culprit(state.culprit || answer.suspect)} ${winner ? "Busted by " + escape(winner.name) + "!" : "It was me!"}`
    : winner
      ? escape(winner.name) + " found it!"
      : "Time’s up!";
  // Keep the decoded board mounted from countdown through reveal. Only
  // update overlays and scores for changes in connectivity or game phase.
  const key = state.code + "-" + state.round + "-" + state.target;
  let field = $(".field");
  if (!field || field.dataset.board !== key) {
    screen(
      "game",
      `${hud()}<div class="bar"><div id="progress"></div></div>
      <div class="field${art ? " illustrated" : ""}${state.board.mirror ? " reversePlate" : ""}" data-board="${key}" style="${size}">${pieces(state.board, config.animate)}<div class="markers"></div></div>
      <div class="strip"></div>`,
    );
    field = $(".field");
    measureField();
  }
  field.classList.toggle("revealed", reveal);
  field.querySelector(".markers").innerHTML = reveal
    ? `<div class="halo" style="${pos(answer)}"></div>
       <div class="result ${answer.y > 0.5 ? "above" : ""} pop">${winner && !mystery() ? portrait(winner) : ""}${title} ${winner ? "<span>+" + winner.points + "</span>" : ""}</div>`
    : cursors;
  $(".strip").innerHTML = state.players
    .map((p, i) => {
      const result = finishFor(p);
      const tag = result ? ordinal(result.place) : i + 1;
      return `<div style="--color:${p.color}" class="${p.online ? "" : "away"} ${result ? "placed" : ""}"><b>${tag}</b>${p.local && state.compass ? compass : portrait(p)}<span>${escape(p.name)}</span>${result ? "+" + result.points : p.score}</div>`;
    })
    .join("");
  if (state.phase === "ready" && !$(".countdown")) {
    app.insertAdjacentHTML("beforeend", countdown());
  }
  if (state.phase !== "ready") $(".countdown")?.remove();
  if (state.phase !== "hunt" || finishFor(me)) {
    field.onpointermove = field.onpointerdown = null;
    field.style.cursor = "";
  } else if (me) mouseControl();
}
function sendPractice(data, volatile = false) {
  if (state?.phase !== "lobby" || !socket.connected) return;
  (volatile ? socket.volatile : socket).emit("practice", data);
}

socket.on("practice", (data) => {
  if (!host || state?.phase !== "lobby") return;
  const player = state.players.find((p) => p.id === data.id);
  if (!player) return;
  if (data.done && !player.practice?.done) sound("join");
  else if (data.miss) sound("miss");
  player.practice = data;
  showPractice(player, data);
});

function phoneLobby() {
  const number = state.players.indexOf(me) + 1;
  const start = canRun
    ? button("start", "Start mission", "play", "light")
    : `<b>${icon("tv")} Waiting for the host…</b>`;
  const footer = `${start}<small>Room ${state.code} · ${state.players.filter((p) => p.online).length} joined</small>`;
  // Another agent joining must not interrupt a drag or reset a completed drill.
  const card = $(".lesson");
  if (card) {
    card.querySelector(".sight b").textContent = number;
    card.querySelector(".drillLabel span").innerHTML = icon("target") + number;
    $(".trainingFooter").innerHTML = footer;
    return;
  }
  screen(
    "phone lobby training",
    `<div class="left">${circle("leave", "Leave room", "back")}</div><div class="tools">${school()}</div>
      <section class="phoneWaiting agentPass trainee pop" style="--color:${me.color}">
        <header><div class="passPhoto">${portrait(me)}</div><h1>${escape(me.name)}</h1>${badge}</header>
        ${trainingCard(me, number)}
        <footer class="trainingFooter">${footer}</footer>
      </section>`,
  );
  trainPhone(me, () => sensitivity, sendPractice);
}
function controller(fresh) {
  const result = finishFor(me);
  const info = `<div class="identity" style="--color:${me.color}"><b>${state.players.indexOf(me) + 1}</b>${portrait(me)}<span>${escape(me.name)}</span>${me.score} pts</div>`;
  let content;
  if (state.phase === "lobby") return phoneLobby();
  if (state.phase === "ready") {
    content = countdown();
  } else if (state.phase === "final") content = scoreboard(fresh);
  else if (state.phase === "hunt" && result) {
    content = `<section class="paper phoneWaiting agentPass secured pop">
      <div class="fileHeading">${badge}<b>Clue secured</b>${canRun ? circle("pause", "Pause game") : '<i class="barcode"></i>'}</div>
      <div class="passPhoto" style="--color:${me.color}">${portrait(me)}${stamp(ordinal(result.place) + " place")}</div>
      <h1>+${result.points} points</h1>
      ${info}
      <p>Scramble! <b id="clock"></b></p>
      </section>`;
  } else if (state.phase === "hunt") {
    content = `<div class="padScreen" style="--color:${me.color}">${hud()}${info}
      <div id="pad">
        <div class="scope" aria-hidden="true"></div>
        ${evidence(target(), state.round, mystery() ? whodunit : undefined)}
        <span class="dragHint">${icon("target")}Drag to aim${state.round === 1 ? hand : ""}</span><i></i>
      </div>
      <label class="speed">Aim speed <input aria-label="Aim speed" type="range" min=".5" max="2" value="${sensitivity}" step=".1" id="speed"></label>
      ${button("fire", "Found it!", "target")}
      </div>`;
  } else {
    const w = state.winner;
    const photo = state.culprit
      ? evidence(culprit(state.culprit), state.round, "The farter!")
      : evidence(target(), state.round);
    content = `<section class="paper phoneWaiting report pop">${stamp(result ? ordinal(result.place) + " place" : "Time’s up")}${photo}<h2>${result ? "+" + result.points + " points" : w ? escape(w.name) + " got it!" : "No clues found"}</h2>
      ${info}<p>${state.round === config.rounds ? "Final scores" : "Next round"} in <b id="clock"></b></p></section>`;
  }
  const leave =
    state.phase === "final"
      ? '<div class="left">' + circle("leave", "Leave room", "back") + "</div>"
      : "";
  screen("phone " + state.phase, leave + content);
  if ($("#pad")) touchControl();
}
function render(prev, restored) {
  $(".cover")?.remove();
  const fresh = prev?.round !== state.round || prev?.phase !== state.phase;
  host = session.id === "host";
  me = state.players.find((p) => (host ? p.local : p.id === session.id));
  canRun = host || session.id === state.captain;
  if (!me && !host) return reset();
  config = state.config;
  if (
    fresh ||
    restored ||
    prev?.paused !== state.paused ||
    prev?.hostOnline !== state.hostOnline
  ) {
    clearTimeout(pendingMove);
    pendingMove = null;
    modal.close();
    lastTick = 0;
    missUntil = me?.locked || 0;
    if (me) aim = { x: me.x, y: me.y };
  }
  if (state.phase === "ready" && fresh) {
    if (host && !state.paused && prev && state.deadline - now() > readyMs - 150)
      sound(state.round === 1 ? "mission" : "paper");
  }
  // Changes to the next squad shouldn't reset the report someone is sharing.
  const keepReport =
    !fresh &&
    state.phase === "final" &&
    !!$(".printout") &&
    !!$("[data-do=start]") === canRun;
  const newFinish =
    prev?.phase === "hunt" &&
    prev.round === state.round &&
    state.finishes?.length > (prev.finishes?.length ?? 0);
  if (host) {
    syncMusic(!state.paused && ["lobby", "final"].includes(state.phase), 0.3);
    roundMusic(state, offset);
    if (state.phase === "lobby") {
      if (prev && prev.players.length < state.players.length) sound("join");
      if (modal.open && modal.querySelector(".picker"))
        modal.querySelector(".picker").outerHTML = picker(
          state.players.map((p) => p.avatar),
        );
      lobby(prev?.phase !== "lobby");
    } else if (state.phase === "final") {
      if (!keepReport) screen("final", tools(false) + scoreboard(fresh));
    } else hostGame();
    if (newFinish) sound(prev.winner ? "join" : "win");
    if (fresh && !state.paused) {
      if (state.phase === "hunt" && !state.winner) sound("go");
      if (state.phase === "reveal" && mystery()) sound("toot");
      if (state.phase === "reveal" || state.phase === "final") {
        const final = state.phase === "final";
        if (final ? state.players.some((p) => p.score) : state.winner) {
          if (final) sound("final");
          if (!reduced) celebrate(final);
        } else sound("timeout");
      }
    }
  } else {
    // Keep a thumb down through other players finishing or changing captain.
    // Only the pause control needs to change on an active touchpad.
    const keepController =
      !fresh &&
      state.phase === "hunt" &&
      !prev.paused &&
      !state.paused &&
      (finishFor(me)
        ? prev.captain === state.captain && $(".secured")
        : $("#pad"));
    if (keepController && prev.captain !== state.captain) {
      const pause = $(".hud [data-do=pause]");
      if (!canRun) pause?.remove();
      else if (!pause)
        $(".hud .time").insertAdjacentHTML(
          "beforeend",
          circle("pause", "Pause game"),
        );
    }
    if (
      !keepController &&
      !keepReport &&
      (fresh || state.phase !== "ready" || !$(".countdown"))
    )
      controller(fresh);
    if (newFinish && state.finishes.at(-1).id === me.id)
      navigator.vibrate?.([100, 70, 130]);
  }
  const hudEl = $(".hud");
  if (hudEl && hudEl.classList.contains("scrambling") !== scrambling()) {
    hudEl.classList.toggle("scrambling", scrambling());
    $(".roundLabel").innerHTML = roundLabel();
  }
  if (scrambling() && $("#pad")) {
    $(".dragHint").innerHTML =
      icon("trophy") + "Go for " + ordinal(state.finishes.length + 1) + "!";
  }
  // Add the instrument in place so mid-swipe pointer capture survives.
  if (state.compass) {
    if (!host && !$(".compass")) {
      $("#pad").classList.add("tracking");
      $(".scope").insertAdjacentHTML("afterend", compass);
    }
    refreshBearing();
  }
  if (state.phase === "final") {
    if (!keepReport) showReport(selectedAgent);
    if (fresh && host) sound("print");
  } else reportFile = null;
  $(".countdown")?.classList.toggle("onHold", !!state.paused);
  if (state.paused || !state.hostOnline) {
    const waiting = state.recovering || !state.hostOnline;
    const resume = state.players.some((p) => p.online) && state.hostOnline;
    app.insertAdjacentHTML(
      "beforeend",
      `<section class="cover ${waiting ? "restoring" : ""}"><div class="paper paused">
      ${badge}<h1>${waiting ? "Reconnecting…" : "Mission paused"}</h1>${resume ? (canRun ? button("resume", "Resume", "play") : "<p>Waiting for the host…</p>") : `<p>Waiting for ${state.hostOnline ? "a controller" : "the host screen"}.${state.recovering ? " The timer is frozen and will resume automatically." : ""}</p>`}
      ${host ? button("lobby", "Back to room", "", "light") + tools(false) : '<button class="link" data-do="leave">Leave game</button>'}</div></section>`,
    );
  }
  tick();
}
function celebrate(final) {
  for (const x of [0.05, 0.95])
    confetti({
      particleCount: final ? 190 : 95,
      angle: x < 0.5 ? 58 : 122,
      spread: 78,
      origin: { x, y: 0.72 },
      startVelocity: final ? 68 : 55,
      scalar: 1.3,
      colors: ["#ff257f", "#ffe327", "#38eaff", "#9528ff", "#00ff9f", "#fff"],
    });
}
function tick() {
  if (!state || !state.deadline || state.paused || !socket.connected) return;
  const left = Math.max(0, state.deadline - now()),
    sec = Math.ceil(left / 1000);
  const timer = $("#clock"),
    count = $("#count"),
    progress = $("#progress");
  const sprint = scrambling();
  const sting = sprint && left > scrambleMs;
  if (timer)
    timer.textContent =
      state.phase === "ready" ? config.seconds : sting ? "+5" : sec;
  if (progress)
    progress.style.transform =
      "scaleX(" +
      (sprint
        ? Math.min(1, left / scrambleMs)
        : state.phase === "hunt"
          ? left / (config.seconds * 1000)
          : 1) +
      ")";
  if (count) {
    // Keep the cover until the same instant on static and animated devices.
    if (left <= readyMs) $(".frontPage")?.remove();
    count.textContent = sec > 3 ? "★" : sec || "Go!";
  }
  if (sec !== lastTick) {
    lastTick = sec;
    if (
      host &&
      sec &&
      ((state.phase === "ready" && sec <= 3) ||
        (state.phase === "hunt" && sec <= 5))
    )
      sound("tick");
    if (count && !reduced && config.animate && sec <= 3)
      count.animate([{ transform: "scale(1.4)" }, { transform: "scale(1)" }], {
        duration: 260,
      });
    $(".time")?.classList.toggle("urgent", sec <= 5 && state.phase === "hunt");
  }
  const fire = $("[data-do=fire]");
  if (fire) {
    const blocked = missUntil > now() || state.phase !== "hunt";
    if (blocked !== fire.disabled) {
      fire.disabled = blocked;
      fire.innerHTML = blocked
        ? state.phase === "ready"
          ? "Get ready…"
          : "Miss! Try again…"
        : icon("target") + "Found it!";
    }
  }
}
setInterval(tick, 50);
let pendingMove;
function move(x, y) {
  aim.x = Math.max(0, Math.min(1, x));
  aim.y = Math.max(0, Math.min(1, y));
  if (host) place({ id: me.id, ...aim });
  if (state.compass) refreshBearing();
  // Coalesce high-refresh pointer streams. Fire always includes the final aim.
  if (!pendingMove && synced && socket.connected) {
    const polling = socket.io.engine.transport.name === "polling";
    pendingMove = setTimeout(
      () => {
        pendingMove = null;
        if (socket.connected && state?.phase === "hunt" && !state.paused) {
          const channel = polling ? socket : socket.volatile;
          channel.emit("move", { ...aim, round: state.round });
        }
      },
      polling ? 80 : 16,
    );
  }
}
function fire() {
  if (
    state?.phase !== "hunt" ||
    state.paused ||
    !synced ||
    now() < missUntil ||
    !socket.connected
  )
    return;
  socket.emit("fire", { ...aim, round: state.round });
}
function place({ id, x, y }) {
  const sight = document.getElementById("p" + id);
  if (!sight) return;
  sight.style.left = x * 100 + "%";
  sight.style.top = y * 100 + "%";
}
function mouseControl() {
  const field = $(".field");
  field.style.cursor = "none";
  field.onpointermove = (e) => {
    const box = field.getBoundingClientRect();
    move(
      (e.clientX - box.left) / box.width,
      (e.clientY - box.top) / box.height,
    );
  };
  field.onpointerdown = (e) => {
    field.onpointermove(e);
    fire();
  };
}
function touchControl() {
  const pad = $("#pad");
  trackPad(
    pad,
    () => sensitivity,
    (dx, dy) => {
      pad.classList.add("learned");
      move(aim.x + dx, aim.y + dy);
    },
  );
  // Intermediate motion may be dropped under load. Deliver the resting
  // position reliably even if the last sample was still being throttled.
  pad.addEventListener("lostpointercapture", () => {
    if (
      !synced ||
      !socket.connected ||
      state?.phase !== "hunt" ||
      state.paused ||
      finishFor(me)
    )
      return;
    clearTimeout(pendingMove);
    pendingMove = null;
    socket.emit("move", { ...aim, round: state.round, settled: true });
  });
  $("#speed").oninput = (e) => {
    sensitivity = Number(e.target.value);
    localStorage.speed = sensitivity;
  };
  $("[data-do=fire]").onpointerdown = (e) => {
    e.preventDefault();
    fire();
  };
}
document.addEventListener("keydown", (e) => {
  if (
    !me ||
    state?.phase !== "hunt" ||
    finishFor(me) ||
    modal.open ||
    state.paused ||
    e.target.matches("input")
  )
    return;
  const amt = e.shiftKey ? 0.004 : 0.016;
  const dirs = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  if (dirs[e.key]) {
    e.preventDefault();
    const [x, y] = dirs[e.key];
    move(aim.x + x * amt, aim.y + y * amt * 1.8);
  }
  if (e.code === "Space") {
    e.preventDefault();
    if (!e.repeat) fire();
  }
});
function connect(event, data) {
  if (entering) return;
  entering = true;
  if (socket.connected) socket.emit(event, data);
  else {
    socket.once("connect", () => {
      if (entering) socket.emit(event, data);
    });
    ensureConnection();
  }
}
async function wake() {
  if (
    document.visibilityState === "visible" &&
    session &&
    navigator.wakeLock &&
    (!wakeLock || wakeLock.released)
  )
    try {
      wakeLock = await navigator.wakeLock.request("screen");
    } catch {}
}
function restoreConnection() {
  if (!session || document.visibilityState !== "visible") return;
  wake();
  ensureConnection();
}
document.addEventListener("visibilitychange", restoreConnection);
window.addEventListener("online", restoreConnection);
window.addEventListener("pageshow", restoreConnection);
socket.on("connect", () => {
  toast("");
  if (session) socket.emit("join", session);
  else if ($("#code")) watch();
});
socket.on("session", (data) => {
  session = data;
  sessionStorage.spy = JSON.stringify(data);
  entering = false;
  wake();
  history.replaceState(null, "", "/");
});
socket.on("state", (data) => {
  if (!session) return;
  const prev = state;
  state = data;
  offset = data.now - Date.now();
  const restored = !synced;
  synced = true;
  render(prev, restored);
});
socket.on("cursor", (data) => {
  if (data.id !== me?.id) place(data);
});
socket.on("miss", ({ id, until }) => {
  if (host) {
    sound("miss");
    document
      .getElementById("p" + id)
      ?.animate([{ opacity: 0.2, filter: "grayscale(1)" }, { opacity: 1 }], {
        iterations: 4,
        duration: 330,
      });
  } else navigator.vibrate?.(70);
  if (me?.id === id) {
    missUntil = until;
    tick();
  }
});
socket.on("problem", (message) => {
  entering = false;
  if (!session && $("#code")) watch();
  else if (!session) socket.disconnect();
  if (
    session &&
    (!state ||
      message.startsWith("Room not found") ||
      message.startsWith("Your seat expired"))
  )
    reset();
  if ($("#error")) $("#error").textContent = message;
  else toast(message);
});
socket.on("closed", () => {
  reset();
  toast("You left the room.");
});
socket.on("disconnect", (reason) => {
  synced = false;
  clearTimeout(pendingMove);
  pendingMove = null;
  if (entering && !session) {
    entering = false;
    toast("Connection interrupted. Please try again.");
  }
  if (session) {
    toast(
      host ? "Reconnecting the host screen…" : "Reconnecting this controller…",
      120000,
    );
    if (host) roundMusic(null, 0);
    if (reason === "io server disconnect") socket.connect();
  }
});
socket.on("connect_error", () =>
  toast("Can’t reach the game server. Retrying…", 8000),
);
function reset() {
  session = state = me = reportFile = null;
  host = entering = false;
  sessionStorage.removeItem("spy");
  wakeLock?.release().catch(() => {});
  socket.disconnect();
  syncMusic(false);
  roundMusic(null, 0);
  modal.close();
  history.replaceState(null, "", "/");
  config = savedConfig();
  home();
}
document.addEventListener("fullscreenchange", () => {
  const el = $("[data-do=full]");
  if (el) el.innerHTML = icon(document.fullscreenElement ? "exit" : "full");
});
document.addEventListener("pointerdown", () => {
  if (!session || host) unlock();
});
document.addEventListener("change", (e) => {
  if (e.target.matches(".modePicker input")) {
    changePref("mode", e.target.value);
    sound("pop");
  }
  if (e.target.matches("select[data-pref]"))
    changePref(e.target.dataset.pref, Number(e.target.value) || e.target.value);
});
document.addEventListener("click", async (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const key = b.dataset.do;
  if (!session || host) {
    unlock();
    if (key !== "fire")
      sound(
        ["join", "host", "settings", "help", "local"].includes(key)
          ? "paper"
          : key === "submit" || key === "seat"
            ? "stamp"
            : "pop",
      );
  }
  if (b.dataset.pref) {
    const value = b.getAttribute("aria-checked") !== "true";
    b.setAttribute("aria-checked", value);
    changePref(b.dataset.pref, value);
  }
  switch (key) {
    case "share": {
      if (!reportFile) break;
      try {
        const message = await shareReport(reportFile);
        if (message) toast(message);
      } catch {
        toast("Couldn’t save your card. Try again.");
      }
      break;
    }
    case "standings":
      toggleStandings(b.getAttribute("aria-expanded") !== "true");
      break;
    case "agentReport":
      if (host) sound("paper");
      showReport(Number(b.dataset.index));
      toggleStandings(false);
      break;
    case "host":
      syncMusic(true);
      connect("host", config);
      break;
    case "home":
      reset();
      break;
    case "join":
      join();
      break;
    case "lesson":
    case "help":
      help(Number(b.dataset.step || 0));
      break;
    case "settings":
      settings();
      break;
    case "close":
      modal.close();
      break;
    case "audio": {
      const on = muted();
      if (!on) localStorage.soundPrefs = JSON.stringify(audio);
      const saved = JSON.parse(
        localStorage.soundPrefs || '{"music":true,"effects":true}',
      );
      for (const k in audio) changePref(k, on && saved[k]);
      if (on) {
        sound("pop");
        if (!state) syncMusic(true);
      }
      break;
    }
    case "full":
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await document.documentElement.requestFullscreen();
      } catch {
        toast("Fullscreen unavailable.");
      }
      break;
    case "copy": {
      const link = origin + "/?room=" + state.code;
      try {
        await navigator.clipboard.writeText(link);
        toast("Join link copied!");
      } catch {
        toast(link, 5500);
      }
      break;
    }
    case "leave":
      openModal(
        host ? "Close room?" : "Leave room?",
        (host ? "<p>Everyone will be disconnected.</p>" : "") +
          button("confirm", host ? "Close room" : "Leave room") +
          button("close", "Cancel", "", "light"),
      );
      break;
    case "confirm":
      act("leave");
      if (!socket.connected || !synced) reset();
      break;
    case "remove": {
      const player = state.players.find((p) => p.id === b.dataset.id);
      if (player) {
        openModal(
          "Remove " + escape(player.name) + "?",
          button("unseat", "Remove spy") +
            button("close", "Cancel", "", "light"),
        );
        modal.querySelector("[data-do=unseat]").dataset.id = player.id;
      }
      break;
    }
    case "unseat":
      act("remove", b.dataset.id);
      modal.close();
      break;
    case "pick":
      chosen = Number(b.dataset.index);
      if ($("#name")) $("#name").placeholder = spies[chosen];
      document
        .querySelectorAll(".picker button")
        .forEach((el) => el.setAttribute("aria-pressed", String(el === b)));
      if ($("#error")) $("#error").textContent = "";
      break;
    case "local":
      openModal(
        "Select your agent",
        picker(state.players.map((p) => p.avatar)) +
          button("seat", "Join on TV", "tv"),
      );
      break;
    case "seat":
      modal.close();
      act("local", chosen);
      break;
    case "start":
    case "pause":
    case "resume":
    case "lobby":
      act(key);
      break;
    case "fire":
      if (!e.detail) fire();
      break;
  }
});
if (["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)) {
  fetch("/local-address")
    .then((r) => r.json())
    .then((address) => {
      if (!address) return;
      const lan = new URL(address);
      lan.port = location.port;
      origin = lan.origin;
      if (host && state?.phase === "lobby") lobby();
    })
    .catch(() => {});
}
const room = new URLSearchParams(location.search).get("room");
if (room && /^\d{3}$/.test(room) && room !== session?.code) {
  session = null;
  sessionStorage.removeItem("spy");
  join(room);
} else if (session) {
  screen("joining", circle("home", "Back", "back") + "<h1>Connecting…</h1>");
  socket.connect();
} else home(true);
