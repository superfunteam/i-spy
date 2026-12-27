import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, existsSync } from "node:fs";
import { arrange } from "../src/scene-layout.js";
import { sceneHit } from "../src/game.js";

// Deterministic test stream. Games use independent draws on the server.
function sequence(seed) {
  return () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296;
}

for (const [theme, count, extra, star] of [
  ["Beach", 152, "I", "D12"],
  ["Airport", 172, "J", "D8"],
]) {
  const dir = theme.toLowerCase();
  const read = (name) =>
    JSON.parse(readFileSync("src/" + dir + "/" + name + ".json", "utf8"));
  const scene = { ...read("scene"), masks: read("masks") };
  test(
    theme + " rotates all art, keeps story groups and fits the screen",
    () => {
      const original = structuredClone(scene.items);
      assert.equal(original.length, count + 24);
      const seen = new Set(),
        selections = new Set(),
        directions = new Set(),
        places = new Set();
      for (let i = 1; i <= 24; i++) {
        const { items, obscured } = arrange(theme, scene, sequence(i));
        const ids = new Set(items.map((p) => p.id));
        assert.equal(ids.size, count);
        assert.equal(items.length, count);
        assert.ok(obscured.size < 5);
        selections.add([...ids].sort().join(","));
        const lookup = (id) => items.find((p) => p.id === id);
        const lead = lookup(star);
        directions.add(lead.flip);
        places.add(lead.x);
        if (theme === "Beach") {
          assert.equal(lookup("C18").flip, lookup("G3").flip);
          assert.equal(lookup("D9").x < lead.x, !lead.flip);
          assert.ok(lookup("G3").y > 0.3);
        } else {
          assert.equal(lookup("D7").x < lead.x, !lead.flip);
          assert.ok(lookup("H10").y < 0.2);
        }
        for (const p of items) {
          seen.add(p.id);
          assert.ok(Math.min(p.x, 1 - p.x) * 2200 >= p.w / 2 - 0.001, p.id);
          assert.ok(Math.min(p.y, 1 - p.y) * 1000 >= p.h / 2 - 0.001, p.id);
          if (theme === "Beach" && /^I[12346]$/.test(p.id))
            assert.ok(p.y < 0.3);
        }
      }
      assert.equal(seen.size, original.length);
      assert.equal(selections.size, 24);
      assert.equal(directions.size, 2);
      assert.equal(places.size, 24);
      for (let i = 1; i <= 24; i++)
        assert.ok(existsSync("public/" + dir + "/" + extra + i + ".webp"));
      assert.deepEqual(scene.items, original);
    },
  );
  test(theme + " reflects asymmetric hit masks with mirrored clues", () => {
    let asymmetric = 0;
    for (const p of scene.items) {
      const ref = { ...p, x: 0.5, y: 0.5, flip: false };
      const flipped = { ...ref, flip: true };
      for (let i = 0; i < 5; i++) {
        const dx = ((i + 1) * p.w) / 22000;
        const y = 0.5 + ((i - 2) * p.h) / 4500;
        const right = sceneHit(theme, ref, { x: 0.5 + dx, y });
        assert.equal(sceneHit(theme, flipped, { x: 0.5 - dx, y }), right);
        if (sceneHit(theme, flipped, { x: 0.5 + dx, y }) !== right)
          asymmetric++;
      }
    }
    assert.ok(asymmetric > 0);
  });
}
