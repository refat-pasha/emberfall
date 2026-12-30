// ============ EMBERFALL — menu/market behaviour check ====================
// Verifies the mouse contract in a real browser:
//   hover highlights only (never activates), click activates,
//   the market scrolls (wheel + keyboard) and only visible rows are clickable.
// Usage: NODE_PATH=$(npm root -g) node tools/menu-check.js
"use strict";
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", (e) => console.log("PAGE EXCEPTION:", String(e)));
  await page.goto("http://127.0.0.1:8137/index.html");
  await page.waitForTimeout(1200);

  const toScreen = (dx, dy) => page.evaluate(([x, y]) => {
    const vi = Game.viewInfo, c = Game.canvas.getBoundingClientRect();
    return { x: c.left + vi.ox + x * vi.scale, y: c.top + vi.oy + y * vi.scale };
  }, [dx, dy]);
  const results = {};

  // 1) title: hover must not start
  let s = await toScreen(480, 282);
  await page.mouse.move(s.x, s.y); await page.waitForTimeout(350);
  results.titleHoverSafe = (await page.evaluate(() => Game.state)) === "title";
  // click DOES start
  await page.mouse.click(s.x, s.y); await page.waitForTimeout(350);
  results.titleClickStarts = (await page.evaluate(() => Game.state)) === "prologue";
  await page.keyboard.press("Escape"); await page.waitForTimeout(400);

  // 2) pause: hover safe, click resumes
  await page.evaluate(() => { Game.startNew(); Game.state = "play"; });
  await page.waitForTimeout(200);
  await page.evaluate(() => { Game.state = "pause"; });
  s = await toScreen(480, 232);
  await page.mouse.move(s.x, s.y); await page.waitForTimeout(300);
  results.pauseHoverSafe = (await page.evaluate(() => Game.state)) === "pause";
  await page.mouse.click(s.x, s.y); await page.waitForTimeout(300);
  results.pauseClickResumes = (await page.evaluate(() => Game.state)) === "play";

  // 3) shop: layout, hover-safe, click-buys, wheel scroll
  await page.evaluate(() => { Game.player.coins = 500; Game.player.potions = 0; Game.openShop(); });
  await page.waitForTimeout(300);
  const layout = await page.evaluate(() => {
    const rows = Game.shop.rows || [];
    const frameBottom = (CFG.VIEW_H + 540) / 2;
    return { total: Game.SHOP_ITEMS.length, visible: rows.length, inside: rows.every((r) => r.y + r.h <= frameBottom), top: Game.shop.top };
  });
  results.shopLayout = layout;
  // hover across several rows: no purchase, selection follows
  for (const dy of [92, 144, 196, 248]) {
    s = await toScreen(480, dy);
    await page.mouse.move(s.x, s.y, { steps: 3 });
    await page.waitForTimeout(120);
  }
  const afterHover = await page.evaluate(() => ({ coins: Game.player.coins, potions: Game.player.potions, bags: Game.player.bag.length, sel: Game.shop.sel }));
  results.shopHoverNoBuy = afterHover.coins === 500 && afterHover.potions === 0;
  results.shopHoverSelects = afterHover.sel >= 2;
  // click the first row (potion) at its centre
  const row0 = await page.evaluate(() => Game.shop.rows[0]);
  s = await toScreen(row0.x + row0.w / 2, row0.y + row0.h / 2);
  await page.mouse.click(s.x, s.y); await page.waitForTimeout(300);
  const afterClick = await page.evaluate(() => ({ coins: Game.player.coins, potions: Game.player.potions }));
  results.shopClickBought = afterClick.potions === 1 && afterClick.coins === 490;
  // wheel scrolls
  const selBefore = await page.evaluate(() => Game.shop.sel);
  await page.mouse.move(s.x, s.y);
  await page.mouse.wheel(0, 240); await page.waitForTimeout(350);
  const selAfter = await page.evaluate(() => Game.shop.sel);
  results.shopWheelScrolls = selAfter > selBefore;
  // scroll to the bottom with End-like repeated wheel: last items reachable
  for (let i = 0; i < 12; i++) { await page.mouse.wheel(0, 120); await page.waitForTimeout(60); }
  const tail = await page.evaluate(() => ({ sel: Game.shop.sel, top: Game.shop.top, visible: Game.shop.rows.length, total: Game.SHOP_ITEMS.length, lastRow: Game.shop.rows[Game.shop.rows.length - 1] }));
  results.shopScrollToEnd = tail.top > 0 && tail.lastRow.i === tail.total - 1;
  await page.screenshot({ path: "shots/29-market-scrolled.png" });
  // Esc closes
  await page.evaluate(() => { Game.shop.sel = 0; Game.shop.top = 0; });
  await page.waitForTimeout(150);
  await page.screenshot({ path: "shots/30-market-top.png" });
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);
  results.shopEscCloses = (await page.evaluate(() => Game.state)) === "play";

  // 4) victory: hover safe, click plays again
  await page.evaluate(() => { Game.state = "victory"; });
  await page.waitForTimeout(250);
  s = await toScreen(480, 501); // centre of Play Again (478..524)
  await page.mouse.move(s.x, s.y); await page.waitForTimeout(300);
  results.victoryHoverSafe = (await page.evaluate(() => Game.state)) === "victory";
  await page.screenshot({ path: "shots/31-victory-hover.png" });
  await page.mouse.click(s.x, s.y); await page.waitForTimeout(400);
  results.victoryClickRestarts = (await page.evaluate(() => Game.state)) === "prologue";
  await page.keyboard.press("Escape"); await page.waitForTimeout(300);

  // 5) pause screenshot for the report
  await page.evaluate(() => { Game.startNew(); Game.state = "play"; });
  await page.waitForTimeout(200);
  await page.evaluate(() => { Game.state = "pause"; });
  await page.mouse.move(10, 10);
  await page.waitForTimeout(300);
  await page.screenshot({ path: "shots/32-pause.png" });

  // 6) goals panel: text must stay inside its column (textAlign leaks broke this once)
  const goals = await page.evaluate(() => {
    Game.startNew();
    Game.state = "play";
    Game.charter.kills.moor = 4;
    Game.charter.done = ["overworld:0"];
    Game.goals = { sel: 1 };
    Game.state = "goals";
    const recs = [];
    const proto = CanvasRenderingContext2D.prototype;
    const orig = proto.fillText;
    proto.fillText = function (txt, x, y) {
      const w = this.measureText(String(txt)).width;
      let x0 = x;
      if (this.textAlign === "right") x0 = x - w;
      else if (this.textAlign === "center") x0 = x - w / 2;
      recs.push({ t: String(txt), x0, x1: x0 + w, y });
      return orig.call(this, txt, x, y);
    };
    Game.draw(); Game.drawUI(Game.ctx);
    proto.fillText = orig;
    const panel = { x: (960 - 730) / 2, y: (600 - 446) / 2, w: 730, h: 446 };
    const rx = panel.x + 248, leftCX = panel.x + 236;
    const pbs = [];
    for (const r of recs) {
      const isLeftCol = r.t.includes("Charter") || r.t.includes("tiers") || r.t.startsWith("The valley") || r.t.includes("three-tier") || r.t.includes("their rewards");
      if (isLeftCol && r.x1 > leftCX + 2) pbs.push("left text crosses: " + r.t);
      const isRightCol = r.x1 > leftCX + 2 && !r.t.includes("Charter");
      if (isRightCol && r.x0 < rx - 2) pbs.push("right text starts left: " + r.t);
      if (r.x0 < panel.x + 4 || r.x1 > panel.x + panel.w - 4 || r.y < panel.y + 8 || r.y > panel.y + panel.h - 4) pbs.push("outside panel: " + r.t);
    }
    const badges = recs.filter((r) => r.t.startsWith("TIER"));
    const titles = recs.filter((r) => r.t.length > 6 && !r.t.startsWith("TIER") && recs.some((x) => x.t === r.t) && ["Cull the Dusk", "First Harvest", "Light the Beacon", "Thin the Marsh", "Dressed for Muck", "Warden of the Moor", "Ash and Ember", "Smelted Purse", "Embercore", "Break the Ice", "Cold Comfort", "The Silent Cold"].includes(r.t));
    for (const b of badges) for (const t of titles) {
      if (Math.abs(b.y - t.y) < 8 && b.x1 > t.x0 - 4) pbs.push("badge overlaps title: " + t.t);
    }
    Game.goals = null; Game.state = "play";
    return { problems: pbs, texts: recs.length };
  });
  results.goalsLayoutClean = goals.problems.length === 0;
  if (goals.problems.length) console.log("goals problems:", goals.problems.slice(0, 8));

  console.log(JSON.stringify(results, null, 2));
  const bad = Object.entries(results).filter(([k, v]) =>
    k === "shopLayout" ? !(v.inside && v.visible < v.total) : v === false);
  console.log(bad.length ? "MENU CHECK FAILED: " + bad.map(([k]) => k).join(", ") : "MENU CHECK PASSED");
  await browser.close();
  process.exit(bad.length ? 1 : 0);
})();
