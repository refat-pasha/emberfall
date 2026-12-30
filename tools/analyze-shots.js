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
  "10-levelup.png": { name: "level-up boons", minColors: 35, expect: ["dark"] },
  "11-vault.png": { name: "warden vault", minColors: 35, expect: ["dark", "purple"] },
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
