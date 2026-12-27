import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { arrange } from "../src/scene-layout.js";
import { coasters, tracks } from "../src/park/coasters.js";
import scene from "../src/park/scene.json" with { type: "json" };
import masks from "../src/park/masks.json" with { type: "json" };
import { Room, sceneHit } from "../src/game.js";
import { illustrations } from "../src/themes.js";

test("Park reshuffles 156 unique pieces and keeps riders on every track", () => {
  assert.deepEqual(illustrations.Park.plates, coasters);
  assert.equal(scene.items.length, 180);
  const seen = new Set();
  let seed = 21;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  for (const ride of coasters) {
    assert.ok(existsSync("public/park/" + ride + ".webp"));
    const trains = new Set(),
      queues = new Set();
    for (let i = 0; i < 12; i++) {
      const board = arrange("Park", { ...scene, masks }, random, ride);
      const { items, obscured } = board;
      const ids = new Set(items.map((p) => p.id));
      assert.equal(ids.size, 156);
      assert.equal(items.length, ids.size);
      assert.ok(obscured.size < 5, [...obscured].join(","));
      for (const id of ["A9", "C1", "C2", "G1", "B1", "B5"])
        assert.ok(ids.has(id));
      const cars = items.filter((p) => p.id[0] === "A");
      trains.add(cars.map((p) => p.x).join(","));
      queues.add(items.find((p) => p.id === "B1").x);
      assert.equal(cars.length, { comet: 14, rush: 15, serpent: 16 }[ride]);
      assert.equal(
        cars.some((p) => Math.abs(p.angle) > 90),
        ride !== "rush",
      );
      for (const p of items) {
        seen.add(p.id);
        const a = ((p.angle || 0) * Math.PI) / 180,
          c = Math.cos(a),
          s = Math.sin(a);
        const halfWidth = (p.w * Math.abs(c) + p.h * Math.abs(s)) / 2;
        const halfHeight = (p.h * Math.abs(c) + p.w * Math.abs(s)) / 2;
        assert.ok(
          Math.min(p.x, 1 - p.x) * 2200 >= halfWidth - 0.001,
          p.id + " clipped horizontally",
        );
        assert.ok(
          Math.min(p.y, 1 - p.y) * 1000 >= halfHeight - 0.001,
          p.id + " clipped vertically",
        );
        assert.ok(sceneHit("Park", p, p));
        if (p.id[0] !== "A") continue;
        const railX = p.x * 2200 - s * (p.h / 2 - 3),
          railY = p.y * 1000 + c * (p.h / 2 - 3);
        assert.ok(
          tracks[ride].points.some(
            (q) =>
              Math.abs(q.x - railX) < 0.001 && Math.abs(q.y - railY) < 0.001,
          ),
        );
        // Sample asymmetric edges to verify the inverse rotation, including misses.
        const flat = { ...p, angle: 0 };
        for (let dx = -57; dx <= 57; dx += 19)
          for (let dy = -57; dy <= 57; dy += 19) {
            assert.equal(
              sceneHit("Park", p, {
                x: p.x + (c * dx - s * dy) / 2200,
                y: p.y + (s * dx + c * dy) / 1000,
              }),
              sceneHit("Park", flat, {
                x: p.x + dx / 2200,
                y: p.y + dy / 1000,
              }),
            );
          }
      }
    }
    assert.equal(trains.size, 12);
    assert.equal(queues.size, 12);
  }
  assert.equal(seen.size, 180);
  for (const id of seen) assert.ok(existsSync("public/park/" + id + ".webp"));
});

test("The room exhausts all three rides across rematches and preserves the phone clue", () => {
  let message;
  const host = { emit() {} };
  const room = new Room("000", host, { mode: "Waldo", rounds: 3 }, () => {});
  const player = room.add("Kate");
  player.socket = {
    emit: (event, data) => {
      if (event === "state") message = data;
    },
  };
  const rides = [];
  try {
    for (let i = 0; i < 6; i++) {
      room.lobby();
      room.start();
      while (room.board.theme !== "Park") room.next();
      rides.push(room.board.ride);
      const board = room.board;
      room.send();
      assert.equal(message.angle, board.answer.angle);
      assert.equal(message.target, board.answer.id);
      assert.equal(message.flip, board.answer.flip);
      assert.equal(room.board, board);
      assert.ok(!message.board);
    }
    assert.equal(new Set(rides.slice(0, 3)).size, 3);
    assert.equal(new Set(rides.slice(3)).size, 3);
    assert.notEqual(rides[2], rides[3]);
  } finally {
    clearTimeout(room.timer);
  }
});
