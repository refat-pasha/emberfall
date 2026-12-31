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
    this.areas.moor = this.buildDuskmoor();
    this.areas.cinderfall = this.buildCinderfall();
    this.areas.frostmere = this.buildFrostmere();
  },

  // terrain feel per tile: slow = movement multiplier, slide = ice momentum
  terrainAt(area, px, py) {
    const tx = this.tileOf(px), ty = this.tileOf(py);
    const ch = area.map[ty] ? area.map[ty][tx] : "#";
    if (ch === "_") return { slow: 0.62, slide: false };   // volcanic ash bog
    if (ch === "*") return { slow: 0.86, slide: false };   // deep snow
    if (ch === "i") return { slow: 1, slide: true };       // slick ice
    return { slow: 1, slide: false };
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
    area.lavaTiles = [];    // cinderfall molten pools (night glow)
    area.crystalTiles = []; // ember shard clusters (night glow)
    area.beacons = [];      // relightable lattice braziers (Chapter Two)
    area.berries = [];      // foraged berry bushes (ripen daily)
    area.campfires = [];    // cooking fires
    for (let y = 0; y < area.h; y++) {
      for (let x = 0; x < area.w; x++) {
        const ch = area.map[y][x];
        if (ch === "~") area.waterTiles.push({ x, y });
        if (ch === "t") area.torches.push({ tx: x, ty: y });
        if (ch === "c") area.chests.push({ tx: x, ty: y, id: `c${x}_${y}`, open: false });
        if (ch === "s") area.signs.push({ tx: x, ty: y });
        if (ch === "S") area.stairs.push({ tx: x, ty: y });
        if (ch === "G") area.gateTiles.push({ tx: x, ty: y });
        if (ch === "N") (area.moorGates = area.moorGates || []).push({ tx: x, ty: y });
        if (ch === "H") (area.homeGates = area.homeGates || []).push({ tx: x, ty: y });
        if (ch === "%") area.lavaTiles.push({ tx: x, ty: y });
        if (ch === "z") area.beacons.push({ tx: x, ty: y });
        if (ch === "v") area.berries.push({ tx: x, ty: y });
        if (ch === "k") area.campfires.push({ tx: x, ty: y });
        if (ch === "&") area.crystalTiles.push({ tx: x, ty: y });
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
    const W = 96, H = 64; // the valley doubled: Ashen Highlands east, South Shore south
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

    // ---- ASHEN HIGHLANDS (east, beyond the cavern ridge) ----
    this._scatter(g, 63, 2, 93, 16, "#", 0.22, 105);   // highland pines
    this._scatter(g, 63, 18, 93, 38, "o", 0.10, 111);  // boulder fields
    this._scatter(g, 63, 22, 93, 40, ",", 0.10, 117);
    this._scatter(g, 63, 22, 93, 40, ";", 0.06, 123);
    this._rect(g, 70, 10, 7, 5, "~");                  // highland tarn
    this._set(g, 69, 9, "o"); this._set(g, 77, 9, "o");
    this._set(g, 69, 15, "o"); this._set(g, 77, 15, "o");

    // ---- SOUTH SHORE (south, past the moor trail) ----
    this._scatter(g, 3, 46, 92, 49, "#", 0.10, 131);   // sparse shore pines
    this._scatter(g, 3, 50, 92, 61, ";", 0.08, 137);   // shore reeds
    this._rect(g, 36, 52, 17, 7, "~");                 // the long lake
    this._set(g, 35, 51, "o"); this._set(g, 53, 51, "o");
    this._set(g, 35, 59, "o"); this._set(g, 53, 59, "o");
    this._scatter(g, 3, 50, 60, 61, "o", 0.03, 141);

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

    // ---- trails into the new lands ----
    this._rect(g, 58, 20, 34, 2, "-");   // cavern ridge -> the highlands (east)
    this._rect(g, 88, 9, 2, 11, "-");    // highland loop north
    this._rect(g, 70, 22, 2, 9, "-");    // highland trail south
    this._rect(g, 70, 31, 22, 2, "-");   // eastern boardwalk
    this._rect(g, 28, 47, 2, 7, "-");    // past the moor gate -> the shore road
    this._rect(g, 14, 53, 71, 2, "-");   // the shore road
    this._rect(g, 14, 43, 2, 10, "-");   // shore road junction (west)
    this._rect(g, 84, 53, 2, 9, "-");    // shore road east end

    // forest clearings
    this._rect(g, 38, 4, 5, 5, ".");    // chest clearing
    this._scatter(g, 38, 4, 42, 8, ";", 0.25, 55);
    this._rect(g, 40, 6, 1, 1, "c");    // IRON KEY chest
    this._rect(g, 10, 3, 4, 4, ".");    // hidden clearing
    this._rect(g, 11, 7, 1, 9, ";");    // tall-grass trail
    this._rect(g, 11, 15, 4, 2, ";");

    // ---- new clearings + caches ----
    this._rect(g, 84, 5, 5, 5, ".");    // highland overlook
    this._set(g, 86, 7, "c");           // wayfarer's cache
    this._rect(g, 64, 24, 5, 5, ".");   // wildwood hollow
    this._set(g, 66, 26, "c");          // wildwood cache
    this._rect(g, 44, 44, 4, 3, ".");   // shore camp
    this._set(g, 45, 45, "c");          // shore cache
    this._set(g, 60, 21, "s");          // highland sign
    this._set(g, 30, 54, "s");          // shore sign

    // rock ridge separating the cavern approach from the highlands
    this._rect(g, 61, 3, 2, 15, "o");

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

    // signs: forest + cavern + moor trail
    this._set(g, 13, 16, "s");
    this._set(g, 57, 13, "s");
    // ---- south trail: the road beyond the beacon (to Duskmoor Marsh) ----
    this._rect(g, 28, 32, 2, 15, "-");   // trail south from the meadow edge
    this._rect(g, 26, 42, 6, 4, ".");    // clearing at the tree line
    this._set(g, 29, 43, "s");           // moor sign
    this._set(g, 28, 46, "N");           // the moor portal
    this._set(g, 29, 46, "N");

    // ---- west trail: the cinder road (to Cinderfall Pass) ----
    this._rect(g, 2, 28, 7, 3, "-");     // west road out of the village
    this._set(g, 2, 29, "K");            // the cinderfall portal
    this._set(g, 4, 27, "s");            // cinder sign

    // ---- frozen gate in the deepwood (to Frostmere Hollow) ----
    this._rect(g, 29, 3, 5, 4, ".");     // frost clearing
    this._rect(g, 31, 6, 1, 3, "-");     // spur off the forest trail
    this._set(g, 32, 4, "R");            // the frostmere portal
    this._set(g, 30, 5, "s");            // frost sign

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

    // the campfire by the garden — where meals are cooked
    this._set(g, 16, 36, "k");
    // wild berry bushes scattered across the valley
    for (const [x, y] of [[20, 17], [33, 24], [44, 40], [25, 36], [58, 16], [66, 30], [79, 12], [30, 58], [56, 58], [72, 44], [88, 20]]) this._set(g, x, y, "v");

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
      fish: "valley",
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
        // ---- Ashen Highlands (east) ----
        { type: "skeleton", tx: 66, ty: 12 }, { type: "skeleton", tx: 74, ty: 8 },
        { type: "skeleton", tx: 80, ty: 16 }, { type: "skeleton", tx: 86, ty: 24 },
        { type: "crawler", tx: 68, ty: 24 }, { type: "crawler", tx: 78, ty: 28 },
        { type: "crawler", tx: 84, ty: 33 }, { type: "duskling", tx: 72, ty: 18 },
        { type: "duskling", tx: 73, ty: 19 }, { type: "duskling", tx: 74, ty: 18 },
        { type: "slime", tx: 88, ty: 12 }, { type: "slime", tx: 90, ty: 30 },
        { type: "duskling", tx: 66, ty: 34 }, { type: "duskling", tx: 67, ty: 35 },
        // ---- South Shore ----
        { type: "slime", tx: 22, ty: 55 }, { type: "slime", tx: 30, ty: 58 },
        { type: "slime", tx: 58, ty: 56 }, { type: "slime", tx: 66, ty: 54 },
        { type: "crawler", tx: 48, ty: 48 }, { type: "crawler", tx: 62, ty: 48 },
        { type: "skeleton", tx: 74, ty: 56 }, { type: "duskling", tx: 40, ty: 60 },
        { type: "duskling", tx: 41, ty: 60 }, { type: "duskling", tx: 42, ty: 61 },
        { type: "wisp", tx: 80, ty: 58 }, { type: "wisp", tx: 34, ty: 50 },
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
        "29_43": "SOUTH: DUSKMOOR MARSH\nA road woke when the beacon relit. The moor vermin\ncarry richer coin — and gear worth wearing.\nThey outmatch the meadow's slime. Come seasoned.",
        "60_21": "EAST: THE ASHEN HIGHLANDS\nBoulder fields and old pines. Bones walk the high trails.\nA wayfarer's cache sits on the overlook \u2014 if you can reach it.",
        "30_54": "SOUTH: THE LONG SHORE\nThe road runs past the moor gate to the water's edge.\nReeds, wreckage, and things that feed on both.",
        "13_36": "THE GARDEN PLOT\nTilled and waiting. Buy seeds at the forge,\npress E to plant, sleep or explore \u2014 crops\ngrow with each new day.",
      },
      chestLoot: {
        "40_6": { kind: "key", name: "Iron Key" },
        "11_4": { kind: "sword", name: "Ember Sword" },
        "86_7": { kind: "bigcoins", name: "wayfarer's cache" },
        "66_26": { kind: "treasure", name: "wildwood cache" },
        "45_45": { kind: "potions", name: "shore camp stash" },
      },
      nightSpawnRect: { x0: 27, y0: 26, x1: 90, y1: 58 }, // meadow & shore wisps at night
      entry: {
        start: { tx: 14, ty: 30 }, fromCavern: { tx: 58, ty: 10 }, fromMoor: { tx: 28, ty: 44 },
        fromCinderfall: { tx: 4, ty: 29 }, fromFrostmere: { tx: 32, ty: 6 },
      },
      exits: {
        N: { to: "moor", entry: "fromOverworld" },
        K: { to: "cinderfall", entry: "fromOverworld" },
        R: { to: "frostmere", entry: "fromOverworld" },
      },
    };
    // keep NPC & spawn tiles walkable
    for (const s of area.spawns) this._set(g, s.tx, s.ty, this._openTile(g, s.tx, s.ty));
    for (const n of area.npcs) this._set(g, n.tx, n.ty, this._openTile(g, n.tx, n.ty));
    this._collect(area);
    this._buildMinimap(area);
    return area;
  },

  _openTile(g, x, y, floor) {
    const ch = g[y][x];
    return (ch === "-" || ch === "." || ch === ";" || ch === "," || ch === "=" || ch === "M" ||
            ch === "_" || ch === "*" || ch === "i" || ch === "u") ? ch : (floor || ".");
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

  // ---------------------------------------------------------- Duskmoor Marsh
  // The first Roads Beyond sector: a fog-choked marsh south of the valley.
  // Richer enemies (boglings, stalkers, brutes) that drop gear: bows,
  // wands and armor.
  buildDuskmoor() {
    const W = 60, H = 48; // the marsh runs further east
    const g = this._grid(W, H, ".");

    // border: dead thickets
    this._rect(g, 0, 0, W, 2, "#");
    this._rect(g, 0, H - 2, W, 2, "#");
    this._rect(g, 0, 0, 2, H, "#");
    this._rect(g, W - 2, 0, 2, H, "#");

    // bog pools (solid)
    for (const [x, y, w, h] of [
      [8, 8, 5, 4], [30, 6, 6, 4], [16, 18, 4, 3], [33, 22, 5, 4],
      [6, 26, 4, 4], [24, 30, 6, 3], [36, 12, 3, 3], [12, 32, 4, 3],
    ]) this._rect(g, x, y, w, h, "~");

    // dead trees + stones
    for (const [x, y] of [
      [5, 5], [13, 6], [22, 5], [28, 14], [7, 16], [19, 26], [30, 33],
      [39, 30], [26, 20], [15, 13], [36, 7], [4, 33], [22, 34], [33, 16],
    ]) this._set(g, x, y, "#");
    for (const [x, y] of [[10, 12], [25, 9], [18, 22], [31, 27], [9, 21], [20, 8], [35, 19], [14, 28]]) this._set(g, x, y, "o");

    // mud + reeds
    this._scatter(g, 3, 3, 40, 34, "u", 0.06, 41);
    this._scatter(g, 3, 3, 40, 34, ";", 0.07, 53);

    // ---- the eastern mire ----
    for (const [x, y, w, h] of [[47, 9, 6, 4], [52, 20, 5, 4], [45, 30, 6, 4], [50, 40, 5, 3]]) this._rect(g, x, y, w, h, "~");
    for (const [x, y] of [[46, 6], [56, 14], [44, 24], [55, 36], [50, 44]]) this._set(g, x, y, "#");
    for (const [x, y] of [[48, 16], [58, 28], [46, 38]]) this._set(g, x, y, "o");
    this._scatter(g, 44, 3, 58, 44, "u", 0.07, 205);
    this._scatter(g, 44, 3, 58, 44, ";", 0.08, 211);

    // trail from the portal (top) winding south
    this._rect(g, 21, 2, 2, 10, "-");
    this._rect(g, 20, 12, 5, 2, "-");
    this._rect(g, 23, 14, 2, 10, "-");
    this._rect(g, 18, 24, 7, 2, "-");
    this._rect(g, 18, 26, 2, 8, "-");
    this._rect(g, 18, 34, 8, 2, "-");
    this._rect(g, 26, 34, 14, 2, "-");   // east along the mire bank
    this._rect(g, 39, 20, 2, 16, "-");   // up the eastern levee
    this._rect(g, 41, 20, 16, 2, "-");   // out into the far mire

    // home portal at the top ('H' — 'B' is the barrel tile)
    this._set(g, 21, 2, "H");
    this._set(g, 22, 2, "H");

    // camp chests: gear
    this._set(g, 24, 12, "c");  // Yew Bow
    this._set(g, 22, 33, "c");  // Moor Iron Mail
    this._set(g, 18, 27, "c");  // coin cache
    this._set(g, 53, 33, "c");  // far mire cache
    this._set(g, 44, 36, "s");  // far mire sign

    const area = {
      id: "moor",
      name: "Duskmoor Marsh",
      theme: "moor",
      w: W, h: H,
      map: g,
      music: "cavern",
      ambientLight: 0.62,
      fish: "moor",
      spawns: [
        { type: "bogling", tx: 12, ty: 10 }, { type: "bogling", tx: 26, ty: 8 },
        { type: "bogling", tx: 8, ty: 20 },  { type: "bogling", tx: 30, ty: 18 },
        { type: "bogling", tx: 14, ty: 30 }, { type: "bogling", tx: 34, ty: 28 },
        { type: "bogling", tx: 22, ty: 20 }, { type: "bogling", tx: 28, ty: 25 },
        { type: "stalker", tx: 16, ty: 6 }, { type: "stalker", tx: 32, ty: 10 },
        { type: "stalker", tx: 10, ty: 26 }, { type: "stalker", tx: 30, ty: 30 },
        { type: "brute", tx: 20, ty: 16 },  { type: "brute", tx: 36, ty: 24 },
        { type: "brute", tx: 12, ty: 22 },
        // the eastern mire runs thick with vermin
        { type: "bogling", tx: 47, ty: 13 }, { type: "bogling", tx: 52, ty: 8 },
        { type: "bogling", tx: 55, ty: 26 }, { type: "bogling", tx: 46, ty: 34 },
        { type: "stalker", tx: 50, ty: 18 }, { type: "stalker", tx: 57, ty: 22 },
        { type: "brute", tx: 52, ty: 30 }, { type: "brute", tx: 48, ty: 42 },
      ],
      npcs: [],
      signTexts: {
        "44_36": "THE FAR MIRE\nThe bank trail ends here. Something rich sleeps\nunder the eastern pools \u2014 if you can stand the company.",
      },
      chestLoot: {
        "24_12": { kind: "weapon", weaponType: "bow", tier: 1, name: "Yew Bow" },
        "22_33": { kind: "armor", armorId: "moormail", name: "Moor Iron Mail" },
        "18_27": { kind: "bigcoins", name: "60 coins" },
        "53_33": { kind: "bigcoins", name: "mire hoard" },
      },
      bossSpawn: null,
      arena: null,
      entry: { fromOverworld: { tx: 21, ty: 4 } },
      exits: { H: { to: "overworld", entry: "fromMoor" } },
    };
    for (const s of area.spawns) this._set(g, s.tx, s.ty, this._openTile(g, s.tx, s.ty));
    this._collect(area);
    this._buildMinimap(area);
    return area;
  },

  // ---------------------------------------------------------- Cinderfall Pass
  // Road west: volcanic ash flats. Ash drags your boots (slow), lava pools
  // are solid death, basalt walls and glowing ember crystals light the pass.
  buildCinderfall() {
    const W = 56, H = 44; // the pass opens into a wider caldera
    const g = this._grid(W, H, "_");

    // border: basalt walls
    this._rect(g, 0, 0, W, 2, "^");
    this._rect(g, 0, H - 2, W, 2, "^");
    this._rect(g, 0, 0, 2, H, "^");
    this._rect(g, W - 2, 0, 2, H, "^");

    // molten rivers and pools (solid)
    for (const [x, y, w, h] of [
      [7, 6, 6, 3], [20, 9, 7, 4], [30, 16, 5, 4], [11, 20, 5, 3],
      [24, 25, 6, 3], [33, 6, 4, 3], [5, 28, 4, 3], [16, 14, 4, 2],
    ]) this._rect(g, x, y, w, h, "%");

    // basalt spines (solid)
    for (const [x, y] of [
      [5, 5], [16, 5], [27, 6], [35, 12], [8, 14], [28, 13], [19, 21],
      [33, 22], [6, 22], [22, 30], [30, 30], [13, 31], [36, 27], [3, 17],
    ]) this._set(g, x, y, "^");

    // glowing ember crystals (solid, light at night)
    for (const [x, y] of [[9, 10], [26, 8], [15, 18], [31, 19], [12, 26], [27, 28]]) this._set(g, x, y, "&");

    // ash flats speckle: darker ash drifts (walkable, same tile)
    this._scatter(g, 3, 3, 36, 31, "_", 0.06, 41);

    // ---- the eastern caldera ----
    for (const [x, y, w, h] of [[44, 8, 6, 3], [48, 22, 5, 4], [42, 32, 6, 3], [50, 38, 4, 3]]) this._rect(g, x, y, w, h, "%");
    for (const [x, y] of [[46, 14], [52, 28], [44, 40], [54, 16]]) this._set(g, x, y, "^");
    for (const [x, y] of [[48, 12], [54, 24], [46, 36], [52, 42]]) this._set(g, x, y, "&");
    this._scatter(g, 40, 3, 54, 41, "_", 0.05, 305);

    // winding basalt path from the portal south (walkable, no ash drag)
    this._rect(g, 19, 2, 2, 9, "-");
    this._rect(g, 16, 11, 5, 2, "-");
    this._rect(g, 16, 13, 2, 9, "-");
    this._rect(g, 18, 22, 8, 2, "-");
    this._rect(g, 24, 24, 1, 7, "-");
    this._rect(g, 18, 30, 7, 2, "-");
    this._rect(g, 25, 30, 28, 2, "-");   // east into the caldera
    this._rect(g, 44, 14, 2, 17, "-");   // caldera stair
    this._rect(g, 46, 14, 8, 2, "-");

    // home portal + signpost at the pass mouth
    this._set(g, 19, 2, "Q");
    this._set(g, 20, 2, "Q");
    this._set(g, 22, 4, "s");

    // caches: the Ash Wand cache, a coin vault, a potion stash
    this._set(g, 8, 26, "c");
    this._set(g, 33, 9, "c");
    this._set(g, 34, 25, "c");
    this._set(g, 50, 34, "c");
    this._set(g, 40, 32, "s");

    // mire berries
    for (const [x, y] of [[47, 16], [54, 22], [49, 28]]) this._set(g, x, y, "v");

    // the Cinder Beacon — dead brazier waiting for Chapter Two
    this._set(g, 26, 30, "z");
    this._set(g, 25, 31, "s");

    const area = {
      id: "cinderfall",
      name: "Cinderfall Pass",
      theme: "cinder",
      w: W, h: H,
      map: g,
      music: "cavern",
      ambientLight: 0.5,
      spawns: [
        { type: "cinderling", tx: 12, ty: 8 }, { type: "cinderling", tx: 24, ty: 6 },
        { type: "cinderling", tx: 9, ty: 18 }, { type: "cinderling", tx: 30, ty: 24 },
        { type: "hound", tx: 18, ty: 16 }, { type: "hound", tx: 28, ty: 11 },
        { type: "flamecaller", tx: 14, ty: 12 }, { type: "flamecaller", tx: 32, ty: 20 },
        // the caldera burns with worse things
        { type: "cinderling", tx: 44, ty: 10 }, { type: "cinderling", tx: 50, ty: 20 },
        { type: "cinderling", tx: 45, ty: 38 }, { type: "hound", tx: 48, ty: 16 },
        { type: "hound", tx: 52, ty: 36 }, { type: "flamecaller", tx: 46, ty: 26 },
      ],
      npcs: [],
      signTexts: {
        "25_31": "THE CINDER BEACON\nA brazier of the old lattice. Cold now.\nWhen the Crossroads burns again, bring fire back to it.",
        "40_32": "THE EASTERN CALDERA\nAsh to the knees and lava to the neck.\nEmber crystals stud the far wall \u2014 and a hoard beneath them.",
        "22_4": "CINDERFALL PASS\nThe ash drags. The lava kills. Ember crystals mark the road.\nSomewhere in the smoke, a wand was left for the brave.",
      },
      chestLoot: {
        "8_26": { kind: "weapon", weaponType: "wand", tier: 1, name: "Ash Wand" },
        "33_9": { kind: "bigcoins", name: "70 coins" },
        "34_25": { kind: "potions", name: "potion stash" },
        "50_34": { kind: "bigcoins", name: "caldera hoard" },
      },
      bossSpawn: null,
      arena: null,
      entry: { fromOverworld: { tx: 19, ty: 4 } },
      exits: { Q: { to: "overworld", entry: "fromCinderfall" } },
    };
    for (const s of area.spawns) this._set(g, s.tx, s.ty, this._openTile(g, s.tx, s.ty, "_"));
    this._collect(area);
    this._buildMinimap(area);
    return area;
  },

  // ---------------------------------------------------------- Frostmere Hollow
  // Road north: the lake that never thaws. Deep snow slows you, ice sheets
  // give you momentum you cannot instantly stop, frozen ponds block the way.
  buildFrostmere() {
    const W = 58, H = 46; // the hollow reaches further into the cold
    const g = this._grid(W, H, "*");

    // border: frost rock
    this._rect(g, 0, 0, W, 2, "@");
    this._rect(g, 0, H - 2, W, 2, "@");
    this._rect(g, 0, 0, 2, H, "@");
    this._rect(g, W - 2, 0, 2, H, "@");

    // frozen ponds (solid)
    for (const [x, y, w, h] of [
      [8, 8, 6, 4], [25, 7, 6, 4], [31, 24, 6, 4], [6, 24, 5, 4],
    ]) this._rect(g, x, y, w, h, "~");

    // ice sheets (slippery traversal) — the great frozen lake spans the middle;
    // the packed trail cuts through it, the rest is skate or go around
    for (const [x, y, w, h] of [
      [12, 17, 10, 6], [17, 6, 5, 4], [12, 27, 7, 4], [27, 18, 4, 3], [10, 13, 4, 3],
    ]) this._rect(g, x, y, w, h, "i");

    // frost rocks (solid)
    for (const [x, y] of [
      [5, 5], [20, 3], [36, 8], [7, 17], [29, 12], [17, 23], [35, 20],
      [9, 31], [24, 31], [33, 32], [3, 27], [20, 28], [38, 14], [13, 10],
    ]) this._set(g, x, y, "@");

    // frozen pines along the edges
    this._scatter(g, 3, 12, 38, 34, "#", 0.035, 61);

    // frozen reeds
    this._scatter(g, 3, 3, 38, 32, ";", 0.05, 71);

    // ---- the eastern shore of the lake ----
    for (const [x, y, w, h] of [[44, 12, 8, 6], [46, 26, 6, 4]]) this._rect(g, x, y, w, h, "i");
    this._rect(g, 50, 6, 5, 4, "~");
    for (const [x, y] of [[46, 8], [56, 18], [44, 30], [54, 38], [48, 42]]) this._set(g, x, y, "@");
    this._scatter(g, 44, 3, 56, 42, ";", 0.06, 405);
    this._scatter(g, 44, 3, 56, 42, "#", 0.03, 411);

    // packed-snow trail from the portal to the deep
    this._rect(g, 20, 2, 2, 10, "-");
    this._rect(g, 17, 12, 6, 2, "-");
    this._rect(g, 17, 14, 2, 9, "-");
    this._rect(g, 19, 22, 8, 2, "-");
    this._rect(g, 25, 24, 2, 8, "-");
    this._rect(g, 17, 31, 9, 2, "-");
    this._rect(g, 26, 31, 26, 2, "-");   // east along the frozen shore
    this._rect(g, 48, 16, 2, 16, "-");   // up the far ice

    // home portal + signpost
    this._set(g, 20, 2, "Q");
    this._set(g, 21, 2, "Q");
    this._set(g, 23, 4, "s");

    // caches: coin vault, potion stash, leather
    this._set(g, 33, 8, "c");
    this._set(g, 9, 29, "c");
    this._set(g, 20, 33, "c");
    this._set(g, 52, 40, "c");
    this._set(g, 42, 33, "s");

    // frost berries
    for (const [x, y] of [[46, 12], [53, 22], [47, 36]]) this._set(g, x, y, "v");

    // the Frostmere Beacon — sealed under hoarfrost until the Rimemaul falls
    this._set(g, 32, 30, "z");
    this._set(g, 30, 31, "s");

    const area = {
      id: "frostmere",
      name: "Frostmere Hollow",
      theme: "frost",
      w: W, h: H,
      map: g,
      music: "overworld",
      ambientLight: 0.2,
      fish: "frostmere",
      spawns: [
        { type: "frostling", tx: 12, ty: 8 }, { type: "frostling", tx: 26, ty: 10 },
        { type: "frostling", tx: 21, ty: 20 }, { type: "frostling", tx: 15, ty: 29 },
        { type: "rimehound", tx: 24, ty: 6 }, { type: "rimehound", tx: 30, ty: 22 },
        { type: "iceweaver", tx: 10, ty: 20 }, { type: "iceweaver", tx: 27, ty: 27 },
        { type: "rimemaul", tx: 21, ty: 30 },
        // the far ice crawls with rime
        { type: "frostling", tx: 46, ty: 10 }, { type: "frostling", tx: 52, ty: 16 },
        { type: "frostling", tx: 45, ty: 34 }, { type: "rimehound", tx: 54, ty: 24 },
        { type: "rimehound", tx: 48, ty: 40 }, { type: "iceweaver", tx: 50, ty: 32 },
      ],
      npcs: [],
      signTexts: {
        "30_31": "THE FROST BEACON\nHoarfrost seals the bowl \u2014 the Rimemaul's keep.\nFell the beast, and the keeper fire will take.",
        "42_33": "THE FAR ICE\nPast the beacon the shore ices over for good.\nWhatever hoards out there has waited a long winter.",
        "23_4": "FROSTMERE HOLLOW\nThe lake never thaws. Ice gives beneath your boots \u2014\nmomentum carries you where you did not mean to go.\nThe Rimemaul keeps the deep. Bring levels, and a bow.",
      },
      chestLoot: {
        "33_8": { kind: "bigcoins", name: "80 coins" },
        "9_29": { kind: "potions", name: "potion stash" },
        "20_33": { kind: "armor", armorId: "leather", name: "Frozen Leather" },
        "52_40": { kind: "bigcoins", name: "icebound hoard" },
      },
      bossSpawn: null,
      arena: null,
      entry: { fromOverworld: { tx: 20, ty: 4 } },
      exits: { Q: { to: "overworld", entry: "fromFrostmere" } },
    };
    for (const s of area.spawns) this._set(g, s.tx, s.ty, this._openTile(g, s.tx, s.ty, "*"));
    this._collect(area);
    this._buildMinimap(area);
    return area;
  },

  // ---------------------------------------------------------- solidity
  SOLID: new Set(["#", "o", "~", "t", "p", "h", "d", "s", "f", "c", "L", "F", "b", "B", "X", "W", "y", "P",
                  "%", "^", "&", "@", "z", "v", "k"]),  // lava, basalt, crystals, frost rock, braziers, bushes, campfires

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
      ".": area.theme === "cavern" ? "#4a4550" : (area.theme === "moor" ? "#42565a" : "#4f8a3c"),
      ",": area.theme === "cavern" ? "#4a4550" : (area.theme === "moor" ? "#4a6060" : "#5f9a4a"),
      ";": "#578f40", "-": "#c8a86e", "=": "#8a6844", "~": "#3a7ec2",
      "#": area.theme === "cavern" ? "#211d28" : "#274a22",
      "t": "#211d28", "o": "#6d6d75", "p": "#0a0a10",
      "h": "#a05040", "d": "#7a5230", "s": "#c8a868", "f": "#50c8c0",
      "c": "#d9b64a", "L": "#3d3745", "G": "#5d5d6b", "S": "#7af2dc",
      "V": "#c85a30", "F": "#a5824f", "M": "#6b4a2e",
      "b": "#3d7c30", "B": "#8a6a42", "X": "#a5773f", "W": "#7d828d",
      "y": "#d8b64a", "P": "#6b4a2a", "N": "#7af2dc", "u": "#5a5240",
      "K": "#ff7a3a", "R": "#9fd8f0", "Q": "#ffd08a", "z": "#ffb050", "v": "#7ac86a", "k": "#ff8a3a",
      "_": "#3a3330", "%": "#ff6a2a", "^": "#241f26", "&": "#ffb050",
      "*": "#e8eef6", "i": "#b8d8ec", "@": "#7a8a9a",
    };
    for (let y = 0; y < area.h; y++)
      for (let x = 0; x < area.w; x++) {
        ctx.fillStyle = cols[area.map[y][x]] || "#333";
        ctx.fillRect(x * px, y * px, px, px);
      }
    area.minimap = cv;
  },
};
