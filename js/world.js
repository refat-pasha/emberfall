// ============ EMBERFALL — world: maps, collision, camera helpers ============
"use strict";

const World = {
  T: CFG.TILE,
  areas: {},

  px(tx) { return tx * this.T + this.T / 2; },
  tileOf(px) { return Math.floor(px / this.T); },

  init() {
    this.areas.overworld = this.buildOverworld();
    this.areas.cavern = this.buildCavern();
  },

  // ---------------------------------------------------------- helpers
  _grid(w, h, ch) {
    const g = [];
    for (let y = 0; y < h; y++) g.push(new Array(w).fill(ch));
    return g;
  },
  _rect(g, x, y, w, h, ch) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++)
        if (g[j] && i >= 0 && i < g[j].length) g[j][i] = ch;
  },
  _scatter(g, x0, y0, x1, y1, ch, density, salt) {
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        if (!g[j] || i >= g[j].length) continue;
        const base = g[j][i];
        if (base !== "." && base !== ",") continue; // only scatter on open ground
        if (hash2(i + salt, j + salt * 2) < density) g[j][i] = ch;
      }
  },
  _set(g, x, y, ch) { if (g[y] && g[y][x] !== undefined) g[y][x] = ch; },

  _collect(area) {
    // gather animated/light tiles + interactables from map
    area.waterTiles = [];
    area.torches = [];
    area.chests = [];
    area.signs = [];
    area.stairs = [];
    area.gateTiles = [];
    area.vaultTiles = [];
    area.farm = [];
    area.nightLights = [];
    area.trees = [];        // overworld tree canopies (Y-sorted dynamically)
    area.fences = [];       // fences (Y-sorted dynamically)
    area.tallGrass = [];    // swaying grass layer
    area.chimneys = [];     // smoke sources
    for (let y = 0; y < area.h; y++) {
      for (let x = 0; x < area.w; x++) {
        const ch = area.map[y][x];
        if (ch === "~") area.waterTiles.push({ x, y });
        if (ch === "t") area.torches.push({ tx: x, ty: y });
        if (ch === "c") area.chests.push({ tx: x, ty: y, id: `c${x}_${y}`, open: false });
        if (ch === "s") area.signs.push({ tx: x, ty: y });
        if (ch === "S") area.stairs.push({ tx: x, ty: y });
        if (ch === "G") area.gateTiles.push({ tx: x, ty: y });
        if (ch === "V") area.vaultTiles.push({ tx: x, ty: y });
        if (ch === "f") area.shrine = { tx: x, ty: y };
        if (ch === "L") area.lockedDoor = { tx: x, ty: y };
        if (ch === "M") area.farm.push({ tx: x, ty: y, id: `p${x}_${y}`, crop: null });
        if (ch === ";") area.tallGrass.push({ x, y });
        if (ch === "F") area.fences.push({ tx: x, ty: y });
        if (ch === "#" && area.theme === "overworld") area.trees.push({ tx: x, ty: y });
        // house wall-face tiles with a window glow at night
        if (ch === "h") {
          const below = area.map[y + 1] ? area.map[y + 1][x] : "#";
          if ((below !== "h" && below !== "d") && hash2(x, y) < 0.4)
            area.nightLights.push({ x: this.px(x), y: y * this.T + 15 });
        }
        // chimney on the top roof tile (must match the sprite's condition)
        if (ch === "h" && area.theme === "overworld") {
          const below = area.map[y + 1] ? area.map[y + 1][x] : "#";
          const above = area.map[y - 1] ? area.map[y - 1][x] : "#";
          if ((below === "h" || below === "d") && above !== "h" && above !== "d" && hash2(x * 7, y * 3) > 0.55)
            area.chimneys.push({ x: this.px(x), y: y * this.T + 6 });
        }
      }
    }
    if (area.shrine) area.nightLights.push({ x: this.px(area.shrine.tx), y: area.shrine.ty * this.T + 16 });
  },

  // ---------------------------------------------------------- overworld
  buildOverworld() {
    const W = 64, H = 48;
    const g = this._grid(W, H, ".");

    // dense forest border
    this._rect(g, 0, 0, W, 2, "#");
    this._rect(g, 0, H - 2, W, 2, "#");
    this._rect(g, 0, 0, 2, H, "#");
    this._rect(g, W - 2, 0, 2, H, "#");

    // forest band (north) + south tree line
    this._scatter(g, 3, 2, 47, 15, "#", 0.27, 5);
    this._scatter(g, 3, 42, 60, 45, "#", 0.22, 9);

    // meadow flowers & tall grass (denser, Stardew-ish)
    this._scatter(g, 27, 26, 55, 41, ",", 0.16, 21);
    this._scatter(g, 27, 26, 55, 41, ";", 0.09, 33);
    this._scatter(g, 27, 30, 55, 41, "o", 0.015, 77);
    this._scatter(g, 27, 18, 55, 25, ";", 0.06, 44);
    this._scatter(g, 16, 25, 26, 41, ",", 0.10, 88);

    // pond
    this._rect(g, 40, 18, 7, 5, "~");
    this._set(g, 39, 17, "o"); this._set(g, 47, 17, "o");
    this._set(g, 39, 23, "o"); this._set(g, 47, 23, "o");

    // rocky approach to the cavern (east)
    this._scatter(g, 51, 3, 61, 15, "o", 0.16, 66);

    // ---- paths ----
    this._rect(g, 6, 29, 19, 1, "-");   // village main road
    this._rect(g, 14, 16, 1, 13, "-");   // village -> forest
    this._rect(g, 24, 29, 1, 3, "-");   // road -> meadow
    this._rect(g, 25, 31, 7, 1, "-");
    this._rect(g, 14, 9, 31, 1, "-");   // forest trail
    this._rect(g, 12, 30, 1, 2, "-");   // shrine spur
    this._rect(g, 50, 12, 1, 15, "-");  // meadow -> cavern trail
    this._rect(g, 50, 12, 8, 1, "-");
    this._rect(g, 58, 9, 1, 4, "-");    // door trail
    this._rect(g, 9, 30, 2, 4, "-");   // road -> farm garden

    // forest clearings
    this._rect(g, 38, 4, 5, 5, ".");    // chest clearing
    this._scatter(g, 38, 4, 42, 8, ";", 0.25, 55);
    this._rect(g, 40, 6, 1, 1, "c");    // IRON KEY chest
    this._rect(g, 10, 3, 4, 4, ".");    // hidden clearing
    this._rect(g, 11, 7, 1, 9, ";");    // tall-grass trail
    this._rect(g, 11, 15, 4, 2, ";");

    // cavern door arch
    this._rect(g, 56, 7, 5, 3, "o");
    this._set(g, 58, 8, "L");
    this._set(g, 58, 9, "-"); // doorway approach (arch rect covered it)

    // ---- village ----
    this._rect(g, 8, 25, 5, 3, "h");
    this._set(g, 10, 27, "d");
    this._rect(g, 17, 25, 4, 3, "h");
    this._set(g, 18, 27, "d");
    this._rect(g, 11, 31, 3, 2, "-");
    this._set(g, 12, 32, "f");          // shrine
    this._set(g, 15, 28, "s");          // village sign

    // ---- farm garden (south of the village) ----
    // fence perimeter with a north gap
    this._rect(g, 5, 34, 10, 1, "F");
    this._set(g, 9, 34, "."); this._set(g, 10, 34, ".");
    this._rect(g, 5, 39, 10, 1, "F");
    this._rect(g, 5, 34, 1, 6, "F");
    this._rect(g, 14, 34, 1, 6, "F");
    this._rect(g, 6, 35, 8, 4, ".");    // clear inside
    this._rect(g, 7, 36, 6, 1, "M");   // soil row 1
    this._rect(g, 7, 38, 6, 1, "M");   // soil row 2
    this._scatter(g, 6, 35, 13, 38, ",", 0.10, 99);
    this._set(g, 13, 36, "s");          // farm sign

    // signs: forest + cavern
    this._set(g, 13, 16, "s");
    this._set(g, 57, 13, "s");

    // ---- village props: life between the houses ----
    this._set(g, 3, 26, "b");   // bushes
    this._set(g, 25, 27, "b");
    this._set(g, 15, 33, "b");
    this._set(g, 26, 30, "b");
    this._set(g, 3, 33, "b");
    this._set(g, 13, 28, "B");  // barrels
    this._set(g, 21, 28, "B");
    this._set(g, 7, 28, "X");   // crates
    this._set(g, 17, 28, "X");
    this._set(g, 6, 30, "P");   // woodpile by the forge
    this._set(g, 23, 32, "W");  // stone well
    this._set(g, 6, 37, "y");   // hay bales in the garden
    this._set(g, 13, 35, "y");
    this._set(g, 25, 33, "b");  // meadow-edge bush

    // hidden chest
    this._set(g, 11, 4, "c");

    const area = {
      id: "overworld",
      name: "Eldergrove",
      theme: "overworld",
      w: W, h: H,
      map: g,
      music: "overworld",
      ambientLight: 0,
      spawns: [
        // meadow slimes
        { type: "slime", tx: 32, ty: 30 }, { type: "slime", tx: 36, ty: 34 },
        { type: "slime", tx: 41, ty: 29 }, { type: "slime", tx: 45, ty: 33 },
        { type: "slime", tx: 49, ty: 28 }, { type: "slime", tx: 38, ty: 37 },
        // trail slimes
        { type: "slime", tx: 51, ty: 18 }, { type: "slime", tx: 53, ty: 21 },
        // forest skeletons
        { type: "skeleton", tx: 22, ty: 8 }, { type: "skeleton", tx: 30, ty: 11 },
        { type: "skeleton", tx: 36, ty: 7 }, { type: "skeleton", tx: 27, ty: 6 },
        { type: "skeleton", tx: 39, ty: 9 },
        // Dusk-Crawlers on the north edge (Ch.1 vermin)
        { type: "crawler", tx: 12, ty: 19 }, { type: "crawler", tx: 16, ty: 17 },
        { type: "crawler", tx: 19, ty: 15 }, { type: "crawler", tx: 22, ty: 13 },
        // Alpha Crawler — lurking just past the north signpost
        { type: "alpha", tx: 14, ty: 14 },
      ],
      npcs: [
        { id: "elder", tx: 16, ty: 31 },
        { id: "mira", tx: 21, ty: 30 },
        { id: "smith", tx: 8, ty: 30 },
      ],
      signTexts: {
        "15_28": "ELDERGROVE VILLAGE\n\u201cMay the shrine light your path.\u201d\nWest end: FERRA'S FORGE \u2014 coin sharpens steel.",
        "13_16": "NORTH: DEEPWOOD\n\u201cRestless bones walk beneath the pines. Come armed.\u201d",
        "57_13": "EMBER CAVERN\nSealed by the Elder\u2019s iron key.\nThe wardens of old sleep within.",
        "13_5": "WARDEN\u2019S MONUMENT\n\u201cTo MALDREK, who kept the watch a hundred years.\nMay your fire never cool.\u201d \u2014 the people of Eldergrove\n(Someone has scratched a reply below: \u201cBram, if you can read this, I\u2019m sorry.\u201d)",
        "13_36": "THE GARDEN PLOT\nTilled and waiting. Buy seeds at the forge,\npress E to plant, sleep or explore \u2014 crops\ngrow with each new day.",
      },
      chestLoot: {
        "40_6": { kind: "key", name: "Iron Key" },
        "11_4": { kind: "sword", name: "Ember Sword" },
      },
      nightSpawnRect: { x0: 27, y0: 26, x1: 55, y1: 41 }, // meadow wisps at night
      entry: { start: { tx: 14, ty: 30 }, fromCavern: { tx: 58, ty: 10 } },
    };
    // keep NPC & spawn tiles walkable
    for (const s of area.spawns) this._set(g, s.tx, s.ty, this._openTile(g, s.tx, s.ty));
    for (const n of area.npcs) this._set(g, n.tx, n.ty, this._openTile(g, n.tx, n.ty));
    this._collect(area);
    this._buildMinimap(area);
    return area;
  },

  _openTile(g, x, y) {
    const ch = g[y][x];
    return (ch === "-" || ch === "." || ch === ";" || ch === "," || ch === "=" || ch === "M") ? ch : ".";
  },

  // ---------------------------------------------------------- cavern
  buildCavern() {
    const W = 56, H = 34;
    const g = this._grid(W, H, "#");

    // entry hall
    this._rect(g, 4, 26, 10, 6, ".");
    // corridor east
    this._rect(g, 14, 28, 6, 2, ".");
    // hall of echoes (room 2)
    this._rect(g, 20, 24, 10, 6, ".");
    // corridor north (rows 14-23: meets the bone hall's floor at row 13 —
    // the old rect stopped at row 16 and sealed the upper cavern off)
    this._rect(g, 24, 14, 2, 10, ".");
    // bone hall (room 3)
    this._rect(g, 16, 6, 10, 8, ".");
    // corridor west to the pit room
    this._rect(g, 14, 8, 2, 2, ".");
    // pit room (hazard path)
    this._rect(g, 7, 4, 8, 8, ".");
    this._rect(g, 8, 5, 6, 6, "p");   // pit floor
    // safe path through the pits: entrance (15,8) -> (8,8) -> chest at (8,6)
    this._rect(g, 8, 8, 8, 1, ".");
    this._rect(g, 8, 6, 1, 3, ".");
    this._set(g, 8, 6, "c");          // treasure chest on the safe spur
    // corridor east to arena
    this._rect(g, 26, 8, 3, 2, ".");
    // boss arena
    this._rect(g, 30, 4, 11, 11, ".");
    // ---- the warden's vault (east of the arena, opens when the boss falls) ----
    this._rect(g, 42, 6, 11, 8, "."); // vault hall
    this._set(g, 41, 8, "V");
    this._set(g, 41, 9, "V");
    this._set(g, 44, 7, "c");  // potion hoard
    this._set(g, 50, 7, "c");  // coin hoard
    this._set(g, 47, 11, "s"); // vault plaque

    // cracked floor
    this._scatter(g, 4, 4, 52, 31, ",", 0.09, 13);

    // torches (on wall tiles)
    for (const [x, y] of [
      [5, 25], [11, 25], [21, 23], [27, 23], [17, 5], [23, 5],
      [30, 3], [34, 3], [38, 3], [30, 15], [34, 15], [38, 15],
      [6, 3], [12, 3], [42, 5], [52, 5], [44, 14], [50, 14],
    ])
      this._set(g, x, y, "t");

    // stairs back to the surface
    this._set(g, 5, 28, "S");

    // chests (mid dungeon)
    this._set(g, 28, 25, "c");  // potions
    this._set(g, 17, 12, "c");  // coins

    // boss gate
    this._set(g, 29, 8, "G");
    this._set(g, 29, 9, "G");

    const area = {
      id: "cavern",
      name: "Ember Cavern",
      theme: "cavern",
      w: W, h: H,
      map: g,
      music: "cavern",
      ambientLight: 0.88,
      spawns: [
        { type: "wisp", tx: 22, ty: 26 }, { type: "wisp", tx: 26, ty: 27 },
        { type: "skeleton", tx: 21, ty: 25 }, { type: "skeleton", tx: 27, ty: 28 },
        { type: "skeleton", tx: 24, ty: 19 },
        { type: "skeleton", tx: 17, ty: 9 }, { type: "skeleton", tx: 22, ty: 11 },
        { type: "skeleton", tx: 24, ty: 7 }, { type: "skeleton", tx: 23, ty: 10 },
        { type: "slime", tx: 19, ty: 12 },
        // pit room guard
        { type: "skeleton", tx: 10, ty: 8 },
      ],
      npcs: [],
      signTexts: {
        "47_11": "THE WARDEN\u2019S HOARD\n\u201cWhat I guarded, I gathered.\nTake it \u2014 the watch is done.\u201d",
      },
      chestLoot: {
        "28_25": { kind: "potions", name: "2 Potions + 30 coins" },
        "17_12": { kind: "coins", name: "40 coins" },
        "8_6":   { kind: "bigcoins", name: "50 coins" },
        "44_7":  { kind: "treasure", name: "3 Potions" },
        "50_7":  { kind: "bigcoins", name: "60 coins" },
      },
      bossSpawn: { tx: 35, ty: 9 },
      arena: { x0: 30, y0: 4, x1: 40, y1: 14 }, // in tiles
      entry: { fromOverworld: { tx: 8, ty: 30 } },
    };
    for (const s of area.spawns) this._set(g, s.tx, s.ty, this._openTile(g, s.tx, s.ty));
    this._collect(area);
    this._buildMinimap(area);
    return area;
  },

  // ---------------------------------------------------------- solidity
  SOLID: new Set(["#", "o", "~", "t", "p", "h", "d", "s", "f", "c", "L", "F", "b", "B", "X", "W", "y", "P"]),

  isSolid(area, tx, ty, game) {
    if (tx < 0 || ty < 0 || tx >= area.w || ty >= area.h) return true;
    const ch = area.map[ty][tx];
    if (ch === "G") return game ? game.gateClosed : true;
    if (ch === "V") return game ? !game.flags.bossDead : true;
    return this.SOLID.has(ch);
  },

  rectBlocked(area, x, y, w, h, game) {
    const t = this.T;
    const x0 = Math.floor(x / t), x1 = Math.floor((x + w - 0.01) / t);
    const y0 = Math.floor(y / t), y1 = Math.floor((y + h - 0.01) / t);
    for (let ty = y0; ty <= y1; ty++)
      for (let tx = x0; tx <= x1; tx++)
        if (this.isSolid(area, tx, ty, game)) return { tx, ty, ch: area.map[ty] ? area.map[ty][tx] : null };
    return null;
  },

  // Axis-separated movement. ent needs x,y (feet center) + hw,hh (half hitbox)
  move(area, ent, dx, dy, game) {
    let hitX = null, hitY = null;
    if (dx !== 0) {
      const nx = ent.x + dx;
      const bx = this.rectBlocked(area, nx - ent.hw, ent.y - ent.hh, ent.hw * 2, ent.hh * 2, game);
      if (!bx) ent.x = nx; else hitX = bx;
    }
    if (dy !== 0) {
      const ny = ent.y + dy;
      const by = this.rectBlocked(area, ent.x - ent.hw, ny - ent.hh, ent.hw * 2, ent.hh * 2, game);
      if (!by) ent.y = ny; else hitY = by;
    }
    return { hitX, hitY };
  },

  // Safety net: if an entity ever ends up inside a solid (an old save whose
  // tile later became a prop, a future teleport bug, anything), find the
  // nearest free spot and put it there. Nothing stays permanently stuck.
  resolveStuck(area, ent, game) {
    const free = (x, y) =>
      x >= ent.hw && y >= ent.hh &&
      !this.rectBlocked(area, x - ent.hw, y - ent.hh, ent.hw * 2, ent.hh * 2, game);
    if (free(ent.x, ent.y)) return false;
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [0.71, 0.71], [-0.71, 0.71], [0.71, -0.71], [-0.71, -0.71]];
    for (const step of [2, 4, 8, 16, 24, 32]) {
      for (const [dx, dy] of dirs) {
        const nx = ent.x + dx * step, ny = ent.y + dy * step;
        if (nx > area.w * this.T - ent.hw || ny > area.h * this.T) continue;
        if (free(nx, ny)) { ent.x = nx; ent.y = ny; return true; }
      }
    }
    return false;
  },

  bumpChar(area, hit) {
    if (!hit) return null;
    return hit.ch;
  },

  // ---------------------------------------------------------- prerender base
  renderBase(area) {
    const cv = document.createElement("canvas");
    cv.width = area.w * this.T;
    cv.height = area.h * this.T;
    const ctx = cv.getContext("2d");
    for (let y = 0; y < area.h; y++)
      for (let x = 0; x < area.w; x++)
        Sprites.drawTileBase(ctx, area.map[y][x], x * this.T, y * this.T, area, x, y);
    this.renderShadowPass(ctx, area);
    return cv;
  },

  // Baked directional shadows + ambient occlusion. Sun sits up-left,
  // so shadows stretch down-right and objects feel planted in the ground.
  renderShadowPass(ctx, area) {
    const s = this.T;
    ctx.save();
    for (let y = 0; y < area.h; y++) {
      for (let x = 0; x < area.w; x++) {
        const ch = area.map[y][x];
        const px = x * s, py = y * s;

        if (ch === "h" || ch === "d") {
          const below = area.map[y + 1] ? area.map[y + 1][x] : "#";
          if (below !== "h" && below !== "d") {
            // wall base: sun-angled drop shadow spilling onto the ground row
            ctx.fillStyle = "rgba(24,28,14,0.22)";
            ctx.beginPath();
            ctx.moveTo(px - 3, py + s - 2);
            ctx.lineTo(px + s + 10, py + s + 7);
            ctx.lineTo(px + s - 2, py + s + 9);
            ctx.lineTo(px + s - 4, py + s - 2);
            ctx.closePath();
            ctx.fill();
            // AO crevice right under the wall
            const g = ctx.createLinearGradient(0, py + s - 7, 0, py + s + 2);
            g.addColorStop(0, "rgba(20,22,12,0.35)");
            g.addColorStop(1, "rgba(20,22,12,0)");
            ctx.fillStyle = g;
            ctx.fillRect(px - 1, py + s - 7, s + 2, 9);
          }
        }
        if (ch === "F") {
          // fence base AO + thin angled shadow
          const g = ctx.createLinearGradient(0, py + s - 5, 0, py + s + 3);
          g.addColorStop(0, "rgba(20,22,12,0.3)");
          g.addColorStop(1, "rgba(20,22,12,0)");
          ctx.fillStyle = g;
          ctx.fillRect(px, py + s - 5, s, 8);
          ctx.fillStyle = "rgba(24,28,14,0.16)";
          ctx.beginPath();
          ctx.ellipse(px + s * 0.72, py + s + 1, 12, 4, 0, 0, 7);
          ctx.fill();
        }
        if (ch === "s") {
          // signpost lean shadow
          ctx.fillStyle = "rgba(24,28,14,0.2)";
          ctx.beginPath();
          ctx.ellipse(px + s * 0.7, py + s + 1, 11, 4, 0, 0, 7);
          ctx.fill();
        }
        if (ch === "W" || ch === "B" || ch === "X" || ch === "y" || ch === "P" || ch === "b") {
          // props already carry contact shadows in their sprites — nothing extra here
        }
      }
    }
    ctx.restore();
  },

  // ---------------------------------------------------------- minimap
  _buildMinimap(area) {
    const px = 2;
    const cv = document.createElement("canvas");
    cv.width = area.w * px;
    cv.height = area.h * px;
    const ctx = cv.getContext("2d");
    const cols = {
      ".": area.theme === "cavern" ? "#4a4550" : "#4f8a3c",
      ",": area.theme === "cavern" ? "#4a4550" : "#5f9a4a",
      ";": "#578f40", "-": "#c8a86e", "=": "#8a6844", "~": "#3a7ec2",
      "#": area.theme === "cavern" ? "#211d28" : "#274a22",
      "t": "#211d28", "o": "#6d6d75", "p": "#0a0a10",
      "h": "#a05040", "d": "#7a5230", "s": "#c8a868", "f": "#50c8c0",
      "c": "#d9b64a", "L": "#3d3745", "G": "#5d5d6b", "S": "#7af2dc",
      "V": "#c85a30", "F": "#a5824f", "M": "#6b4a2e",
      "b": "#3d7c30", "B": "#8a6a42", "X": "#a5773f", "W": "#7d828d",
      "y": "#d8b64a", "P": "#6b4a2a",
    };
    for (let y = 0; y < area.h; y++)
      for (let x = 0; x < area.w; x++) {
        ctx.fillStyle = cols[area.map[y][x]] || "#333";
        ctx.fillRect(x * px, y * px, px, px);
      }
    area.minimap = cv;
  },
};
