import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { io } from "socket.io-client";
import { Room, boardFor, settings, sceneHit } from "../src/game.js";
import { makeServer } from "../src/server.js";
import {
  defaults,
  themes,
  emojiThemes,
  whodunit,
  options,
  waldoThemes,
  waldoCount,
  roundTheme,
} from "../src/themes.js";
import { goal, initial, onClue } from "../src/practice.js";
import animated from "../src/animated.json" with { type: "json" };

test("every agent gets a different, reachable practice clue", () => {
  const ids = new Set();
  for (let avatar = 0; avatar < 12; avatar++) {
    const target = goal(avatar);
    assert.ok(existsSync("public/emoji/" + target.id + ".webp"));
    assert.ok(!onClue(avatar, initial(avatar)));
    assert.ok(onClue(avatar, target));
    ids.add(target.id);
  }
  assert.equal(ids.size, 12);
});

test("practice stays in the lobby, survives reconnects and never scores", (t) => {
  const events = [];
  const socket = { emit: (event, data) => events.push({ event, data }) };
  const room = new Room("711", socket, defaults, () => {});
  t.after(() => room.destroy());
  const player = room.add("Fox");
  room.connected(player, socket);
  room.practice(player, { x: NaN, y: Infinity, fire: true });
  assert.equal(player.practice, undefined);
  room.practice(player, { ...initial(0), fire: true });
  assert.equal(events.at(-1).data.miss, true);
  const shot = { ...goal(0), fire: true };
  room.practice(player, shot);
  assert.equal(events.at(-1).data.done, true);
  assert.equal(player.score, 0);
  room.disconnect(player);
  room.connected(player, socket);
  assert.equal(events.at(-1).data.players[0].practice.done, true);
  room.practice(player, { ...shot, reset: true, fire: false });
  assert.deepEqual(player.practice, initial(0));
  room.start();
  room.advance();
  room.practice(player, shot);
  assert.equal(player.practice, undefined);
  assert.equal(player.attempts, 0);
  assert.equal(player.score, 0);
  assert.equal(room.phase, "hunt");
});
test("all emoji assets exist and game options reject invalid values", () => {
  for (const id of Object.values(themes).flat())
    assert.ok(existsSync("public/emoji/" + id + ".webp"));
  for (const id of animated)
    assert.ok(existsSync("public/emoji/" + id + "-a.webp"));
  assert.deepEqual(
    settings({
      mode: "nope",
      rounds: 500,
      seconds: -2,
      theme: "nope",
      animate: "true",
    }),
    defaults,
  );
});
test("all match lengths respect mode, emoji selection and scene rotation", () => {
  for (const rounds of options.rounds) {
    for (const mode of options.mode) {
      for (const theme of [...options.theme, "Beach", "Airport"]) {
        const config = settings({ rounds, mode, theme });
        const drawn = waldoCount(config);
        if (mode === "Emoji") assert.equal(drawn, 0);
        if (mode === "Waldo") assert.equal(drawn, rounds);
        if (mode === "Shuffle") {
          assert.ok(Math.abs(rounds - 2 * drawn) <= 1);
          assert.equal(waldoCount({ ...config, rounds: 3 }), 2);
        }
        const order = Array.from({ length: rounds }, (_, i) =>
          roundTheme(config, i + 1),
        );
        const emoji = order.slice(0, rounds - drawn);
        const cycle = emojiThemes.includes(theme) ? [theme] : emojiThemes;
        assert.deepEqual(
          emoji,
          emoji.map((_, i) => cycle[i % cycle.length]),
        );
        const scenes = order.slice(rounds - drawn);
        assert.deepEqual(
          scenes,
          scenes.map((_, i) => waldoThemes[i % waldoThemes.length]),
        );
      }
    }
  }
});
test("the default second round is a whodunit, with one visible puff and innocent lookalikes", async () => {
  const { pieces } = await import("../src/board.js");
  assert.equal(roundTheme(defaults, 2), whodunit);
  assert.ok(existsSync("public/emoji/puff.svg"));
  for (const density of options.density) {
    const board = boardFor({ ...defaults, density }, 2);
    assert.equal(board.items.filter((p) => p.suspect).length, 1);
    assert.ok(board.items.some((p) => p.id === board.answer.suspect));
    assert.ok(existsSync("public/emoji/" + board.answer.suspect + ".webp"));
    for (const animate of [false, true]) {
      const html = pieces(board, animate);
      assert.equal(html.match(/puff\.svg/g)?.length, 1);
      assert.equal(html.match(/piece answer/g)?.length, 1);
      if (!animate) assert.doesNotMatch(html, /-a\.webp/);
    }
  }
});

test("only the guilty emoji and puff score, and controllers see the culprit after the scramble", (t) => {
  const room = new Room(
    "283",
    { emit() {} },
    { mode: "Emoji", theme: whodunit },
    () => {},
  );
  t.after(() => room.destroy());
  let phone;
  const a = room.add("Ace"),
    b = room.add("Bee"),
    c = room.add("Cat");
  a.socket =
    b.socket =
    c.socket =
      {
        emit(event, data) {
          if (event === "state") phone = data;
        },
      };
  room.start();
  room.advance();
  const { answer, items, cols, rows } = room.board;
  assert.equal(phone.target, "puff");
  assert.equal(phone.culprit, undefined);
  assert.equal(phone.board, undefined);
  room.aim(
    c,
    { ...items.find((p) => p.id === answer.suspect), round: 1 },
    true,
  );
  assert.equal(c.score, 0);
  assert.ok(c.locked);
  room.aim(
    a,
    { x: answer.x + 0.5 / cols, y: answer.y + 0.38 / rows, round: 1 },
    true,
  );
  assert.equal(room.winner.id, a.id);
  room.aim(b, { ...answer, round: 1 }, true);
  assert.equal(room.finishes[1].id, b.id);
  assert.equal(phone.phase, "hunt");
  assert.equal(phone.culprit, undefined);
  room.advance();
  assert.equal(phone.culprit, answer.suspect);
  room.advance();
  assert.equal(phone.culprit, undefined);
  assert.notEqual(room.board.answer.suspect, answer.suspect);
});

test("every board has one visible target and no repeat targets across a match", () => {
  for (const [mode, theme] of [
    ...options.theme.map((theme) => ["Emoji", theme]),
    ["Waldo", "Shuffle"],
    ["Shuffle", "Shuffle"],
  ])
    for (const density of options.density) {
      const used = [];
      for (let round = 1; round <= 10; round++) {
        const board = boardFor(
          { ...defaults, rounds: 10, mode, theme, density },
          round,
          used,
        );
        if (waldoThemes.includes(board.theme)) {
          assert.ok(
            board.items.length > 0 && board.atlasWidth && board.atlasHeight,
          );
        } else {
          assert.equal(
            board.items.length,
            { Chill: 200, Classic: 378, Chaos: 630 }[density],
          );
        }
        assert.equal(
          board.items.filter((p) => p.id === board.target).length,
          1,
        );
        assert.equal(used.includes(board.target), false);
        assert.ok(
          board.items.every((p) => p.x > 0 && p.x < 1 && p.y > 0 && p.y < 1),
        );
        used.push(board.target);
      }
    }
});
for (const [name, count] of [
  ["Beach", 152],
  ["Airport", 172],
]) {
  test(
    name +
      " cutouts match the map, every center scores, and distant shots miss",
    () => {
      const board = boardFor(
        { ...defaults, mode: "Waldo" },
        waldoThemes.indexOf(name) + 1,
      );
      assert.equal(board.theme, name);
      assert.equal(new Set(board.items.map((p) => p.id)).size, count);
      for (const p of board.items) {
        assert.ok(
          existsSync("public/" + name.toLowerCase() + "/" + p.id + ".webp"),
        );
        assert.ok(
          p.ax + 2 * p.w <= board.atlasWidth &&
            p.ay + 2 * p.h <= board.atlasHeight,
        );
        assert.ok(sceneHit(name, p, p));
        assert.ok(!sceneHit(name, p, { x: p.x + 0.12, y: p.y }));
        assert.ok(!sceneHit(name, p, { x: p.x, y: p.y + 0.2 }));
      }
      const clue = board.items.find(
        (p) => p.id === (name === "Beach" ? "D12" : "D8"),
      );
      assert.ok(sceneHit(name, clue, { x: clue.x + 0.018, y: clue.y }));
    },
  );
}
test("misses lock shooting, stale guesses cannot win, and each agent can only score once", () => {
  const room = new Room(
    "999",
    { emit() {}, volatile: { emit() {} } },
    defaults,
    () => {},
  );
  const a = room.add("A"),
    b = room.add("B");
  a.socket = b.socket = { emit() {}, volatile: { emit() {} } };
  try {
    room.start();
    room.advance();
    const hit = { ...room.board.answer, round: room.round };
    room.aim(a, { ...hit, round: 0 }, true);
    room.aim(a, { x: 0, y: 0, round: 1 }, true);
    room.aim(a, hit, true);
    assert.equal(room.phase, "hunt");
    assert.ok(a.locked > Date.now());
    room.aim(b, hit, true);
    room.aim(b, hit, true);
    assert.equal(room.phase, "hunt");
    assert.equal(room.finishes.length, 1);
    room.advance();
    assert.equal(room.phase, "reveal");
    assert.equal(room.winner.name, "B");
    assert.equal(b.score, 200);
    assert.equal(a.score, 0);
    assert.equal(a.attempts, 1);
    assert.equal(b.attempts, 1);
    assert.equal(b.finds.length, 1);
    room.advance();
    room.advance();
    room.pause();
    room.aim(b, { ...room.board.answer, round: 2 }, true);
    assert.equal(room.phase, "hunt");
    room.resume();
    room.advance();
    assert.equal(room.winner, null);
    assert.equal(room.phase, "reveal");
  } finally {
    room.destroy();
  }
});

test("eight agents share a single scramble including after pause and reconnect", (t) => {
  const socket = { emit() {}, volatile: { emit() {} } };
  const room = new Room(
    "524",
    socket,
    { mode: "Emoji", seconds: 15 },
    () => {},
  );
  t.after(() => room.destroy());
  const players = Array.from({ length: 8 }, (_, i) => {
    const player = room.add("Spy " + i, i === 0);
    player.socket = socket;
    return player;
  });
  room.start();
  room.advance();
  const hit = { ...room.board.answer, round: room.round };
  room.deadline = Date.now() + 100;
  room.aim(players[0], hit, true);
  assert.equal(room.phase, "hunt");
  assert.ok(room.deadline - Date.now() > 6000);
  assert.equal(players[0].score, 101);
  room.pause();
  room.aim(players[1], hit, true);
  assert.equal(players[1].attempts, 0);
  room.paused = 3200;
  room.resume();
  const deadline = room.deadline;
  room.disconnect(players[0]);
  room.connected(players[0], socket);
  room.aim(players[0], hit, true);
  assert.equal(players[0].attempts, 1);
  for (const p of players.slice(1)) {
    assert.equal(room.phase, "hunt");
    assert.equal(room.deadline, deadline);
    room.aim(p, hit, true);
  }
  assert.equal(room.phase, "reveal");
  assert.deepEqual(
    players.map((p) => p.score),
    [101, 81, 71, 61, 51, 40, 30, 20],
  );
  assert.deepEqual(
    room.finishes.map((f) => f.place),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
  assert.equal(room.winner.id, players[0].id);
  const delay = players[1].finds[0].ms - players[0].finds[0].ms;
  assert.ok(delay >= 2900 && delay < 3000);
  room.advance();
  assert.deepEqual(room.finishes, []);
});

test("a late shot misses the cutoff and solo finds reveal immediately", (t) => {
  const socket = { emit() {} };
  const room = new Room("325", socket, defaults, () => {});
  t.after(() => room.destroy());
  const a = room.add("Solo");
  a.socket = socket;
  room.start();
  room.advance();
  room.aim(a, { ...room.board.answer, round: 1 }, true);
  assert.equal(room.phase, "reveal");
  room.lobby();
  const b = room.add("Bee");
  b.socket = socket;
  room.start();
  room.advance();
  const hit = { ...room.board.answer, round: 1 };
  room.aim(a, hit, true);
  room.deadline = Date.now();
  room.aim(b, hit, true);
  room.advance();
  assert.equal(b.score, 0);
  assert.equal(room.finishes.length, 1);
  assert.equal(room.winner.id, a.id);
});

function waitFor(socket, event, predicate = () => true) {
  return new Promise((resolve) => {
    function check(data) {
      if (!predicate(data)) return;
      socket.off(event, check);
      resolve(data);
    }
    socket.on(event, check);
  });
}
test(
  "two phones and a TV play a full match, reconnect, rematch and close",
  { timeout: 8000 },
  async (t) => {
    const server = makeServer((_, res) => res.end(), { ready: 55, reveal: 60 });
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    const clients = [];
    t.after(() => {
      for (const s of clients) s.disconnect();
      server.close();
    });
    function open(transport = "websocket") {
      const s = io("http://127.0.0.1:" + server.address().port, {
        transports: [transport],
        forceNew: true,
      });
      clients.push(s);
      return s;
    }
    const host = open("polling"),
      a = open(),
      b = open();
    host.emit("host", { rounds: 3, animate: false });
    const { code } = await waitFor(host, "state");
    assert.match(code, /^[0-9]{3}$/);
    a.emit("join", { code, name: "One" });
    const session = await waitFor(a, "session");
    b.emit("join", { code, name: "one" });
    assert.match(await waitFor(b, "problem"), /taken/);
    b.emit("join", { code, name: "Two" });
    await waitFor(b, "session");
    const first = waitFor(host, "state", (s) => s.phase === "hunt");
    a.emit("act", "start");
    const phone = await waitFor(a, "state", (s) => s.phase === "ready");
    assert.ok(!phone.board);
    let state = await first;
    a.disconnect();
    await waitFor(host, "state", (s) => !s.players[0].online);
    const returning = open("polling");
    returning.emit("join", session);
    assert.equal((await waitFor(returning, "session")).id, session.id);
    const pictures = new Set();
    for (let round = 1; round <= 3; round++) {
      if (round !== 1)
        state = await waitFor(
          host,
          "state",
          (s) => s.phase === "hunt" && s.round === round,
        );
      if (round === 1) assert.equal(state.theme, "Faces");
      else {
        assert.ok(waldoThemes.includes(state.theme));
        assert.ok(!pictures.has(state.theme));
        pictures.add(state.theme);
      }
      const data = { ...state.board.answer, round };
      returning.emit("move", data);
      assert.equal((await waitFor(host, "cursor")).x, data.x);
      const sprint = waitFor(b, "state", (s) => s.phase === "hunt" && s.winner);
      returning.emit("fire", data);
      const snapshot = await sprint;
      assert.equal(snapshot.players[0].x, undefined);
      assert.equal(snapshot.board, undefined);
      b.emit("fire", data);
      const result = await waitFor(host, "state", (s) => s.phase === "reveal");
      assert.equal(result.winner.name, "One");
    }
    const final = await waitFor(host, "state", (s) => s.phase === "final");
    assert.ok(final.players[0].score > 300);
    assert.deepEqual(
      final.report[0].finds.map((f) => f.round),
      [1, 2, 3],
    );
    assert.equal(final.report[0].attempts, 3);
    assert.equal(final.report[1].attempts, 3);
    assert.deepEqual(
      final.report[1].finds.map((f) => f.place),
      [2, 2, 2],
    );
    assert.equal(final.report[1].place, 2);
    assert.equal(final.report[0].place, 1);
    host.emit("act", "start");
    const again = await waitFor(host, "state", (s) => s.phase === "ready");
    assert.equal(again.players[0].score, 0);
    assert.equal(again.report, undefined);
    assert.equal(again.theme, "Faces");
    host.emit("act", "leave");
    await waitFor(b, "closed");
  },
);

test("all twelve spies are available and the server enforces unique avatars and eight seats", () => {
  const room = new Room("838", {}, defaults, () => {});
  for (let i = 0; i < 12; i++)
    assert.ok(existsSync("public/spies/" + i + ".webp"));
  assert.equal(room.add("Annie", false, 11).avatar, 11);
  assert.equal(room.add("Beau", false, 11), undefined);
  assert.equal(room.add("Clue", false, 12), undefined);
  for (let i = 0; i < 7; i++)
    assert.equal(room.add("Agent " + i, false, i).avatar, i);
  assert.equal(room.add("Too many", false, 9), undefined);
  assert.equal(new Set(room.players.map((p) => p.color)).size, 8);
});

test("solo recovery resumes the same board and preserves a manual pause", () => {
  const socket = { emit() {}, volatile: { emit() {} } };
  const room = new Room("129", socket, defaults, () => {});
  try {
    const phone = room.add("Solo");
    room.connected(phone, socket);
    room.start();
    room.advance();
    const board = room.board;
    room.aim(phone, { round: 1, x: 0.37, y: 0.61 });
    for (const device of [phone, room.host]) {
      room.disconnect(device);
      assert.ok(room.recovering);
      assert.ok(room.paused > 0);
      room.connected(device, socket);
      assert.equal(room.paused, null);
      assert.equal(room.recovering, false);
      assert.equal(room.board, board);
      assert.equal(phone.x, 0.37);
    }
    room.pause();
    const time = room.paused;
    room.disconnect(room.host);
    room.connected(room.host, socket);
    assert.equal(room.paused, time);
    room.resume();
    room.disconnect(phone);
    room.disconnect(room.host);
    room.connected(phone, socket);
    assert.ok(room.paused);
    room.connected(room.host, socket);
    assert.equal(room.paused, null);
  } finally {
    room.destroy();
  }
});

test("animation is bounded, repeatable, and disabled when requested", async () => {
  const { motionSlots } = await import("../src/board.js");
  for (const theme of Object.keys(themes)) {
    const { items } = boardFor({ ...defaults, theme, density: "Chaos" }, 1);
    const slots = motionSlots(items, true);
    assert.ok(slots.size > 0 && slots.size <= 36);
    assert.deepEqual(motionSlots(items, true), slots);
    assert.equal(motionSlots(items, false).size, 0);
    for (const id of new Set(items.map((p) => p.id))) {
      assert.ok([...slots].filter((i) => items[i].id === id).length <= 3);
    }
  }
});

test("every shipped motion clip keeps a stable visible silhouette", async () => {
  const { stableClip } = await import("../scripts/motion.js");
  for (const id of animated)
    assert.ok(await stableClip("public/emoji/" + id + "-a.webp"), id);
});

test("a reconnected host cancels its abandoned room timeout", async () => {
  const host = { emit() {} };
  let closed = 0;
  const room = new Room(
    "102",
    host,
    defaults,
    () => {
      closed++;
    },
    { hostExpiry: 20 },
  );
  try {
    room.disconnect(room.host);
    room.connected(room.host, host);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(closed, 0);
    room.disconnect(room.host);
    await new Promise((resolve) => setTimeout(resolve, 50));
    assert.equal(closed, 1);
  } finally {
    room.destroy();
  }
});

test("reports retain shared places and active search time, then reset on rematch", () => {
  const socket = { emit() {}, volatile: { emit() {} } };
  const room = new Room("626", socket, { rounds: 3, mode: "Emoji" }, () => {});
  try {
    const a = room.add("Ace"),
      b = room.add("Bee");
    a.socket = b.socket = socket;
    room.start();
    for (const p of [a, b]) {
      room.advance();
      room.pause();
      room.paused = room.config.seconds * 1000 - 1100;
      room.resume();
      room.aim(p, { round: room.round, ...room.board.answer }, true);
      room.advance();
      room.advance();
    }
    room.advance();
    room.advance();
    room.advance();
    assert.equal(room.phase, "final");
    assert.deepEqual(
      room.report.map((p) => p.place),
      [1, 1],
    );
    assert.ok(
      room.report.every((p) => p.finds[0].ms >= 1100 && p.finds[0].ms < 1200),
    );
    room.remove(b);
    room.add("New");
    assert.deepEqual(
      room.report.map((p) => p.name),
      ["Ace", "Bee"],
    );
    room.start();
    assert.equal(a.attempts, 0);
    assert.deepEqual(a.finds, []);
    for (let i = 0; i < 9; i++) room.advance();
    assert.equal(room.report.length, 1);
    assert.equal(room.report[0].score, 0);
    assert.equal(room.report[0].attempts, 0);
  } finally {
    room.destroy();
  }
});
