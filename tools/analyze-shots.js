// ============ EMBERFALL — screenshot analyzer ==========================
// Analyzes shots/*.png: brightness, key color clusters. Usage:
//   NODE_PATH=$(npm root -g) node tools/analyze-shots.js
"use strict";
const { chromium } = require("playwright");
const fs = require("fs");

const CHECKS = {
  "01-title.png": { name: "title", minColors: 50, expect: ["orange", "dark"] },
  "01b-prologue.png": { name: "prologue p1", minColors: 30, expect: ["dark", "orange"] },
  "01c-prologue-warden.png": { name: "prologue warden", minColors: 30, expect: ["dark", "orange"] },
  "02-village.png": { name: "village", minColors: 50, expect: ["green", "red"] },
  "02b-farm.png": { name: "farm garden", minColors: 50, expect: ["green", "brown"] },
  "02c-night.png": { name: "night village", minColors: 30, expect: ["dim", "orange"] },
  "02d-dusk.png": { name: "golden hour", minColors: 50, expect: ["green", "orange"] },
  "03-dialog.png": { name: "dialog", minColors: 50, expect: ["green", "dark"] },
  "03b-shop.png": { name: "shop", minColors: 35, expect: ["dark"] },
  "03c-shop-select.png": { name: "shop selected", minColors: 35, expect: ["dark", "gold"] },
  "04-combat.png": { name: "combat", minColors: 50, expect: ["green"] },
  "05-forest-chest.png": { name: "forest chest", minColors: 60, expect: ["green", "gold"] },
  "06-cavern.png": { name: "cavern", minColors: 30, expect: ["dark", "purple"] },
  "07-boss-confront.png": { name: "boss confrontation", minColors: 30, expect: ["dark", "purple"] },
  "08-boss-fight.png": { name: "boss fight", minColors: 40, expect: ["dark", "purple"] },
  "09-pause.png": { name: "pause", minColors: 25, expect: ["dark"] },
  "11-vault.png": { name: "warden vault", minColors: 35, expect: ["dark", "purple"] },
  "16-moor-banner.png": { name: "moor entry banner", minColors: 40, expect: ["dim", "green"] },
  "17-moor-boglings.png": { name: "moor boglings", minColors: 40, expect: ["dim", "green"] },
  "18-moor-bow.png": { name: "moor bow shot", minColors: 40, expect: ["dim", "green"] },
  "19-moor-chest.png": { name: "moor gear chest", minColors: 40, expect: ["dim", "gold"] },
  "20-bag.png": { name: "backpack menu", minColors: 25, expect: ["dark", "purple"] },
  "21-cinderfall-banner.png": { name: "cinderfall banner", minColors: 40, expect: ["dim", "orange"] },
  "22-cinderfall-ash.png": { name: "cinderfall ash flats", minColors: 40, expect: ["dark", "orange"] },
  "23-cinderfall-night.png": { name: "cinderfall lava glow", minColors: 30, expect: ["dark", "orange"] },
  "24-frostmere-banner.png": { name: "frostmere banner", minColors: 40, expect: ["dim", "bright"] },
  "25-frostmere-lake.png": { name: "frozen lake", minColors: 40, expect: ["bright"] },
  "26-rimemaul.png": { name: "the Rimemaul", minColors: 40, expect: ["bright"] },
  "27-goals-moor.png": { name: "goals panel (moor)", minColors: 30, expect: ["dark"] },
  "28-goals-frost.png": { name: "goals panel (frost)", minColors: 30, expect: ["dark", "bright"] },
  "29-market-scrolled.png": { name: "market scrolled", minColors: 30, expect: ["dark"] },
  "30-market-top.png": { name: "market top", minColors: 30, expect: ["dark"] },
  "31-victory-hover.png": { name: "victory screen", minColors: 25, expect: ["dark", "orange"] },
  "32-pause.png": { name: "pause menu", minColors: 25, expect: ["dark"] },
  "33-goals-fixed.png": { name: "goals panel fixed", minColors: 30, expect: ["dark", "bright"] },
  "34-goals-moor-fixed.png": { name: "goals moor fixed", minColors: 30, expect: ["dark"] },
  "35-market-fixed.png": { name: "market fixed top", minColors: 30, expect: ["dark"] },
  "36-market-end.png": { name: "market fixed end", minColors: 30, expect: ["dark"] },
  "37-cinder-beacon.png": { name: "cinder beacon lit", minColors: 40, expect: ["dark", "orange"] },
  "38-frost-beacon.png": { name: "frost beacon lit", minColors: 40, expect: ["bright", "orange"] },
  "39-bounty-tracker.png": { name: "bounty tracker", minColors: 40, expect: ["bright"] },
  "40-live-pages.png": { name: "live site title", minColors: 40, expect: ["dark", "orange"] },
  "41-live-playing.png": { name: "live site playfield", minColors: 40, expect: ["green"] },
  "42-highlands.png": { name: "ashen highlands", minColors: 60, expect: ["green"] },
  "43-shore.png": { name: "south shore", minColors: 60, expect: ["green"] },
  "44-dusk-swarm.png": { name: "dusk swarm", minColors: 60, expect: ["green"] },
  "45-village-hud.png": { name: "village + big minimap", minColors: 60, expect: ["green"] },
  "46-fishing.png": { name: "fishing minigame", minColors: 50, expect: ["green"] },
  "47-cooking.png": { name: "campfire menu", minColors: 30, expect: ["dark"] },
  "48-forage.png": { name: "berry bush", minColors: 60, expect: ["green"] },
  "49-activity-hud.png": { name: "activity HUD", minColors: 60, expect: ["green"] },
};

function classify(r, g, b, stats) {
  const lum = (r + g + b) / 3;
  if (lum < 30) stats.dark++;
  if (g > r + 20 && g > b + 20) stats.green++;
  if (r > 100 && r > g + 40 && r < 220) stats.red++;
  if (r > 160 && g > 90 && b < 110 && r > b + 60) stats.orange++;
  if (r > 150 && g > 110 && b < 90) stats.gold++;
  if (r > 60 && r < 140 && b > 60 && g < r + 15 && b > g + 10) stats.purple++;
  if (lum > 200) stats.bright++;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  let allOk = true;

  for (const [file, cfg] of Object.entries(CHECKS)) {
    const dataUrl = "data:image/png;base64," + fs.readFileSync("shots/" + file).toString("base64");
    const res = await page.evaluate(async ([url]) => {
      function classify(r, g, b, stats) {
        const lum = (r + g + b) / 3;
        if (lum < 30) stats.dark++;
        if (lum >= 30 && lum < 95) stats.dim++;
        if (g > r + 20 && g > b + 20) stats.green++;
        if (r > 100 && r > g + 40 && r < 220) stats.red++;
        if (r > 160 && g > 90 && b < 110 && r > b + 60) stats.orange++;
        if (r > 150 && g > 110 && b < 90) stats.gold++;
        if (r > 60 && r < 140 && b > 60 && g < r + 15 && b > g + 10) stats.purple++;
        if (lum > 200) stats.bright++;
        // warm brown soil / wood / roofs
        if (r > 90 && r < 190 && g > 50 && g < 130 && b < 80 && r > g + 25 && g > b + 15) stats.brown++;
      }
      const img = new Image();
      await new Promise((ok2, bad) => { img.onload = ok2; img.onerror = bad; img.src = url; });
      const cv = document.createElement("canvas");
      cv.width = img.width; cv.height = img.height;
      const ctx = cv.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const d = ctx.getImageData(0, 0, cv.width, cv.height).data;
      const stats = { dark: 0, dim: 0, green: 0, red: 0, orange: 0, gold: 0, purple: 0, brown: 0, bright: 0 };
      const colors = new Set();
      const total = d.length / 4;
      for (let i = 0; i < d.length; i += 4) {
        classify(d[i], d[i + 1], d[i + 2], stats);
        if (colors.size < 5000) colors.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4));
      }
      for (const k of Object.keys(stats)) stats[k] = stats[k] / total;
      return { stats, distinct: colors.size, w: cv.width, h: cv.height };
    }, [dataUrl]);

    const problems = [];
    if (res.distinct < cfg.minColors) problems.push(`too few colors (${res.distinct} < ${cfg.minColors})`);
    for (const ex of cfg.expect) {
      const v = res.stats[ex];
      if (v === undefined || v < 0.001) problems.push(`missing ${ex} (${(v * 100).toFixed(2)}%)`);
    }
    const ok = problems.length === 0;
    if (!ok) allOk = false;
    const pct = Object.entries(res.stats).map(([k, v]) => `${k}:${(v * 100).toFixed(1)}%`).join(" ");
    console.log(`${ok ? "\u2713" : "\u2717"} ${file.padEnd(24)} colors=${String(res.distinct).padStart(4)}  ${pct}${ok ? "" : "  << " + problems.join("; ")}`);
  }

  await browser.close();
  console.log(allOk ? "ALL SHOT CHECKS PASSED" : "SHOT CHECK FAILURES");
  process.exit(allOk ? 0 : 1);
})();
