// Start a production build with npm start before running this check.
import {
  illustrations,
  waldoCount,
  roundTheme,
  whodunit,
} from "../src/themes.js";
import { chromium } from "playwright-core";
import { io } from "socket.io-client";
import assert from "node:assert/strict";
const base = process.env.GAME_URL || "http://localhost:4173";
const root = process.env.CAPTURE;
const rounds = Number(process.env.ROUNDS || 3);
const mode = process.env.MODE || "Shuffle";
const drawn = waldoCount({ mode, rounds });
const theme = process.env.THEME || "Shuffle";
const folders = Object.values(illustrations).map(({ folder }) => folder);
const seen = new Set();
const errors = [];
const browser = await chromium.launch({ channel: "chrome" });
const connections = [];
const screenshot = async (p, name) => {
  if (!root) return;
  await p.waitForTimeout(500);
  await p.screenshot({ path: root + "/" + name + ".png" });
};
async function view(width, height, hasTouch = false) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: hasTouch,
    hasTouch,
  });
  p.on("pageerror", (err) => errors.push(err.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  p.setDefaultTimeout(14000);
  await p.goto(base);
  return p;
}
const click = (p, k) =>
  p
    .locator("[data-do=" + k + "]")
    .first()
    .click();
try {
  const host = await view(1536, 864),
    phone = await view(390, 844, true);
  await click(host, "help");
  await host.waitForSelector(".guide .demoRoom");
  for (let i = 1; i <= 4; i++) {
    await host.locator(".guide .button").click();
    await host.waitForSelector(`.guide[data-page="${i}"]`);
  }
  await host.locator(".guide .previous").click();
  await host.waitForSelector('.guide[data-page="3"]');
  await host.locator(".guide .button").click();
  await host.locator(".guide .button").click();
  await host.waitForSelector(".guide", { state: "detached" });
  await host.locator(".modePicker label").filter({ hasText: mode }).click();
  await host.reload();
  assert.equal(
    await host.locator(".modePicker input:checked").inputValue(),
    mode,
  );
  await screenshot(host, "Title");
  await click(host, "settings");
  await host.selectOption("#rounds", String(rounds));
  if (mode !== "Waldo") await host.selectOption("#theme", theme);
  await host.selectOption("#seconds", "15");
  await click(host, "close");
  await click(host, "host");
  await host.mouse.move(2, 2);
  const code = await host.locator(".invite strong").textContent();
  assert.deepEqual(
    (await host.locator(".roundOrder span").allTextContents()).map((s) =>
      s.trim(),
    ),
    [
      ...(rounds > drawn ? [`${rounds - drawn} × Emoji`] : []),
      ...(drawn ? [`${drawn} × Waldo`] : []),
    ],
  );
  await phone.goto(base + "/?room=" + code);
  await phone.fill("#name", "Waffles");
  await phone.locator('[data-index="3"]').click();
  await phone.locator("#name").blur();
  await screenshot(phone, "Pick-a-spy");
  await click(phone, "submit");
  await phone.waitForSelector(".agentPass .passPhoto");
  assert.equal(await phone.locator(".agentPass h1").textContent(), "Waffles");
  await phone.tap(".drillFire");
  await phone.waitForSelector(".lesson.offTarget");
  const pad = await phone.locator(".drillPad").boundingBox();
  const touch = await phone.context().newCDPSession(phone);
  const slide = (type, fraction) =>
    touch.send("Input.dispatchTouchEvent", {
      type,
      touchPoints: fraction
        ? [{ x: pad.x + fraction * pad.width, y: pad.y + pad.height * 0.6 }]
        : [],
    });
  await slide("touchStart", 0.77);
  await slide("touchMove", 0.33);
  await slide("touchEnd");
  await touch.detach();
  await phone.waitForSelector(".lesson.lockedOn");
  await host.waitForSelector(".range .drillCursor:visible");
  await phone.tap(".drillFire");
  await host.waitForSelector(".agent.trained");
  await phone.waitForSelector(".lesson.complete");
  const second = await view(360, 720, true);
  await second.goto(base + "/?room=" + code);
  await second.fill("#name", "Dash");
  await second.locator('[data-index="0"]').click();
  await click(second, "submit");
  await second.waitForSelector(".phoneWaiting");
  const names = ["Pip", "Zoe", "Agent K", "Nova", "Sly", "Boom"];
  for (const [i, avatar] of [2, 7, 9, 5, 4, 6].entries()) {
    const player = io(base, { transports: ["websocket"], forceNew: true });
    connections.push(player);
    player.emit("join", { code, name: names[i], avatar });
    await host.waitForSelector(".agent:nth-child(" + (i + 3) + ")");
    if (i === 3) await screenshot(host, "Briefing");
  }
  assert.equal(await phone.locator(".lesson.complete").count(), 1);
  assert.equal(await host.locator(".trained").count(), 1);
  await phone.tap(".drillFire");
  await host.waitForSelector(".trained", { state: "detached" });
  await click(second, "help");
  await second.waitForSelector(".guide canvas");
  assert.ok(
    await second.locator(".guide canvas").evaluate((el) => {
      const qr = el.getBoundingClientRect(),
        tv = el.closest(".demoTV").getBoundingClientRect();
      return qr.bottom <= tv.bottom && qr.right <= tv.right;
    }),
    "Guide QR must fit the miniature TV",
  );
  await screenshot(host, "Full-room");
  await click(phone, "start");
  await host.waitForSelector(".frontPage .rollCall");
  await second.waitForSelector(".guide", { state: "detached" });
  assert.equal(await host.locator(".rollCall img").count(), 8);
  if (root) await host.waitForTimeout(850);
  await screenshot(host, "Squad");
  await host.waitForSelector(".frontPage", { state: "detached" });
  await screenshot(host, "Dossier");
  for (let round = 1; round <= rounds; round++) {
    const mystery = roundTheme({ mode, rounds, theme }, round) === whodunit;
    if (mystery) {
      await phone.waitForSelector(".assignment h1:text('Find the farter!')");
      if (root) {
        await phone.waitForTimeout(450);
        await screenshot(phone, "Whodunit");
      }
    }
    await phone.waitForSelector("#pad");
    await host.waitForSelector(".sight");
    if (mystery) {
      assert.equal(await host.locator(".field .puff").count(), 1);
      assert.equal(
        await phone.locator("#pad .target").getAttribute("src"),
        "/emoji/puff.svg",
      );
      assert.match(
        await phone.locator("#pad .photoLabel").textContent(),
        /Who farted/,
      );
      assert.equal(await phone.locator(".suspect").count(), 0);
      await Promise.all([
        screenshot(host, "Suspects"),
        screenshot(phone, "Puff"),
      ]);
    }
    assert.equal(await host.locator(".sight").count(), 8);
    const folder = (
      await host.locator(".find .target").getAttribute("src")
    ).split("/")[1];
    const scene = round > rounds - drawn ? folder : null;
    assert.equal(
      await phone.locator("#pad .evidence .target").getAttribute("src"),
      await host.locator(".find .target").getAttribute("src"),
    );
    assert.equal(
      await phone.evaluate(() => {
        const pad = document.querySelector("#pad").getBoundingClientRect();
        const photo = document
          .querySelector("#pad .evidence")
          .getBoundingClientRect();
        return (
          photo.top >= pad.top &&
          photo.bottom <= pad.bottom &&
          document.querySelector("[data-do=fire]").getBoundingClientRect()
            .bottom <= innerHeight
        );
      }),
      true,
      "The agent's clue and button must fit the controller",
    );
    if (!scene) assert.equal(folder, "emoji");
    const count = {
      beach: 152,
      airport: 172,
      park: 156,
      school: 168,
      mall: 156,
      emoji: 378,
    }[folder];
    if (count) assert.equal(await host.locator(".piece").count(), count);
    if (scene) {
      assert.ok(folders.includes(scene));
      if (seen.size === folders.length) seen.clear();
      assert.ok(!seen.has(scene), "use each scene before repeating one");
      seen.add(scene);
      const answer = host.locator(".answer");
      const id = await answer.getAttribute("data-art");
      const mirrored = await answer.evaluate((el) =>
        getComputedStyle(el).transform.startsWith("matrix(-1,"),
      );
      const layout = () =>
        host
          .locator(".piece")
          .evaluateAll((els) =>
            els.map((el) => [
              el.dataset.art,
              el.style.left,
              el.style.top,
              el.classList.contains("mirrored"),
              el.style.rotate,
            ]),
          );
      const snapshot = await layout();
      assert.ok(snapshot.some((p) => p[3]) && snapshot.some((p) => !p[3]));
      if (["beach", "park", "school", "mall"].includes(scene)) {
        await second.reload();
        await second.waitForSelector("#pad .clue");
        assert.deepEqual(await layout(), snapshot);
      }
      await host.locator(".field").evaluate(async (field) => {
        const style = getComputedStyle(field);
        for (const prop of ["--plate", "--cast"]) {
          const img = new Image();
          img.src = style.getPropertyValue(prop).split(/["']/)[1];
          await img.decode();
        }
      });
      for (const page of [phone, second]) {
        await page.waitForSelector("#pad .clue");
        await page.locator("#pad .clue").evaluate((img) => img.decode());
        assert.equal(
          await page.locator("#pad .clue").evaluate((el) => el.style.rotate),
          await answer.evaluate((el) => el.style.rotate),
          "The car on the controller follows the same slope as the TV",
        );
        assert.equal(
          await page
            .locator("#pad .clue")
            .evaluate((el) =>
              getComputedStyle(el).transform.startsWith("matrix(-1,"),
            ),
          mirrored,
        );
        assert.equal(
          await page.locator("#pad .clue").getAttribute("src"),
          "/" + scene + "/" + id + ".webp",
        );
      }
      if (root) {
        await screenshot(phone, scene + "-phone");
        await host.locator(".field").screenshot({
          path: root + "/" + scene + "-field.png",
          style: ".markers{visibility:hidden}",
        });
      }
    }
    assert.equal(await host.locator(".answer").count(), 1);
    assert.equal(
      await host.evaluate(() => {
        const pause = document
          .querySelector("[data-do=pause]")
          .getBoundingClientRect();
        const field = document.querySelector(".field").getBoundingClientRect();
        const strip = document.querySelector(".strip");
        return (
          pause.right <= innerWidth &&
          field.right <= innerWidth &&
          strip.scrollWidth <= innerWidth
        );
      }),
      true,
      "Game controls must fit the TV",
    );
    if (round === 1) {
      await screenshot(host, "TV");
      await screenshot(phone, "Controller");
      await click(phone, "pause");
      await click(host, "resume");
      await phone.reload();
      await phone.waitForSelector("#pad");
    }
    // Use the rendered target and only send touch input through the phone.
    const cdp = await phone.context().newCDPSession(phone);
    const send = (type, x, y) =>
      cdp.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: x ? [{ x, y }] : [],
      });
    for (let n = 0; n < 18; n++) {
      const [dx, dy] = await host.evaluate(() => {
        const s = document.querySelector(".sight"),
          a = document.querySelector(".answer");
        return ["left", "top"].map(
          (k) => (parseFloat(a.style[k]) - parseFloat(s.style[k])) / 100,
        );
      });
      if (
        Math.abs(dx) < (scene ? 0.006 : 0.01) &&
        Math.abs(dy) < (scene ? 0.011 : 0.016)
      )
        break;
      const shift = Math.min(150, Math.max(-150, (dx * 354) / 1.61));
      await send("touchStart", 195, 390);
      await phone.waitForTimeout(14);
      await send("touchMove", 195 + shift, 390 + (dy * 354 * 0.65) / 1.61);
      await send("touchEnd");
      await phone.waitForTimeout(140);
    }
    await cdp.detach();
    const pad = await second.waitForSelector("#pad");
    const board = await host.waitForSelector(".field");
    assert.equal(await second.locator(".compass").count(), 0);
    await phone.tap("[data-do=fire]");
    await host.waitForSelector(".scrambling");
    await second.waitForSelector("#pad .compass");
    assert.equal(await host.locator(".compass").count(), 0);
    const expected = await host.evaluate(() => {
      const field = document.querySelector(".field").getBoundingClientRect();
      const sight = document.querySelector(".sight");
      const answer = document.querySelector(".answer");
      const delta = (k) =>
        (parseFloat(answer.style[k]) - parseFloat(sight.style[k])) / 100;
      return Math.atan2(
        delta("top") * field.height,
        delta("left") * field.width,
      );
    });
    const angle = await second
      .locator(".compass")
      .evaluate((el) => parseFloat(el.style.getPropertyValue("--bearing")));
    assert.ok(
      Math.cos(angle - expected) > 0.99999,
      "The compass points at the clue on the TV",
    );
    await phone.waitForSelector(".secured");
    assert.equal(await phone.locator(".compass").count(), 0);
    assert.equal(await host.locator(".sight").count(), 7);
    assert.equal(await phone.locator("#pad").count(), 0);
    assert.match(
      await phone.locator(".secured .inkStamp").textContent(),
      /1st/,
    );
    const shot = await host.locator(".answer").evaluate((el) => ({
      x: parseFloat(el.style.left) / 100,
      y: parseFloat(el.style.top) / 100,
    }));
    for (let i = 0; i < 3; i++) {
      connections[i].emit("fire", { ...shot, round });
      await host.waitForSelector(`.strip .placed:nth-child(${i + 3})`);
    }
    await second.waitForSelector(".dragHint:text('Go for 5th!')");
    assert.equal(await pad.evaluate((el) => el.isConnected), true);
    assert.equal(await board.evaluate((el) => el.isConnected), true);
    assert.equal(await host.locator(".result,.halo").count(), 0);
    assert.equal(await host.locator(".sight").count(), 4);
    assert.deepEqual(await host.locator(".placed b").allTextContents(), [
      "1st",
      "2nd",
      "3rd",
      "4th",
    ]);
    if (round === 1) {
      await second.waitForSelector("#clock:text-is('5')");
      await Promise.all([
        screenshot(host, "Scramble"),
        screenshot(phone, "Secured"),
        screenshot(second, "Chasing"),
      ]);
    }
    await host.waitForSelector(".result");
    assert.match(
      await host.locator(".result").innerText(),
      mystery ? /Busted by Waffles/ : /Waffles found it/,
    );
    if (mystery) {
      await phone.waitForSelector(".report .suspect");
      assert.equal(
        await phone.locator(".report .suspect img").first().getAttribute("src"),
        await host.locator(".answer img").first().getAttribute("src"),
      );
      await screenshot(phone, "Busted");
    }
    await second.waitForSelector(".report");
    assert.equal(await second.locator(".compass").count(), 0);
    assert.doesNotMatch(await second.locator(".report h2").textContent(), /\+/);
    if (round === 2) await screenshot(host, "Found");
  }
  await host.waitForSelector(".scores");
  assert.match(await host.locator(".scores h1").innerText(), /Waffles wins/);
  await host.waitForSelector('[data-do="share"]:enabled');
  await phone.waitForSelector('[data-do="share"]:enabled');
  await second.waitForSelector('[data-do="share"]:enabled');
  assert.equal(await host.locator(".standing").count(), 8);
  assert.match(
    await second.locator(".printout canvas").getAttribute("aria-label"),
    /^Dash,/,
  );
  assert.match(
    await phone.locator(".printout canvas").getAttribute("aria-label"),
    /^Waffles, #1 of 8/,
  );
  // Intercept the file at the share boundary. Never open an external app in tests.
  await phone.evaluate(() => {
    Object.defineProperties(navigator, {
      canShare: { value: ({ files }) => files.length === 1 },
      share: {
        value: async ({ files }) => {
          window.testReport = files[0];
        },
      },
    });
  });
  await click(phone, "share");
  assert.deepEqual(
    await phone.evaluate(async () => {
      const image = await createImageBitmap(window.testReport);
      return [window.testReport.type, image.width, image.height];
    }),
    ["image/png", 1080, 1350],
  );
  await host.evaluate(() =>
    Object.defineProperty(navigator, "canShare", { value: () => false }),
  );
  const saved = host.waitForEvent("download");
  await click(host, "share");
  const download = await saved;
  assert.equal(download.suggestedFilename(), "my-spies-mission-report.png");
  assert.equal(await download.failure(), null);
  if (root) {
    await download.saveAs(root + "/Mission-report.png");
    await host.waitForTimeout(2500);
  }
  await screenshot(host, "Scores");
  await screenshot(phone, "My-report");
  await click(second, "standings");
  await second.locator(".standing").first().click();
  await second.waitForSelector('[data-do="share"]:enabled');
  assert.match(
    await second.locator(".printout canvas").getAttribute("aria-label"),
    /^Waffles,/,
  );
  await click(phone, "start");
  await host.waitForSelector(".countdown");
  assert.deepEqual(errors, []);
  console.log(
    `Passed ${rounds} ${mode} rounds with eight spies, phone drag, pause, reconnect, scoring and rematch.`,
  );
} finally {
  connections.forEach((s) => s.disconnect());
  await browser.close();
}
