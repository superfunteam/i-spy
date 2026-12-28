import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { arrange } from "../src/scene-layout.js";
import scene from "../src/school/scene.json" with { type: "json" };
import masks from "../src/school/masks.json" with { type: "json" };
import { Room, sceneHit, boardFor } from "../src/game.js";
import { illustrations, defaults, waldoThemes } from "../src/themes.js";

const sets = illustrations.School.plates;
test("School shuffles the entire cast, seating plan and trophy chase", () => {
  const school = { ...scene, masks };
  let seed = 177;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  assert.equal(scene.items.length, 216);
  const seen = new Set(),
    layouts = new Set(),
    routes = new Set();
  for (const set of sets) {
    assert.ok(existsSync("public/school/" + set + ".webp"));
    for (let i = 0; i < 12; i++) {
      const board = arrange("School", school, random, set);
      const { items, aisles, obscured } = board;
      assert.equal(board.plate, set);
      assert.equal(items.length, 168);
      assert.equal(new Set(items.map((p) => p.id)).size, 168);
      assert.equal(aisles.length, 6);
      layouts.add(aisles.join(","));
      assert.ok(obscured.size < 5, [...obscured].join(","));
      const crowd = items.filter((p) => /^[A-D]/.test(p.id));
      assert.equal(crowd.length, 80);
      for (const p of crowd) {
        assert.ok(p.y > 0.45, p.id);
        const start = p.y > 0.79 ? 3 : 0;
        for (const x of aisles.slice(start, start + 3))
          assert.ok(Math.abs(p.x * 2200 - x) > p.w / 2 + 44, p.id);
      }
      const find = (id) => items.find((p) => p.id === id);
      const goose = find("G1"),
        principal = find("G2");
      assert.equal(principal.flip, goose.flip);
      assert.equal(principal.x < goose.x, !goose.flip);
      assert.ok(Math.abs(principal.y - goose.y) < 0.06);
      routes.add([goose.y < 0.45, goose.flip].join());
      assert.ok(find("G6").y < 0.45);
      for (const p of items) {
        seen.add(p.id);
        assert.ok(Math.min(p.x, 1 - p.x) * 2200 >= p.w / 2 - 0.001, p.id);
        assert.ok(Math.min(p.y, 1 - p.y) * 1000 >= p.h / 2 - 0.001, p.id);
        assert.ok(
          p.ax + 2 * p.w <= scene.atlasWidth &&
            p.ay + 2 * p.h <= scene.atlasHeight,
        );
        assert.ok(sceneHit("School", p, p));
        assert.ok(!sceneHit("School", p, { x: p.x + 0.06, y: p.y }));
      }
    }
  }
  assert.equal(seen.size, 216);
  assert.equal(layouts.size, 36);
  assert.equal(routes.size, 4);
  for (const id of seen) assert.ok(existsSync("public/school/" + id + ".webp"));
});

test("School has playable clues for every difficulty, even after nine prior hunts", () => {
  for (const density of ["Chill", "Classic", "Chaos"]) {
    const used = [];
    for (let i = 0; i < 10; i++) {
      const board = boardFor(
        { ...defaults, mode: "Waldo", rounds: 10, density },
        i + 1,
        used,
        ["School"],
      );
      assert.ok(!used.includes(board.target));
      assert.ok(sets.includes(board.plate));
      assert.ok(board.items.includes(board.answer));
      used.push(board.target);
    }
  }
});

test("Rematches cycle the three stage sets and reconnects preserve the phone clue", () => {
  let phone, host;
  const room = new Room(
    "999",
    {
      emit: (type, data) => {
        if (type === "state") host = data;
      },
    },
    { rounds: 5, mode: "Waldo" },
    () => {},
  );
  const player = room.add("Alex");
  player.socket = {
    emit: (type, data) => {
      if (type === "state") phone = data;
    },
  };
  const played = [];
  try {
    for (let i = 0; i < 6; i++) {
      room.lobby();
      room.start();
      for (
        let n = 1;
        room.board.theme !== "School" && n < waldoThemes.length;
        n++
      )
        room.next();
      assert.equal(room.board.theme, "School");
      const board = structuredClone(room.board);
      played.push(board.plate);
      room.send();
      assert.deepEqual(host.board, board);
      assert.equal(phone.target, board.answer.id);
      assert.equal(phone.flip, board.answer.flip);
      assert.equal(phone.board, undefined);
    }
    for (const group of [played.slice(0, 3), played.slice(3)])
      assert.deepEqual(new Set(group), new Set(sets));
    assert.notEqual(played[2], played[3]);
  } finally {
    clearTimeout(room.timer);
  }
});
