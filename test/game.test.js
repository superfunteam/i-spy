import test from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { existsSync } from "node:fs";
import { io } from "socket.io-client";
import { Room, boardFor, settings } from "../src/game.js";
import { makeServer } from "../src/server.js";
import { defaults, themes, options } from "../src/themes.js";
import animated from "../src/animated.json" with { type: "json" };

test("all emoji assets exist and game options reject invalid values", () => {
  for (const id of Object.values(themes).flat())
    assert.ok(existsSync("public/emoji/" + id + ".webp"));
  for (const id of animated)
    assert.ok(existsSync("public/emoji/" + id + "-a.webp"));
  assert.deepEqual(
    settings({ rounds: 500, seconds: -2, theme: "nope", animate: "true" }),
    defaults,
  );
});
test("every board has one visible target and no repeat targets across a match", () => {
  for (const theme of options.theme)
    for (const density of options.density) {
      const used = [];
      for (let round = 1; round <= 10; round++) {
        const board = boardFor({ ...defaults, theme, density }, round, used);
        assert.equal(
          board.items.length,
          { Chill: 200, Classic: 378, Chaos: 630 }[density],
        );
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
test("misses lock shooting, stale guesses cannot win, and the first correct guess ends the round", () => {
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
    assert.equal(room.phase, "reveal");
    assert.equal(room.winner.name, "B");
    assert.equal(b.score, 200);
    assert.equal(a.score, 0);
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
    for (let round = 1; round <= 3; round++) {
      if (round !== 1)
        state = await waitFor(
          host,
          "state",
          (s) => s.phase === "hunt" && s.round === round,
        );
      const data = { ...state.board.answer, round };
      returning.emit("move", data);
      assert.equal((await waitFor(host, "cursor")).x, data.x);
      returning.emit("fire", data);
      const result = await waitFor(host, "state", (s) => s.phase === "reveal");
      assert.equal(result.winner.name, "One");
    }
    const final = await waitFor(host, "state", (s) => s.phase === "final");
    assert.ok(final.players[0].score > 300);
    host.emit("act", "start");
    const again = await waitFor(host, "state", (s) => s.phase === "ready");
    assert.equal(again.players[0].score, 0);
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
