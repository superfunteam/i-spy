import { hitsTarget } from "./target.js";
import { initial, onClue } from "./practice.js";
import { randomInt, randomUUID } from "node:crypto";
import { arrange } from "./scene-layout.js";
import mall from "./mall/scene.json" with { type: "json" };
import mallMasks from "./mall/masks.json" with { type: "json" };
import school from "./school/scene.json" with { type: "json" };
import schoolMasks from "./school/masks.json" with { type: "json" };
import park from "./park/scene.json" with { type: "json" };
import parkMasks from "./park/masks.json" with { type: "json" };
import beach from "./beach/scene.json" with { type: "json" };
import beachMasks from "./beach/masks.json" with { type: "json" };
import airport from "./airport/scene.json" with { type: "json" };
import airportMasks from "./airport/masks.json" with { type: "json" };
import {
  themes,
  whodunit,
  defaults,
  options,
  spies,
  roundTheme,
  readyMs,
  openingMs,
  scrambleMs,
  victoryMs,
  waldoThemes,
  illustrations,
} from "./themes.js";
const scenes = {
  Mall: { ...mall, masks: mallMasks },
  School: { ...school, masks: schoolMasks },
  Park: { ...park, masks: parkMasks },
  Beach: { ...beach, masks: beachMasks },
  Airport: { ...airport, masks: airportMasks },
};

export function settings(raw) {
  return Object.fromEntries(
    Object.entries(options).map(([k, allowed]) => [
      k,
      allowed.includes(raw?.[k]) ? raw[k] : defaults[k],
    ]),
  );
}
const pick = (list) => list[randomInt(list.length)];
export const colors = [
  "#00ddff",
  "#ff398d",
  "#b5ff20",
  "#ff922b",
  "#b77aff",
  "#30ffc0",
  "#ffe339",
  "#ff5a50",
];
const clamp = (n) => Math.max(0, Math.min(1, n));

function sceneZone(theme, { id, x, y, w, h, flip, angle }) {
  return { x, y, w, h, flip, angle, mask: scenes[theme].masks[id] };
}
export function sceneHit(theme, answer, player) {
  return hitsTarget(sceneZone(theme, answer), player);
}

export function boardFor(
  config,
  round,
  used = [],
  pictures = waldoThemes,
  variant,
) {
  const theme = roundTheme(config, round, pictures);
  if (scenes[theme]) {
    const { atlasWidth, atlasHeight } = scenes[theme];
    const { items, mirror, obscured, ride, plate, aisles } = arrange(
      theme,
      scenes[theme],
      Math.random,
      variant,
    );
    const eligible = items.filter(({ id, w, h }) => {
      if (used.includes(id) || obscured.has(id)) return false;
      if (config.density === "Chill")
        return w * h >= (plate ? 6800 : ride ? 5800 : 12000);
      if (config.density === "Chaos") return w * h <= 7200;
      return true;
    });
    // Put the coaster in the spotlight about one hunt in three.
    const riders = ride && eligible.filter((p) => p.id.startsWith("A"));
    const answer = pick(
      riders?.length && randomInt(4) === 0 ? riders : eligible,
    );
    return {
      theme,
      ride,
      plate,
      aisles,
      items,
      mirror,
      atlasWidth,
      atlasHeight,
      cols: 27,
      rows: 12,
      answer,
      target: answer.id,
    };
  }
  // Use staggered rows with bounded jitter so no target can be buried.
  // The puff is the distinguishing mark. Innocent lookalikes can share the
  // culprit's emoji, and a fresh culprit is drawn each time the case returns.
  const mystery = theme === whodunit;
  const pool = mystery ? [...themes.Faces, ...themes.Animals] : themes[theme];
  const clueId = (id) => (mystery ? "puff-" + id : id);
  const suspect = pick(pool.filter((id) => !used.includes(clueId(id))));
  const target = clueId(suspect);
  const distractors = pool.filter((id) => id !== target);
  const [cols, rows] = { Chill: [20, 10], Classic: [27, 14], Chaos: [35, 18] }[
    config.density
  ];
  // Leave space at the lower right for the puff, even on narrow TVs.
  const index = mystery
    ? randomInt(rows - 1) * cols + randomInt(cols - 1)
    : randomInt(cols * rows);
  const items = Array.from({ length: cols * rows }, (_, i) => ({
    id: i === index ? target : pick(distractors),
    x:
      ((i % cols) +
        0.78 +
        (Math.floor(i / cols) % 2 ? 0.17 : -0.17) +
        (Math.random() - 0.5) * 0.24) /
      (cols + 0.56),
    y:
      (Math.floor(i / cols) + 0.69 + (Math.random() - 0.5) * 0.28) /
      (rows + 0.38),
    angle: randomInt(-24, 25),
    size: randomInt(82, 108),
  }));
  const answer = items[index];
  if (mystery) {
    answer.suspect = suspect;
    answer.size = 100;
    answer.angle = 0;
    // Guarantee a lookalike even in the smallest crowd.
    items[(index + Math.floor(items.length / 2)) % items.length].id = suspect;
  }
  return { cols, rows, items, target, theme, answer };
}

export class Room {
  constructor(
    code,
    host,
    config,
    close,
    timing = { ready: readyMs, opening: openingMs, reveal: 4600 },
  ) {
    this.code = code;
    this.host = { id: "host", token: randomUUID(), socket: host };
    this.config = settings(config);
    this.close = close;
    this.timing = timing;
    this.players = [];
    this.finishes = [];
    this.phase = "lobby";
    this.round = 0;
    this.deadline = 0;
    this.used = [];
    this.backdrops = new Map();
    this.recovering = false;
  }
  add(name, local = false, avatar) {
    const available = spies
      .map((_, i) => i)
      .filter((i) => !this.players.some((p) => p.avatar === i));
    if (avatar === undefined) avatar = available[0];
    if (!available.includes(avatar)) return;
    if (
      this.players.length >= colors.length ||
      !["lobby", "final"].includes(this.phase)
    )
      return;
    const color = colors.find((c) => !this.players.some((p) => p.color === c));
    const player = {
      id: randomUUID(),
      token: randomUUID(),
      color,
      avatar,
      name,
      local,
      score: 0,
      x: 0.5,
      y: 0.5,
      locked: 0,
    };
    this.players.push(player);
    return player;
  }
  get winner() {
    return this.finishes[0] ?? null;
  }
  finished(id) {
    return this.finishes.some((f) => f.id === id);
  }
  get captain() {
    return this.players.find((p) => p.socket && !p.local);
  }
  get local() {
    return this.players.find((p) => p.local);
  }
  get active() {
    return this.players.filter((p) => p.socket);
  }
  practice(player, data) {
    if (
      this.phase !== "lobby" ||
      !player?.socket ||
      !Number.isFinite(data?.x) ||
      !Number.isFinite(data.y)
    )
      return;
    const previous = player.practice;
    if (previous?.done && !data.reset) return;
    const pos = data.reset
      ? initial(player.avatar)
      : { x: clamp(data.x), y: clamp(data.y) };
    const done = !!data.fire && onClue(player.avatar, pos);
    player.practice = { ...pos, done };
    this.host.socket?.emit("practice", {
      id: player.id,
      ...player.practice,
      miss: !!data.fire && !done,
    });
  }
  setAspect(round, aspect) {
    if (
      !this.board ||
      round !== this.round ||
      !Number.isFinite(aspect) ||
      aspect <= 0 ||
      aspect > 20 ||
      this.zone.aspect === aspect
    )
      return;
    this.zone.aspect = aspect;
    if (this.phase === "hunt" && this.winner && !this.paused) {
      for (const p of this.active)
        if (!p.local && !this.finished(p.id))
          p.socket.emit("aspect", { round, aspect });
    }
  }
  send() {
    const state = {
      code: this.code,
      phase: this.phase,
      config: this.config,
      round: this.round,
      captain: this.captain?.id,
      deadline: this.deadline,
      now: Date.now(),
      paused: this.paused,
      recovering: this.recovering,
      hostOnline: !!this.host.socket,
      target: this.board?.theme === whodunit ? "puff" : this.board?.target,
      culprit: this.phase === "reveal" ? this.board.answer.suspect : undefined,
      flip: this.board?.answer.flip,
      angle: this.board?.ride ? this.board.answer.angle : undefined,
      theme: this.board?.theme,
      winner: this.winner,
      finishes: this.finishes,
      report: this.phase === "final" ? this.report : undefined,
      players: this.players.map(
        ({
          id,
          name,
          color,
          x,
          y,
          score,
          socket,
          locked,
          local,
          avatar,
          practice,
        }) => ({
          practice: this.phase === "lobby" ? practice : undefined,
          avatar,
          id,
          name,
          color,
          ...(this.phase === "hunt" && this.finished(id) ? {} : { x, y }),
          score,
          online: !!socket,
          locked,
          local,
        }),
      ),
    };
    this.notifyPicker?.(this.players.map((p) => p.avatar));
    // Only agents still hunting after the first find receive guidance. Never
    // give a phone the board, the suspect's identity or another agent's aim aid.
    const guiding = this.phase === "hunt" && this.winner && !this.paused;
    const view = (p) =>
      guiding && p && !this.finished(p.id)
        ? { ...state, compass: this.zone }
        : state;
    this.host.socket?.emit("state", { ...view(this.local), board: this.board });
    for (const p of this.active) if (!p.local) p.socket.emit("state", view(p));
  }
  schedule(ms) {
    clearTimeout(this.timer);
    this.deadline = Date.now() + ms;
    this.timer = setTimeout(() => this.advance(), ms);
    this.send();
  }
  advance() {
    switch (this.phase) {
      case "ready":
        this.phase = "hunt";
        return this.schedule(this.config.seconds * 1000);
      case "hunt":
        return this.reveal();
      case "reveal":
        if (this.round < this.config.rounds) return this.next();
        // Freeze the roster before players can leave or join for a rematch.
        this.report = this.players
          .map(({ id, name, avatar, color, score, attempts, finds }) => ({
            id,
            name,
            avatar,
            color,
            score,
            attempts,
            finds,
          }))
          .sort((a, b) => b.score - a.score);
        for (const p of this.report)
          p.place =
            1 + this.report.findIndex((other) => other.score === p.score);
        this.phase = "final";
        this.board = null;
        this.deadline = 0;
        this.send();
    }
  }
  start() {
    if (
      !["lobby", "final"].includes(this.phase) ||
      !this.active.length ||
      !this.host.socket
    )
      return;
    this.players = this.active;
    this.report = null;
    for (const p of this.players) {
      p.score = 0;
      delete p.practice;
      p.attempts = 0;
      p.finds = [];
    }
    // Choose the scene order once per match so reconnects keep the same draw.
    this.pictures = [...waldoThemes];
    for (let i = this.pictures.length - 1; i > 0; i--) {
      const j = randomInt(i + 1);
      [this.pictures[i], this.pictures[j]] = [
        this.pictures[j],
        this.pictures[i],
      ];
    }
    this.used = [];
    this.round = 0;
    this.next();
  }
  lobby() {
    clearTimeout(this.timer);
    this.players = this.active;
    for (const p of this.players) p.score = 0;
    Object.assign(this, {
      phase: "lobby",
      board: null,
      round: 0,
      finishes: [],
      deadline: 0,
      paused: null,
      recovering: false,
    });
    this.send();
  }
  next() {
    this.round++;
    const theme = roundTheme(this.config, this.round, this.pictures);
    const plates = illustrations[theme]?.plates;
    let variant;
    if (plates) {
      // Each scene exhausts its own sets across rematches. Avoid an
      // immediate repeat even when starting a fresh draw.
      const bag = this.backdrops.get(theme) || { left: [] };
      if (!bag.left.length) bag.left = [...plates];
      const choices = bag.left.filter((id) => id !== bag.last);
      variant = pick(choices.length ? choices : bag.left);
      bag.left.splice(bag.left.indexOf(variant), 1);
      bag.last = variant;
      this.backdrops.set(theme, bag);
    }
    this.board = boardFor(
      this.config,
      this.round,
      this.used,
      this.pictures,
      variant,
    );
    const { answer, cols, rows } = this.board;
    this.zone = scenes[theme]
      ? sceneZone(theme, answer)
      : { x: answer.x, y: answer.y, cols, rows, puff: !!answer.suspect };
    this.zone.aspect = 2.2;
    this.used.push(this.board.target);
    this.phase = "ready";
    this.finishes = [];
    for (const [i, p] of this.players.entries()) {
      p.x = (i + 1) / (this.players.length + 1);
      p.y = 0.5;
      p.locked = 0;
    }
    this.schedule(
      this.timing.ready + (this.round === 1 ? (this.timing.opening ?? 0) : 0),
    );
  }
  pause(recovering = false) {
    if (!this.deadline || this.paused) return;
    clearTimeout(this.timer);
    this.paused = Math.max(1, this.deadline - Date.now());
    this.recovering = recovering;
    this.send();
  }
  resume() {
    if (!this.paused || !this.active.length || !this.host.socket) return;
    const ms = this.paused;
    this.paused = null;
    this.recovering = false;
    this.schedule(ms);
  }
  reveal() {
    this.phase = "reveal";
    this.schedule(this.timing.reveal);
  }
  finish(player, remaining) {
    const first = this.winner;
    const place = this.finishes.length + 1;
    const duration = this.config.seconds * 1000;
    const sprint = victoryMs + scrambleMs;
    // Each deadline is restored from time remaining on resume. Anchor later
    // finds to the first find so pauses never inflate a player's search time.
    const ms = first
      ? first.ms + sprint - remaining
      : Math.max(0, duration - remaining);
    const points = first
      ? Math.round((first.points * (10 - place)) / 10)
      : 100 + Math.ceil(100 * clamp(remaining / duration));
    player.score += points;
    player.finds.push({ round: this.round, ms, place });
    const { id, name, avatar, color } = player;
    this.finishes.push({ id, name, avatar, color, place, points, ms });
    if (this.active.every((p) => this.finished(p.id))) return this.reveal();
    if (!first) return this.schedule(sprint);
    this.send();
  }
  aim(player, data, fire = false) {
    const now = Date.now();
    if (
      !player ||
      this.phase !== "hunt" ||
      this.paused ||
      data?.round !== this.round ||
      now >= this.deadline ||
      this.finished(player.id) ||
      !Number.isFinite(data.x) ||
      !Number.isFinite(data.y)
    )
      return;
    player.x = clamp(data.x);
    player.y = clamp(data.y);
    if (fire && player.locked <= now) {
      player.attempts++;
      if (hitsTarget(this.zone, player))
        return this.finish(player, this.deadline - now);
      player.locked = Date.now() + 1350;
      const miss = { id: player.id, until: player.locked };
      this.host.socket?.emit("miss", miss);
      if (!player.local) player.socket?.emit("miss", miss);
    }
    // Long polling has gaps between requests. Queue the last position for the
    // next response so the sight does not get stuck when a thumb stops moving.
    const tv = this.host.socket;
    const channel =
      fire || data.settled === true || tv?.conn?.transport.name === "polling"
        ? tv
        : tv?.volatile;
    channel?.emit("cursor", {
      id: player.id,
      x: player.x,
      y: player.y,
    });
  }
  remove(p) {
    if (!p) return;
    if (this.phase === "lobby" || this.phase === "final")
      this.players = this.players.filter((v) => v !== p);
    else {
      p.socket = null;
      if (!this.active.length) return this.lobby();
    }
    this.send();
  }
  connected(p, socket) {
    clearTimeout(p.expiry);
    p.socket = socket;
    if (p === this.host && this.local) this.local.socket = socket;
    if (this.recovering && this.host.socket && this.active.length)
      return this.resume();
    this.send();
  }
  disconnect(p) {
    p.socket = null;
    if (p === this.host) {
      if (this.local) this.local.socket = null;
      p.expiry = setTimeout(() => {
        if (!p.socket) this.close();
      }, this.timing.hostExpiry ?? 120000);
    } else if (this.phase === "lobby") {
      p.expiry = setTimeout(() => {
        if (!p.socket && this.phase === "lobby") this.remove(p);
      }, 30000);
    }
    // An outage freezes the remaining time. A deliberate pause must never
    // become an automatic resume just because someone refreshed their page.
    if (
      (!this.host.socket || !this.active.length) &&
      this.deadline &&
      !this.paused
    )
      return this.pause(true);
    this.send();
  }
  destroy() {
    clearTimeout(this.timer);
    for (const p of [this.host, ...this.players]) {
      clearTimeout(p.expiry);
      if (!p.local) p.socket?.emit("closed");
    }
  }
}
