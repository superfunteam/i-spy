// Real browser clients, one independent browser context per player. No direct
// game messages or access to the server's game state.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.GAME_URL || "http://localhost:4173";
const chrome = await chromium.launch({ channel: "chrome" });
const errors = [];
const rounds = Number(process.env.ROUNDS || 5);
const click = (p, key) =>
  p
    .locator("[data-do=" + key + "]:visible")
    .first()
    .click();
const clients = [];
async function create(browser, width, height, touch) {
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
  });
  clients.push(page);
  page.setDefaultTimeout(12000);
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  return page;
}
try {
  const tv = await create(chrome, 1366, 768, false);
  await tv.goto(base);
  await click(tv, "settings");
  await tv.selectOption("#rounds", String(rounds));
  await click(tv, "close");
  await click(tv, "host");
  const code = await tv.locator(".invite strong").textContent();
  const phones = await Promise.all(
    [
      [390, 844],
      [360, 740],
      [430, 932],
      [375, 667],
    ].map(async ([w, h], i) => {
      const p = await create(chrome, w, h, true);
      if (i === 3) {
        await p.goto(base);
        await click(p, "join");
        await p.fill("#code", code);
      } else await p.goto(base + "/?room=" + code);
      if (i < 3) await p.fill("#name", ["Red", "Blue", "Green"][i]);
      await p.locator(`[data-index="${i + 2}"]`).click();
      await p.tap("[data-do=submit]");
      await p.waitForSelector(".lesson");
      return p;
    }),
  );
  await tv.waitForSelector(".agent:nth-child(4)");
  const bySeat = [];
  for (const phone of phones)
    bySeat[Number(await phone.locator(".lesson .sight b").textContent()) - 1] =
      phone;
  assert.equal(new Set(bySeat).size, 4);
  console.log("Four phones joined", "Chrome");
  await bySeat[0].tap("[data-do=start]");
  for (let round = 1; round <= rounds; round++) {
    await Promise.all(phones.map((p) => p.waitForSelector("#pad")));
    await tv.waitForSelector(".sight");
    assert.equal(await tv.locator(".sight").count(), 4);
    const target = await tv.locator(".find img").getAttribute("src");
    for (const p of phones) {
      assert.equal(await p.locator("#pad .target").getAttribute("src"), target);
      assert.ok(
        await p
          .locator("[data-do=fire]")
          .evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight),
        "fire control clipped",
      );
    }
    if (round === 1) {
      await click(bySeat[0], "pause");
      await Promise.all(clients.map((p) => p.waitForSelector(".cover")));
      await click(tv, "resume");
      await Promise.all(
        clients.map((p) => p.waitForSelector(".cover", { state: "detached" })),
      );
    }
    if (round === 2) {
      // Hold a finger down while the first player drops and reclaims control.
      const second = bySeat[1];
      const box = await second.locator("#pad").boundingBox();
      const touch = await second.context().newCDPSession(second);
      const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [point],
      });
      await second.waitForSelector("#pad.drag");
      await bySeat[0].goto("about:blank");
      await second.waitForSelector("[data-do=pause]");
      assert.equal(
        await second.locator("#pad.drag").count(),
        1,
        "Captain handoff interrupted a swipe",
      );
      await bySeat[0].goto(base);
      await bySeat[0].waitForSelector("[data-do=pause]");
      await second.waitForSelector("[data-do=pause]", { state: "detached" });
      assert.equal(
        await second.locator("#pad.drag").count(),
        1,
        "Captain return interrupted a swipe",
      );
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchEnd",
        touchPoints: [],
      });
      await touch.detach();
      await bySeat[0].waitForSelector("#pad");
      await tv.waitForSelector(".sight:nth-child(4)");
      assert.equal(await bySeat[0].locator(".identity b").textContent(), "1");
    }
    if (round === 3) {
      const before = await tv.locator(".answer").getAttribute("style");
      await tv.reload();
      await tv.waitForSelector(".sight:nth-child(4)");
      assert.equal(await tv.locator(".answer").getAttribute("style"), before);
      await Promise.all(
        clients.map((p) => p.waitForSelector(".cover", { state: "detached" })),
      );
    }
    const data = await tv.evaluate(() => {
      const a = document.querySelector(".answer");
      return [...document.querySelectorAll(".sight")].map((s) =>
        ["left", "top"].map(
          (k) => (parseFloat(a.style[k]) - parseFloat(s.style[k])) / 100,
        ),
      );
    });
    // Drag in parallel. The final tiny correction uses the same fine-aim
    // keys as a player, to avoid relying on a fixed touch acceleration.
    await Promise.all(
      bySeat.map(async (p, i) => {
        const box = await p.locator("#pad").boundingBox();
        const x = box.x + box.width / 2,
          y = box.y + box.height / 2;
        const clamp = (n) => Math.max(-0.4, Math.min(0.4, n));
        const [dx, dy] = data[i];
        const destX = x + box.width * clamp(dx / 1.65),
          destY = y + box.width * 0.65 * clamp(dy / 1.65);
        const c = await p.context().newCDPSession(p);
        for (const [type, touchPoints] of [
          ["touchStart", [{ x, y }]],
          ["touchMove", [{ x: destX, y: destY }]],
          ["touchEnd", []],
        ])
          await c.send("Input.dispatchTouchEvent", { type, touchPoints });
        await c.detach();
      }),
    );
    await tv.waitForTimeout(380);
    for (let pass = 0; pass < 4; pass++) {
      const deltas = await tv.evaluate(() => {
        const a = document.querySelector(".answer");
        return [...document.querySelectorAll(".sight")].map((s) =>
          ["left", "top"].map(
            (k) => (parseFloat(a.style[k]) - parseFloat(s.style[k])) / 100,
          ),
        );
      });
      if (deltas.every(([x, y]) => Math.abs(x) < 0.006 && Math.abs(y) < 0.01))
        break;
      assert.ok(
        pass < 3,
        "TV sights did not converge " + JSON.stringify(deltas),
      );
      await Promise.all(
        bySeat.map(async (p, i) => {
          for (const [axis, d] of deltas[i].entries()) {
            const key = axis
              ? d < 0
                ? "ArrowUp"
                : "ArrowDown"
              : d < 0
                ? "ArrowLeft"
                : "ArrowRight";
            let units = Math.round(Math.abs(d) / (axis ? 0.0072 : 0.004));
            while (units >= 4) {
              await p.keyboard.press(key);
              units -= 4;
            }
            while (units-- > 0) await p.keyboard.press("Shift+" + key);
          }
        }),
      );
      await tv.waitForTimeout(320);
    }
    const winner = bySeat[(round - 1) % 4];
    const rest = bySeat.filter((p) => p !== winner);
    await winner.tap("[data-do=fire]");
    await Promise.all(rest.map((p) => p.waitForSelector(".compass.onTarget")));
    await Promise.all(rest.map((p) => p.tap("[data-do=fire]")));
    await tv.waitForSelector(".result");
    assert.deepEqual((await tv.locator(".placed b").allTextContents()).sort(), [
      "1st",
      "2nd",
      "3rd",
      "4th",
    ]);
    await Promise.all(
      phones.map((p) => p.waitForSelector(".phoneWaiting.report")),
    );
    console.log("Round", round, target, "all four placed");
  }
  await Promise.all(
    clients.map((p) => p.waitForSelector("[data-do=share]:enabled")),
  );
  assert.equal(await tv.locator(".standing").count(), 4);
  await click(tv, "start");
  await Promise.all(phones.map((p) => p.waitForSelector("#pad")));
  for (const p of phones)
    assert.match(await p.locator(".identity").textContent(), /\D0 pts$/);
  await click(tv, "pause");
  await click(tv, "lobby");
  await click(tv, "leave");
  await click(tv, "confirm");
  await Promise.all(phones.map((p) => p.waitForSelector(".title")));
  assert.deepEqual(errors, []);
  console.log("PASS reports, rematch, zeroed scores, close");
} catch (error) {
  console.error(errors);
  for (const p of clients)
    console.error(
      (
        await p
          .locator("body")
          .innerText()
          .catch(() => "")
      ).slice(-220),
    );
  throw error;
} finally {
  await chrome.close();
}
