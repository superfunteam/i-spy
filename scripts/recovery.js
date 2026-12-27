// Exercise one host + one touch controller through the entire second emoji round.
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const base = process.env.GAME_URL || "http://localhost:4173";
const browser = await chromium.launch({ channel: "chrome" });
const errors = [];
async function device(mobile) {
  const page = await browser.newPage({
    viewport: mobile
      ? { width: 390, height: 844 }
      : { width: 1440, height: 900 },
    hasTouch: mobile,
    isMobile: mobile,
  });
  page.on("pageerror", (e) => errors.push(e.message));
  let disconnect;
  await page.routeWebSocket(/socket\.io/, (client) => {
    const server = client.connectToServer();
    disconnect = async () => {
      await server.close();
      await client.close();
    };
  });
  page.setDefaultTimeout(12000);
  await page.goto(base);
  return {
    page,
    async drop() {
      assert.ok(disconnect, "expected an established WebSocket");
      await page.context().setOffline(true);
      await disconnect();
      disconnect = null;
    },
    async restore() {
      await page.context().setOffline(false);
    },
  };
}
const click = (page, name) =>
  page
    .locator("[data-do=" + name + "]")
    .first()
    .click();
try {
  const laptop = await device(false),
    mobile = await device(true);
  const tv = laptop.page,
    phone = mobile.page;
  if (process.env.THEME) {
    await click(tv, "settings");
    await tv.selectOption("#theme", process.env.THEME);
    await click(tv, "close");
  }
  await click(tv, "host");
  const code = await tv.locator(".invite strong").textContent();
  await phone.goto(base + "/?room=" + code);
  await phone.fill("#name", "Solo");
  await click(phone, "submit");
  await click(phone, "start");
  await phone.waitForSelector("#pad");
  await tv.locator(".answer").waitFor();
  // Let a full first round time out, including the automatic reveal.
  await tv.waitForFunction(
    () =>
      document.querySelector(".hud")?.textContent.includes("Round 2") &&
      !document.querySelector(".countdown"),
    null,
    { timeout: 48000 },
  );
  await phone.waitForSelector("#pad");
  const suspect = tv.locator("img.answer, .answer img:not(.puff)");
  const target = await suspect.getAttribute("src");
  if (!process.env.THEME) await tv.waitForSelector(".answer .puff");
  const count = await tv.locator('.piece[src$="-a.webp"]').count();
  assert.ok(count > 0 && count <= 36);
  console.log(process.env.THEME || "Who farted?", count, "animated positions");
  await tv.waitForFunction(() =>
    Array.from(document.querySelectorAll("img.piece, .piece img")).every(
      (img) => img.naturalWidth > 0,
    ),
  );
  const board = await tv.locator(".field").elementHandle();
  for (const [device, other] of [
    [mobile, tv],
    [laptop, phone],
  ]) {
    const before = Number(await tv.locator("#clock").textContent());
    await device.drop();
    await other.locator(".restoring").waitFor();
    await other.waitForTimeout(2100);
    await device.restore();
    await other.locator(".restoring").waitFor({ state: "detached" });
    await device.page.waitForFunction(
      () => !document.querySelector("#toast").textContent,
    );
    await phone.waitForSelector("#pad");
    assert.equal(await suspect.getAttribute("src"), target);
    assert.ok(await board.evaluate((el) => el.isConnected));
    const after = Number(await tv.locator("#clock").textContent());
    assert.ok(
      Math.abs(before - after) <= 1,
      "outage must freeze the round timer",
    );
    console.log(
      "Recovered",
      device === laptop ? "host" : "phone",
      before,
      after,
    );
    await phone.waitForTimeout(1200);
  }
  await phone.keyboard.press("ArrowRight");
  await tv.waitForFunction(
    () => parseFloat(document.querySelector(".sight")?.style.left) > 50,
  );
  await tv.waitForFunction(
    () => document.querySelector(".hud")?.textContent.includes("Round 3"),
    null,
    { timeout: 42000 },
  );
  await phone.waitForSelector("#pad");
  await click(phone, "pause");
  await click(tv, "lobby");
  await click(tv, "leave");
  await click(tv, "confirm");
  await phone.waitForSelector(".title");
  assert.deepEqual(errors, []);
  console.log(
    "PASS: solo game reached round three with both interruptions and no manual resume",
  );
} finally {
  await browser.close();
}
