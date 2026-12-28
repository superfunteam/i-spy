import { test } from "node:test";
import { existsSync } from "node:fs";
import assert from "node:assert/strict";
import { arrange } from "../src/scene-layout.js";
import { Room, boardFor, sceneHit } from "../src/game.js";
import {
  defaults,
  illustrations,
  options,
  waldoThemes,
} from "../src/themes.js";
import scene from "../src/mall/scene.json" with { type: "json" };
import masks from "../src/mall/masks.json" with { type: "json" };
import {
  malls,
  storefronts,
  stair,
  atriumWidth,
  galleryEdge,
  floorHeight,
} from "../src/mall/architecture.js";

test("Mall keeps passengers on treads, kiosks on their floors and the chase together", () => {
  const mall = { ...scene, masks };
  let seed = 1729;
  const random = () =>
    (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
  assert.equal(scene.items.length, 204);
  assert.deepEqual(Object.keys(malls), illustrations.Mall.plates);
  const seen = new Set(),
    routes = new Set(),
    selections = new Set(),
    shops = new Set();
  for (const [name, plan] of Object.entries(malls)) {
    assert.ok(existsSync("public/mall/" + name + ".webp"));
    assert.equal(new Set(plan.shops).size, 8);
    for (const s of storefronts(plan)) {
      shops.add(s.shop);
      assert.ok(s.x + s.w <= plan.left || s.x >= plan.left + atriumWidth);
    }
    for (let i = 0; i < 16; i++) {
      const { items, plate, obscured } = arrange("Mall", mall, random, name);
      assert.equal(plate, name);
      assert.equal(items.length, 156);
      const ids = items.map((p) => p.id);
      assert.equal(new Set(ids).size, 156);
      selections.add(ids.sort().join(","));
      assert.ok(obscured.size < 5, [...obscured].join(","));
      const find = (id) => items.find((p) => p.id === id);
      const bean = find("A1");
      routes.add([bean.y > 0.5, bean.flip].join());
      for (const id of ["A2", "D1"]) {
        const p = find(id);
        assert.equal(p.flip, bean.flip);
        assert.equal(p.x < bean.x, !p.flip);
        assert.ok(Math.abs(p.y - bean.y) < 0.06);
      }
      assert.ok(find("I1").y > 0.5 && find("I4").y < 0.5 && find("I8").y < 0.5);
      const steps = [];
      let pets = 0;
      for (const p of items) {
        seen.add(p.id);
        assert.ok(Math.min(p.x, 1 - p.x) * 2200 >= p.w / 2 - 0.001, p.id);
        assert.ok(Math.min(p.y, 1 - p.y) * 1000 >= p.h / 2 - 0.001, p.id);
        assert.ok(
          p.ax + 2 * p.w <= scene.atlasWidth &&
            p.ay + 2 * p.h <= scene.atlasHeight,
        );
        assert.ok(sceneHit("Mall", p, p));
        assert.ok(!sceneHit("Mall", p, { x: p.x + 0.095, y: p.y }));
        const dx = p.x * 2200 - plan.left,
          y = p.y * 1000 + p.h / 2;
        if (dx <= 0 || dx >= atriumWidth) {
          assert.ok(
            y <= galleryEdge || y - p.h >= floorHeight + 95,
            p.id + " crossed the balcony or store lettering",
          );
        } else {
          const x = plan.reverse ? atriumWidth - dx : dx;
          const tread = Math.floor((x - stair.x) / stair.dx);
          if (Math.abs(y - (stair.y + tread * stair.dy)) < 0.001) {
            assert.ok(
              Math.abs(x - (stair.x + (tread + 0.5) * stair.dx)) < 0.001,
            );
            steps.push(tread);
          } else if (y > galleryEdge) {
            assert.ok(
              y - p.h >= floorHeight + 95 ||
                (p.id.startsWith("B") && x > 440 && y >= 651),
            );
            if (x > 400 && y > 980) {
              assert.match(p.id, /^G([1-9]|1[0-2])$/);
              pets++;
            }
          } else {
            assert.ok(y - p.h >= 107);
          }
        }
      }
      assert.equal(pets, 2);
      assert.deepEqual(steps, [1, 4, 7, 10, 13, 16]);
    }
  }
  assert.equal(shops.size, 12);
  assert.equal(seen.size, 204);
  assert.equal(routes.size, 4);
  assert.equal(selections.size, 48);
  for (const id of seen) assert.ok(existsSync("public/mall/" + id + ".webp"));
});

test("Mall has unique, hittable clues in every difficulty", () => {
  for (const density of options.density) {
    const used = [];
    for (let i = 0; i < 10; i++) {
      const b = boardFor(
        { ...defaults, mode: "Waldo", rounds: 10, density },
        i + 1,
        used,
        ["Mall"],
      );
      assert.equal(b.items.filter((p) => p.id === b.target).length, 1);
      assert.ok(!used.includes(b.target));
      assert.ok(sceneHit("Mall", b.answer, b.answer));
      used.push(b.target);
    }
  }
});

test("All five pictures appear and Mall cycles independently across rematches", (t) => {
  let phone;
  const room = new Room(
    "999",
    { emit() {} },
    { mode: "Waldo", rounds: 5 },
    () => {},
  );
  t.after(() => room.destroy());
  const player = room.add("Shopper");
  player.socket = {
    emit: (type, data) => {
      if (type === "state") phone = data;
    },
  };
  const plans = [];
  for (let i = 0; i < 3; i++) {
    room.lobby();
    room.start();
    const played = new Set();
    for (let n = 0; n < 5; n++) {
      if (n) room.next();
      played.add(room.board.theme);
      if (room.board.theme === "Mall") {
        plans.push(room.board.plate);
        const snapshot = structuredClone(room.board);
        room.send();
        assert.deepEqual(room.board, snapshot);
        assert.equal(phone.target, snapshot.answer.id);
        assert.equal(phone.flip, snapshot.answer.flip);
        assert.equal(phone.board, undefined);
      }
    }
    assert.deepEqual(played, new Set(waldoThemes));
  }
  assert.equal(new Set(plans).size, 3);
});
