// ============ EMBERFALL — game core: states, quests, world flow ============
"use strict";

const Game = {
  canvas: null, ctx: null,
  state: "title",        // title | play | dialog | pause | gameover | victory
  area: null, areaId: null, base: null,
  player: null,
  enemies: [], pickups: [], projectiles: [], npcs: [],
  particles: new ParticleSystem(),
  dmgNums: new DamageNumbers(),
  toasts: [],
  quest: { stage: 0, slimeKills: 0 },
  stats: { kills: 0, deaths: 0, coinsEarned: 0, time: 0 },
  flags: { bossDead: false, prologueSeen: false, maldrekIntro: false },
  prologue: null, // { page, chars, blipT }
  shop: null,
  plant: null,
  clock: { day: 1, t: 0.05 },
  _lastPhase: "day",
  dialog: null,
  banner: null,
  gateClosed: false, bossFightActive: false,
  areaGraceT: 0,
  pendingRespawns: [],
  autosaveT: 0, autosaveFlash: 0,
  camera: { x: 0, y: 0 },
  shakeT: 0, shakeMag: 0,
  fade: 1, fadeDir: -1, pendingSwitch: null,
  hintT: 26, doorToastCd: 0, time: 0,
  showHelp: false, mouseAim: false,

  // ------------------------------------------------ boot & flow
  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    World.init();
    // title ambience
    this.area = World.areas.overworld;
  },

  startNew(withPrologue) {
    // reset world chest state & farm
    for (const a of Object.values(World.areas)) {
      for (const c of a.chests) c.open = false;
      for (const p of a.farm || []) p.crop = null;
    }
    this.player = new Player(World.px(14), World.px(30));
    this.player.dir = "down";
    this.player.seeds.dewleaf = 2; // Mira's starter gift: Dewleaf
    this.quest = { stage: 0, slimeKills: 0, bounty: null, bountyN: 0 };
    this.stats = { kills: 0, deaths: 0, coinsEarned: 0, time: 0, fish: 0 };
    this.charter = { kills: {}, coins: {}, chests: {}, types: {}, harvest: 0, done: [] };
    this.clock = { day: 1, t: 0.05 };
    this._lastPhase = "day";
    this.flags.bossDead = false;
    this.flags.beaconLit = false;
    this.flags.beacons = {}; // Chapter Two braziers: { cinderfall: true, ... }
    this.flags.prologueSeen = false;
    this.flags.maldrekIntro = false;
    this.gateClosed = false;
    this.bossFightActive = false;
    this.dialog = null; this.banner = null;
    this.toasts = [];
    this.particles = new ParticleSystem();
    this.dmgNums = new DamageNumbers();
    this.hintT = 26;
    localStorage.removeItem(CFG.SAVE_KEY);
    this.enterArea("overworld", "start");
    if (withPrologue) {
      this.startPrologue();
    } else {
      this.state = "play";
      this.setBanner("CHAPTER ONE", "The Dimming Crossroads · Day 1", "#ffd88a");
    }
  },

  // ------------------------------------------------ prologue
  PROLOGUE: [
    {
      title: "I. The Fall",
      lines: [
        "For a hundred years, the Ember Shard hung above Eldergrove \u2014",
        "a star that fell from the heavens... and chose to stay.",
        "Its warmth kept the fields gold and the shadows small.",
      ],
    },
    {
      title: "II. The Long Winter",
      lines: [
        "Then raiders came from beyond the sea",
        "and bore the shard away into the eastern caverns.",
        "That night the shrine went dim. The crops grey.",
        "And the long winter began.",
      ],
    },
    {
      title: "III. The Warden",
      lines: [
        "Maldrek, the stone warden, pursued them alone.",
        "He was the valley's oldest guardian \u2014 kind, they say,",
        "for a thing made of rock.",
        "He never came back out. Something else did \u2014 wearing his shape,",
        "carrying the shard like a stolen heartbeat.",
      ],
    },
    {
      title: "IV. The Road",
      lines: [
        "Three winters later, the village still waits",
        "for a flame brave enough.",
        "You came down the north road this morning",
        "with a sword, a roll in your step,",
        "and no idea what you are walking into.",
      ],
    },
    {
      title: "V. The Lattice",
      lines: [
        "This valley was never alone. The old kingdom strung beacons",
        "across the land — the Wardstone Lattice — to hold back the Dusk.",
        "Every beacon you relight peels the fog further back,",
        "waking another road, another ruin, another door.",
      ],
    },
  ],

  startPrologue() {
    this.prologue = { page: 0, chars: 0, blipT: 0 };
    this.state = "prologue";
    AudioSys.playMusic("cavern");
  },

  endPrologue() {
    this.prologue = null;
    this.flags.prologueSeen = true;
    this.state = "play";
    this.hintT = 26;
    AudioSys.playMusic("overworld");
    this.setBanner("EMBERFALL", "Eldergrove Village", "#ffd88a");
    this.save();
  },

  updatePrologue(dt) {
    const pr = this.prologue;
    if (!pr) { this.endPrologue(); return; }
    // ember ambience
    if (Math.random() < 0.25)
      this.particles.spawn({ x: Math.random() * CFG.VIEW_W, y: CFG.VIEW_H + 6, vx: (Math.random() - 0.5) * 8, vy: -26 - Math.random() * 36, life: 3, size: 1.5 + Math.random() * 2, color: `rgba(255,${120 + Math.random() * 80 | 0},40,0.8)`, grav: -5 });
    this.particles.update(dt);
    if (Input.pressed("Escape")) { this.endPrologue(); return; }
    const page = this.PROLOGUE[pr.page];
    const full = page.lines.join(" ").length;
    if (pr.chars < full) {
      pr.chars += dt * 34;
      pr.blipT -= dt;
      if (pr.blipT <= 0) { pr.blipT = 0.07; AudioSys.sfx.dialog(); }
      if (Input.pressed("KeyE", "Enter", "Space")) pr.chars = full;
    } else if (Input.pressed("KeyE", "Enter", "Space") || Input.mouse.clicked) {
      pr.page++;
      pr.chars = 0;
      if (pr.page >= this.PROLOGUE.length) this.endPrologue();
    }
  },

  continueGame() {
    const data = this.load();
    if (!data) { this.startNew(); return; }
    for (const a of Object.values(World.areas))
      for (const c of a.chests) c.open = (data.openChests || []).includes(`${a.id}:${c.id}`);
    this.quest = {
      stage: data.stage, slimeKills: data.slimeKills || 0,
      bounty: data.bounty || null, bountyN: data.bountyN || 0,
    };
    this.stats = { kills: data.kills || 0, deaths: data.deaths || 0, coinsEarned: data.coinsEarned || 0, time: data.time || 0 };
    this.flags.bossDead = !!data.bossDead;
    this.flags.prologueSeen = true;          // returning players skip the prologue
    this.flags.maldrekIntro = !!data.maldrekIntro;
    const p = new Player(World.px(data.tx), World.px(data.ty));
    p.level = data.level; p.xp = data.xp;
    p.maxHp = data.maxHp; p.hp = Math.min(data.hp, data.maxHp);
    p.coins = data.coins; p.potions = data.potions;
    p.swordTier = data.swordTier; p.hasKey = !!data.hasKey; p.hasShard = !!data.hasShard;
    p.whet = data.whet || 0;
    p.heartBought = !!data.heartBought;
    // migration: levels are automatic now, so old choice-based saves
    // (boons, then crest branches) convert to forge upgrade tracks.
    const crest = data.crest;
    const bladeBonus = crest ? (crest.blade || 0) * 2 : (data.str || 0) * 2;   // -> tempers
    const harvestBonus = crest ? (crest.harvest || 0) * 2 : 0;                 // -> attunements
    const bootsBonus = crest ? (crest.beacon || 0) : (data.swift || 0);        // -> boots
    if (!crest && data.vit) p.maxHp += data.vit * 25;
    p.weaponType = data.weaponType || "sword";
    p.wtiers = data.wtiers || { sword: 0, bow: 0, wand: 0 };
    p.armor = data.armor || null;
    p.bag = data.bag || [];
    p.temper = (data.temper || 0) + bladeBonus;
    p.attune = (data.attune || 0) + harvestBonus;
    p.boots = Math.min(CFG.BOOTS.MAX, (data.boots || 0) + bootsBonus);
    p.duskShards = data.duskShards || 0;
    p.essence = data.essence || 0;
    p.seeds = data.seeds || { ember: 0, pump: 0, sun: 0 };
    p.crops = data.crops || { dewleaf: 0, ember: 0, pump: 0, sun: 0 };
    p.fish = data.fish || 0;
    p.caught = data.caught || {};
    p.berries = data.berries || 0;
    p.meal = data.meal || null;
    this.pickedBerries = data.pickedBerries || {};
    this.clock = { day: data.clockDay || 1, t: data.clockT ?? 0.05 };
    for (const f of data.farm || []) {
      const pl = (World.areas.overworld.farm || []).find((x2) => x2.id === f.id);
      if (pl) pl.crop = { type: f.type, daysLeft: f.daysLeft };
    }
    this.player = p;
    this.gateClosed = false;
    this.bossFightActive = false;
    this.flags.beaconLit = !!data.beaconLit;
    this.flags.beacons = data.beacons || {};
    this.charter = Object.assign({ kills: {}, coins: {}, chests: {}, types: {}, harvest: 0, done: [] }, data.charter || {});
    this.charter.kills = this.charter.kills || {};
    this.charter.coins = this.charter.coins || {};
    this.charter.chests = this.charter.chests || {};
    this.charter.types = this.charter.types || {};
    this.charter.done = this.charter.done || [];
    this.dialog = null; this.banner = null; this.toasts = [];
    this.particles = new ParticleSystem();
    this.dmgNums = new DamageNumbers();
    this.enterArea(data.area || "overworld", { tx: data.tx, ty: data.ty });
    this.state = "play";
    this.setBanner("JOURNEY RESUMED", this.area.name, "#7af2dc");
  },

  startFreeplay() {
    this.quest.stage = 8;
    if (!this.quest.bounty) this.assignBounty();
    this.state = "play";
    this.setBanner("ROADS BEYOND", "The lattice stirs — keep farming, keep forging", "#7af2dc");
    this.toast("Freeplay: Dusk Shards now drop more often. The valley is yours.", "#b89aff");
    this.save();
  },

  toTitle() {
    this.state = "title";
    this.fade = 0; this.fadeDir = 0;
    AudioSys.playMusic("overworld");
  },

  // ------------------------------------------------ save system
  save() {
    const p = this.player;
    const data = {
      stage: this.quest.stage, slimeKills: this.quest.slimeKills,
      level: p.level, xp: p.xp, hp: p.hp, maxHp: p.maxHp,
      coins: p.coins, potions: p.potions,
      boots: p.boots,
      weaponType: p.weaponType, wtiers: p.wtiers,
      armor: p.armor, bag: p.bag,
      temper: p.temper, attune: p.attune,
      duskShards: p.duskShards, essence: p.essence,
      seeds: p.seeds,
      crops: p.crops, fish: p.fish, caught: p.caught, berries: p.berries,
      meal: p.meal, pickedBerries: this.pickedBerries || {},
      clockDay: this.clock.day, clockT: this.clock.t,
      farm: (World.areas.overworld.farm || []).map((pl) => pl.crop ? { id: pl.id, type: pl.crop.type, daysLeft: pl.crop.daysLeft } : null).filter(Boolean),
      swordTier: p.swordTier, hasKey: p.hasKey, hasShard: p.hasShard,
      whet: p.whet, heartBought: p.heartBought,
      bossDead: this.flags.bossDead,
      beaconLit: !!this.flags.beaconLit,
      beacons: this.flags.beacons || {},
      bounty: this.quest.bounty || null,
      bountyN: this.quest.bountyN || 0,
      charter: this.charter,
      prologueSeen: this.flags.prologueSeen,
      maldrekIntro: this.flags.maldrekIntro,
      area: this.areaId, tx: World.tileOf(p.x), ty: World.tileOf(p.y),
      kills: this.stats.kills, deaths: this.stats.deaths,
      coinsEarned: this.stats.coinsEarned, time: this.stats.time,
      openChests: [],
    };
    for (const a of Object.values(World.areas))
      for (const c of a.chests)
        if (c.open) data.openChests.push(`${a.id}:${c.id}`);
    try { localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(data)); } catch (e) {}
  },

  load() {
    try {
      const raw = localStorage.getItem(CFG.SAVE_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) { return null; }
  },

  // ------------------------------------------------ areas
  enterArea(id, entryName) {
    const fromArea = this.areaId;
    this.areaId = id;
    this.area = World.areas[id];
    this.base = World.renderBase(this.area);
    this.enemies = [];
    this.pickups = [];
    this.projectiles = [];
    this.npcs = (this.area.npcs || []).map((n) => ({ id: n.id, x: World.px(n.tx), y: World.px(n.ty) }));
    this.gateClosed = false;
    this.bossFightActive = false;
    this.pendingRespawns = [];
    for (let i = 0; i < this.area.spawns.length; i++) {
      const s = this.area.spawns[i];
      const e = new Enemy(s.type, World.px(s.tx), World.px(s.ty));
      e.spawnIdx = i; // tagged so it can return after a while
      this.enemies.push(e);
    }
    if (this.area.bossSpawn && !this.flags.bossDead)
      this.enemies.push(new Enemy("golem", World.px(this.area.bossSpawn.tx), World.px(this.area.bossSpawn.ty)));
    // place player
    let spot;
    if (entryName && typeof entryName === "object") spot = entryName;
    else {
      const e = entryName || Object.keys(this.area.entry)[0];
      spot = this.area.entry[e] || { tx: 14, ty: 30 };
    }
    const enteringMoor = this.area.id === "moor" && fromArea !== "moor";
    const enteringCinder = this.area.id === "cinderfall" && fromArea !== "cinderfall";
    const enteringFrost = this.area.id === "frostmere" && fromArea !== "frostmere";
    if (this.player) {
      this.player.x = World.px(spot.tx); this.player.y = World.px(spot.ty);
      // an old save's tile may have become a prop in a newer build — pop free
      World.resolveStuck(this.area, this.player, this);
    }
    this.areaGraceT = 0.55; // no instant re-triggers right after spawning
    AudioSys.playMusic(this.area.music);
    if (enteringMoor) this.setBanner("ROADS BEYOND", "Duskmoor Marsh", "#9fd8c8");
    if (enteringCinder) this.setBanner("ROADS BEYOND", "Cinderfall Pass", "#ff9b5a");
    if (enteringFrost) this.setBanner("ROADS BEYOND", "Frostmere Hollow", "#9fd8f0");
    this.save();
    this.camera.x = this.clampCam(this.player.x - CFG.VIEW_W / 2, this.area.w * CFG.TILE - CFG.VIEW_W);
    this.camera.y = this.clampCam(this.player.y - CFG.VIEW_H / 2, this.area.h * CFG.TILE - CFG.VIEW_H);
  },

  clampCam(v, max) { return Math.max(0, Math.min(max, v)); },

  T_HACK() { return 32; }, // tile size (kept numeric for lighting math)

  // ------------------------------------------------ backpack & gear
  addToBag(item) {
    const def = item.kind === "armor"
      ? Content.ARMORS.find((a) => a.id === item.armorId)
      : CFG.WEAPON_TYPES[item.weaponType].tiers[item.tier];
    if (!def) return false;
    item.name = def.name;
    const dup = this.player.bag.findIndex((b) =>
      b.kind === item.kind &&
      (item.kind === "armor" ? b.armorId === item.armorId : b.weaponType === item.weaponType && b.tier === item.tier));
    if (dup !== -1) { this.toast(def.name + " \u2014 already carried.", "#a8a090"); return true; }
    this.player.bag.push(item);
    this.toast(def.name + " added to the backpack! [B] to equip.", "#c8b0ff");
    return true;
  },

  equipItem(i) {
    const item = this.player.bag[i];
    if (!item) return;
    const p = this.player;
    if (item.kind === "armor") {
      const def = Content.ARMORS.find((a) => a.id === item.armorId);
      if (!def) return;
      p.armor = { id: def.id, name: def.name, dr: def.dr };
      this.toast(def.name + " worn \u2014 " + Math.round(def.dr * 100) + "% damage blocked.", "#9fe0c8");
    } else {
      p.weaponType = item.weaponType;
      if (item.weaponType === "sword") p.swordTier = Math.max(p.swordTier, item.tier || 0);
      else p.wtiers[item.weaponType] = Math.max(p.wtiers[item.weaponType] || 0, item.tier);
      const wt = CFG.WEAPON_TYPES[item.weaponType];
      const tierNow = item.weaponType === "sword" ? p.swordTier : p.wtiers[item.weaponType];
      this.toast(wt.tiers[Math.min(tierNow, wt.tiers.length - 1)].name + " equipped.", "#c8b0ff");
    }
    this.save();
    this.checkCharters();
  },

  // ------------------------------------------------ goal charters
  // Three-tier goal ladders per level (Content.CHARTERS). Counters live in
  // Game.charter; goals auto-claim their reward the moment they're met.
  charterKill(type) {
    const a = this.areaId;
    this.charter.kills[a] = (this.charter.kills[a] || 0) + 1;
    this.charter.types[type] = (this.charter.types[type] || 0) + 1;
    this.checkCharters();
    this.bountyTick("kill", a, 1);
  },

  charterCoin(n) {
    const a = this.areaId;
    this.charter.coins[a] = (this.charter.coins[a] || 0) + n;
    this.checkCharters();
    this.bountyTick("coin", a, n);
  },

  charterChest() {
    const a = this.areaId;
    this.charter.chests[a] = (this.charter.chests[a] || 0) + 1;
    this.checkCharters();
    this.bountyTick("chest", a, 1);
  },

  charterHarvest() {
    this.charter.harvest = (this.charter.harvest || 0) + 1;
    this.checkCharters();
    this.bountyTick("harvest", this.areaId, 1);
  },

  charterProgress(ch, goal) {
    const c = this.charter || {};
    switch (goal.type) {
      case "kill": return c.kills[ch.area] || 0;
      case "coin": return c.coins[ch.area] || 0;
      case "chest": return c.chests[ch.area] || 0;
      case "harvest": return c.harvest || 0;
      case "slay": return (c.types || {})[goal.enemy] || 0;
      case "level": return this.player.level;
      case "flag": return this.flags[goal.key] ? 1 : 0;
      case "gear": return this.hasGear(goal.item) ? 1 : 0;
    }
    return 0;
  },

  hasGear(item) {
    if (!item || !this.player) return false;
    const p = this.player;
    if (item.kind === "armor") {
      if (p.armor && p.armor.id === item.armorId) return true;
      return (p.bag || []).some((b) => b.kind === "armor" && b.armorId === item.armorId);
    }
    const tier = p.weaponType === item.weaponType
      ? (item.weaponType === "sword" ? p.swordTier : (p.wtiers[item.weaponType] || 0)) : -1;
    if (tier >= item.tier) return true;
    return (p.bag || []).some((b) => b.kind === "weapon" && b.weaponType === item.weaponType && b.tier >= item.tier);
  },

  isCharterDone(area, i) { return (this.charter.done || []).includes(area + ":" + i); },

  charterCount() {
    let done = 0, total = 0;
    for (const ch of Content.CHARTERS) {
      total += ch.tiers.length;
      for (let i = 0; i < ch.tiers.length; i++) if (this.isCharterDone(ch.area, i)) done++;
    }
    return { done, total };
  },

  checkCharters() {
    if (!this.player || !this.charter) return;
    for (const ch of Content.CHARTERS) {
      for (let i = 0; i < ch.tiers.length; i++) {
        const key = ch.area + ":" + i;
        if (this.charter.done.includes(key)) continue;
        const goal = ch.tiers[i];
        if (this.charterProgress(ch, goal) >= goal.need) {
          this.charter.done.push(key);
          this.grantCharterReward(ch, goal);
        }
      }
    }
  },

  grantCharterReward(ch, goal) {
    const r = goal.reward || {};
    const p = this.player;
    const bits = [];
    if (r.coins) { p.coins += r.coins; this.stats.coinsEarned += r.coins; bits.push(`+${r.coins}c`); }
    if (r.duskShards) { p.duskShards += r.duskShards; bits.push(`+${r.duskShards} Dusk`); }
    if (r.essence) { p.essence += r.essence; bits.push(`+${r.essence} Essence`); }
    if (r.item) {
      const item = Object.assign({}, r.item);
      const name = item.kind === "armor"
        ? (Content.ARMORS.find((a) => a.id === item.armorId) || {}).name
        : (CFG.WEAPON_TYPES[item.weaponType].tiers[item.tier] || {}).name;
      this.addToBag(item);
      bits.push(name || "gear");
    }
    AudioSys.sfx.levelup();
    this.toast(`CHARTER — ${goal.title} complete! ${bits.join(" · ")}`, ch.color || "#ffe27a");
    this.particles.levelBurst(p.x, p.y);
    if (ch.tiers.every((g, i) => this.isCharterDone(ch.area, i)))
      this.setBanner("CHARTER COMPLETE", ch.name, ch.color || "#ffe27a");
    this.save();
  },

  openGoals() {
    if (this.state !== "play") return;
    this.goals = { sel: 0 };
    this.state = "goals";
    Input._justPressed.delete("KeyG");
    AudioSys.sfx.dialog();
  },

  updateGoals(dt) {
    if (!this.goals) { this.state = "play"; return; }
    const n = Content.CHARTERS.length;
    if (Input.pressed("ArrowUp", "KeyW")) { this.goals.sel = (this.goals.sel - 1 + n) % n; AudioSys.sfx.dialog(); }
    if (Input.pressed("ArrowDown", "KeyS")) { this.goals.sel = (this.goals.sel + 1) % n; AudioSys.sfx.dialog(); }
    if (Input.pressed("Escape", "KeyG", "KeyB")) { this.goals = null; this.state = "play"; }
  },

  // ------------------------------------------------ fishing
  // Cast: wait for the bite, then strike inside the zone. Rarer fish have
  // a narrower window and a faster needle.
  openFishing() {
    if (this.state !== "play") return;
    const table = Content.FISH[this.area.fish];
    if (!table) { this.toast("Nothing bites here.", "#a8a090"); return; }
    const total = table.reduce((a, f) => a + f.rarity, 0);
    let r = Math.random() * total, sp = table[0];
    for (const f of table) { r -= f.rarity; if (r <= 0) { sp = f; break; } }
    this.fishing = {
      phase: "wait", t: 0, wait: 0.6 + Math.random() * 1.0,
      sp, zoneStart: 0, zoneW: sp.zone, pos: 0, dir: 1,
    };
    this.state = "fishing";
    Input._justPressed.delete("KeyE");
    AudioSys.sfx.roll();
  },

  updateFishing(dt) {
    const f = this.fishing;
    if (!f) { this.state = "play"; return; }
    if (Input.pressed("Escape", "KeyQ")) { this.fishing = null; this.state = "play"; return; }
    f.t += dt;
    if (f.phase === "wait") {
      if (f.t >= f.wait) {
        f.phase = "bite"; f.t = 0;
        f.zoneStart = 0.12 + Math.random() * (0.76 - f.zoneW);
        f.pos = 0; f.dir = 1;
        AudioSys.sfx.coin(); // the line goes taut
      }
      return;
    }
    // the needle sweeps — strike with Space/Enter/E
    f.pos += f.dir * f.sp.speed * dt;
    if (f.pos > 1) { f.pos = 1; f.dir = -1; }
    if (f.pos < 0) { f.pos = 0; f.dir = 1; }
    if (Input.pressed("Space", "Enter", "KeyE")) {
      const inZone = f.pos >= f.zoneStart && f.pos <= f.zoneStart + f.zoneW;
      this.fishing = null;
      this.state = "play";
      if (inZone) this.catchFish(f.sp);
      else { this.toast("It slipped the hook.", "#a8a090"); AudioSys.sfx.dialog(); }
      return;
    }
    if (f.t > 3.4) {
      this.fishing = null;
      this.state = "play";
      this.toast("The line went slack.", "#a8a090");
    }
  },

  catchFish(sp) {
    const p = this.player;
    p.coins += sp.value; this.stats.coinsEarned += sp.value;
    p.caught[sp.id] = (p.caught[sp.id] || 0) + 1;
    if (sp.id !== "boot") p.fish += 1;
    this.stats.fish = (this.stats.fish || 0) + 1;
    AudioSys.sfx.coin();
    this.particles.burst(p.x, p.y - 12, "#9fe0ff", 12, 90);
    if (sp.id === "boot") this.toast("You fished up an Old Boot. +1 coin, and a story.", "#a8a090");
    else this.toast(`Caught a ${sp.name}! +${sp.value} coins, +1 in the creel.`, "#9fe0ff");
    this.save();
  },

  // ------------------------------------------------ cooking (campfire)
  openCooking() {
    if (this.state !== "play") return;
    this.cook = { sel: 0 };
    this.state = "cook";
    Input._justPressed.delete("KeyE");
    AudioSys.sfx.dialog();
  },

  updateCooking(dt) {
    const c = this.cook;
    if (!c) { this.state = "play"; return; }
    const n = Content.RECIPES.length;
    if (Input.pressed("ArrowUp", "KeyW")) { c.sel = (c.sel - 1 + n) % n; AudioSys.sfx.dialog(); }
    if (Input.pressed("ArrowDown", "KeyS")) { c.sel = (c.sel + 1) % n; AudioSys.sfx.dialog(); }
    if (Input.pressed("Escape", "KeyQ", "KeyE")) { this.cook = null; this.state = "play"; return; }
    if (Input.pressed("Enter", "Space")) this.cookRecipe(c.sel);
  },

  ingredientCount(kind) {
    const p = this.player;
    if (kind === "fish") return p.fish;
    if (kind === "berry") return p.berries;
    return p.crops[kind] || 0;
  },

  spendIngredient(kind, n) {
    const p = this.player;
    if (kind === "fish") p.fish -= n;
    else if (kind === "berry") p.berries -= n;
    else p.crops[kind] -= n;
  },

  cookRecipe(i) {
    const r = Content.RECIPES[i];
    if (!r) return;
    for (const k of Object.keys(r.need))
      if (this.ingredientCount(k) < r.need[k]) { this.toast("Missing ingredients.", "#c07868"); AudioSys.sfx.hurt(); return; }
    for (const k of Object.keys(r.need)) this.spendIngredient(k, r.need[k]);
    const p = this.player;
    this.expireMeal();
    p.meal = { id: r.id, name: r.name, atk: r.atk || 0, spd: r.spd || 0, hp: r.hp || 0 };
    if (r.hp) { p.maxHp += r.hp; p.hp += r.hp; }
    p.hp = p.maxHp; // a hot meal heals you full
    AudioSys.sfx.levelup();
    this.particles.levelBurst(p.x, p.y);
    this.toast(`${r.name} cooked — ${r.desc}.`, "#ffe27a");
    this.cook = null;
    this.state = "play";
    this.save();
  },

  expireMeal() {
    const p = this.player;
    if (!p || !p.meal) return false;
    if (p.meal.hp) { p.maxHp -= p.meal.hp; p.hp = Math.min(p.hp, p.maxHp); }
    p.meal = null;
    return true;
  },

  // ------------------------------------------------ foraging
  useBush(b) {
    const key = `${this.areaId}:${b.tx}_${b.ty}`;
    this.pickedBerries = this.pickedBerries || {};
    if (this.pickedBerries[key]) { this.toast("Picked clean — it ripens with the dawn.", "#a8a090"); return; }
    this.pickedBerries[key] = true;
    const p = this.player;
    const n = 2 + Math.floor(Math.random() * 2);
    p.berries += n;
    p.coins += 4; this.stats.coinsEarned += 4;
    AudioSys.sfx.heart();
    this.toast(`Foraged ${n} berries (+4c). They ripen again at dawn.`, "#7ac86a");
    this.particles.burst(World.px(b.tx), World.px(b.ty) - 6, "#d8405a", 10, 80);
    this.save();
  },

  openBag() {
    if (this.state !== "play") return;
    this.bag = { sel: 0 };
    this.state = "bag";
    // consume the opener: updateBag() runs later this same frame and would
    // otherwise read KeyB as "toggle closed"
    Input._justPressed.delete("KeyB");
    AudioSys.sfx.chest();
  },

  updateBag(dt) {
    if (!this.bag) { this.state = "play"; return; }
    const bag = this.player.bag;
    if (bag.length === 0) {
      if (Input.pressed("KeyB", "Escape", "Enter", "KeyE")) { this.bag = null; this.state = "play"; }
      return;
    }
    const b = this.bag;
    if (Input.pressed("ArrowUp", "KeyW")) { b.sel = (b.sel - 1 + bag.length) % bag.length; AudioSys.sfx.dialog(); }
    if (Input.pressed("ArrowDown", "KeyS")) { b.sel = (b.sel + 1) % bag.length; AudioSys.sfx.dialog(); }
    if (Input.pressed("Escape", "KeyB")) { this.bag = null; this.state = "play"; return; }
    if (Input.pressed("Enter", "KeyE", "Space")) this.equipItem(b.sel);
  },

  // ------------------------------------------------ autosave
  // A save is only "safe" when the world isn't mid-crisis: not during a
  // boss fight, a fade transition, or with the hero down. Otherwise the
  // periodic timer waits and saves at the next safe moment.
  canAutosave() {
    return (
      this.state === "play" &&
      this.player && !this.player.dead &&
      !this.bossFightActive &&
      !this.pendingSwitch &&
      this.fadeDir === 0
    );
  },

  autoSaveNow(silent) {
    if (!this.canAutosave()) return false;
    this.save();
    this.autosaveT = 0;
    this.autosaveFlash = CFG.AUTOSAVE.FLASH;
    if (!silent) AudioSys.sfx.dialog();
    return true;
  },

  // ------------------------------------------------ timed respawns
  scheduleRespawn(enemy) {
    this.pendingRespawns.push({
      idx: enemy.spawnIdx,
      t: CFG.RESPAWN.MIN + Math.random() * CFG.RESPAWN.VARIANCE,
    });
  },

  tickRespawns(dt) {
    for (let i = this.pendingRespawns.length - 1; i >= 0; i--) {
      const r = this.pendingRespawns[i];
      r.t -= dt;
      if (r.t > 0) continue;
      const s = this.area.spawns[r.idx];
      if (!s) { this.pendingRespawns.splice(i, 1); continue; }
      const sx = World.px(s.tx), sy = World.px(s.ty);
      // never pop in on top of the player — wait and retry
      if (Math.hypot(this.player.x - sx, this.player.y - sy) < CFG.RESPAWN.MIN_PLAYER_DIST) {
        r.t = CFG.RESPAWN.RETRY;
        continue;
      }
      const e = new Enemy(s.type, sx, sy);
      e.spawnIdx = r.idx;
      this.enemies.push(e);
      this.pendingRespawns.splice(i, 1);
      // a subtle poof when it happens on screen
      if (Math.abs(sx - this.player.x) < CFG.VIEW_W && Math.abs(sy - this.player.y) < CFG.VIEW_H) {
        this.particles.dust(sx, sy, 6);
        this.particles.sparks(sx, sy - 8, "#9a9aa5", 5, 60);
      }
    }
  },

  queueSwitch(fn) { this.pendingSwitch = fn; this.fadeDir = 1; },

  // ------------------------------------------------ helpers
  shake(mag, t) { this.shakeMag = Math.max(this.shakeMag, mag); this.shakeT = Math.max(this.shakeT, t); },

  toast(text, color) {
    this.toasts.push({ text, color, life: 3, maxLife: 3 });
    if (this.toasts.length > 3) this.toasts.shift();
  },

  setBanner(text, sub, color) {
    this.banner = { text, sub, color, life: 3.2, maxLife: 3.2 };
  },

  setStage(n) {
    this.quest.stage = n;
    AudioSys.sfx.quest();
    if (n === 1) this.setBanner("CHAPTER ONE", "Slay 5 Dusk vermin — meadow & north road");
    else if (n === 2) this.setBanner("QUEST UPDATED", "Find the Iron Key in Deepwood, to the north");
    else if (n === 3) this.setBanner("QUEST UPDATED", "Open Ember Cavern in the east and defeat its warden");
    else if (n === 4) this.setBanner("QUEST UPDATED", "Return the Ember Shard to the beacon");
    else if (n === 5) this.setBanner("CHAPTER TWO", "Wake the Cinder Beacon — west, beyond the cinder gate", "#ff9b5a");
    else if (n === 6) this.setBanner("QUEST UPDATED", "The Frostmere Beacon — north, past the frozen gate", "#9fd8f0");
    else if (n === 7) this.setBanner("QUEST UPDATED", "Return to the Crossroads beacon", "#ffe27a");
    else if (n === 8) {
      this.setBanner("THE LATTICE REBORN", "Roads Beyond — bounties await", "#7af2dc");
      if (!this.quest.bounty) this.assignBounty();
    }
    this.save();
    this.advanceBeaconMissions();
  },

  // ---- Chapter Two: beacons, the finale, and the endless bounties ----
  // If a beacon was already lit out of order, skip straight past its mission.
  advanceBeaconMissions() {
    const b = this.flags.beacons || {};
    if (this.quest.stage === 5 && b.cinderfall) this.setStage(6);
    else if (this.quest.stage === 6 && b.frostmere) this.setStage(7);
  },

  useBeacon(bc) {
    const area = this.areaId;
    if ((this.flags.beacons || {})[area]) {
      this.toast("This beacon already burns.", "#ffd94a");
      return;
    }
    if (area === "frostmere" && !(this.charter.types.rimemaul > 0)) {
      this.showDialog("The Frost Beacon", [
        "Hoarfrost seals the bowl solid — old, deliberate frost.",
        "Somewhere in the hollow, the Rimemaul still breathes. Break its keep, and the ice will thaw.",
      ]);
      return;
    }
    this.flags.beacons = this.flags.beacons || {};
    this.flags.beacons[area] = true;
    AudioSys.sfx.levelup();
    this.particles.burst(World.px(bc.tx), World.px(bc.ty) - 10, "#ffb050", 26, 150);
    this.particles.levelBurst(this.player.x, this.player.y);
    this.player.heal(60, this);
    this.player.coins += 60; this.stats.coinsEarned += 60;
    this.player.duskShards += 2;
    this.toast("Beacon lit — +60 coins, +2 Dusk Shards. The ring widens.", "#ffd94a");
    this.setBanner("BEACON LIT", this.area.name, "#ff9b5a");
    this.advanceBeaconMissions();
    this.save();
    this.checkCharters();
  },

  // one bounty at a time, cycling the pool so the loop stays varied
  assignBounty() {
    const pool = Content.BOUNTIES;
    this.quest.bountyN = (this.quest.bountyN || 0) + 1;
    const b = pool[(this.quest.bountyN - 1) % pool.length];
    this.quest.bounty = {
      key: b.key, type: b.type, area: b.area, need: b.need, have: 0,
      coins: b.coins, dusk: b.dusk, label: b.label,
    };
  },

  claimBounty() {
    const b = this.quest.bounty;
    if (!b || b.have < b.need) return;
    AudioSys.sfx.levelup();
    this.player.coins += b.coins; this.stats.coinsEarned += b.coins;
    this.player.duskShards += b.dusk;
    this.particles.levelBurst(this.player.x, this.player.y);
    this.toast(`Bounty paid — +${b.coins} coins, +${b.dusk} Dusk Shards.`, "#ffd94a");
    this.assignBounty();
    this.toast("New bounty — " + this.quest.bounty.label, "#b89aff");
    this.save();
  },

  // every kill / coin / cache / harvest feeds the active bounty
  bountyTick(type, area, n) {
    const b = this.quest.bounty;
    if (!b || this.quest.stage < 8) return;
    if (b.type !== type) return;
    if (b.area && b.area !== area) return;
    const before = b.have;
    b.have = Math.min(b.need, b.have + (n || 1));
    if (before < b.need && b.have >= b.need)
      this.toast("Bounty complete — claim it at the Crossroads beacon.", "#ffd94a");
  },

  questText() {
    const ch = "Ch.1 ";
    switch (this.quest.stage) {
      case 0: return ch + "Talk to Elder Rowan (beacon)";
      case 1: return ch + `Slay Dusk vermin (${Math.min(5, this.quest.slimeKills)}/5)`;
      case 2: return ch + "Iron Key \u2014 Deepwood, north";
      case 3: return ch + "Warden — Ember Cavern, east";
      case 4: return ch + "Shard \u2192 the beacon";
      case 5: return "Ch.2 Wake the Cinder Beacon (west)";
      case 6: return "Ch.2 The Frostmere Beacon (north)";
      case 7: return "Ch.2 Return to the Crossroads beacon";
      case 8: {
        const b = this.quest.bounty;
        if (!b) return "Roads Beyond";
        return `Bounty: ${b.label} (${Math.min(b.have, b.need)}/${b.need})`;
      }
    }
    return "";
  },

  chapterName() {
    if (this.quest.stage >= 5 && this.quest.stage < 8) return "Chapter Two — The Lattice";
    if (this.quest.stage >= 8) return "Roads Beyond";
    const lv = Content.LEVELS.find((l) => l.status === "live" || l.status === "live-partial");
    return "The Dimming Crossroads";
  },

  // Have we arrived? Hints fade out once the hero reaches the objective —
  // no floating diamonds over the NPC you're already talking to.
  questTargetNear(qt) {
    if (!qt) return false;
    const p = this.player;
    if (!p) return false;
    if (qt.area !== this.areaId) return false; // never "arrived" in another area
    if (qt.zone) {
      const tx = World.tileOf(p.x), ty = World.tileOf(p.y);
      return tx >= qt.zone.x0 && tx <= qt.zone.x1 && ty >= qt.zone.y0 && ty <= qt.zone.y1;
    }
    return Math.hypot(qt.x - p.x, qt.y - p.y) < 140;
  },

  // Where the current objective lives — feeds the minimap marker,
  // the in-world bobbing marker and the screen-edge arrow.
  questTarget() {
    switch (this.quest.stage) {
      case 0: return { area: "overworld", x: World.px(16), y: World.px(31), label: "Elder Rowan" };
      case 1: return {
        area: "overworld",
        zone: { x0: 27, y0: 26, x1: 55, y1: 41 }, // meadow + north road vermin grounds
        x: World.px(38), y: World.px(32), label: "Dusk vermin",
      };
      case 2: return { area: "overworld", x: World.px(40), y: World.px(7), label: "Iron Key chest" };
      case 3: return this.flags.bossDead ? null : { area: "cavern", x: World.px(35), y: World.px(9), label: "The Stone Warden" };
      case 4: return { area: "overworld", x: World.px(12), y: World.px(32), label: "The beacon" };
      case 5: {
        const bc = (World.areas.cinderfall.beacons || [])[0];
        return bc ? { area: "cinderfall", x: World.px(bc.tx), y: World.px(bc.ty), label: "The cinder beacon" } : null;
      }
      case 6: {
        if (!(this.charter.types.rimemaul > 0))
          return { area: "frostmere", x: World.px(21), y: World.px(30), label: "The Rimemaul" };
        const bc = (World.areas.frostmere.beacons || [])[0];
        return bc ? { area: "frostmere", x: World.px(bc.tx), y: World.px(bc.ty), label: "The frost beacon" } : null;
      }
      case 7: return { area: "overworld", x: World.px(12), y: World.px(32), label: "The Crossroads beacon" };
      case 8: {
        const bb = this.quest.bounty;
        return bb && bb.have >= bb.need
          ? { area: "overworld", x: World.px(12), y: World.px(32), label: "Claim your bounty" }
          : null;
      }
      default: return null; // freeplay: the valley is yours
    }
  },

  // The beacon's tier is derived from story progress — no extra state to save.
  shrineTier() {
    if (this.quest.stage >= 5) return 5;
    if (this.flags.bossDead) return 4;
    if (this.quest.stage >= 3) return 3;
    if (this.quest.stage >= 1) return 2;
    return 1;
  },

  shrineRadius() {
    const tier = Math.min(Content.SHRINE_TIERS.length, this.shrineTier());
    return Content.SHRINE_TIERS[tier - 1].radius;
  },

  showDialog(name, lines, onDone) {
    this.dialog = { name, lines, idx: 0, chars: 0, blipT: 0, onDone };
    this.state = "dialog";
  },

  handleBumps(res, ent) {
    if (this.areaGraceT > 0) return;
    const hit = res.hitX || res.hitY;
    if (!hit || hit.ch !== "L") return;
    if (this.player.hasKey) {
      this.queueSwitch(() => this.enterArea("cavern", "fromOverworld"));
      AudioSys.sfx.gate();
    } else if (this.doorToastCd <= 0) {
      this.toast("Sealed tight. It needs an iron key.", "#cfc6b0");
      this.doorToastCd = 2;
    }
  },

  // ------------------------------------------------ interactables
  nearestInteractable() {
    const p = this.player;
    let best = null, bestD = 52;
    const consider = (x, y, label, act) => {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestD) { bestD = d; best = { x, y, label, act }; }
    };
    for (const c of this.area.chests) {
      if (c.open) continue;
      consider(World.px(c.tx), World.px(c.ty) + 4, "E \u2014 Open", () => this.openChest(c));
    }
    for (const s of this.area.signs)
      consider(World.px(s.tx), World.px(s.ty), "E \u2014 Read", () => this.readSign(s));
    if (this.area.shrine)
    if (this.area.shrine) {
      let shLabel = this.phase() === "night" || this.phase() === "dusk" ? "E — Sleep" : "E — Pray";
      const claimable = this.quest.stage >= 8 && this.quest.bounty && this.quest.bounty.have >= this.quest.bounty.need;
      if (this.player.hasShard && this.quest.stage === 4) shLabel = "E — Return the shard";
      else if (this.quest.stage === 7) shLabel = "E — The last watch";
      else if (claimable) shLabel = "E — Claim bounty";
      consider(World.px(this.area.shrine.tx), World.px(this.area.shrine.ty), shLabel, () => this.useShrine());
    }
    // fishing: stand by any water tile
    if (this.area.fish && this.area.waterTiles) {
      let bestW = null, bestWD = 46;
      for (const w of this.area.waterTiles) {
        const wx = World.px(w.x), wy = World.px(w.y);
        const d = Math.hypot(p.x - wx, p.y - wy);
        if (d < bestWD) { bestWD = d; bestW = { x: wx, y: wy }; }
      }
      if (bestW) consider(bestW.x, bestW.y, "E — Fish", () => this.openFishing());
    }
    for (const b of this.area.berries || []) {
      const key = `${this.areaId}:${b.tx}_${b.ty}`;
      const picked = !!(this.pickedBerries || {})[key];
      consider(World.px(b.tx), World.px(b.ty), picked ? "E — Picked" : "E — Forage", () => this.useBush(b));
    }
    for (const cf of this.area.campfires || [])
      consider(World.px(cf.tx), World.px(cf.ty), "E — Cook", () => this.openCooking());
    for (const bc of this.area.beacons || []) {
      if ((this.flags.beacons || {})[this.areaId]) continue; // already burning
      const sealed = this.areaId === "frostmere" && !(this.charter.types.rimemaul > 0);
      consider(World.px(bc.tx), World.px(bc.ty), sealed ? "E — Frozen" : "E — Relight", () => this.useBeacon(bc));
    }
    for (const n of this.npcs)
      consider(n.x, n.y, "E \u2014 Talk", () => this.talkTo(n));
    for (const pl of this.area.farm || []) {
      const px2 = World.px(pl.tx), py2 = World.px(pl.ty);
      if (!pl.crop) {
        if (p.seedCount > 0) consider(px2, py2 + 6, "E \u2014 Plant", () => this.plantSeed(pl));
      } else if (pl.crop.daysLeft === 0) {
        consider(px2, py2 + 6, "E \u2014 Harvest", () => this.harvest(pl));
      } else {
        consider(px2, py2 + 6, "E \u2014 Look", () => {
          this.toast(`${CFG.CROPS[pl.crop.type].name} \u2014 ready in ${pl.crop.daysLeft} day${pl.crop.daysLeft > 1 ? "s" : ""}.`, "#9fe86a");
        });
      }
    }
    return best;
  },

  openChest(c) {
    this.charterChest();
    c.open = true;
    AudioSys.sfx.chest();
    const loot = (this.area.chestLoot || {})[`${c.tx}_${c.ty}`] || { kind: "coins", name: "10 coins" };
    const cx = World.px(c.tx), cy = World.px(c.ty) - 6;
    this.particles.burst(cx, cy, "#ffd94a", 10, 80);
    this.toast(`Found: ${loot.name}!`, "#ffd94a");
    const drop = (pk) => { pk.auto = true; this.pickups.push(pk); };
    switch (loot.kind) {
      case "key":
        drop(new Pickup("key", cx, cy));
        this.save();
        break;
      case "sword":
        drop(new Pickup("sword", cx, cy, 2)); // Ember Sword (tier 2)
        this.save();
        break;
      case "potions":
        drop(new Pickup("potion", cx - 8, cy, 2));
        for (let i = 0; i < 6; i++) drop(new Pickup("coin", cx + 8, cy));
        break;
      case "coins":
        for (let i = 0; i < 10; i++) drop(new Pickup("coin", cx, cy));
        drop(new Pickup("heart", cx + 10, cy));
        break;
      case "bigcoins":
        for (let i = 0; i < 14; i++) drop(new Pickup("coin", cx + (Math.random() - 0.5) * 24, cy));
        drop(new Pickup("heart", cx + 12, cy));
        break;
      case "weapon":
        drop(new Pickup("gear", cx, cy, 1, { kind: "weapon", weaponType: loot.weaponType, tier: loot.tier || 0 }));
        this.save();
        break;
      case "armor":
        drop(new Pickup("gear", cx, cy, 1, { kind: "armor", armorId: loot.armorId }));
        this.save();
        break;
      case "treasure":
        drop(new Pickup("potion", cx - 8, cy, 3));
        for (let i = 0; i < 6; i++) drop(new Pickup("coin", cx + 10, cy));
        break;
    }
  },

  readSign(s) {
    const txt = (this.area.signTexts || {})[`${s.tx}_${s.ty}`] || "...";
    this.showDialog(null, txt.split("\n"));
  },

  useShrine() {
    // ---- Chapter One finale: the crossroad beacon drinks the shard ----
    if (this.player.hasShard && this.quest.stage === 4) {
      this.showDialog("The Shrine", [
        "You lift the Ember Shard to the ancient stone...",
        "...and it drinks the light. The crystal blazes like a small sun — warmth spills across the valley like sunrise.",
        "The lattice answers. Far to the west and the north, two old braziers flicker awake, waiting for a keeper's hand.",
      ], () => {
        AudioSys.sfx.levelup();
        this.flags.beaconLit = true;
        this.checkCharters();
        AudioSys.playMusic("overworld");
        this.particles.levelBurst(this.player.x, this.player.y);
        this.toast("CHAPTER TWO — relight the two outer beacons.", "#ffd88a");
        this.setStage(5);
      });
      return;
    }
    // ---- Chapter Two finale: every beacon burning ----
    if (this.quest.stage === 7) {
      this.showDialog("The Crossroads Beacon", [
        "Three braziers. One lattice. The light runs between them like a vein of gold.",
        "The Dusk pulls back from the ring — not gone, never gone, but held. The valley breathes.",
        "The beacon turns its warmth on you: “Keeper. The roads are yours. Bring me work, and I will pay.”",
      ], () => {
        AudioSys.sfx.levelup();
        this.flags.lattice = true;
        this.particles.levelBurst(this.player.x, this.player.y);
        this.player.heal(this.player.maxHp, this);
        this.player.coins += 150; this.stats.coinsEarned += 150;
        this.player.duskShards += 3;
        this.toast("Lattice reborn — +150 coins, +3 Dusk Shards. Bounties unlocked.", "#ffd94a");
        this.setStage(8);
      });
      return;
    }
    // ---- endless bounties: claim at the beacon ----
    if (this.quest.stage >= 8 && this.quest.bounty && this.quest.bounty.have >= this.quest.bounty.need) {
      this.claimBounty();
      return;
    }
    // sleeping through the night (crops keep growing)
    const ph = this.phase();
    if (ph === "night" || ph === "dusk") {
      this.player.heal(this.player.maxHp - this.player.hp, this);
      this.clock.t = 0.05;
      this.clock.day++;
      this.onNewDay();
      this._lastPhase = "day";
      AudioSys.sfx.save();
      this.particles.levelBurst(this.player.x, this.player.y);
      this.toast(`You rest until dawn. Day ${this.clock.day}. (HP restored)`, "#7af2dc");
      this.save();
      return;
    }
    this.player.heal(this.player.maxHp - this.player.hp, this);
    AudioSys.sfx.save();
    this.particles.levelBurst(this.player.x, this.player.y);
    this.toast("The shrine hums. Journey saved \u2014 HP restored.", "#7af2dc");
    this.save();
  },

  // ------------------------------------------------ shop (Bram's Forge)
  SHOP_ITEMS: [
    {
      id: "potion", name: "Potion",
      desc: "Heals 45 HP. Drink with Q. Stock is deep.",
      cost: CFG.SHOP.POTION_COST,
      can: (g) => true,
      buy: (g) => { g.player.potions++; g.toast("Potion purchased.", "#9fe0ff"); },
    },
    {
      id: "iron", name: "Iron Sword",
      desc: "Forged this winter. +4 damage over rusty.",
      cost: CFG.SHOP.IRON_SWORD_COST,
      can: (g) => g.player.swordTier < 1,
      denyText: "You already carry a finer blade.",
      buy: (g) => {
        g.player.swordTier = 1;
        g.toast("Iron Sword equipped \u2014 +4 damage!", "#e8e2d0");
        g.particles.sparks(g.player.x, g.player.y - 16, "#c8d0dc", 10);
      },
    },
    {
      id: "shortbow", name: "Short Bow",
      desc: "Fires arrows along your facing \u2014 aim by moving. ATK 7.",
      cost: 30,
      can: (g) => !(g.player.bag || []).some((b) => b.kind === "weapon" && b.weaponType === "bow") && g.player.weaponType !== "bow",
      denyText: "Your quiver already carries a bow.",
      buy: (g) => {
        g.addToBag({ kind: "weapon", weaponType: "bow", tier: 0 });
        g.toast("Short Bow added to the backpack! [B] to equip.", "#c8b0ff");
      },
    },
    {
      id: "wand", name: "Gnarled Stick",
      desc: "A wand that took a liking to you. Casts bolts. ATK 11.",
      cost: 25,
      can: (g) => !(g.player.bag || []).some((b) => b.kind === "weapon" && b.weaponType === "wand") && g.player.weaponType !== "wand",
      denyText: "The stick would be jealous.",
      buy: (g) => {
        g.addToBag({ kind: "weapon", weaponType: "wand", tier: 0 });
        g.toast("Gnarled Stick added to the backpack! [B] to equip.", "#c8b0ff");
      },
    },
    {
      id: "leather", name: "Leather Vest",
      desc: "Blocks 10% of incoming damage. Wear it from the backpack.",
      cost: 45,
      can: (g) => !(g.player.bag || []).some((b) => b.kind === "armor" && b.armorId === "leather") && !(g.player.armor && g.player.armor.id === "leather"),
      denyText: "You already wear that leather.",
      buy: (g) => {
        g.addToBag({ kind: "armor", armorId: "leather" });
        g.toast("Leather Vest added to the backpack! [B] to wear.", "#9fe0c8");
      },
    },
    {
      id: "boots", name: "Traveler's Boots",
      desc: "+5% move speed each. Stack up to 4 pairs.",
      cost: CFG.BOOTS.COST,
      can: (g) => g.player.boots < CFG.BOOTS.MAX,
      denyText: "No one has that many feet, traveler.",
      buy: (g) => {
        g.player.boots++;
        g.toast(`Boots fitted (+${g.player.boots}/${CFG.BOOTS.MAX}) — +${Math.round(g.player.boots * CFG.BOOTS.BONUS * 100)}% speed!`, "#9fe0c8");
        g.particles.burst(g.player.x, g.player.y - 16, "#9fe0c8", 8);
      },
    },
    {
      id: "heart", name: "Heart Tonic",
      desc: "Ember-brewed. +20 max HP, heals you full.",
      cost: CFG.SHOP.HEART_TONIC_COST,
      can: (g) => !g.player.heartBought,
      denyText: "One tonic per heart, hero.",
      buy: (g) => {
        g.player.heartBought = true;
        g.player.maxHp += CFG.SHOP.HEART_TONIC_HP;
        g.player.hp = g.player.maxHp;
        g.toast(`+${CFG.SHOP.HEART_TONIC_HP} max HP!`, "#ff7a8a");
        g.particles.burst(g.player.x, g.player.y - 16, "#ff7a8a", 12);
      },
    },
    {
      id: "seed_ember", name: "Emberroot Seeds \u00d72",
      desc: "Grows in 1 day. Sells ~24c, sometimes a heart.",
      cost: CFG.SHOP.SEED_COST.ember,
      can: (g) => true,
      buy: (g) => {
        g.player.seeds.ember += CFG.SHOP.SEEDS_PER_PURCHASE;
        g.toast(`+${CFG.SHOP.SEEDS_PER_PURCHASE} Emberroot seeds \u2014 plant them in the garden plot.`, "#9fe86a");
      },
    },
    {
      id: "seed_pump", name: "Pumpkin Seeds \u00d72",
      desc: "Grows in 2 days. Sells ~60c, often a heart.",
      cost: CFG.SHOP.SEED_COST.pump,
      can: (g) => true,
      buy: (g) => {
        g.player.seeds.pump += CFG.SHOP.SEEDS_PER_PURCHASE;
        g.toast(`+${CFG.SHOP.SEEDS_PER_PURCHASE} Pumpkin seeds.`, "#9fe86a");
      },
    },
    {
      id: "seed_sun", name: "Sunflower Seeds \u00d72",
      desc: "Grows in 3 days. Sells ~110c, often a potion.",
      cost: CFG.SHOP.SEED_COST.sun,
      can: (g) => true,
      buy: (g) => {
        g.player.seeds.sun += CFG.SHOP.SEEDS_PER_PURCHASE;
        g.toast(`+${CFG.SHOP.SEEDS_PER_PURCHASE} Sunflower seeds.`, "#9fe86a");
      },
    },
    {
      id: "runesteel", name: "Runesteel Edge",
      desc: "Blue-forged steel. +6 over the Ember Sword.",
      cost: 120,
      can: (g) => g.player.swordTier < 3,
      denyText: "You already carry runesteel \u2014 or better.",
      buy: (g) => {
        g.player.swordTier = 3;
        g.toast("Runesteel Edge equipped!", "#b8c4ff");
        g.particles.sparks(g.player.x, g.player.y - 16, "#b8c4ff", 12);
      },
    },
    {
      id: "temper", name: "Temper Blade (+N)",
      desc: `+2 damage, forever. Needs 3 Dusk Shards + ${CFG.TEMPER.coins}c.`,
      cost: CFG.TEMPER.coins,
      extra: { can: (g) => g.player.duskShards >= CFG.TEMPER.duskShards, msg: "Needs 3 Dusk Shards \u2014 the Dusk vermin carry them." },
      can: (g) => true,
      buy: (g) => {
        g.player.duskShards -= CFG.TEMPER.duskShards;
        g.player.temper++;
        g.toast(`Blade tempered +${g.player.temper} \u2014 +${g.player.temper * CFG.TEMPER.dmgPerTemper} damage so far. No cap.`, "#b89aff");
        g.particles.sparks(g.player.x, g.player.y - 16, "#b89aff", 10);
      },
    },
    {
      id: "attune", name: "Beacon Attunement",
      desc: `+6% crop value, forever. Needs 4 Essence + ${CFG.ATTUNE.coins}c.`,
      cost: CFG.ATTUNE.coins,
      extra: { can: (g) => g.player.essence >= CFG.ATTUNE.essence, msg: "Needs 4 Harvest Essence \u2014 harvest crops to gather it." },
      can: (g) => true,
      buy: (g) => {
        g.player.essence -= CFG.ATTUNE.essence;
        g.player.attune++;
        g.toast(`Beacon attuned +${g.player.attune} \u2014 crops yield +${Math.round(g.player.cropValueMult * 100 - 100)}%.`, "#7af2dc");
        g.particles.burst(g.player.x, g.player.y - 16, "#7af2dc", 10);
      },
    },
  ],

  openShop() {
    this.shop = { sel: 0, rows: null, top: 0, mx: -1, my: -1 };
    this.state = "shop";
    AudioSys.sfx.chest();
  },

  shopBuy(i) {
    const item = this.SHOP_ITEMS[i];
    if (!item) return;
    const p = this.player;
    if (!item.can(this)) {
      AudioSys.sfx.deny();
      this.toast(item.denyText || "You already have that.", "#cfc6b0");
      return;
    }
    if (p.coins < item.cost) {
      AudioSys.sfx.deny();
      this.toast("Not enough coins, traveler.", "#cfc6b0");
      return;
    }
    if (item.extra && !item.extra.can(this)) {
      AudioSys.sfx.deny();
      this.toast(item.extra.msg || "You're missing something.", "#cfc6b0");
      return;
    }
    p.coins -= item.cost;
    item.buy(this);
    AudioSys.sfx.coin();
    AudioSys.sfx.clink();
    this.save();
  },

  updateShop(dt) {
    if (!this.shop) { this.state = "play"; return; }
    const s = this.shop;
    const n = this.SHOP_ITEMS.length;
    if (Input.pressed("ArrowUp", "KeyW")) { s.sel = (s.sel - 1 + n) % n; AudioSys.sfx.dialog(); }
    if (Input.pressed("ArrowDown", "KeyS")) { s.sel = (s.sel + 1) % n; AudioSys.sfx.dialog(); }
    // mouse wheel scrolls the catalogue one row at a time
    if (Input.mouse.wheel) {
      s.sel = Math.max(0, Math.min(n - 1, s.sel + Input.mouse.wheel));
      Input.mouse.wheel = 0;
      AudioSys.sfx.dialog();
    }
    if (Input.pressed("Escape", "KeyQ")) { this.shop = null; this.state = "play"; return; }
    // mouse: moving the pointer onto a row chooses it; a CLICK buys it.
    // hover alone never buys — that "auto-click" made the market unusable.
    if (s.rows) {
      const m = Input.mouse;
      const moved = s.mx !== m.x || s.my !== m.y;
      for (const r of s.rows) {
        if (m.x >= r.x && m.x <= r.x + r.w && m.y >= r.y && m.y <= r.y + r.h) {
          if (moved || m.clicked) s.sel = r.i;
          if (m.clicked) { this.shopBuy(r.i); return; }
          break;
        }
      }
      s.mx = m.x; s.my = m.y;
    }
    if (Input.pressed("Enter", "KeyE", "Space")) this.shopBuy(s.sel);
  },

  // ------------------------------------------------ NPC dialog
  talkTo(npc) {
    if (npc.id === "smith") {
      this.openShop(); // Bram's forge
      return;
    }
    if (npc.id === "mira") {
      this.showDialog("Mira", [
        "A traveler with a sword! How exciting \u2014 and how worrying.",
        "My grandfather Bram fought beside the warden in the old wars, back when Maldrek still had a name people spoke kindly.",
        "Bram said kindness kept the warden's emberstone heart warm. I often wonder what cooled it.",
        "If you're heading into trouble: ROLL. Grandfather swore rolling beats everything, even warden slams. He was odd, but very alive.",
      ]);
      return;
    }
    // Elder Rowan — quest logic
    const q = this.quest;
    if (q.stage === 0) {
      this.showDialog("Elder Rowan", [
        "Ah... a sword at your hip and fire in your eyes. Eldergrove has needed both for three long winters, traveler.",
        "The Ember Shard fell from the heavens to guard this valley \u2014 and it did, for a hundred years. Then raiders bore it away into the eastern caverns.",
        "Since that night the shrine burns dim, the crops grey, and beasts crawl out of every shadow. Something in the deep stopped being a guardian.",
        "Prove yourself first: five slimes fester in the meadow east of here. Cleanse them, then return to me.",
      ], () => this.setStage(1));
    } else if (q.stage === 1) {
      if (q.slimeKills >= 5) {
        this.showDialog("Elder Rowan", [
          "Five slimes, and not a scratch on you. Good. Old blood wakes slowly in this valley \u2014 I hoped it still could.",
          "Now listen well: Deepwood, to the north. In its darkest clearing lies an IRON KEY \u2014 the key to Ember Cavern.",
          "The dead that walk there were good folk once \u2014 farmers, singers. The shard's theft woke them wrong.",
          "Take these coins \u2014 Ferra's forge takes coin for steel and tonics. Put the dead to rest kindly.",
        ], () => {
          this.player.coins += 30;
          this.stats.coinsEarned += 30;
          this.player.potions += 1;
          this.toast("+30 coins, +1 potion", "#ffd94a");
          this.setStage(2);
        });
      } else {
        this.showDialog("Elder Rowan", [`The meadow, east of the village. Five slimes. You have felled ${Math.min(5, q.slimeKills)} so far. The meadow misses being boring, I promise.`]);
      }
    } else if (q.stage === 2) {
      if (this.player.hasKey) {
        this.showDialog("Elder Rowan", [
          "The iron key! Then the cavern's mouth is yours to open \u2014 east, past the standing rocks.",
          "Understand what waits. The warden MALDREK guarded this valley before your grandfather drew breath.",
          "When the raiders came, he pursued the shard into the dark alone... and the dark answered instead of him. What walks there now only wears his shape.",
          "Strike hard, roll quick, and do not linger when his eyes burn red.",
        ], () => this.setStage(3));
      } else {
        this.showDialog("Elder Rowan", ["The chest waits in Deepwood's northern clearing \u2014 north through the trees, follow the trail. There is a monument in those woods, if the old stories interest you."]);
      }
    } else if (q.stage === 3) {
      this.showDialog("Elder Rowan", [
        "The cavern, east. Open the door with your key.",
        "His fists crack stone \u2014 roll away from the flash, and when the ground trembles, move.",
        "And hero... give the warden peace, not hatred. He was ours once.",
      ]);
    } else if (q.stage === 4) {
      this.showDialog("Elder Rowan", ["The shard, hero. Take it to the Crossroads stone and set the fire back in the world."]);
    } else if (q.stage === 5) {
      this.showDialog("Elder Rowan", [
        "It drank the shard's light, and the lattice stirred!" + " Two outer braziers woke with it.",
        "One waits in Cinderfall Pass, down the WEST road: ash underfoot, lava that kills, and beasts that love the heat.",
        "Relight it. The ring widens with every beacon, and the Dusk pulls back a little further.",
      ]);
    } else if (q.stage === 6) {
      this.showDialog("Elder Rowan", [
        "The Cinder beacon burns? Then the ring holds on the west side.",
        "The frost beacon lies north past the frozen gate. My grandmother called it the Cold Watch.",
        "A Rimemaul keeps it — the old songs say its hoarfrost seals the bowl itself.",
        "Kill it, or the brazier will never take a flame.",
      ]);
    } else if (q.stage === 7) {
      this.showDialog("Elder Rowan", [
        "Both outer beacons lit? Then the lattice is whole again, hero.",
        "Return to the Crossroads stone. Let it see what you have done.",
      ]);
    } else {
      this.showDialog("Elder Rowan", [
        "The roads are yours now. The beacon pays bounties to keep them safe.",
        "Slay, harvest, forage — the stone counts, and it pays. The Dusk never truly ends; neither does the work.",
      ]);
    }
  },

  // ------------------------------------------------ boss & death
  checkBossFight() {
    if (this.areaId !== "cavern" || this.flags.bossDead || this.bossFightActive) return;
    const boss = this.enemies.find((e) => e.type === "golem" && !e.dead);
    if (!boss) return;
    const a = this.area.arena;
    const tx = World.tileOf(this.player.x), ty = World.tileOf(this.player.y);
    if (tx >= a.x0 && tx <= a.x1 && ty >= a.y0 && ty <= a.y1) {
      this.gateClosed = true; // sealed in — cinematic before the storm
      if (!this.flags.maldrekIntro) {
        this.flags.maldrekIntro = true;
        AudioSys.sfx.roar();
        this.shake(8, 0.5);
        this.showDialog("MALDREK", [
          "So. Another small flame comes to gutter out in my dark.",
          "The shard stays, little hero. It is all that keeps these old bones standing — the fracture taught me that much.",
          "Rowan still sends children to do his dying, then. Come. Let us end the watch.",
        ], () => this.startBossFight());
      } else {
        this.startBossFight();
      }
    }
  },

  startBossFight() {
    const boss = this.enemies.find((e) => e.type === "golem" && !e.dead);
    if (!boss) return;
    this.bossFightActive = true;
    this.gateClosed = true;
    boss.state = "cool"; boss.stateT = 1.0;
    AudioSys.sfx.roar();
    AudioSys.playMusic("boss");
    this.shake(10, 0.6);
    this.setBanner("MALDREK", "Stone Warden of the Ember", "#ff6a4a");
    this.save();
  },

  onBossDeath(boss) {
    this.flags.bossDead = true;
    this.bossFightActive = false;
    this.gateClosed = false;
    AudioSys.sfx.die();
    this.shake(14, 0.8);
    this.particles.burst(boss.x, boss.y - 20, "#8a8595", 30, 220);
    this.particles.burst(boss.x, boss.y - 20, "#ff9b3d", 20, 160);
    this.player.addXP(CFG.ENEMIES.golem.xp, this);
    // boss loot zips straight to the hero
    const shardPk = new Pickup("shard", boss.x, boss.y - 10);
    shardPk.auto = true;
    this.pickups.push(shardPk);
    for (let i = 0; i < 8; i++) {
      const pk = new Pickup("coin", boss.x + (Math.random() - 0.5) * 30, boss.y);
      pk.auto = true;
      this.pickups.push(pk);
    }
    this.setBanner("WARDEN FELLED", "The shard is yours", "#ffd88a");
    AudioSys.playMusic("cavern");
    if (this.quest.stage === 3) this.setStage(4);
    this.save();
    // the warden's dying words — he was the valley's guardian once
    this.showDialog("MALDREK", [
      "...little flame. You burn warmer than I remember fire.",
      "I only wished to keep it safe. It hollowed me instead. Take it home — relight the beacon.",
      "And listen... the Lattice did not break by accident. Something below learned to sing in our crystal's voice. Wake the other lights... carefully.",
    ]);
  },

  onPlayerDeath() {
    this.stats.deaths++;
    this.state = "gameover";
    this.shake(10, 0.5);
  },

  respawn() {
    const data = this.load();
    if (data && (data.stage > 0 || data.kills > 0)) {
      this.continueGame();
      // death-loop guard: never return the hero at the HP an autosave
      // caught them with — rising again means rising whole
      this.player.hp = this.player.maxHp;
      this.player.dead = false;
      this.player.iframe = 1.5;
      this.stats.deaths++; // preserve death count from this run
    } else {
      // no meaningful save: restart at village, keep progress
      this.player.hp = this.player.maxHp;
      this.player.dead = false;
      this.player.iframe = 1.5;
      this.enterArea("overworld", "start");
      this.state = "play";
    }
    this.toast("You rise again.", "#ffd94a");
  },

  // ------------------------------------------------ day/night cycle
  phase() {
    const t = this.clock.t;
    if (t < 0.05) return "dawn";
    if (t < 0.55) return "day";
    if (t < 0.65) return "dusk";
    return "night";
  },

  phaseName() {
    return { dawn: "Dawn", day: "Day", dusk: "Dusk", night: "Night" }[this.phase()];
  },

  ambientDark() {
    if (this.areaId === "cavern") return CFG.NIGHT_DARKNESS + 0.33; // cavern is always dark
    const t = this.clock.t;
    if (t < 0.05) return 0.45 * (1 - t / 0.05);            // dawn fade
    if (t < 0.55) return 0;                                 // full day
    if (t < 0.65) return CFG.NIGHT_DARKNESS * ((t - 0.55) / 0.10); // dusk ramp
    return CFG.NIGHT_DARKNESS;                              // night
  },

  onNewDay() {
    this.toast(`Day ${this.clock.day} dawns over Eldergrove.`, "#ffd88a");
    // crops grow
    for (const a of Object.values(World.areas))
      for (const pl of a.farm || []) {
        if (pl.crop && pl.crop.daysLeft > 0) {
          pl.crop.daysLeft--;
          if (pl.crop.daysLeft === 0)
            this.toast(`Your ${CFG.CROPS[pl.crop.type].name} is ready to harvest!`, "#9fe86a");
        }
      }
    // dawn burns off the meal buff; bushes ripen again
    if (this.player && this.expireMeal())
      this.toast("The meal's warmth fades with the night.", "#a8a090");
    this.pickedBerries = {};
    // a new day is a natural autosave checkpoint
    if (this.state === "play") this.autoSaveNow(true);
  },

  onNightStart() {
    this.toast("Night falls. Strange lights drift over the meadow...", "#9fb6ff");
    // spawn night wisps in the meadow
    if (this.areaId === "overworld" && this.area.nightSpawnRect) {
      const r = this.area.nightSpawnRect;
      const count = this.enemies.filter((e) => e.nightSpawn && !e.dead).length;
      for (let i = count; i < 2; i++) {
        const tx = r.x0 + Math.floor(hash2(this.clock.day, i * 7) * (r.x1 - r.x0));
        const ty = r.y0 + Math.floor(hash2(i * 13, this.clock.day * 3) * (r.y1 - r.y0));
        const e = new Enemy("wisp", World.px(tx), World.px(ty));
        e.nightSpawn = true;
        this.enemies.push(e);
      }
    }
  },

  onDawnStart() {
    this.enemies = this.enemies.filter((e) => !e.nightSpawn || e.dead);
  },


  // ------------------------------------------------ farming
  plantSeed(plot) {
    const owned = ["dewleaf", "ember", "pump", "sun"].filter((k) => this.player.seeds[k] > 0);
    if (owned.length === 0) {
      this.toast("No seeds. Bram sells them at the forge.", "#cfc6b0");
      return;
    }
    if (owned.length === 1) { this.doPlant(plot, owned[0]); return; }
    this.plant = { plot, owned, sel: 0, rows: null };
    this.state = "plant";
  },

  doPlant(plot, key) {
    this.player.seeds[key]--;
    plot.crop = { type: key, daysLeft: CFG.CROPS[key].days };
    AudioSys.sfx.chest();
    this.particles.dust(World.px(plot.tx), World.px(plot.ty), 6);
    this.toast(`${CFG.CROPS[key].name} planted \u2014 ready in ${CFG.CROPS[key].days} day${CFG.CROPS[key].days > 1 ? "s" : ""}.`, "#9fe86a");
    this.plant = null;
    this.state = "play";
    this.save();
  },

  updatePlant(dt) {
    if (!this.plant) { this.state = "play"; return; }
    const pl = this.plant;
    const n = pl.owned.length;
    if (Input.pressed("ArrowUp", "KeyW")) { pl.sel = (pl.sel - 1 + n) % n; AudioSys.sfx.dialog(); }
    if (Input.pressed("ArrowDown", "KeyS")) { pl.sel = (pl.sel + 1) % n; AudioSys.sfx.dialog(); }
    if (Input.pressed("Escape", "KeyQ")) { this.plant = null; this.state = "play"; return; }
    if (pl.rows && Input.mouse.clicked) {
      for (let i = 0; i < pl.rows.length; i++) {
        const r = pl.rows[i];
        if (Input.mouse.x >= r.x && Input.mouse.x <= r.x + r.w && Input.mouse.y >= r.y && Input.mouse.y <= r.y + r.h) {
          this.doPlant(pl.plot, pl.owned[i]); return;
        }
      }
    }
    if (Input.pressed("Enter", "KeyE", "Space")) this.doPlant(pl.plot, pl.owned[pl.sel]);
  },

  harvest(plot) {
    const crop = CFG.CROPS[plot.crop.type];
    const cx = World.px(plot.tx), cy = World.px(plot.ty);
    const value = Math.round(crop.value * this.player.cropValueMult);
    this.player.coins += value;
    this.stats.coinsEarned += value;
    this.player.essence += 1; // Harvest Essence feeds the endless tracks
    // a share of every harvest goes to the pot
    this.player.crops[plot.crop.type] = (this.player.crops[plot.crop.type] || 0) + 1;
    this.charterHarvest();
    AudioSys.sfx.coin();
    AudioSys.sfx.heart();
    this.dmgNums.add(cx, cy - 20, "+" + value, "#ffd94a");
    this.dmgNums.add(cx + 14, cy - 34, "+1 essence", "#9fe86a");
    this.particles.burst(cx, cy - 8, "#9fe86a", 12, 90);
    if (Math.random() < crop.heartChance) {
      const hp = new Pickup("heart", cx + 10, cy);
      hp.auto = true;
      this.pickups.push(hp);
    }
    if (Math.random() < crop.potionChance) {
      const pp = new Pickup("potion", cx - 10, cy, 1);
      pp.auto = true;
      this.pickups.push(pp);
    }
    plot.crop = null;
    this.save();
  },

  plotStage(plot) {
    if (!plot.crop) return -1;
    const total = CFG.CROPS[plot.crop.type].days;
    return Math.min(2, Math.ceil((total - plot.crop.daysLeft) / total * 2));
  },

  // ================================================================ UPDATE
  update(dt) {
    this.time += dt;
    this.doorToastCd = Math.max(0, this.doorToastCd - dt);

    // global keys
    if (Input.pressed("KeyM")) AudioSys.toggleMute();
    if (Input.pressed("KeyB") && this.state === "play") this.openBag();
    if (Input.pressed("KeyG") && this.state === "play") this.openGoals();
    if (Input.pressed("Escape", "KeyP")) {
      if (this.state === "play") {
        this.autoSaveNow(true);   // pausing is a natural checkpoint
        this.state = "pause";
        AudioSys.sfx.dialog();
      } else if (this.state === "pause") this.state = "play";
    }

    // autosave indicator fades even in menus
    if (this.autosaveFlash > 0) this.autosaveFlash = Math.max(0, this.autosaveFlash - dt);

    switch (this.state) {
      case "title": {
        // ambient embers
        if (Math.random() < 0.35)
          this.particles.spawn({ x: Math.random() * CFG.VIEW_W, y: CFG.VIEW_H + 6, vx: (Math.random() - 0.5) * 10, vy: -30 - Math.random() * 40, life: 3, size: 1.5 + Math.random() * 2, color: `rgba(255,${120 + Math.random() * 80 | 0},40,0.8)`, grav: -6 });
        this.particles.update(dt);
        break;
      }
      case "play": this.updatePlay(dt); break;
      case "dialog": this.updateDialogState(dt); break;
      case "prologue": this.updatePrologue(dt); break;
      case "shop": this.updateShop(dt); break;
      case "plant": this.updatePlant(dt); break;
      case "bag": this.updateBag(dt); break;
      case "goals": this.updateGoals(dt); break;
      case "fishing": this.updateFishing(dt); break;
      case "cook": this.updateCooking(dt); break;
    }

    // fade transitions
    if (this.fadeDir !== 0) {
      this.fade += this.fadeDir * dt * 2.2;
      if (this.fade >= 1 && this.fadeDir > 0) {
        this.fade = 1;
        if (this.pendingSwitch) { const fn = this.pendingSwitch; this.pendingSwitch = null; fn(); }
        this.fadeDir = -1;
      } else if (this.fade <= 0) { this.fade = 0; this.fadeDir = 0; }
    }
  },

  updatePlay(dt) {
    const p = this.player;
    this.stats.time += dt;
    this.hintT -= dt;
    this.areaGraceT = Math.max(0, this.areaGraceT - dt);

    // ---- day/night clock ----
    this.clock.t += dt / CFG.DAY_LENGTH;
    if (this.clock.t >= 1) { this.clock.t -= 1; this.clock.day++; this.onNewDay(); }
    const ph = this.phase();
    if (ph !== this._lastPhase) {
      if (ph === "night") this.onNightStart();
      if (ph === "day") this.onDawnStart();
      this._lastPhase = ph;
    }
    // fireflies at night in the overworld
    if (this.areaId === "overworld" && (ph === "night" || ph === "dusk") && Math.random() < 0.12) {
      this.particles.spawn({
        x: this.camera.x + Math.random() * CFG.VIEW_W,
        y: this.camera.y + Math.random() * CFG.VIEW_H,
        vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 10,
        life: 1.6 + Math.random(), size: 1.6,
        color: `rgba(220,255,130,${0.5 + Math.random() * 0.4})`, grav: 0,
      });
    }
    // mature crops sparkle gently
    if (this.area.farm && Math.random() < 0.06) {
      const ready = this.area.farm.filter((pl) => pl.crop && pl.crop.daysLeft === 0);
      if (ready.length) {
        const pl = ready[Math.floor(Math.random() * ready.length)];
        this.particles.ember(World.px(pl.tx), World.px(pl.ty) - 6);
      }
    }

    // ---- periodic autosave (only at safe moments) ----
    this.autosaveT += dt;
    if (this.autosaveT >= CFG.AUTOSAVE.INTERVAL && this.canAutosave()) this.autoSaveNow();
    // chimney smoke curling over the village
    if (this.areaId === "overworld" && this.area.chimneys) {
      for (const ch of this.area.chimneys) {
        if (Math.abs(ch.x - p.x) > 640 || Math.abs(ch.y - p.y) > 420) continue;
        if (Math.random() < 0.045) {
          this.particles.spawn({
            x: ch.x, y: ch.y - 2,
            vx: 3 + Math.random() * 4, vy: -10 - Math.random() * 6,
            life: 2.2 + Math.random() * 1.2, size: 2.5 + Math.random() * 2,
            color: "rgba(205,205,215,0.30)", grav: -2, fade: true, shrink: false,
          });
        }
      }
    }
    // teal dust motes drifting around the shrine
    if (this.areaId === "overworld" && this.area.shrine && Math.random() < 0.09) {
      const sx2 = World.px(this.area.shrine.tx), sy2 = World.px(this.area.shrine.ty);
      if (Math.abs(sx2 - p.x) < 640 && Math.abs(sy2 - p.y) < 420) {
        const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 26;
        this.particles.spawn({
          x: sx2 + Math.cos(a) * r, y: sy2 + Math.sin(a) * r * 0.6 - 4,
          vx: (Math.random() - 0.5) * 6, vy: -6 - Math.random() * 8,
          life: 1.4 + Math.random(), size: 1.4,
          color: `rgba(122,242,220,${0.4 + Math.random() * 0.3})`, grav: 0,
        });
      }
    }

    p.update(dt, this);

    // potion
    if (Input.pressed("KeyQ")) {
      if (p.potions > 0 && p.hp < p.maxHp) {
        p.potions--;
        p.heal(CFG.PLAYER.POTION_HEAL, this);
        AudioSys.sfx.potion();
      } else if (p.potions > 0) this.toast("HP is already full.", "#cfc6b0");
      else this.toast("No potions left.", "#cfc6b0");
    }

    // interact
    const it = this.nearestInteractable();
    if (it && Input.pressed("KeyE", "Enter")) it.act();

    // enemies (boss gated)
    for (const e of this.enemies) {
      if (e.dead) continue;
      if (e.type === "golem" && !this.bossFightActive) continue;
      e.update(dt, this);
    }
    this.enemies = this.enemies.filter((e) => !e.dead);

    // anti-stuck safety: pop anything wedged inside a solid back out
    if (World.resolveStuck(this.area, p, this)) {
      this.particles.dust(p.x, p.y, 8);
      this.toast("The Dusk loosens its grip.", "#9fb6ff");
    }
    for (const e of this.enemies) World.resolveStuck(this.area, e, this);

    // timed respawns keep the valley dangerous
    this.tickRespawns(dt);

    for (const pk of this.pickups) pk.update(dt, this);
    this.pickups = this.pickups.filter((pk) => !pk.dead);

    for (const pr of this.projectiles) pr.update(dt, this);
    this.projectiles = this.projectiles.filter((pr) => !pr.dead);

    this.particles.update(dt);
    this.dmgNums.update(dt);

    // stairs + realm portals (each area declares where its gates lead)
    if (this.areaGraceT <= 0) {
      const ch = this.area.map[World.tileOf(p.y)]?.[World.tileOf(p.x)];
      if (ch === "S") this.queueSwitch(() => this.enterArea("overworld", "fromCavern"));
      const ex = this.area.exits && this.area.exits[ch];
      if (ex) {
        // realm portals commit after a short stand — a hero backing up mid-fight
        // shouldn't tumble through a level exit by accident
        this.portalT = (this.portalT || 0) + dt;
        if (this.portalT >= 0.35) {
          this.portalT = 0;
          this.queueSwitch(() => this.enterArea(ex.to, ex.entry));
        }
      } else this.portalT = 0;
    }

    // boss fight trigger
    this.checkBossFight();

    // ambient particles
    if (this.areaId === "cavern") {
      for (const t of this.area.torches) {
        if (Math.random() < 0.03) {
          const tx = World.px(t.tx), ty = World.px(t.ty);
          if (Math.abs(tx - p.x) < 560 && Math.abs(ty - p.y) < 380)
            this.particles.ember(tx, ty + 8);
        }
      }
    } else {
      if (Math.random() < 0.06) {
        const lx = this.camera.x + Math.random() * CFG.VIEW_W;
        const ly = this.camera.y - 10;
        if (ly > 0) this.particles.leaf(lx, ly);
      }
    }

    // camera
    const targX = this.clampCam(p.x - CFG.VIEW_W / 2, this.area.w * CFG.TILE - CFG.VIEW_W);
    const targY = this.clampCam(p.y - CFG.VIEW_H / 2, this.area.h * CFG.TILE - CFG.VIEW_H);
    this.camera.x += (targX - this.camera.x) * Math.min(1, dt * 8);
    this.camera.y += (targY - this.camera.y) * Math.min(1, dt * 8);

    // shake decay
    if (this.shakeT > 0) { this.shakeT -= dt; if (this.shakeT <= 0) this.shakeMag = 0; }

    // toasts & banner timers
    for (const t of this.toasts) t.life -= dt;
    this.toasts = this.toasts.filter((t) => t.life > 0);
    if (this.banner) { this.banner.life -= dt; if (this.banner.life <= 0) this.banner = null; }
  },

  updateDialogState(dt) {
    const d = this.dialog;
    if (!d) { this.state = "play"; return; }
    this.particles.update(dt);
    const line = d.lines[d.idx] || "";
    const full = line.length;
    if (d.chars < full) {
      d.chars += dt * 42;
      d.blipT -= dt;
      if (d.blipT <= 0) { d.blipT = 0.05; AudioSys.sfx.dialog(); }
      if (Input.pressed("KeyE", "Enter", "Space")) d.chars = full; // skip typing
    } else if (Input.pressed("KeyE", "Enter", "Space")) {
      d.idx++;
      if (d.idx >= d.lines.length) {
        const done = d.onDone;
        this.dialog = null;
        this.state = "play";
        if (done) done();
      } else {
        d.chars = 0;
      }
    }
  },

  // ================================================================ DRAW
  // World pass: renders the pixel-art scene into the low-res buffer.
  draw() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    if (this.state === "bag" || this.state === "goals" || this.state === "fishing" || this.state === "cook") { this.drawWorld(ctx); return; }
    if (this.state === "prologue" && this.prologue) {
      UI.prologueArt(ctx, this.prologue.page, this.time, this);
      return;
    }
    if (this.state === "title" || this.state === "victory") return; // pure-UI states
    this.drawWorld(ctx);
  },

  // UI pass: drawn straight onto the device-resolution canvas in main.js,
  // so every glyph rasterizes at the screen's native resolution.
  drawUI(ctx) {
    if (this.state === "title") { UI.title(ctx, this, this.time); return; }
    if (this.state === "victory") { UI.victory(ctx, this, this.time); return; }
    if (this.state === "prologue") { UI.prologueText(ctx, this, this.time); return; }

    this.drawPlayUI(ctx);

    if (this.state === "pause") UI.pause(ctx, this);
    if (this.state === "shop") UI.shop(ctx, this);
    if (this.state === "plant") UI.plantMenu(ctx, this);
    if (this.state === "bag") UI.bagMenu(ctx, this);
    if (this.state === "goals") UI.goalsMenu(ctx, this);
    if (this.state === "fishing") UI.fishingPanel(ctx, this);
    if (this.state === "cook") UI.cookMenu(ctx, this);
    if (this.state === "gameover") UI.gameOver(ctx, this);

    // fade
    if (this.fade > 0) {
      ctx.fillStyle = `rgba(0,0,0,${this.fade})`;
      ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    }
  },

  drawWorld(ctx) {
    const t = this.time;
    // snap camera & shake to the 2px pixel grid (no sub-pixel shimmer)
    const snap = (v) => Math.round(v / 2) * 2;
    const sx = this.shakeT > 0 ? snap((Math.random() - 0.5) * this.shakeMag) : 0;
    const sy = this.shakeT > 0 ? snap((Math.random() - 0.5) * this.shakeMag) : 0;
    const camX = snap(this.camera.x + sx), camY = snap(this.camera.y + sy);

    ctx.save();
    ctx.translate(-camX, -camY);

    // base terrain
    ctx.drawImage(this.base, 0, 0);

    // animated water
    for (const w of this.area.waterTiles) this.sprites_safe(ctx, () => Sprites.waterAnim(ctx, w.x * 32, w.y * 32, t, w.x, w.y));
    // drifting cloud shadows across the village (day, overworld only)
    if (this.areaId === "overworld" && this.phase() !== "night") {
      const cloudA = this.phase() === "day" ? 0.05 : 0.03;
      const mapW = this.area.w * 32, mapH = this.area.h * 32;
      for (let i = 0; i < 3; i++) {
        const cxp = ((t * 7 + i * 430) % (mapW + 500)) - 250;
        const cyp = 220 + i * 340 + Math.sin(t * 0.2 + i * 2) * 40;
        Sprites.cloudShadow(ctx, cxp, Math.min(cyp, mapH - 100), 170 + i * 40, 60, cloudA);
      }
    }

    // shrine
    if (this.area.shrine) {
      const sh = this.area.shrine;
      Sprites.shrine(ctx, sh.tx * 32, sh.ty * 32, t, this);
    }
    // torch flames
    for (const tor of this.area.torches)
      Sprites.torchFlame(ctx, tor.tx * 32, tor.ty * 32, t);
    // warm window light at dusk & night
    if (this.areaId === "overworld") {
      const ph = this.phase();
      if (ph === "night" || ph === "dusk")
        for (const nl of this.area.nightLights)
          Sprites.windowGlow(ctx, nl.x, nl.y, t);
    }
    // swaying tall grass (in view only)
    if (this.area.tallGrass) {
      const x0 = camX - 32, x1 = camX + CFG.VIEW_W + 32;
      const y0 = camY - 32, y1 = camY + CFG.VIEW_H + 32;
      for (const tg of this.area.tallGrass) {
        const px2 = tg.x * 32, py2 = tg.y * 32;
        if (px2 < x0 || px2 > x1 || py2 < y0 || py2 > y1) continue;
        Sprites.swayGrass(ctx, px2, py2, t);
      }
    }
    // locked door
    if (this.area.lockedDoor)
      Sprites.lockedDoor(ctx, this.area.lockedDoor.tx * 32, this.area.lockedDoor.ty * 32, t);
    // closed gate
    if (this.gateClosed)
      for (const g of this.area.gateTiles) Sprites.gate(ctx, g.tx * 32, g.ty * 32);
    // vault gate (open once the warden falls)
    if (!this.flags.bossDead)
      for (const v of this.area.vaultTiles) Sprites.vaultGate(ctx, v.tx * 32, v.ty * 32);

    // depth-sorted world entities (draw positions snapped to the pixel grid)
    const snapEnt = (fn, x, y) => {
      const ox = Math.round(x / 2) * 2 - x, oy = Math.round(y / 2) * 2 - y;
      if (ox || oy) { ctx.save(); ctx.translate(ox, oy); fn(); ctx.restore(); }
      else fn();
    };
    const draws = [];
    for (const c of this.area.chests)
      draws.push({ y: World.px(c.ty), fn: () => snapEnt(() => Sprites.chest(ctx, c.tx * 32, c.ty * 32, c.open), c.tx * 32, c.ty * 32) });
    for (const bc of this.area.beacons || [])
      draws.push({ y: World.px(bc.ty), fn: () => Sprites.beaconFlame(ctx, World.px(bc.tx), World.px(bc.ty), this.time, !!(this.flags.beacons || {})[this.areaId]) });
    for (const b of this.area.berries || []) {
      const key = `${this.areaId}:${b.tx}_${b.ty}`;
      const ripe = !(this.pickedBerries || {})[key];
      draws.push({ y: World.px(b.ty), fn: () => Sprites.bushBerries(ctx, b.tx * 32, b.ty * 32, this.time, ripe) });
    }
    for (const cf of this.area.campfires || [])
      draws.push({ y: World.px(cf.ty), fn: () => Sprites.campFlame(ctx, cf.tx * 32, cf.ty * 32, this.time) });
    for (const pl of this.area.farm || [])
      if (pl.crop) draws.push({ y: World.px(pl.ty), fn: () => snapEnt(() => Sprites.crop(ctx, pl, this.plotStage(pl), this.time), World.px(pl.tx), World.px(pl.ty)) });
    // fences, signposts & tree canopies — Y-sorted so you walk behind them
    for (const f of this.area.fences || [])
      draws.push({ y: f.ty * 32 + 32, fn: () => Sprites.fence(ctx, this.area, f.tx, f.ty) });
    for (const sg of this.area.signs || [])
      draws.push({ y: sg.ty * 32 + 32, fn: () => Sprites.signpost(ctx, this.area, sg.tx, sg.ty) });
    if (this.area.trees) {
      const tx0 = Math.floor(camX / 32) - 2, tx1 = Math.ceil((camX + CFG.VIEW_W) / 32) + 2;
      const ty0 = Math.floor(camY / 32) - 2, ty1 = Math.ceil((camY + CFG.VIEW_H) / 32) + 2;
      for (const tr of this.area.trees) {
        if (tr.tx < tx0 || tr.tx > tx1 || tr.ty < ty0 || tr.ty > ty1) continue;
        draws.push({ y: tr.ty * 32 + 40, fn: () => Sprites.treeCanopy(ctx, tr.tx, tr.ty, t) });
      }
    }
    for (const n of this.npcs)
      draws.push({ y: n.y, fn: () => snapEnt(() => {
        if (n.id === "elder") Sprites.elder(ctx, n, t);
        else if (n.id === "smith") Sprites.smith(ctx, n, t);
        else Sprites.villager(ctx, n, t);
      }, n.x, n.y) });
    for (const e of this.enemies)
      if (!e.dead) draws.push({ y: e.y, fn: () => snapEnt(() => e.draw(ctx, t), e.x, e.y) });
    for (const pk of this.pickups)
      draws.push({ y: pk.y + 200, fn: () => snapEnt(() => Sprites.pickup(ctx, pk, t), pk.x, pk.y) }); // pickups on top
    if (this.player && !this.player.dead) draws.push({ y: this.player.y, fn: () => snapEnt(() => this.player.draw(ctx, t), this.player.x, this.player.y) });
    draws.sort((a, b) => a.y - b.y);
    for (const d of draws) d.fn();

    // quest marker bobbing at the current objective (until you arrive)
    const qtM = this.questTarget();
    if (qtM && qtM.area === this.areaId && !this.questTargetNear(qtM)) Sprites.questMarker(ctx, qtM.x, qtM.y, t);

    // projectiles
    for (const pr of this.projectiles) {
      if (pr.kind === "bolt") Sprites.bolt(ctx, pr, t);
      else if (pr.kind === "arrow") Sprites.arrowProj(ctx, pr, t);
      else if (pr.kind === "pbolt") Sprites.playerBolt(ctx, pr, t);
      else Sprites.rockProj(ctx, pr, t);
    }

    this.particles.draw(ctx);

    ctx.restore();

    // ---- time-of-day color wash (cool dawn / warm golden dusk) ----
    if (this.state !== "gameover") this.drawTodTint(ctx);

    // ---- night / cavern lighting ----
    if (this.ambientDark() > 0.02 && this.state !== "gameover") this.drawLighting(ctx, camX, camY);

    // ---- hurt vignette ----
    if (this.player && this.player.hurtT > 0) {
      const a = this.player.hurtT / 0.3 * 0.5;
      const g = ctx.createRadialGradient(CFG.VIEW_W / 2, CFG.VIEW_H / 2, CFG.VIEW_H * 0.35, CFG.VIEW_W / 2, CFG.VIEW_H / 2, CFG.VIEW_H * 0.72);
      g.addColorStop(0, "rgba(200,30,20,0)");
      g.addColorStop(1, `rgba(200,30,20,${a})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    }

    // (world scene ends here; the UI tail moved to drawPlayUI)
  },

  drawPlayUI(ctx) {
    const t = this.time;
    if (["play", "dialog", "shop", "plant", "pause"].includes(this.state)) {
      UI.hud(ctx, this, t);
      UI.toasts(ctx, this);
      UI.banner(ctx, this);
      if (this.state === "dialog") UI.dialog(ctx, this);
      if (this.hintT > 0 && this.state === "play") {
        ctx.globalAlpha = Math.min(1, this.hintT / 4);
        ctx.font = `14px ${UI.font}`;
        ctx.textAlign = "left";
        ctx.fillStyle = "rgba(232,224,204,0.95)";
        ctx.shadowColor = "rgba(0,0,0,0.8)";
        ctx.shadowBlur = 4;
        ctx.fillText("WASD move · Space attack · Shift roll · E talk · Q potion · M mute", 16, CFG.VIEW_H - 12);
        ctx.shadowBlur = 0;
        ctx.globalAlpha = 1;
      }
    }
    // floating damage numbers ride the crisp UI layer
    if (this.state !== "gameover" && this.state !== "title") this.dmgNums.draw(ctx);

    // screen-edge arrow pointing at a distant quest target
    const qtA = this.questTarget();
    if (qtA && qtA.area === this.areaId && this.state === "play" && this.player && !this.questTargetNear(qtA)) {
      const camX = this.camera.x, camY = this.camera.y;
      const sx = qtA.x - camX, sy = qtA.y - camY;
      const off = sx < 60 || sy < 60 || sx > CFG.VIEW_W - 60 || sy > CFG.VIEW_H - 60;
      if (off) {
        const ang = Math.atan2(qtA.y - this.player.y, qtA.x - this.player.x);
        const ex = CFG.VIEW_W / 2 + Math.cos(ang) * (CFG.VIEW_W / 2 - 46);
        const ey = CFG.VIEW_H / 2 + Math.sin(ang) * (CFG.VIEW_H / 2 - 46);
        const ax = Math.max(34, Math.min(CFG.VIEW_W - 34, ex));
        const ay = Math.max(34, Math.min(CFG.VIEW_H - 34, ey));
        const a = 0.5 + Math.sin(this.time * 4) * 0.3;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(ang);
        ctx.fillStyle = `rgba(255,217,74,${a})`;
        ctx.strokeStyle = "rgba(20,16,8,0.7)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(12, 0); ctx.lineTo(-7, -8); ctx.lineTo(-3, 0); ctx.lineTo(-7, 8);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }
  },

  sprites_safe(ctx, fn) { fn(); },

  drawTodTint(ctx) {
    if (this.areaId === "cavern") return;
    const t = this.clock.t;
    let tint = null; // [r, g, b, strength 0..1]
    if (t < 0.05) tint = [212, 226, 255, 1 - t / 0.05];              // crisp cool dawn, fading out
    else if (t < 0.55) return;                                        // bright neutral midday
    else if (t < 0.65) tint = [255, 208, 160, (t - 0.55) / 0.10];    // golden hour ramping in
    else if (t < 0.97) tint = [255, 208, 160, 1];                    // full sunset warmth
    else tint = [212, 226, 255, (t - 0.97) / 0.03];                  // pre-dawn cool
    ctx.save();
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = 0.32 * tint[3];
    ctx.fillStyle = `rgb(${tint[0]},${tint[1]},${tint[2]})`;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    ctx.restore();
  },

  drawLighting(ctx, camX, camY) {
    const off = Game._dark || (Game._dark = document.createElement("canvas"));
    off.width = CFG.VIEW_W; off.height = CFG.VIEW_H;
    const octx = off.getContext("2d");
    octx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    octx.fillStyle = `rgba(8,10,34,${this.ambientDark()})`;
    octx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    octx.globalCompositeOperation = "destination-out";
    const light = (wx, wy, r, flick) => {
      const x = wx - camX, y = wy - camY;
      if (x < -r || y < -r || x > CFG.VIEW_W + r || y > CFG.VIEW_H + r) return;
      const rr = r * (flick ? 1 + Math.sin(this.time * 9 + wx * 0.1) * 0.06 : 1);
      const g = octx.createRadialGradient(x, y, rr * 0.15, x, y, rr);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(0.55, "rgba(0,0,0,0.75)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      octx.fillStyle = g;
      octx.beginPath(); octx.arc(x, y, rr, 0, 7); octx.fill();
    };
    if (this.player) light(this.player.x, this.player.y - 10, 285, false);
    // cavern torches
    for (const tor of this.area.torches) light(World.px(tor.tx), World.px(tor.ty) + 10, 160, true);
    // the Stone Warden burns with ember light — visible through the dark
    const bossL = this.enemies.find((e) => e.type === "golem" && !e.dead);
    if (bossL) light(bossL.x, bossL.y - 24, 150, true);
    // overworld at night: house windows + shrine (radius grows with beacon tier)
    if (this.areaId === "overworld") {
      for (const nl of this.area.nightLights) light(nl.x, nl.y, 120, false);
      if (this.area.shrine) light(World.px(this.area.shrine.tx), this.area.shrine.ty * this.T_HACK() + 16, this.shrineRadius(), true);
    }
    // cinderfall: lava and ember crystals glow through the ash-dark
    for (const lt of this.area.lavaTiles || []) light(World.px(lt.tx), World.px(lt.ty), 95, true);
    for (const ct of this.area.crystalTiles || []) light(World.px(ct.tx), World.px(ct.ty), 80, true);
    for (const bc of this.area.beacons || []) {
      const lit = !!(this.flags.beacons || {})[this.areaId];
      light(World.px(bc.tx), World.px(bc.ty) - 8, lit ? 180 : 54, lit);
    }
    for (const pr of this.projectiles) if (pr.kind === "bolt" || pr.kind === "pbolt") light(pr.x, pr.y, 70, true);
    for (const pk of this.pickups) if (pk.type === "shard") light(pk.x, pk.y, 120, true);
    octx.globalCompositeOperation = "source-over";
    ctx.drawImage(off, 0, 0);
  },
};
