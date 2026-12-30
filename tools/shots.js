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
  await page.keyboard.press("Escape"); // resume
  await page.waitForTimeout(300);

  // ---- Roads Beyond: Duskmoor Marsh — the second level ----
  await page.evaluate(() => { Game.player.hp = Game.player.maxHp; }); // the pause shot left them wounded
  await page.evaluate(() => { Game.queueSwitch(() => Game.enterArea("moor", "fromOverworld")); });
  await page.waitForTimeout(1000); // fade in + "ROADS BEYOND" banner
  await page.screenshot({ path: "shots/16-moor-banner.png" });
  // the marsh: bog pools, reeds, boglings & a brute (framed away from contact)
  await page.evaluate(() => {
    Game.player.x = World.px(24); Game.player.y = World.px(20);
    Game.camera.x = Game.clampCam(Game.player.x - CFG.VIEW_W / 2, Game.area.w * CFG.TILE - CFG.VIEW_W);
    Game.camera.y = Game.clampCam(Game.player.y - CFG.VIEW_H / 2, Game.area.h * CFG.TILE - CFG.VIEW_H);
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/17-moor-boglings.png" });
  // bow combat — arrow mid-flight at a bogling
  await page.evaluate(() => {
    Game.addToBag({ kind: "weapon", weaponType: "bow", tier: 1 });
    Game.equipItem(Game.player.bag.length - 1);
    Game.player.x = World.px(21); Game.player.y = World.px(4); Game.player.dir = "right";
    const bog = Game.enemies.find((e) => e.type === "bogling" && !e.dead);
    bog.x = Game.player.x + 90; bog.y = Game.player.y;
  });
  await page.keyboard.press("Space");
  await page.waitForTimeout(160); // arrow in flight
  await page.screenshot({ path: "shots/18-moor-bow.png" });
  await page.waitForTimeout(400);
  // the Yew Bow camp chest
  await page.evaluate(() => {
    Game.player.x = World.px(23); Game.player.y = World.px(13);
    const chest = Game.area.chests.find((c) => c.tx === 24 && c.ty === 12);
    if (chest && !chest.open) Game.openChest(chest);
  });
  await page.waitForTimeout(600);
  await page.screenshot({ path: "shots/19-moor-chest.png" });
  // the backpack — gear menu
  await page.evaluate(() => {
    Game.addToBag({ kind: "armor", armorId: "leather" });
    Game.addToBag({ kind: "weapon", weaponType: "wand", tier: 0 });
  });
  await page.keyboard.press("KeyB");
  await page.waitForTimeout(400);
  await page.screenshot({ path: "shots/20-bag.png" });
  await page.keyboard.press("Escape");

  // ---- Cinderfall Pass: ash, lava, ember crystals ----
  await page.evaluate(() => {
    Game.player.hp = Game.player.maxHp;
    Game.queueSwitch(() => Game.enterArea("cinderfall", "fromOverworld"));
  });
  await page.waitForTimeout(1100);
  await page.screenshot({ path: "shots/21-cinderfall-banner.png" });
  await page.evaluate(() => {
    Game.player.x = World.px(19); Game.player.y = World.px(12);
    Game.camera.x = Game.clampCam(Game.player.x - CFG.VIEW_W / 2, Game.area.w * CFG.TILE - CFG.VIEW_W);
    Game.camera.y = Game.clampCam(Game.player.y - CFG.VIEW_H / 2, Game.area.h * CFG.TILE - CFG.VIEW_H);
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: "shots/22-cinderfall-ash.png" });
  // night in the pass — lava and crystals glow
  await page.evaluate(() => { Game.clock.t = 0.8; });
  await page.waitForTimeout(900);
  await page.screenshot({ path: "shots/23-cinderfall-night.png" });
  await page.evaluate(() => { Game.clock.t = 0.1; Game._lastPhase = "day"; });
  await page.waitForTimeout(300);

  // ---- Frostmere Hollow: snow, ice lake, the Rimemaul ----
  await page.evaluate(() => { Game.queueSwitch(() => Game.enterArea("frostmere", "fromOverworld")); });
  await page.waitForTimeout(1100);
  await page.screenshot({ path: "shots/24-frostmere-banner.png" });
  await page.evaluate(() => {
    Game.player.x = World.px(16); Game.player.y = World.px(19);
    Game.camera.x = Game.clampCam(Game.player.x - CFG.VIEW_W / 2, Game.area.w * CFG.TILE - CFG.VIEW_W);
    Game.camera.y = Game.clampCam(Game.player.y - CFG.VIEW_H / 2, Game.area.h * CFG.TILE - CFG.VIEW_H);
  });
  await page.waitForTimeout(700);
  await page.screenshot({ path: "shots/25-frostmere-lake.png" });
  // the Rimemaul guards the deep
  await page.evaluate(() => {
    const e = Game.enemies.find((en) => en.type === "rimemaul");
    if (e) { Game.player.x = e.x - 96; Game.player.y = e.y; Game.player.dir = "right"; }
  });
  await page.waitForTimeout(900);
  await page.screenshot({ path: "shots/26-rimemaul.png" });

  // ---- Goal charters panel with real progress ----
  await page.evaluate(() => {
    Game.charter.kills.moor = 4;
    Game.charter.chests.moor = 2;
    Game.charter.kills.cinderfall = 2;
    Game.charter.coins.cinderfall = 18;
    Game.charter.kills.overworld = 9; // tier I done
    Game.charter.done = ["overworld:0"];
    Game.openGoals();
  });
  await page.waitForTimeout(500);
  await page.screenshot({ path: "shots/27-goals-moor.png" });
  await page.evaluate(() => { Game.goals.sel = 3; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: "shots/28-goals-frost.png" });
  await page.keyboard.press("Escape");

  // ---- Chapter Two: beacons & bounties ----
  await page.evaluate(() => {
    Game.flags.beacons = { cinderfall: true, frostmere: true };
    Game.quest.stage = 8;
    Game.charter.types.rimemaul = 1;
    Game.assignBounty();
    Game.quest.bounty.have = 9;
    Game.queueSwitch(() => Game.enterArea("cinderfall", "fromOverworld"));
  });
  await page.waitForTimeout(1100);
  await page.evaluate(() => {
    Game.player.x = World.px(24); Game.player.y = World.px(30);
    Game.camera.x = Game.clampCam(Game.player.x - CFG.VIEW_W / 2, Game.area.w * CFG.TILE - CFG.VIEW_W);
    Game.camera.y = Game.clampCam(Game.player.y - CFG.VIEW_H / 2, Game.area.h * CFG.TILE - CFG.VIEW_H);
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: "shots/37-cinder-beacon.png" });
  await page.evaluate(() => { Game.queueSwitch(() => Game.enterArea("frostmere", "fromOverworld")); });
  await page.waitForTimeout(1100);
  await page.evaluate(() => {
    Game.player.x = World.px(31); Game.player.y = World.px(30);
    Game.camera.x = Game.clampCam(Game.player.x - CFG.VIEW_W / 2, Game.area.w * CFG.TILE - CFG.VIEW_W);
    Game.camera.y = Game.clampCam(Game.player.y - CFG.VIEW_H / 2, Game.area.h * CFG.TILE - CFG.VIEW_H);
  });
  await page.waitForTimeout(800);
  await page.screenshot({ path: "shots/38-frost-beacon.png" });
  // bounty line in the quest tracker
  await page.evaluate(() => { Game.quest.bounty.have = Game.quest.bounty.need; Game.quest.stage = 8; });
  await page.waitForTimeout(400);
  await page.screenshot({ path: "shots/39-bounty-tracker.png" });

  await browser.close();
  console.log("done");
})();
