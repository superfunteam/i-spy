import test from "node:test";
import assert from "node:assert/strict";
import { Room } from "../src/game.js";
import { bearing } from "../src/target.js";
import { whodunit } from "../src/themes.js";

test("compass uses the TV's proportions and closes the ring at a valid hit", () => {
  const zone = { x: 0.5, y: 0.5, cols: 27, rows: 14, aspect: 2 };
  assert.equal(bearing(zone, { x: 0, y: 0.5 }).angle, 0);
  assert.equal(bearing(zone, { x: 1, y: 0.5 }).angle, Math.PI);
  assert.equal(bearing(zone, { x: 0.5, y: 1 }).angle, -Math.PI / 2);
  assert.equal(bearing(zone, { x: 0.5, y: 0 }).angle, Math.PI / 2);
  assert.equal(bearing(zone, { x: 0.25, y: 0 }).angle, Math.PI / 4);
  const approach = [0, 0.25, 0.39, 0.47, 0.49].map(
    (x) => bearing(zone, { x, y: 0.5 }).away,
  );
  assert.deepEqual(approach, [45, 22, 10, 3, 0]);
  const puff = { x: 0.5 + 0.5 / 27, y: 0.5 + 0.4 / 14 };
  assert.equal(bearing(zone, puff).locked, false);
  assert.equal(bearing({ ...zone, puff: true }, puff).locked, true);
});

function device() {
  return {
    emit(event, data) {
      this[event] = structuredClone(data);
    },
  };
}

for (const config of [{ mode: "Emoji", theme: whodunit }, { mode: "Waldo" }]) {
  test(
    config.mode +
      " guidance is only available to active chasers during the scramble",
    (t) => {
      const tv = device();
      const room = new Room("123", tv, config, () => {});
      t.after(() => room.destroy());
      const [a, b, c] = ["A", "B", "C"].map((name) => room.add(name));
      for (const player of room.players) room.connected(player, device());
      room.start();
      room.setAspect(1, 1.95);
      room.setAspect(0, 1);
      room.setAspect(1, NaN);
      assert.equal(b.socket.state.compass, undefined);
      room.advance();
      assert.equal(b.socket.state.compass, undefined);
      const { x, y } = room.board.answer;
      const hit = { x, y, round: 1 };
      room.aim(a, hit, true);
      assert.equal(tv.state.compass, undefined);
      assert.equal(a.socket.state.compass, undefined);
      const hint = b.socket.state.compass;
      assert.equal(b.socket.state.board, undefined);
      assert.equal(hint.id, undefined);
      assert.equal(hint.suspect, undefined);
      assert.equal(hint.aspect, 1.95);
      assert.equal(bearing(hint, hit).locked, true);
      if (config.mode === "Waldo") assert.equal(hint.mask.length, 16);
      else assert.equal(hint.puff, true);
      room.setAspect(1, 2);
      assert.deepEqual(b.socket.aspect, { aspect: 2, round: 1 });
      assert.equal(a.socket.aspect, undefined);
      room.pause();
      assert.equal(b.socket.state.compass, undefined);
      room.resume();
      assert.equal(b.socket.state.compass.aspect, 2);
      room.aim(b, hit, true);
      assert.equal(b.socket.state.compass, undefined);
      room.disconnect(c);
      room.connected(c, device());
      assert.equal(c.socket.state.compass.x, x);
      assert.equal(c.socket.state.compass.y, y);
      room.advance();
      assert.equal(c.socket.state.phase, "reveal");
      assert.equal(c.socket.state.compass, undefined);
      room.advance();
      room.advance();
      assert.equal(c.socket.state.compass, undefined);
    },
  );
}
