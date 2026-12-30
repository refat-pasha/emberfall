// ============ EMBERFALL — honest playthrough of Duskmoor Marsh ============
// Plays the new level like a player: real keyboard input, real walking,
// no teleports. Setup (levels/purse) uses the game's own APIs only.
// Usage: NODE_PATH=$(npm root -g) node tools/playthrough.js
"use strict";
const { chromium } = require("playwright");
const fs = require("fs");

fs.mkdirSync("shots/play", { recursive: true });
const log = [];
const note = (msg) => { log.push(msg); console.log("  " + msg); };
const T = 32; // tile px

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", (e) => console.log("PAGE EXCEPTION:", String(e)));
  page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE ERROR:", m.text()); });

  const key = (k) => page.keyboard.press(k);
  const snap = () => page.evaluate(() => ({
    state: Game.state, area: Game.areaId,
    x: Math.round(Game.player.x), y: Math.round(Game.player.y),
    hp: Math.round(Game.player.hp), maxHp: Game.player.maxHp,
    lvl: Game.player.level, coins: Game.player.coins, weapon: Game.player.weaponType,
    bag: Game.player.bag.map((b) => b.name), armor: Game.player.armor && Game.player.armor.name,
    kills: Game.stats.kills, dusk: Game.player.duskShards, potions: Game.player.potions,
  }));

  // a bounded skirmish for use INSIDE walkTo: strike the nearest foe a few
  // times without ever walking toward it (no recursion — walking fights,
  // fighting walks, forever otherwise)
  async function skirmish(maxCycles = 10) {
    const weapon = (await snap()).weapon;
    let atkT = 0;
    for (let i = 0; i < maxCycles; i++) {
      const f = await page.evaluate(() => {
        let best = null, bd = 1e9;
        for (const e of Game.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - Game.player.x, e.y - Game.player.y);
          if (d < bd) { bd = d; best = e; }
        }
        return best ? { d: Math.round(bd), hp: Math.ceil(best.hp), ex: Math.round(best.x), ey: Math.round(best.y) } : null;
      });
      if (!f || f.d > 120) return "clear";
      const s = await snap();
      if (s.state === "gameover") return "died";
      if (s.potions > 0 && s.hp < s.maxHp * 0.45) await key("KeyQ");
      if (s.potions === 0 && s.hp < s.maxHp * 0.5) { // no flask, low health: bail out
        const ax = s.x - f.ex, ay = s.y - f.ey;
        const away = Math.abs(ax) >= Math.abs(ay) ? (ax > 0 ? "KeyD" : "KeyA") : (ay > 0 ? "KeyS" : "KeyW");
        await page.keyboard.down(away); await page.waitForTimeout(300); await page.keyboard.up(away);
        await key("ShiftLeft"); // roll out
        return "retreated";
      }
      if (Date.now() - atkT > 340) {
        atkT = Date.now();
        const dx = f.ex - s.x, dy = f.ey - s.y;
        if (weapon === "bow") {
          if (f.d < 80) await key(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "KeyA" : "KeyD") : (dy > 0 ? "KeyW" : "KeyS")); // kite
          await key(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "KeyD" : "KeyA") : (dy > 0 ? "KeyS" : "KeyW"));
        } else {
          await key(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "KeyD" : "KeyA") : (dy > 0 ? "KeyS" : "KeyW")); // step toward + face
        }
        await key("Space");
      }
      await page.waitForTimeout(110);
    }
    return "cycles";
  }

  // walk toward a tile center with real held keys; sidestep when bumping.
  // If vermin crowd the road, skirmish them — a walker that never swings
  // back gets eaten.
  async function walkTo(tx, ty, timeoutMs = 20000) {
    const gx = tx * T + 16, gy = ty * T + 16;
    const t0 = Date.now();
    let stall = 0, side = 0, skirmishT = 0;
    while (Date.now() - t0 < timeoutMs) {
      const s = await snap();
      if (s.state === "gameover") { note("!! hero down mid-walk — respawning"); await key("Enter"); await page.waitForTimeout(1500); return "died"; }
      const near = await page.evaluate(([px, py]) => {
        let bd = 1e9;
        for (const e of Game.enemies) { if (e.dead) continue; const d = Math.hypot(e.x - px, e.y - py); if (d < bd) bd = d; }
        return Math.round(Math.min(bd, 9999));
      }, [s.x, s.y]);
      if (near < 82 && Date.now() - skirmishT > 1200) {
        if (s.potions === 0 && s.hp < s.maxHp * 0.4) {
          await key("ShiftLeft"); // roll through — don't stand and trade
        } else {
          skirmishT = Date.now();
          const r = await skirmish();
          if (r === "retreated") skirmishT = Date.now() + 2000;
        }
        continue;
      }
      const dx = gx - s.x, dy = gy - s.y;
      if (Math.hypot(dx, dy) < 16) return "arrived";
      const keys = [];
      if (stall < 4) {
        if (Math.abs(dx) > 6) keys.push(dx > 0 ? "KeyD" : "KeyA");
        if (Math.abs(dy) > 6) keys.push(dy > 0 ? "KeyS" : "KeyW");
      } else {
        side = Math.floor(stall / 4) % 2;
        if (Math.abs(dy) >= Math.abs(dx)) keys.push(side ? "KeyA" : "KeyD");
        else keys.push(side ? "KeyW" : "KeyS");
      }
      for (const k of keys) await page.keyboard.down(k);
      await page.waitForTimeout(130);
      for (const k of keys) await page.keyboard.up(k);
      const after = await snap();
      stall = Math.hypot(after.x - s.x, after.y - s.y) < 3 ? stall + 1 : 0;
    }
    return "timeout";
  }

  // fight whatever is nearest with real inputs: approach, aim, attack, kite, potion
  async function fight(weapon, maxMs = 25000, hpFloor = 0.4, engageR = 330) {
    const t0 = Date.now();
    let atkT = 0;
    while (Date.now() - t0 < maxMs) {
      const f = await page.evaluate(() => {
        let best = null, bd = 1e9;
        for (const e of Game.enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - Game.player.x, e.y - Game.player.y);
          if (d < bd) { bd = d; best = e; }
        }
        return best ? { d: Math.round(bd), type: best.type, hp: Math.ceil(best.hp), ex: Math.round(best.x), ey: Math.round(best.y) } : null;
      });
      if (!f || f.d > engageR) return f ? "out-of-range" : "cleared";
      const s = await snap();
      if (s.state === "gameover") return "died";
      if (s.potions === 0 && s.hp < s.maxHp * 0.55) return "retreat"; // a sane player disengages
      if (s.hp < s.maxHp * hpFloor) { // hurt: potion + retreat along the AWAY vector
        if (s.potions > 0) await key("KeyQ");
        const ax = s.x - f.ex, ay = s.y - f.ey; // away from the enemy
        const away = Math.abs(ax) >= Math.abs(ay) ? (ax > 0 ? "KeyD" : "KeyA") : (ay > 0 ? "KeyS" : "KeyW");
        await page.keyboard.down(away); await page.waitForTimeout(320); await page.keyboard.up(away);
        continue;
      }
      if (Date.now() - atkT > 380) {
        atkT = Date.now();
        if (weapon === "sword") {
          if (f.d > 44) { await walkTo(Math.floor(f.ex / T), Math.floor(f.ey / T), 1400); }
          await key("Space"); // melee auto-faces
        } else {
          // ranged: keep a firing distance, face the target, shoot
          const dx = f.ex - s.x, dy = f.ey - s.y;
          if (f.d < 105) { // too close: step away first
            await key(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "KeyA" : "KeyD") : (dy > 0 ? "KeyW" : "KeyS"));
          } else if (f.d > 230) { // too far: close in
            await key(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "KeyD" : "KeyA") : (dy > 0 ? "KeyS" : "KeyW"));
          }
          await key(Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? "KeyD" : "KeyA") : (dy > 0 ? "KeyS" : "KeyW"));
          await key("Space");
          if (f.d < 55) await key("ShiftLeft"); // roll out of the lunge
        }
      }
      await page.waitForTimeout(90);
    }
    return "timeout";
  }

  // acts must happen in the right area — a silent area drift means a bug
  async function guardArea(want, tag) {
    const s = await snap();
    if (s.area !== want) {
      note("!! AREA DRIFT at " + tag + ": expected " + want + ", hero is in " + s.area);
      fs.writeFileSync("tools/play-log.json", JSON.stringify(log, null, 2));
      await browser.close();
      process.exit(2);
    }
    return true;
  }

  // equip an item from the backpack by name, with real keys
  async function equipByName(name, shotName) {
    await key("KeyB");
    await page.waitForTimeout(450);
    const okMenu = await page.evaluate(() => Game.state === "bag");
    if (!okMenu) { note("!! bag didn't open for equip (" + name + ")"); return false; }
    const idx = await page.evaluate((n) => Game.player.bag.findIndex((b) => b.name === n), name);
    await page.evaluate((i) => { Game.bag.sel = i; }, idx);
    await page.waitForTimeout(200);
    if (shotName) await page.screenshot({ path: "shots/play/" + shotName });
    // press Enter up to 3 times, checking between (diagnosing a swallowed key)
    let equipped = false;
    for (let t = 0; t < 3 && !equipped; t++) {
      await key("Enter");
      await page.waitForTimeout(350);
      const st = await page.evaluate(() => ({
        wt: Game.player.weaponType,
        ar: Game.player.armor && Game.player.armor.id,
        state: Game.state,
        bagOpen: !!Game.bag,
      }));
      note("  enter-tap " + t + ": " + JSON.stringify(st));
      equipped = name.includes("Mail") ? st.ar === "moormail" : st.wt === "bow";
      if (st.state !== "bag") break;
    }
    if (await page.evaluate(() => Game.state === "bag")) await key("Escape");
    await page.waitForTimeout(250);
    const s = await snap();
    note("equip " + name + " -> weapon=" + s.weapon + " armor=" + s.armor + (equipped ? "" : "  !! FAILED"));
    return equipped;
  }

  const interact = async () => page.evaluate(() => { const s = Game.nearestInteractable(); if (s) s.act(); return s && s.label; });

  // dialogs typewrite — tap through until we're back in play
  const closeDialog = async (maxTaps = 12) => {
    for (let i = 0; i < maxTaps; i++) {
      const st = await snap();
      if (st.state !== "dialog") return true;
      await key("Space");
      await page.waitForTimeout(400);
    }
    return (await snap()).state !== "dialog";
  };

  // ---------- setup: a hero whose road so far happened off-screen ----------
  await page.goto("http://127.0.0.1:8137/index.html");
  await page.waitForTimeout(1200);
  await page.screenshot({ path: "shots/play/00-title.png" });
  await page.evaluate(() => Game.startNew(true));
  await page.waitForTimeout(400);
  await key("Escape"); // a returning player skips the prologue
  await page.waitForTimeout(700);
  await page.evaluate(() => { // the moor is tuned for level 8+ — arrive seasoned
    Game.player.addXP(2300, Game);
    Game.player.coins += 60;
    Game.player.potions += 2;
    Game.save();
  });
  note("hero: " + JSON.stringify(await snap()));
  await page.screenshot({ path: "shots/play/01-village-start.png" });

  // ---------- ACT I: the south trail ----------
  note("--- ACT I: the south trail ---");
  let r;
  r = await walkTo(20, 29); note("walk1 " + r);
  r = await walkTo(27, 29); note("walk2 " + r);
  r = await walkTo(28, 36); note("walk3 " + r);
  await page.screenshot({ path: "shots/play/02-south-trail.png" });
  r = await walkTo(28, 43); note("walk4 " + r);
  const signLabel = await interact();
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "shots/play/03-moor-sign.png" });
  await closeDialog();
  note("sign read: " + signLabel);

  r = await walkTo(28, 46, 9000); note("walk to portal: " + r);
  await page.waitForTimeout(1400); // fade + banner
  const entered = await snap();
  note("portal: " + JSON.stringify(entered));
  await page.screenshot({ path: "shots/play/04-moor-banner.png" });
  if (entered.area !== "moor") {
    note("!! FAILED TO ENTER THE MOOR");
    fs.writeFileSync("tools/play-log.json", JSON.stringify(log, null, 2));
    await browser.close();
    return;
  }

  // ---------- ACT II: the marsh ----------
  note("--- ACT II: the marsh ---");
  await guardArea("moor", "moor entry");
  await page.waitForTimeout(1000);
  await page.screenshot({ path: "shots/play/05-moor-entry.png" });
  await walkTo(21, 8);
  await walkTo(22, 11);
  const f1 = await fight("sword", 16000);
  await guardArea("moor", "first fight");
  note("first fight (" + f1 + "): " + JSON.stringify(await snap()));
  await page.screenshot({ path: "shots/play/06-first-fight.png" });

  // the Yew Bow chest at the trail bend
  await walkTo(23, 13);
  const chestLabel = await interact();
  await page.waitForTimeout(900);
  await page.screenshot({ path: "shots/play/07-yew-chest.png" });
  await page.waitForTimeout(1200); // pickup flies over
  note("chest: " + chestLabel + " | " + JSON.stringify(await snap()));

  // backpack: equip the Yew Bow
  await equipByName("Yew Bow", "08-backpack.png");

  note("--- bow practice ---");
  await walkTo(23, 16);
  await walkTo(24, 18);
  const f2 = await fight("bow", 16000);
  await guardArea("moor", "bow fight");
  note("bow fight (" + f2 + "): " + JSON.stringify(await snap()));
  await page.screenshot({ path: "shots/play/09-bow-fight.png" });

  note("--- the moor brute ---");
  await walkTo(23, 22);
  await walkTo(20, 24);
  const f3 = await fight("bow", 24000, 0.55);
  await guardArea("moor", "brute fight");
  note("brute fight (" + f3 + "): " + JSON.stringify(await snap()));
  await page.screenshot({ path: "shots/play/10-brute.png" });

  // the Moor Iron Mail chest (22,33)
  await walkTo(19, 28);
  await walkTo(21, 33, 14000);
  const mailLabel = await interact();
  await page.waitForTimeout(800);
  await page.screenshot({ path: "shots/play/11-mail-chest.png" });
  await page.waitForTimeout(1100);
  await equipByName("Moor Iron Mail");

  const f4 = await fight("bow", 10000, 0.55);
  await guardArea("moor", "armored fight");
  note("armored fight (" + f4 + "): " + JSON.stringify(await snap()));
  await page.screenshot({ path: "shots/play/12-armored.png" });

  // ---------- ACT III: the road home (via the trail — roads exist for a reason) ----------
  note("--- ACT III: the road home ---");
  await walkTo(19, 31);
  await walkTo(19, 26);
  await walkTo(20, 24);
  await walkTo(23, 20);
  await walkTo(23, 15);
  await walkTo(21, 10);
  r = await walkTo(21, 2, 12000); note("walk to home portal: " + r);
  await page.waitForTimeout(1400);
  const home = await snap();
  note("home: " + JSON.stringify(home));
  await page.screenshot({ path: "shots/play/13-home-again.png" });

  await page.evaluate(() => Game.save());
  note("PLAYTHROUGH " + (home.area === "overworld" ? "COMPLETE" : "INCOMPLETE (in " + home.area + ")"));
  fs.writeFileSync("tools/play-log.json", JSON.stringify(log, null, 2));
  await browser.close();
})();
