// ============ EMBERFALL — Playwright screenshot tour ====================
// Usage: NODE_PATH=$(npm root -g) node tools/shots.js
"use strict";
const { chromium } = require("playwright");
const fs = require("fs");

(async () => {
  fs.mkdirSync("shots", { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("console", (m) => { if (m.type() === "error") console.log("PAGE ERROR:", m.text()); });
  page.on("pageerror", (e) => console.log("PAGE EXCEPTION:", String(e)));

  await page.goto("http://127.0.0.1:8137/index.html");
  await page.waitForTimeout(1400);
  await page.screenshot({ path: "shots/01-title.png" });

  // Prologue story pages
  await page.evaluate(() => Game.startNew(true));
  await page.waitForTimeout(2200); // page I mid-typewriter
  await page.screenshot({ path: "shots/01b-prologue.png" });
  // skip to page III art
  for (let i = 0; i < 5; i++) { await page.keyboard.press("Enter"); await page.waitForTimeout(150); }
  await page.waitForTimeout(1500);
  await page.screenshot({ path: "shots/01c-prologue-warden.png" });
  await page.keyboard.press("Escape"); // skip the rest
  await page.waitForTimeout(700);
  await page.screenshot({ path: "shots/02-village.png" });

  // Elder dialog
  await page.evaluate(() => {
    const e = Game.npcs.find((n) => n.id === "elder");
    Game.player.x = e.x; Game.player.y = e.y - 30;
  });
  await page.keyboard.press("KeyE");
  await page.waitForTimeout(1600); // typewriter mid-line
  await page.screenshot({ path: "shots/03-dialog.png" });
  for (let i = 0; i < 14; i++) { await page.keyboard.press("Space"); await page.waitForTimeout(140); }
  await page.waitForTimeout(400);

  // Ferra's Forge — the shop
  await page.evaluate(() => {
    Game.player.coins = 120;
    const s = Game.npcs.find((n) => n.id === "smith");
    Game.player.x = s.x; Game.player.y = s.y - 30;
    Game.talkTo(s);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/03b-shop.png" });
  await page.keyboard.press("ArrowDown");
  await page.waitForTimeout(250);
  await page.screenshot({ path: "shots/03c-shop-select.png" });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(250);

  // The garden plot — plant crops (some mature) and admire the Stardew vibes
  await page.evaluate(() => {
    const f = Game.area.farm;
    f[0].crop = { type: "ember", daysLeft: 0 };    // mature
    f[1].crop = { type: "pump", daysLeft: 1 };     // sprout
    f[2].crop = { type: "sun", daysLeft: 2 };      // sprout
    f[7].crop = { type: "pump", daysLeft: 0 };    // mature
    Game.player.x = World.px(9); Game.player.y = World.px(35);
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: "shots/02b-farm.png" });

  // Night falls — village lights + fireflies
  await page.evaluate(() => {
    Game.clock.t = 0.78;
    Game.player.x = World.px(13); Game.player.y = World.px(29);
  });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: "shots/02c-night.png" });
  await page.evaluate(() => { Game.clock.t = 0.1; Game._lastPhase = "day"; });
  await page.waitForTimeout(400);

  // Golden hour — warm dusk tint over the village
  await page.evaluate(() => {
    Game.clock.t = 0.6;
    Game.player.x = World.px(13); Game.player.y = World.px(29);
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: "shots/02d-dusk.png" });
  await page.evaluate(() => { Game.clock.t = 0.1; Game._lastPhase = "day"; });
  await page.waitForTimeout(300);

  // Level-up boon choice
  await page.evaluate(() => {
    Game.player.xp = CFG.LEVEL.xpFor(Game.player.level) - 2;
    Game.player.addXP(10, Game);
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: "shots/10-levelup.png" });
  await page.keyboard.press("Digit2");
  await page.waitForTimeout(300);

  // Meadow combat vs slime
  await page.evaluate(() => {
    const s = Game.enemies.find((e) => e.type === "slime");
    Game.player.x = s.x - 42; Game.player.y = s.y; Game.player.dir = "right";
  });
  await page.keyboard.press("Space");
  await page.waitForTimeout(220);
  await page.screenshot({ path: "shots/04-combat.png" });

  // Skeleton forest + chest clearing
  await page.evaluate(() => {
    Game.player.x = World.px(40); Game.player.y = World.px(9);
    const chest = Game.area.chests.find((c) => c.tx === 40 && c.ty === 6);
    if (chest) { Game.openChest(chest); }
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/05-forest-chest.png" });

  // Cavern darkness
  await page.evaluate(() => {
    Game.player.hasKey = true;
    Game.queueSwitch(() => Game.enterArea("cavern", "fromOverworld"));
  });
  await page.waitForTimeout(1600);
  await page.screenshot({ path: "shots/06-cavern.png" });

  // Boss confrontation + fight
  await page.evaluate(() => {
    Game.player.x = World.px(35); Game.player.y = World.px(9);
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: "shots/07-boss-confront.png" }); // Maldrek speaks
  for (let i = 0; i < 12; i++) { await page.keyboard.press("Space"); await page.waitForTimeout(170); }
  await page.waitForTimeout(700);
  await page.screenshot({ path: "shots/08-boss-fight.png" }); // fight begins

  // The warden's vault (opens after the boss falls)
  await page.evaluate(() => {
    Game.flags.bossDead = true;
    Game.player.x = World.px(46); Game.player.y = World.px(9);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/11-vault.png" });

  // Pause menu
  await page.evaluate(() => { Game.player.hp = Math.max(1, Game.player.hp - 30); });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  await page.screenshot({ path: "shots/09-pause.png" });

  await browser.close();
  console.log("done");
})();
