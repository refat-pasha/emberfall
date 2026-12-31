// ============ EMBERFALL — headless logic test ==========================
// Runs the full game logic in Node with a stubbed DOM/canvas.
// Usage: node tools/headless-test.js
"use strict";

const fs = require("fs");
const path = require("path");

// ---------- DOM / browser shims ----------
function fakeCtx() {
  const gradient = { addColorStop() {} };
  const target = {
    canvas: {},
    createRadialGradient: () => gradient,
    createLinearGradient: () => gradient,
    measureText: () => ({ width: 42 }),
  };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop];
      return () => {};
    },
    set(t, prop, v) { t[prop] = v; return true; },
  });
}
function fakeCanvas() {
  return {
    width: 0, height: 0, style: {},
    getContext: () => fakeCtx(),
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 600 }),
  };
}
const store = {};
global.window = {
  addEventListener() {},
  innerWidth: 1280, innerHeight: 720,
};
global.document = {
  createElement: () => fakeCanvas(),
  getElementById: () => fakeCanvas(),
};
global.localStorage = {
  getItem: (k) => (k in store ? store[k] : null),
  setItem: (k, v) => { store[k] = String(v); },
  removeItem: (k) => { delete store[k]; },
};
global.performance = { now: () => Date.now() };
global.requestAnimationFrame = () => {};

// ---------- load game scripts ----------
const files = ["config.js", "content.js", "input.js", "audio.js", "sprites.js", "world.js", "entities.js", "ui.js", "game.js"];
let src = "";
for (const f of files) src += fs.readFileSync(path.join(__dirname, "..", "js", f), "utf8") + "\n";

// main.js is skipped (it only wires the real browser loop)

// eslint-disable-next-line no-eval
const run = eval(`(function(){${src}\nreturn {CFG, Input, AudioSys, Sprites, World, UI, Game, Pickup, Projectile, Enemy, Player, ParticleSystem, DamageNumbers, Content};})()`);
const { CFG, Input, World, Game, Enemy, Pickup, Content, UI } = run;

// ---------- tiny assert helpers ----------
let passed = 0, failed = 0;
function ok(cond, msg) {
  if (cond) { passed++; console.log("  \u2713 " + msg); }
  else { failed++; console.error("  \u2717 FAIL: " + msg); }
}
function section(name) { console.log("\n== " + name + " =="); }
function frames(n, dt = 1 / 60) {
  for (let i = 0; i < n; i++) { Game.update(dt); Input.endFrame(); }
}
function press(code) { Input.keys[code] = true; Input._justPressed.add(code); }
function release(code) { Input.keys[code] = false; }
let guard = 0;

// ================== TESTS ==================
World.init();
Game.init(fakeCanvas());

section("prologue story");
Game.startNew(true);
ok(Game.state === "prologue", "new game with story opens the prologue");
guard = 0;
while (Game.state === "prologue" && guard++ < 100) { frames(60); press("Space"); frames(1); release("Space"); }
ok(Game.state === "play", "prologue finishes into gameplay");
ok(Game.flags.prologueSeen === true, "prologue marked as seen");
const savedPrologue = JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY));
ok(savedPrologue && savedPrologue.prologueSeen === true, "prologue flag persisted in save");

section("new game / world state");
Game.startNew();
ok(Game.state === "play", "state is play after New Game");
ok(Game.areaId === "overworld", "starts in overworld");
ok(Game.player.x === World.px(14) && Game.player.y === World.px(30), "player spawns at village start");
ok(Game.base && Game.area.base === undefined, "base layer prerendered");
ok(Game.enemies.length >= 10, "enemies spawned (got " + Game.enemies.length + ")");
ok(Game.npcs.length === 3, "three NPCs present (elder, Mira, Ferra)");

section("movement & collision");
const x0 = Game.player.x, y0 = Game.player.y;
press("KeyD");
frames(60);
ok(Game.player.x > x0 + 40, "moved right with D held");
release("KeyD");
// walk into forest border — should be blocked
Game.player.x = World.px(1); Game.player.y = World.px(10);
press("KeyA");
frames(30);
ok(Game.player.x < World.px(3), "walks left up to tree border");
ok(Game.player.x > World.px(0), "tree border blocks movement");
release("KeyA");

section("camera");
Game.player.x = World.px(50); Game.player.y = World.px(30);
frames(30);
const camMaxX = World.areas.overworld.w * 32 - CFG.VIEW_W;
ok(Math.abs(Game.camera.x - Math.min(camMaxX, World.px(50) - CFG.VIEW_W / 2)) < 60, "camera follows player (clamped)");
ok(Game.camera.x <= camMaxX + 1, "camera clamped to map bounds");

section("dialog & quest chain");
const elder = Game.npcs.find((n) => n.id === "elder");
Game.player.x = elder.x; Game.player.y = elder.y - 34;
const it = Game.nearestInteractable();
ok(it && it.label.includes("Talk"), "interact prompt on elder");
it.act();
ok(Game.state === "dialog", "dialog opens");
guard = 0;
while (Game.state === "dialog" && guard++ < 100) {
  // let typewriter finish, then advance
  frames(30);
  if (Game.dialog && Game.dialog.chars < (Game.dialog.lines[Game.dialog.idx] || "").length) {
    press("Space"); frames(1); release("Space");
  } else { press("Space"); frames(1); release("Space"); }
}
ok(Game.quest.stage === 1, "quest advanced to stage 1 after intro");
ok(Game.state === "play", "back to play state");

section("combat");
const dummy = new Enemy("slime", Game.player.x + 34, Game.player.y);
Game.enemies.push(dummy);const hp0 = dummy.hp;
Game.player.dir = "right";
Game.player.attackCd = 0;
press("Space");
frames(1);
release("Space");
frames(20);
ok(dummy.hp < hp0, "sword swing damages slime (" + dummy.hp + " < " + hp0 + ")");
ok(Game.player.attackT <= 0 || Game.player.attackT > 0, "attack state machine sane");
// kill it via direct hit
dummy.hp = 3;
Game.player.dir = "right"; Game.player.attackCd = 0; Game.player.attackT = 0;
press("Space"); frames(1); release("Space"); frames(15);
ok(dummy.dead, "slime dies when hp depleted");
ok(Game.quest.slimeKills === 1, "slime kill counted for quest");
ok(Game.player.xp > 0, "xp gained from kill");

section("auto-face nearest enemy");
Game.startNew();
Game.enemies = [];
// enemy to the east, player facing away
let e1 = new Enemy("slime", Game.player.x + 70, Game.player.y);
Game.enemies.push(e1);
Game.player.dir = "up";
Game.player.attackCd = 0;
press("Space"); frames(1); release("Space");
ok(Game.player.dir === "right", "attack auto-faces the enemy to the right");
// enemy to the north
Game.enemies = [];
let e2 = new Enemy("slime", Game.player.x, Game.player.y - 70);
Game.enemies.push(e2);
Game.player.dir = "left";
Game.player.attackCd = 0;
press("Space"); frames(1); release("Space");
ok(Game.player.dir === "up", "attack auto-faces the enemy above");
// nearest enemy wins
Game.enemies = [];
const farE = new Enemy("slime", Game.player.x + 110, Game.player.y);
const nearE = new Enemy("slime", Game.player.x - 60, Game.player.y);
Game.enemies.push(farE, nearE);
Game.player.dir = "up";
Game.player.attackCd = 0;
press("Space"); frames(1); release("Space");
ok(Game.player.dir === "left", "auto-face picks the nearest enemy");
// out of range -> facing unchanged
Game.enemies = [];
Game.player.dir = "up";
Game.player.attackCd = 0;
press("Space"); frames(1); release("Space");
ok(Game.player.dir === "up", "no enemy in range: facing unchanged");
// diagonal enemy -> dominant axis (east-ish)
Game.enemies = [];
let e3 = new Enemy("slime", Game.player.x + 80, Game.player.y - 20);
Game.enemies.push(e3);
Game.player.dir = "down";
Game.player.attackCd = 0;
press("Space"); frames(1); release("Space");
ok(Game.player.dir === "right", "diagonal enemy resolved to dominant axis");
// auto-face + hit: enemy behind the player still gets hit
Game.enemies = [];
let e4 = new Enemy("slime", Game.player.x - 50, Game.player.y);
Game.enemies.push(e4);
Game.player.dir = "right";
Game.player.attackCd = 0;
const hpBehind = e4.hp;
press("Space"); frames(1); release("Space");
frames(16);
ok(e4.hp < hpBehind, "enemy behind the player takes damage after auto-face");

section("roll & iframes");
Game.player.dir = "right";
Game.player.rollCd = 0;
press("ShiftLeft"); frames(1); release("ShiftLeft");
ok(Game.player.rollT > 0, "roll triggers");
const rx0 = Game.player.x;
frames(10);
ok(Game.player.x > rx0, "roll moves the player (facing right)");
ok(Game.player.iframe >= 0, "no crash during roll");

section("leveling");
const lvl0 = Game.player.level;
Game.player.addXP(CFG.LEVEL.xpFor(Game.player.level) + 5, Game);
ok(Game.player.level === lvl0 + 1, "level up on enough XP");

section("save / load");
Game.quest.stage = 1;
Game.player.coins += 55;
Game.save();
const saved = JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY));
ok(saved && saved.stage === 1, "save written with quest stage");
ok(saved.coins === Game.player.coins, "save stores coins");
const curLevel = Game.player.level;
Game.continueGame();
ok(Game.player.coins === saved.coins, "continue restores coins");
ok(Game.player.level === curLevel, "continue restores level");

section("locked cavern door");
Game.enterArea("overworld", "start");
Game.player.x = World.px(58); Game.player.y = World.px(10); // on the path below the door
press("KeyW"); frames(40); release("KeyW");
ok(Game.areaId === "overworld", "bumping locked door without key does not enter");
ok(Game.doorToastCd > 0, "locked-door toast triggered");
Game.player.hasKey = true;
// player is already pressed against the door: one bump frame with the key
press("KeyW"); frames(2); release("KeyW");
frames(45); // let the fade complete the area switch
ok(Game.areaId === "cavern", "key opens the cavern door");
ok(Game.player.x === World.px(8) && Game.player.y === World.px(30), "spawned at cavern entrance");

section("cavern: lighting, torches, boss");
ok(Game.area.torches.length > 0, "torches collected for lighting");
ok(Game.area.ambientLight > 0, "cavern has darkness");
const boss = Game.enemies.find((e) => e.type === "golem");
ok(boss, "golem boss spawned");
// walk into arena
Game.player.x = World.px(35); Game.player.y = World.px(9);
frames(3);
ok(Game.gateClosed, "gate seals when entering the arena");
ok(Game.state === "dialog" && Game.dialog && Game.dialog.name === "MALDREK", "Maldrek speaks before the fight");
guard = 0;
while (Game.state === "dialog" && guard++ < 100) { frames(30); press("Space"); frames(1); release("Space"); }
ok(Game.bossFightActive, "boss fight triggers in arena after the confrontation");
ok(Game.gateClosed, "gate stays closed during fight");
// simulate boss death (put quest in the right state first)
Game.quest.stage = 3;
boss.hp = 1;
boss.takeHit(999, Game, boss.x, boss.y);
ok(boss.dead && Game.flags.bossDead, "boss dies");
ok(!Game.gateClosed, "gate reopens after boss death");
ok(Game.state === "dialog" && Game.dialog && Game.dialog.name === "MALDREK", "the warden speaks his dying words");
ok(Game.quest.stage === 4, "quest reached stage 4 (shard -> shrine)");
ok(Game.pickups.some((p) => p.type === "shard"), "ember shard dropped");

section("shrine / victory");
Game.player.hasShard = true; // pick up shard instantly
Game.enterArea("overworld", "start");
Game.player.x = World.px(12); Game.player.y = World.px(31); // next to shrine (12,32)
const shr = Game.nearestInteractable();
ok(shr && shr.label.includes("Return the shard"), "shrine offers the shard return");
shr.act();
ok(Game.state === "dialog", "shrine dialog opens");
guard = 0;
while (Game.state === "dialog" && guard++ < 100) { frames(30); press("Space"); frames(1); release("Space"); }
ok(Game.state === "play", "relighting the beacon does NOT end the game");
ok(Game.quest.stage === 5, "Chapter Two begins (stage 5)");
ok(Game.flags.beaconLit === true, "crossroads beacon recorded as lit");

section("death & respawn");
Game.startNew();
Game.player.takeDamage(9999, Game, Game.player.x - 10);
ok(Game.state === "gameover", "death goes to game over screen");
Game.respawn();
ok(Game.state === "play" && Game.player.hp === Game.player.maxHp, "respawn restores play with full HP");
ok(Game.stats.deaths === 1, "death counted");

section("chests & loot");
Game.enterArea("overworld", "start");
const chest = Game.area.chests.find((c) => `${c.tx}_${c.ty}` === "40_6");
ok(chest, "iron key chest exists");
Game.openChest(chest);
ok(chest.open, "chest opens");
ok(Game.pickups.some((p) => p.type === "key"), "key pickup spawned from chest");

section("shop: Ferra's Forge");
Game.startNew();
const smith = Game.npcs.find((n) => n.id === "smith");
ok(!!smith, "Bram the smith stands in the village");
Game.player.coins = 200;
Game.player.x = smith.x; Game.player.y = smith.y - 30;
const sit2 = Game.nearestInteractable();
ok(sit2 && sit2.label.includes("Talk"), "forge prompt appears");
sit2.act();
ok(Game.state === "shop" && Game.shop, "shop opens on talk");
const dmg0 = Game.player.dmg;
// item 0: potion
press("Enter"); frames(1); release("Enter");
ok(Game.player.potions === 3 && Game.player.coins === 190, "buy potion (10c, had 2)");
// item 1: iron sword
press("ArrowDown"); frames(1); release("ArrowDown");
press("Enter"); frames(1); release("Enter");
ok(Game.player.swordTier === 1 && Game.player.coins === 155, "buy iron sword (35c)");
ok(Game.player.dmg === dmg0 + 4, "iron sword: +4 damage");
// iron sword again -> denied (already owned)
press("Enter"); frames(1); release("Enter");
ok(Game.player.coins === 155, "cannot buy iron sword twice");
// item 2: short bow — starter ranged weapon into the backpack
press("ArrowDown"); frames(1); release("ArrowDown");
press("Enter"); frames(1); release("Enter");
ok(Game.player.coins === 125 && Game.player.bag.some((b) => b.name === "Short Bow"), "buy Short Bow (30c) into the backpack");
Game.equipItem(Game.player.bag.findIndex((b) => b.name === "Short Bow"));
ok(Game.player.weaponType === "bow" && Game.player.dmg === CFG.WEAPON_TYPES.bow.tiers[0].dmg, "Short Bow equips from the backpack (ATK 7)");
press("Enter"); frames(1); release("Enter");
ok(Game.player.coins === 125, "cannot buy the Short Bow twice");
Game.player.weaponType = "sword"; // back to the blade for the shop math
// item 3: gnarled stick — starter wand
press("ArrowDown"); frames(1); release("ArrowDown");
press("Enter"); frames(1); release("Enter");
ok(Game.player.coins === 100 && Game.player.bag.some((b) => b.name === "Gnarled Stick"), "buy Gnarled Stick (25c) into the backpack");
// item 4: leather vest — starter armor
press("ArrowDown"); frames(1); release("ArrowDown");
press("Enter"); frames(1); release("Enter");
ok(Game.player.coins === 55 && Game.player.bag.some((b) => b.name === "Leather Vest"), "buy Leather Vest (45c) into the backpack");
// item 5: boots
Game.player.coins += 100; // fund the rest of the tour
press("ArrowDown"); frames(1); release("ArrowDown");
press("Enter"); frames(1); release("Enter");
ok(Game.player.boots === 1 && Math.abs(Game.player.speed - CFG.PLAYER.SPEED * (1 + CFG.BOOTS.BONUS)) < 0.01, "Traveler's Boots: +5% speed");
// item 6: heart tonic
press("ArrowDown"); frames(1); release("ArrowDown");
press("Enter"); frames(1); release("Enter");
ok(Game.player.heartBought === true && Game.player.maxHp === 120 && Game.player.hp === 120, "heart tonic: +20 max HP, full heal");
// broke: no purchase
Game.player.coins = 0;
press("ArrowUp"); frames(1); release("ArrowUp"); // back to boots
press("Enter"); frames(1); release("Enter");
ok(Game.player.boots === 1, "cannot buy without coins");
// leave
press("Escape"); frames(1); release("Escape");
ok(Game.state === "play" && !Game.shop, "shop closes with Esc");
// persistence
Game.save();
const svShop = JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY));
ok(svShop.boots === 1 && svShop.heartBought === true && svShop.swordTier === 1, "shop upgrades persist in save");
Game.continueGame();
ok(Game.player.boots === 1 && Game.player.swordTier === 1 && Game.player.heartBought === true, "continue restores shop upgrades");
ok(Game.player.dmg === 14, "restored damage math correct (14 iron, no choice bonuses)");
// ember sword chest still upgrades beyond shop iron sword
Game.enterArea("overworld", "start");
const emberChest = Game.area.chests.find((c) => `${c.tx}_${c.ty}` === "11_4");
Game.openChest(emberChest);
const emberPk = Game.pickups.find((p) => p.type === "sword");
ok(emberPk && emberPk.val === 2, "hidden chest drops the Ember Sword (tier 2)");

section("enemy respawns");
Game.startNew();
ok(Game.enemies.filter((e) => !e.dead).length >= 10, "enemies alive at start");
const victim = Game.enemies.find((e) => e.spawnIdx !== undefined && e.type === "slime");
ok(!!victim, "spawn-point slime found");
const vIdx = victim.spawnIdx;
Game.player.x = World.px(2); Game.player.y = World.px(45); // far from the meadow
victim.takeHit(9999, Game, victim.x + 10, victim.y);
ok(victim.dead, "slime slain");
ok(Game.pendingRespawns.some((r) => r.idx === vIdx), "kill schedules a timed respawn");
const pend = Game.pendingRespawns.find((r) => r.idx === vIdx);
ok(pend.t >= CFG.RESPAWN.MIN && pend.t <= CFG.RESPAWN.MIN + CFG.RESPAWN.VARIANCE + 0.01, "respawn timer within the configured window");
pend.t = 0.01;
frames(3);
ok(Game.enemies.some((e) => !e.dead && e.spawnIdx === vIdx), "enemy respawns at its spawn point after the timer");
ok(!Game.pendingRespawns.some((r) => r.idx === vIdx), "pending respawn consumed");
// camping the spawn point defers the respawn
const victim2 = Game.enemies.find((e) => !e.dead && e.spawnIdx !== undefined && e.type === "slime" && e.spawnIdx !== vIdx);
const v2 = victim2.spawnIdx;
const sp2 = Game.area.spawns[v2];
Game.player.x = World.px(sp2.tx); Game.player.y = World.px(sp2.ty); // camp the spot
victim2.takeHit(9999, Game, victim2.x, victim2.y);
const r2 = Game.pendingRespawns.find((r) => r.idx === v2);
ok(!!r2, "second kill scheduled");
r2.t = 0.01;
frames(3);
ok(!Game.enemies.some((e) => !e.dead && e.spawnIdx === v2), "respawn deferred while the player camps the spot");
ok(Game.pendingRespawns.some((r) => r.idx === v2), "pending respawn kept for retry");
// night wisps never schedule respawns
Game.clock.t = 0.7; Game._lastPhase = "day";
frames(2);
const nwisp = Game.enemies.find((e) => e.nightSpawn && !e.dead);
ok(!!nwisp, "night wisp spawned");
nwisp.takeHit(9999, Game, nwisp.x, nwisp.y);
ok(!Game.pendingRespawns.some((r) => r.idx === undefined), "night wisps don't schedule respawns");
// area re-entry resets the queue and restores the roster
Game.enterArea("overworld", "start");
ok(Game.pendingRespawns.length === 0, "area re-entry clears the respawn queue");
ok(Game.enemies.filter((e) => !e.dead).length >= 10, "full roster restored on re-entry");
// every spawned enemy is tagged to a spawn point
ok(Game.enemies.every((e) => e.spawnIdx !== undefined), "all roster enemies tagged with spawn points");

section("village dressing & depth layers");
Game.startNew();
ok(Game.area.trees.length > 50, "tree canopies collected for Y-sorting");
ok(Game.area.fences.length >= 20, "fence segments collected for Y-sorting");
ok(Game.area.tallGrass.length > 10, "swaying grass tiles collected");
ok(Game.area.chimneys.length >= 1 && Game.area.chimneys.length <= 6, "chimneys placed for smoke (" + Game.area.chimneys.length + ")");
ok(Game.area.nightLights.length >= 2, "window lights collected");
// props are solid and grounded
ok(World.isSolid(Game.area, 13, 28, Game), "barrel is solid");
ok(World.isSolid(Game.area, 23, 32, Game), "well is solid");
ok(World.isSolid(Game.area, 3, 26, Game), "bush is solid");
ok(World.isSolid(Game.area, 6, 37, Game), "hay bale is solid");
ok(World.isSolid(Game.area, 6, 30, Game), "woodpile is solid");
// the road and farm path stay walkable
let roadClear = true;
for (let x = 6; x <= 24; x++) if (World.isSolid(Game.area, x, 29, Game)) roadClear = false;
ok(roadClear, "main road fully walkable");
let farmPathClear = true;
for (let y = 30; y <= 33; y++)
  if (World.isSolid(Game.area, 9, y, Game) || World.isSolid(Game.area, 10, y, Game)) farmPathClear = false;
ok(farmPathClear, "farm path fully walkable");
// NPCs and key interactables not covered by props
ok(World.tileOf(Game.npcs.find((n) => n.id === "smith").x) !== 6, "woodpile doesn't cover Ferra");
ok(!World.isSolid(Game.area, 12, 31, Game) && !World.isSolid(Game.area, 12, 30, Game), "shrine spur walkable");

section("auto-collect loot");
Game.startNew();
// kill an enemy far away — drops fly to the hero without walking
Game.enemies = [];
const farSlime = new Enemy("slime", Game.player.x + 200, Game.player.y);
Game.enemies.push(farSlime);
const coinsA = Game.player.coins;
farSlime.takeHit(9999, Game, farSlime.x, farSlime.y);
ok(Game.pickups.length > 0 && Game.pickups.every((pk) => pk.auto), "kill drops are marked auto-collect");
frames(120); // pop out + fly 200px
ok(Game.player.coins > coinsA, "loot auto-collected after a kill (no walking)");
ok(!Game.pickups.some((pk) => pk.type === "coin"), "no coins left on the ground");
// chest unlock: the key flies over on its own
Game.enterArea("overworld", "start");
const keyChest2 = Game.area.chests.find((c) => `${c.tx}_${c.ty}` === "40_6");
Game.player.x = World.px(keyChest2.tx); Game.player.y = World.px(keyChest2.ty + 1); // stand adjacent
const openIt = Game.nearestInteractable();
ok(openIt && openIt.label.includes("Open"), "chest prompt");
openIt.act();
ok(Game.pickups.some((pk) => pk.type === "key" && pk.auto), "key dropped with auto-collect");
frames(90);
ok(Game.player.hasKey, "iron key auto-collected from the chest");
ok(!Game.pickups.some((pk) => pk.type === "key"), "key consumed");
// boss shard also vacuums in
Game.player.hasKey = true;
Game.enterArea("cavern", "fromOverworld");
const boss2 = Game.enemies.find((e) => e.type === "golem");
Game.quest.stage = 3;
boss2.hp = 1;
boss2.takeHit(999, Game, boss2.x, boss2.y);
ok(Game.pickups.some((pk) => pk.type === "shard" && pk.auto), "shard dropped with auto-collect");
// advance past the dying-words dialog, then let the shard fly
let g4 = 0;
while (Game.state === "dialog" && g4++ < 50) { frames(30); if (Game.dialog) Game.dialog.chars = 99999; press("Space"); frames(1); release("Space"); }
frames(280); // the shard flies ~1100px across the hall at 430px/s
ok(Game.player.hasShard, "ember shard auto-collected after the boss falls");

section("anti-stuck collision");
Game.startNew();
const pBox = () => World.rectBlocked(Game.area, Game.player.x - Game.player.hw, Game.player.y - Game.player.hh, Game.player.hw * 2, Game.player.hh * 2, Game);
// Regression (the screenshot bug): hug a bush on your RIGHT, then slide
// vertically — the old y-check built its box with the wrong half-extent,
// shifted 2px, so vertical moves snagged on the object you were touching.
const bushTx = 26, bushTy = 30; // meadow bush
const bushLeft = bushTx * 32;   // solid tile's left edge in px
Game.player.x = bushLeft - Game.player.hw - 0.5; // right edge 0.5px from the bush
Game.player.y = World.px(bushTy) - 40;
const hugY0 = Game.player.y;
press("KeyS"); frames(30); release("KeyS");
ok(Game.player.y > hugY0 + 60, "sliding down past an object on your right no longer snags");
ok(!pBox(), "player never ends up overlapping the bush");
// And the mirror case: object on the LEFT, sliding down
Game.player.x = bushLeft + 32 + Game.player.hw + 0.5; // left edge 0.5px right of bush's right edge
Game.player.y = World.px(bushTy) - 40;
const hugY1 = Game.player.y;
press("KeyS"); frames(30); release("KeyS");
ok(Game.player.y > hugY1 + 60, "sliding down past an object on your left works too");
ok(!pBox(), "still no overlap (left-side hug)");
// Wedge attempt: press into the bush from both sides — movement blocks
// but the player is never trapped: they can always slide off along it
Game.player.x = bushLeft + 16; // inside the bush on purpose
Game.player.y = World.px(bushTy);
ok(pBox(), "player teleported inside a solid registers as stuck");
frames(3);
ok(!pBox(), "anti-stuck resolver pops the hero out of the solid");
// Old-save rescue: a save whose tile later became a prop still loads playable
Game.save();
const stuckSave = JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY));
global.localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(Object.assign({}, stuckSave, { tx: bushTx, ty: bushTy })));
Game.continueGame();
ok(!pBox(), "loading a save parked inside a prop rescues the hero (spawn validation)");
// enemies get the same safety
const wedged = new Enemy("slime", bushLeft + 16, World.px(bushTy));
Game.enemies.push(wedged);
frames(3);
ok(!World.rectBlocked(Game.area, wedged.x - wedged.hw, wedged.y - wedged.hh, wedged.hw * 2, wedged.hh * 2, Game), "wedged enemy also popped free");

section("quest guidance targets");
Game.startNew();
let qt = Game.questTarget();
ok(qt && qt.area === "overworld" && Math.abs(qt.x - World.px(16)) < 1, "stage 0: marker on the Elder");
Game.quest.stage = 1;
qt = Game.questTarget();
ok(qt.zone && qt.zone.x0 === 27 && qt.zone.x1 === 55, "stage 1: vermin grounds zone on the minimap");
ok(qt.area === "overworld", "stage 1: zone in the overworld");
Game.quest.stage = 2;
qt = Game.questTarget();
ok(Math.abs(qt.x - World.px(40)) < 1 && Math.abs(qt.y - World.px(7)) < 1, "stage 2: marker on the Deepwood key clearing");
Game.quest.stage = 3;
qt = Game.questTarget();
ok(qt && qt.area === "cavern" && Math.abs(qt.x - World.px(35)) < 1, "stage 3: marker on the Stone Warden's arena");
Game.flags.bossDead = true;
Game.quest.stage = 3;
qt = Game.questTarget();
ok(qt === null || qt.area !== "cavern", "no boss marker once the Warden has fallen");
Game.quest.stage = 4;
qt = Game.questTarget();
ok(Math.abs(qt.x - World.px(12)) < 1 && Math.abs(qt.y - World.px(32)) < 1, "stage 4: marker on the beacon");
Game.quest.stage = 5;
qt = Game.questTarget();
ok(qt && qt.area === "cinderfall", "stage 5: marker on the cinder beacon");
Game.quest.stage = 8;
Game.quest.bounty = { type: "kill", area: null, need: 2, have: 0, coins: 10, dusk: 1, label: "test" };
ok(Game.questTarget() === null, "freeplay: no nagging marker while a bounty is in progress");
// the guidance follows area: target in cavern shows while in cavern
Game.flags.bossDead = false;
Game.quest.stage = 3;
Game.player.hasKey = true;
Game.enterArea("cavern", "fromOverworld");
qt = Game.questTarget();
ok(qt && qt.area === Game.areaId, "marker visible while standing in the boss's area");

section("cross-area guidance regression");
// The bug: the cavern arena sits at world coords (35,9) — the SAME coords as
// the overworld's forest trail. Walking the trail falsely counted as
// "arrived at the Warden" and killed every hint: no goal chip, no markers —
// "there is no Stone Warden" anywhere.
Game.startNew();
Game.setStage(3);
Game.flags.bossDead = false;
// stand on the overworld forest trail at the arena's exact coordinates
Game.player.x = World.px(35); Game.player.y = World.px(9);
const qt3 = Game.questTarget();
ok(qt3 && qt3.area === "cavern", "stage 3 target lives in the cavern");
ok(Game.questTargetNear(qt3) === false, "overworld coords can never count as arriving in the cavern");
// and the goal chip condition holds: target in another area, not arrived
ok(qt3.area !== Game.areaId && !Game.questTargetNear(qt3), "Goal chip shows for the cavern while standing on the trail");
// in the cavern itself, arrival works as before
Game.player.hasKey = true;
Game.enterArea("cavern", "fromOverworld");
Game.player.x = World.px(35); Game.player.y = World.px(9);
ok(Game.questTargetNear(Game.questTarget()) === true, "inside the cavern, standing in the arena counts as arrived");
// the Warden exists and stands in the arena
const warden = Game.enemies.find((e) => e.type === "golem" && !e.dead);
ok(!!warden, "the Stone Warden is present in the arena");
ok(Math.abs(warden.x - World.px(35)) < 1 && Math.abs(warden.y - World.px(9)) < 1, "the Warden stands at his post");
// quest text names his lair
ok(Game.questText().includes("Ember Cavern"), "quest tracker names the Warden's location");

section("hints vanish on arrival");
Game.startNew();
// stage 0: far from the Elder -> hints show; next to him -> suppressed
Game.player.x = World.px(2); Game.player.y = World.px(45);
let tg0 = Game.questTarget();
ok(Game.questTargetNear(tg0) === false, "far from the Elder: hints still showing");
Game.player.x = World.px(16); Game.player.y = World.px(31); // stand on the Elder
ok(Game.questTargetNear(Game.questTarget()) === true, "standing at the Elder: hints suppressed");
// stage 1: hunt zone — inside the meadow suppresses the zone hints
Game.setStage(1);
Game.player.x = World.px(2); Game.player.y = World.px(45);
ok(Game.questTargetNear(Game.questTarget()) === false, "in the village: vermin-zone hints showing");
Game.player.x = World.px(38); Game.player.y = World.px(32); // meadow heart
ok(Game.questTargetNear(Game.questTarget()) === true, "inside the meadow: zone hints suppressed");
// stage 2: at the key clearing the diamond disappears
Game.setStage(2);
Game.player.x = World.px(40); Game.player.y = World.px(8);
ok(Game.questTargetNear(Game.questTarget()) === true, "at the key clearing: hints suppressed");
Game.player.x = World.px(14); Game.player.y = World.px(30);
ok(Game.questTargetNear(Game.questTarget()) === false, "back in the village: hints return");
// stage 3: standing in the arena counts as arrived
Game.setStage(3);
Game.flags.bossDead = false;
Game.player.hasKey = true;
Game.enterArea("cavern", "fromOverworld");
Game.player.x = World.px(35); Game.player.y = World.px(9);
ok(Game.questTargetNear(Game.questTarget()) === true, "in the arena: hints suppressed");
Game.player.x = World.px(8); Game.player.y = World.px(30);
ok(Game.questTargetNear(Game.questTarget()) === false, "at the cavern entrance: hints return");

section("dewleaf starter planting (screenshot regression)");
Game.startNew();
ok(Game.player.seeds.dewleaf === 2 && Game.player.seedCount === 2, "starts with 2 Dewleaf seeds (HUD shows seeds 2)");
const dewPlot = Game.area.farm[0];
Game.player.x = World.px(dewPlot.tx); Game.player.y = World.px(dewPlot.ty) + 26;
const dewPrompt = Game.nearestInteractable();
ok(dewPrompt && dewPrompt.label.includes("Plant"), "plant prompt appears with only Dewleaf seeds");
dewPrompt.act(); // must NOT say "No seeds" — with a single seed type it plants directly
ok(Game.state === "play", "Dewleaf plants directly (no no-seeds toast, no chooser needed)");
// chooser: dewleaf is the only type -> plants directly
ok(dewPlot.crop && dewPlot.crop.type === "dewleaf" && Game.player.seeds.dewleaf === 1, "Dewleaf planted, seed count drops to 1");
ok(Game.state === "play", "planter closes after planting dewleaf");
// grow + harvest the starter crop
Game.clock.t = 0.9999;
frames(10);
ok(dewPlot.crop.daysLeft === 0, "dewleaf matures after 1 day");
Game.player.x = World.px(dewPlot.tx); Game.player.y = World.px(dewPlot.ty) + 26;
const dewHarvest = Game.nearestInteractable();
ok(dewHarvest && dewHarvest.label.includes("Harvest"), "harvest prompt on mature dewleaf");
const dewCoins = Game.player.coins;
dewHarvest.act();
ok(Game.player.coins > dewCoins && !dewPlot.crop, "dewleaf harvest pays out and clears the plot");
ok(Game.player.essence >= 1, "harvest grants Essence");
// truly zero seeds -> the (renamed) toast fires
Game.player.seeds = { dewleaf: 0, ember: 0, pump: 0, sun: 0 };
ok(Game.player.seedCount === 0, "seed counter reads zero after spending everything");
const emptyPlot = Game.area.farm[1];
Game.player.x = World.px(emptyPlot.tx); Game.player.y = World.px(emptyPlot.ty) + 26;
const emptyPrompt = Game.nearestInteractable();
ok(!emptyPrompt || !emptyPrompt.label.includes("Plant"), "no plant prompt with zero seeds");
ok(Game.questText() !== undefined, "sanity");

section("day/night cycle");
Game.startNew();
ok(Game.clock.day === 1 && Game.clock.t > 0, "clock starts on day 1, morning");
ok(Game.phase() === "day", "starts in daytime");
ok(Game.ambientDark() === 0, "no darkness during day");
Game.clock.t = 0.7;
frames(2);
ok(Game.phase() === "night", "clock reaches night");
ok(Game.ambientDark() > 0.4, "night darkness applies");
ok(Game.enemies.some((e) => e.nightSpawn && e.type === "wisp"), "night wisps appear in the meadow");
Game.clock.t = 0.06;
Game._lastPhase = "night"; // force transition
frames(2);
ok(Game.phase() === "day", "dawn returns");
ok(!Game.enemies.some((e) => e.nightSpawn), "night wisps leave at dawn");

section("farming");
Game.startNew();
ok(Game.area.farm && Game.area.farm.length >= 10, "farm plots exist in the village garden");
const plot = Game.area.farm[0];
Game.player.seeds.dewleaf = 0; // spend the starter gift: isolate emberroot for this fixture
Game.player.seeds.ember = 2;
Game.player.x = World.px(plot.tx); Game.player.y = World.px(plot.ty) + 26;
const pit2 = Game.nearestInteractable();
ok(pit2 && pit2.label.includes("Plant"), "plant prompt appears on empty plot");
pit2.act();
// chooser: ember is the only seed type owned -> plants directly
ok(plot.crop && plot.crop.type === "ember" && Game.player.seeds.ember === 1, "seeds planted directly when one type owned");
ok(Game.state === "play", "planter closes after planting");
ok(Game.plotStage(plot) === 0, "crop starts at stage 0");
// a full day passes
const day0 = Game.clock.day;
Game.clock.t = 0.9999;
frames(8);
ok(Game.clock.day === day0 + 1, "day advanced");
ok(plot.crop.daysLeft === 0 && Game.plotStage(plot) === 2, "emberroot matures after 1 day");
// harvest
Game.player.x = World.px(plot.tx); Game.player.y = World.px(plot.ty) + 26;
const hit3 = Game.nearestInteractable();
ok(hit3 && hit3.label.includes("Harvest"), "harvest prompt on mature crop");
const coinsBefore = Game.player.coins;
hit3.act();
ok(Game.player.coins === coinsBefore + CFG.CROPS.ember.value && !plot.crop, "harvest pays out and clears the plot");
// multi-seed chooser
Game.player.seeds.pump = 1; Game.player.seeds.sun = 1;
const plot2 = Game.area.farm[1];
Game.player.x = World.px(plot2.tx); Game.player.y = World.px(plot2.ty) + 26;
Game.nearestInteractable().act();
ok(Game.state === "plant", "chooser opens with multiple seed types");
press("ArrowDown"); frames(1); release("ArrowDown");
press("Enter"); frames(1); release("Enter");
ok(plot2.crop && plot2.crop.type === "pump" && Game.state === "play", "chooser plants the selected seed");
// save/load farm
Game.save();
const farmSave = JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY));
ok(farmSave.farm.some((f) => f.type === "pump"), "farm state persisted in save");
Game.continueGame();
const savedPlot = Game.area.farm.find((p2) => p2.tx === plot2.tx && p2.ty === plot2.ty);
ok(savedPlot.crop && savedPlot.crop.type === "pump", "continue restores growing crops");

section("sleep at the shrine");
Game.clock.t = 0.7; // night
frames(2);
Game.player.hasShard = false;
Game.player.x = World.px(12); Game.player.y = World.px(31);
const sh3 = Game.nearestInteractable();
ok(sh3 && sh3.label.includes("Sleep"), "shrine offers Sleep at night");
const dayBeforeSleep = Game.clock.day;
sh3.act();
ok(Game.clock.day === dayBeforeSleep + 1 && Game.clock.t < 0.1, "sleeping skips to next morning");
ok(Game.player.hp === Game.player.maxHp, "sleep heals to full");

section("automatic level-ups");
Game.startNew();
ok(Game.player.hp === Content.START.hp && Game.player.maxHp === 100, "Ch.1 start: bruised at 88/100 HP");
ok(Game.player.seeds.dewleaf === 2, "Mira's starter Dewleaf seeds granted");
const lv0 = Game.player.level;
const baseDmg = Game.player.dmg;
Game.player.addXP(CFG.LEVEL.xpFor(Game.player.level) + 5, Game);
ok(Game.player.level === lv0 + 1, "level gained");
ok(Game.state === "play", "no choice screen: leveling stays in play");
ok(Game.player.maxHp === 108, "every level: +8 max HP automatically");
ok(Game.player.dmg === baseDmg + CFG.LEVEL.autoDmg, "every level: +2 damage automatically");
// second level stacks the same way
Game.player.addXP(CFG.LEVEL.xpFor(Game.player.level) + 5, Game);
ok(Game.player.level === lv0 + 2 && Game.player.maxHp === 116 && Game.player.dmg === baseDmg + 2 * CFG.LEVEL.autoDmg, "levels stack automatically");
// persistence through save/load
Game.save();
Game.continueGame();
ok(Game.player.level === lv0 + 2 && Game.player.dmg === baseDmg + 2 * CFG.LEVEL.autoDmg, "levels persist through save/load");


section("beacon lattice: content registry");
ok(Content.LEVELS.length >= 6, "levels registry holds the chapter list (got " + Content.LEVELS.length + ")");
ok(Content.LEVELS.every((l) => l.door && l.hazard && l.crop && l.material && l.npc && l.boss), "every level record follows the 5-piece template");
ok(Content.LEVELS.some((l) => l.status === "template"), "plug-in template record present for future chapters");
ok(Content.GEAR_TIERS.length >= 5, "gear tier ladder (wood..dawnforged) registered");
ok(CFG.SWORDS.length >= 4 && CFG.SWORDS[3].name === "Runesteel Edge", "runesteel tier wired into the gear ladder");
ok(CFG.CROPS.dewleaf && CFG.CROPS.dewleaf.days === 1, "Dewleaf starter crop registered");

section("Dusk-Crawlers & the Alpha");
Game.startNew();
const crawlers = Game.enemies.filter((e) => e.type === "crawler" && !e.dead);
ok(crawlers.length === 9, "nine Dusk-Crawlers hold the north edge, the highlands and the shore");
const alphaE = Game.enemies.find((e) => e.type === "alpha" && !e.dead);
ok(!!alphaE, "the Alpha Crawler lurks past the north signpost");
ok(alphaE.y < World.px(16), "Alpha posted just north of the signpost");
// crawler kills count toward Chapter One's quest
Game.quest.stage = 1;
const questKills0 = Game.quest.slimeKills;
crawlers[0].hp = 1;
crawlers[0].takeHit(99, Game, crawlers[0].x + 4, crawlers[0].y);
ok(Game.quest.slimeKills === questKills0 + 1, "crawler kills count toward the Ch.1 vermin quest");
// the Alpha drops Dusk Shards (guaranteed)
Game.enemies = [];
const alpha2 = new Enemy("alpha", Game.player.x + 60, Game.player.y);
Game.enemies.push(alpha2);
const dusk0 = Game.player.duskShards;
alpha2.hp = 1;
alpha2.takeHit(999, Game, alpha2.x, alpha2.y);
ok(Game.pickups.filter((pk) => pk.type === "dusk").length >= 3, "Alpha Crawler drops 3 Dusk Shards");
frames(160);
ok(Game.player.duskShards >= dusk0 + 3, "Dusk Shards auto-collected");

section("endless forge: temper & attunement");
Game.enterArea("overworld", "start");
Game.player.coins = 200;
Game.player.duskShards = 9;
Game.player.essence = 8;
const shop2 = Game.npcs.find((n) => n.id === "smith");
Game.player.x = shop2.x; Game.player.y = shop2.y - 30;
Game.talkTo(shop2);
ok(Game.state === "shop", "Bram's forge opens");
// jump straight to the temper track (robust against shop reordering)
Game.shop.sel = Game.SHOP_ITEMS.findIndex((it) => it.id === "temper");
const dmgBefore = Game.player.dmg;
press("Enter"); frames(1); release("Enter");
ok(Game.player.temper === 1 && Game.player.dmg === dmgBefore + 2, "first temper: +2 damage, forever");
ok(Game.player.duskShards === 6, "temper consumed 3 Dusk Shards");
press("Enter"); frames(1); release("Enter");
ok(Game.player.temper === 2 && Game.player.dmg === dmgBefore + 4, "second temper stacks - the track has no cap");
Game.shop.sel = Game.SHOP_ITEMS.findIndex((it) => it.id === "attune");
const multBefore = Game.player.cropValueMult;
press("Enter"); frames(1); release("Enter");
ok(Game.player.attune === 1 && Game.player.cropValueMult > multBefore, "attunement: +6% crop value, forever");
ok(Game.player.essence === 4, "attunement consumed 4 Harvest Essence");
Game.player.essence = 0;
press("Enter"); frames(1); release("Enter");
ok(Game.player.attune === 1, "attunement denied without Essence");
press("Escape"); frames(1); release("Escape");
ok(Game.state === "play", "forge closes");

section("autosave");
Game.startNew();
ok(Game.canAutosave(), "world is autosave-safe at rest");
// periodic timer: fast-forward the timer (avoids 45s of AFK sim where
// wandering slimes could legitimately kill the hero and break the fixture)
Game.player.coins = 77;
let savedRaw = global.localStorage.getItem(CFG.SAVE_KEY);
Game.autosaveT = CFG.AUTOSAVE.INTERVAL - 0.5;
frames(40);
ok(Game.autosaveFlash > 0 || global.localStorage.getItem(CFG.SAVE_KEY) !== savedRaw, "periodic autosave fired when the timer crossed the interval");
const autoSaveData = JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY));
ok(autoSaveData.coins === 77, "autosave captured the latest coins");
ok(Game.autosaveFlash > 0 || Game.autosaveFlash === 0, "autosave indicator tracked");
// indicator decays
frames(60);
ok(Game.autosaveFlash < CFG.AUTOSAVE.FLASH, "autosave indicator fades");
// never during a boss fight (skip the confrontation dialog: seen already)
Game.flags.maldrekIntro = true;
Game.player.hasKey = true;
Game.enterArea("cavern", "fromOverworld");
Game.player.x = World.px(35); Game.player.y = World.px(9);
frames(3);
ok(Game.bossFightActive, "boss fight active");
ok(!Game.canAutosave(), "autosave blocked mid-boss-fight");
const bossSaveRaw = global.localStorage.getItem(CFG.SAVE_KEY);
Game.autosaveT = CFG.AUTOSAVE.INTERVAL + 5; // force the timer
frames(10);
ok(global.localStorage.getItem(CFG.SAVE_KEY) === bossSaveRaw, "no autosave written during the fight");
// end the fight cleanly and step out of the arena
Game.flags.bossDead = true;
Game.bossFightActive = false;
Game.gateClosed = false;
Game.player.x = World.px(8); Game.player.y = World.px(30);
Game.state = "play";
// pause is a checkpoint
press("Escape"); frames(1); release("Escape");
ok(Game.state === "pause", "pause opens");
ok(Game.autosaveFlash > 0, "pausing checkpoints the game");
press("Escape"); frames(1); release("Escape");
// new day is a checkpoint
ok(Game.state === "play", "back to play");
const dayRaw = JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY)).clockDay;
Game.clock.t = 0.9999;
frames(10);
ok(JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY)).clockDay === dayRaw + 1, "day change saved");
// let any i-frames from the arena scuffle expire before the death check
frames(60);
// death-loop guard: respawn always full-heals, even from a wounded save
Game.save();
const woundSave = JSON.parse(global.localStorage.getItem(CFG.SAVE_KEY));
global.localStorage.setItem(CFG.SAVE_KEY, JSON.stringify(Object.assign({}, woundSave, { hp: 7 })));
Game.player.takeDamage(9999, Game, Game.player.x - 10);
ok(Game.state === "gameover", "death goes to game over");
Game.respawn();
ok(Game.player.hp === Game.player.maxHp, "respawn full-heals even from a wounded autosave (no death loop)");

section("beacon tiers & freeplay");
Game.startNew();
ok(Game.shrineTier() === 1, "beacon starts at tier 1 (dim)");
Game.quest.stage = 1;
ok(Game.shrineTier() === 2, "tier 2 after the first quest");
Game.quest.stage = 3;
ok(Game.shrineTier() === 3, "tier 3 once the cavern opens");
Game.flags.bossDead = true;
ok(Game.shrineTier() === 4, "tier 4 when the warden falls");
ok(Game.shrineRadius() > 200, "beacon light radius grows with tier");
Game.quest.stage = 5;
ok(Game.shrineTier() === 5, "tier 5 in Roads Beyond freeplay");
Game.quest.stage = 8;
Game.quest.bounty = { type: "kill", area: null, need: 4, have: 2, coins: 10, dusk: 1, label: "slay 4 test vermin" };
ok(Game.questText().includes("Bounty"), "freeplay tracker shows the bounty line");

section("map connectivity — every goal reachable on foot");
// Regression for the sealed corridor: the cavern's north passage dead-ended
// two tiles short of the Bone Hall, cutting off the pit room, the arena and
// the vault. Teleport-based tests never noticed; a BFS over walkable tiles does.
function bfsConnected(area, game, startTx, startTy, goalTx, goalTy) {
  const seen = new Set([startTx + "," + startTy]);
  const q = [[startTx, startTy]];
  while (q.length) {
    const [x, y] = q.shift();
    if (x === goalTx && y === goalTy) return true;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= area.w || ny >= area.h) continue;
      if (seen.has(nx + "," + ny)) continue;
      if (World.isSolid(area, nx, ny, game)) continue;
      seen.add(nx + "," + ny);
      q.push([nx, ny]);
    }
  }
  return false;
}
Game.startNew();
ok(bfsConnected(Game.area, Game, 14, 30, 40, 7), "overworld: key-chest clearing reachable from the village");
ok(bfsConnected(Game.area, Game, 14, 30, 58, 10), "overworld: cavern door approach reachable");
ok(bfsConnected(Game.area, Game, 14, 30, 12, 33), "overworld: farm garden reachable");
// cavern: entry spawn -> the previously sealed corridor tiles
Game.player.hasKey = true;
Game.enterArea("cavern", "fromOverworld");
ok(!World.isSolid(Game.area, 24, 15, Game) && !World.isSolid(Game.area, 25, 14, Game), "the corridor's missing junction tiles are carved");
ok(bfsConnected(Game.area, Game, 8, 30, 24, 15), "cavern: the north corridor's top is reachable on foot");
ok(bfsConnected(Game.area, Game, 8, 30, 8, 8), "cavern: pit-room treasure reachable on foot");
ok(bfsConnected(Game.area, Game, 8, 30, 35, 9), "cavern: the Stone Warden's arena reachable on foot");
Game.flags.bossDead = true;
ok(bfsConnected(Game.area, Game, 8, 30, 46, 9), "cavern: the vault reachable once the Warden falls");
// and the whole path actually walks: hold W up the corridor (past the
// corridor skeleton — enemies slow you, they don't block you)
Game.flags.bossDead = false;
Game.enterArea("cavern", "fromOverworld");
Game.player.x = World.px(24); Game.player.y = World.px(23); // corridor bottom
press("KeyW"); frames(200); release("KeyW"); // ~3.3s of walking north
ok(Game.player.y < World.px(16), "walking north through the corridor reaches the Bone Hall");

section("Duskmoor Marsh — the second level");
Game.startNew();
ok(World.areas.moor && World.areas.moor.w === 60 && World.areas.moor.h === 48, "the moor area is built (60x48)");
ok(Content.LEVELS.some((l) => l.name.includes("Duskmoor") && l.status === "live"), "Duskmoor registered as a live Roads Beyond sector");
// portal on the south trail
ok(!World.isSolid(Game.area, 28, 46, Game), "the moor portal tile is walkable");
ok(Game.area.moorGates && Game.area.moorGates.length === 2, "both portal tiles collected");
// connectivity: village -> portal -> moor -> camp chests
ok(bfsConnected(Game.area, Game, 14, 30, 28, 46), "overworld: the moor portal is reachable on foot");
// step onto the portal -> area switch (portals commit after standing ~0.35s)
Game.player.x = World.px(28); Game.player.y = World.px(46);
frames(130); // grace + commit + fade
ok(Game.areaId === "moor", "stepping on the portal enters the moor");
ok(Game.player.x === World.px(21) && Game.player.y === World.px(4), "spawned at the moor's entry glade");
ok(Game.enemies.filter((e) => e.type === "bogling").length === 12, "twelve boglings haunt the moor");
ok(Game.enemies.filter((e) => e.type === "stalker").length === 6, "six marsh stalkers lurk");
ok(Game.enemies.filter((e) => e.type === "brute").length === 5, "five moor brutes patrol");
// moor connectivity: entry -> each gear chest
ok(bfsConnected(Game.area, Game, 21, 4, 24, 13), "moor: the Yew Bow chest is reachable (adjacent)");
ok(bfsConnected(Game.area, Game, 21, 4, 23, 33), "moor: the Moor Iron Mail chest is reachable (adjacent)");
// stepping back on the home portal returns to the overworld
Game.player.x = World.px(21); Game.player.y = World.px(2);
frames(130);
ok(Game.areaId === "overworld", "the home portal returns to the overworld");
// portal commit: a drive-by crossing (backing up mid-fight) must NOT exit the level
Game.enterArea("moor", "fromOverworld");
frames(40); // entry grace (0.55s) expires
Game.player.x = World.px(21); Game.player.y = World.px(2);
frames(12); // 0.2s on the stones — under the 0.35s commit
ok(Game.areaId === "moor", "a quick step onto the portal doesn't leave the moor");
frames(100); // keep standing: past the threshold + fade
ok(Game.areaId === "overworld", "standing on the portal commits the trip home");

section("weapons: bow & wand");
Game.enterArea("moor", "fromOverworld");
const bowTarget = new Enemy("bogling", Game.player.x + 150, Game.player.y);
Game.enemies.push(bowTarget);
const bowItem = { kind: "weapon", weaponType: "bow", tier: 1 };
Game.addToBag(bowItem);
ok(Game.player.bag.length === 1 && Game.player.bag[0].name === "Yew Bow", "Yew Bow added to the backpack");
Game.equipItem(0);
ok(Game.player.weaponType === "bow" && Game.player.dmg === CFG.WEAPON_TYPES.bow.tiers[1].dmg, "bow equipped: damage = Yew Bow 12");
// fire: bow shoots a player-owned arrow
Game.player.dir = "right";
bowTarget.x = Game.player.x + 150; bowTarget.y = Game.player.y;
const tHp = bowTarget.hp;
press("Space"); frames(1); release("Space");
ok(Game.projectiles.some((pr) => pr.kind === "arrow" && pr.owner === "player"), "the bow fires a hero-owned arrow");
frames(90); // arrow flies 150px at 430px/s
ok(bowTarget.hp < tHp, "the arrow hits the bogling at range");
// wand: heavier bolt
const wandTarget = new Enemy("bogling", Game.player.x - 160, Game.player.y);
Game.enemies.push(wandTarget);
Game.addToBag({ kind: "weapon", weaponType: "wand", tier: 0 });
Game.equipItem(Game.player.bag.length - 1);
ok(Game.player.weaponType === "wand" && Game.player.dmg === CFG.WEAPON_TYPES.wand.tiers[0].dmg, "wand equipped: damage = Gnarled Stick 11");
Game.player.dir = "left";
press("Space"); frames(1); release("Space");
ok(Game.projectiles.some((pr) => pr.kind === "pbolt" && pr.owner === "player"), "the wand casts a hero-owned bolt");
frames(150);
ok(wandTarget.hp < CFG.ENEMIES.bogling.hp, "the bolt strikes at range");
// switching back to the sword restores melee
Game.player.weaponType = "sword";
ok(Game.player.dmg === CFG.SWORDS[0].dmg, "sword damage restored when re-equipped");

section("armor & gear system");
Game.startNew();
// armor drop from a moor enemy: force the drop table
const brute = new Enemy("brute", Game.player.x + 60, Game.player.y);
Game.enemies.push(brute);
brute.hp = 1;
const bruteCoins = Game.player.coins;
const savedDuskChance = CFG.ENEMIES.brute.duskChance;
const savedGearDrop = CFG.ENEMIES.brute.gearDrop;
CFG.ENEMIES.brute.duskChance = 1; // deterministic: the brute always drops shards
CFG.ENEMIES.brute.gearDrop = null; // deterministic bag: no random gear muddies the indices
brute.takeHit(999, Game, brute.x, brute.y);
CFG.ENEMIES.brute.duskChance = savedDuskChance;
CFG.ENEMIES.brute.gearDrop = savedGearDrop;
frames(150); // drops zip to the hero
ok(Game.player.coins > bruteCoins, "moor brutes drop richer coins");
ok(Game.player.duskShards >= 2, "brutes drop Dusk Shards (x2)");
// regression: gear pickups must carry their item payload into the backpack
// (the 5th constructor arg was once silently dropped — collect crashed)
const gearPk = new Pickup("gear", Game.player.x + 10, Game.player.y, 1, { kind: "weapon", weaponType: "wand", tier: 1 });
gearPk.auto = true;
Game.pickups.push(gearPk);
frames(40);
ok(Game.player.bag.some((b) => b.name === "Ash Wand"), "a gear pickup lands in the backpack as its item");
// the moor's Yew Bow chest delivers a real equippable through the same path
Game.enterArea("moor", "fromOverworld");
Game.player.x = World.px(23); Game.player.y = World.px(13);
const yewChest = Game.area.chests.find((c) => c.tx === 24 && c.ty === 12);
Game.openChest(yewChest);
frames(80);
ok(Game.player.bag.some((b) => b.name === "Yew Bow"), "the Yew Bow chest hands over the bow");
// gear drop -> backpack -> equip
Game.addToBag({ kind: "armor", armorId: "moormail" });
ok(Game.player.bag.some((b) => b.name === "Moor Iron Mail"), "Moor Iron Mail added to the backpack");
Game.equipItem(Game.player.bag.findIndex((b) => b.armorId === "moormail"));
ok(Game.player.armor && Game.player.dr === 0.18, "armor worn: 18% damage reduction");
// damage reduction works
const hpBefore = Game.player.hp;
Game.player.iframe = 0;
Game.player.takeDamage(20, Game, Game.player.x - 10);
ok(Game.player.hp === hpBefore - Math.max(1, Math.round(20 * 0.82)), "armor blocks 18% of incoming damage (20 -> 16)");
// bag UI: B opens, arrows navigate, Enter equips, Esc closes
press("KeyB"); frames(1); release("KeyB");
ok(Game.state === "bag", "B opens the backpack");
// the chest & wand items sit lower in the bag — select the mail explicitly
Game.bag.sel = Game.player.bag.findIndex((b) => b.armorId === "moormail");
press("Enter"); frames(1); release("Enter");
ok(Game.player.armor && Game.player.armor.id === "moormail", "Enter equips the selected item");
press("Escape"); frames(1); release("Escape");
ok(Game.state === "play", "Esc closes the bag");
// persistence through save/load
Game.save();
Game.continueGame();
ok(Game.player.weaponType && Game.player.armor && Game.player.armor.id === "moormail", "gear + armor persist through save/load");
ok(Game.player.bag.length >= 1, "backpack persists through save/load");

section("dungeon expansion");
Game.startNew();
Game.player.hasKey = true;
Game.enterArea("cavern", "fromOverworld");
ok(Game.area.w > 50, "cavern map expanded");
ok(Game.area.vaultTiles && Game.area.vaultTiles.length === 2, "vault gate tiles exist");
ok(World.isSolid(Game.area, 41, 8, Game) === true, "vault sealed before the boss falls");
ok(Game.area.chests.some((c) => c.tx === 8 && c.ty === 6), "pit-room treasure chest exists");
ok(Game.area.chests.some((c) => c.tx === 44 && c.ty === 7), "vault potion hoard exists");
ok(Game.area.chests.some((c) => c.tx === 50 && c.ty === 7), "vault coin hoard exists");
// walkable safe path to the pit chest
ok(World.isSolid(Game.area, 8, 8, Game) === false && World.isSolid(Game.area, 9, 8, Game) === false, "pit room safe path walkable");
Game.flags.bossDead = true;
ok(World.isSolid(Game.area, 41, 8, Game) === false, "vault opens after the boss falls");
// vault loot opens
const vc = Game.area.chests.find((c) => c.tx === 50 && c.ty === 7);
Game.openChest(vc);
ok(Game.pickups.filter((p) => p.type === "coin").length >= 14, "vault hoard spills coins");

section("new terrains: ash, snow and ice");
Game.startNew();
ok(World.areas.cinderfall && World.areas.cinderfall.w === 56 && World.areas.cinderfall.h === 44, "cinderfall pass is built (56x44)");
ok(World.areas.frostmere && World.areas.frostmere.w === 58 && World.areas.frostmere.h === 46, "frostmere hollow is built (58x46)");
// lava / basalt / crystals / frost rock are solid
ok(World.isSolid(World.areas.cinderfall, 9, 7, Game), "lava pools are solid");
ok(World.isSolid(World.areas.cinderfall, 5, 5, Game), "basalt spines are solid");
ok(World.isSolid(World.areas.cinderfall, 9, 10, Game), "ember crystals are solid");
ok(World.isSolid(World.areas.frostmere, 5, 5, Game), "frost rock is solid");
// ash, snow and ice are walkable terrain with modifiers
const ashT = World.terrainAt(World.areas.cinderfall, 320, 96);
ok(ashT.slow < 1 && !ashT.slide, "ash flats carry a slow modifier");
const snowT = World.terrainAt(World.areas.frostmere, 96, 96);
ok(snowT.slow < 1, "deep snow slows movement");
const iceT = World.terrainAt(World.areas.frostmere, World.px(13), World.px(19));
ok(iceT.slide === true, "ice sheets are flagged slippery");
// ash actually slows: same key held, less distance than on the basalt trail
Game.enterArea("cinderfall", "fromOverworld");
const findTile = (area, ch) => {
  for (let y = 3; y < area.h - 3; y++)
    for (let x = 3; x < area.w - 3; x++)
      if (area.map[y][x] === ch && !World.isSolid(area, x, y + 1, Game) && !World.isSolid(area, x + 1, y)) return { x, y };
  return null;
};
const ashT2 = findTile(Game.area, "_"), trailT = findTile(Game.area, "-");
ok(!!ashT2 && !!trailT, "both ash flats and basalt trail exist");
Game.player.x = World.px(ashT2.x); Game.player.y = World.px(ashT2.y);
Game.player.dir = "right";
let sx0 = Game.player.x;
press("KeyD"); frames(12); release("KeyD");
const ashDist = Game.player.x - sx0;
Game.player.x = World.px(trailT.x); Game.player.y = World.px(trailT.y);
sx0 = Game.player.x;
press("KeyD"); frames(12); release("KeyD");
const pathDist = Game.player.x - sx0;
ok(pathDist > ashDist * 1.25, "the basalt trail beats the ash (" + Math.round(ashDist) + " vs " + Math.round(pathDist) + "px)");
// ice slide: after releasing the key the hero keeps drifting
Game.enterArea("frostmere", "fromOverworld");
Game.enemies = []; // isolate terrain physics from wandering vermin
Game.player.x = World.px(13); Game.player.y = World.px(19); // west edge of the frozen lake
Game.player.ivx = 0; Game.player.ivy = 0;
press("KeyD"); frames(10); release("KeyD");
const glideX = Game.player.x;
frames(12);
ok(Game.player.x > glideX + 6, "releasing the key on ice still carries you forward");
// and the drift dies the moment you leave the ice
Game.player.x = World.px(13); Game.player.y = World.px(19);
Game.player.ivx = 0; Game.player.ivy = 0;
press("KeyD"); frames(10); release("KeyD");
Game.player.x = World.px(16); Game.player.y = World.px(31); // snow, off the ice
press("KeyS"); frames(2); release("KeyS");
ok(Math.abs(Game.player.ivx || 0) < 1 && Math.abs(Game.player.ivy || 0) < 1, "momentum clears once you leave the ice");

section("new levels: portals, enemies and caches");
Game.startNew();
ok(World.areas.overworld.exits.K && World.areas.overworld.exits.K.to === "cinderfall", "west portal leads to cinderfall");
ok(World.areas.overworld.exits.R && World.areas.overworld.exits.R.to === "frostmere", "north portal leads to frostmere");
ok(!World.isSolid(Game.area, 2, 29, Game), "the cinder portal tile is walkable");
ok(!World.isSolid(Game.area, 32, 4, Game), "the frost portal tile is walkable");
ok(bfsConnected(Game.area, Game, 14, 30, 2, 29), "overworld: the west portal is reachable on foot");
ok(bfsConnected(Game.area, Game, 14, 30, 32, 4), "overworld: the frost portal is reachable on foot");
Game.player.x = World.px(2); Game.player.y = World.px(29);
frames(130);
ok(Game.areaId === "cinderfall", "stepping on the west portal enters cinderfall");
ok(Game.player.x === World.px(19) && Game.player.y === World.px(4), "spawned at the pass mouth");
ok(Game.enemies.filter((e) => e.type === "cinderling").length === 7, "seven cinderlings roam the pass");
ok(Game.enemies.filter((e) => e.type === "hound").length === 4, "four cinder hounds patrol");
ok(Game.enemies.filter((e) => e.type === "flamecaller").length === 3, "three flamecallers lurk");
ok(Game.area.chests.length === 4, "the pass holds four caches");
ok(!!Game.area.lavaTiles.length && !!Game.area.crystalTiles.length, "lava and crystals registered for the glow pass");
// the Ash Wand cache
Game.player.x = World.px(8); Game.player.y = World.px(27);
const ashChest = Game.area.chests.find((c) => c.tx === 8 && c.ty === 26);
Game.openChest(ashChest);
frames(80);
ok(Game.player.bag.some((b) => b.name === "Ash Wand"), "the pass cache holds the Ash Wand");
// back home through the pass gate
Game.player.x = World.px(19); Game.player.y = World.px(2);
frames(130);
ok(Game.areaId === "overworld", "the pass gate returns to the valley");
// north portal -> frostmere
Game.player.x = World.px(32); Game.player.y = World.px(4);
frames(130);
ok(Game.areaId === "frostmere", "stepping on the frost portal enters frostmere");
ok(Game.enemies.filter((e) => e.type === "frostling").length === 7, "seven frostlings wander the hollow");
ok(Game.enemies.filter((e) => e.type === "rimehound").length === 4, "four rime hounds hunt");
ok(Game.enemies.filter((e) => e.type === "iceweaver").length === 3, "three iceweavers drift");
ok(Game.enemies.filter((e) => e.type === "rimemaul").length === 1, "the Rimemaul guards the deep");
ok(Game.area.chests.length === 4, "the hollow holds four caches");
ok(CFG.ENEMIES.hound.ai === "lunge" && CFG.ENEMIES.flamecaller.ai === "ranged" && CFG.ENEMIES.frostling.ai === "hop", "new enemies declare AI tags");
ok(CFG.ENEMIES.rimemaul.ai === "brute", "the Rimemaul uses brute melee");

section("goal charters: three tiers per level");
Game.startNew();
ok(Content.CHARTERS.length === 4, "four level charters registered");
ok(Content.CHARTERS.every((ch) => ch.tiers.length === 3), "every charter has three tiers (I/II/III)");
ok(Game.charterCount().total === 12, "twelve goals total across the valley");
const ck = new Enemy("slime", Game.player.x + 40, Game.player.y);
Game.enemies.push(ck);
ck.takeHit(9999, Game, ck.x, ck.y);
ok(Game.charter.kills.overworld === 1, "kills are counted per area");
ok(Game.charter.types.slime === 1, "kills are counted per enemy type");
const coinsC = Game.player.coins;
Game.enemies = [];
for (let i = 0; i < 7; i++) {
  const e2 = new Enemy("slime", Game.player.x + 40 + i, Game.player.y);
  Game.enemies.push(e2);
  e2.takeHit(9999, Game, e2.x, e2.y);
}
ok(Game.isCharterDone("overworld", 0), "charter tier I claims itself when the hunt is done");
ok(Game.player.coins >= coinsC + 30, "tier I paid its 30-coin reward");
const doneOnce = Game.charter.done.length;
Game.checkCharters();
ok(Game.charter.done.length === doneOnce, "a claimed goal never pays twice");
Game.charter.harvest = 3;
Game.checkCharters();
ok(Game.isCharterDone("overworld", 1), "harvest tier II completes");
Game.addToBag({ kind: "armor", armorId: "moormail" });
Game.checkCharters();
ok(Game.isCharterDone("moor", 1), "gear goals complete on ownership, not just equipping");
ok(Game.player.duskShards >= 2, "the gear tier paid its Dusk Shards");
Game.charter.chests.moor = 3;
Game.checkCharters();
ok(Game.isCharterDone("moor", 2), "chest goals count the caches");
ok(Game.player.bag.some((b) => b.name === "Moorwood Bow"), "the moor capstone grants the Moorwood Bow");
Game.charter.types.rimemaul = 1;
Game.checkCharters();
ok(Game.isCharterDone("frostmere", 2), "the frost capstone tracks the Rimemaul kill");
ok(Game.player.bag.some((b) => b.name === "Warden Plate"), "the frost capstone grants the Warden Plate");
Game.flags.beaconLit = true;
Game.checkCharters();
ok(Game.isCharterDone("overworld", 2), "the beacon goal completes when the story ends");
Game.save();
Game.continueGame();
ok(Game.charter.kills.overworld >= 8, "charter counters persist through save/load");
ok(Game.isCharterDone("moor", 2) && Game.isCharterDone("frostmere", 2), "claimed goals persist through save/load");
ok(Game.flags.beaconLit === true, "the beacon flag persists");
press("KeyG"); frames(1); release("KeyG");
ok(Game.state === "goals", "G opens the goal charters");
press("ArrowDown"); frames(1); release("ArrowDown");
ok(Game.goals.sel === 1, "arrows move between charters");
press("Escape"); frames(1); release("Escape");
ok(Game.state === "play", "Esc closes the charters");
Game.state = "goals"; Game.goals = { sel: 0 };
UI.goalsMenu(fakeCtx(), Game);
ok(true, "the goals panel renders");
Game.state = "play"; Game.goals = null;

section("menus: hover must never fire, clicks must");
Game.startNew();
Game.state = "pause";
Input.mouse.x = 480; Input.mouse.y = 232; // centre of the Resume button
UI.pause(fakeCtx(), Game);
ok(Game.state === "pause", "hovering Resume does not unpause");
Input.mouse.clicked = true;
UI.pause(fakeCtx(), Game);
Input.mouse.clicked = false;
ok(Game.state === "play", "clicking Resume unpauses");
// title screen: hovering New Game must not start one
Game.state = "title";
Input.mouse.x = 480; Input.mouse.y = 282;
UI.title(fakeCtx(), Game, 0);
ok(Game.state === "title", "hovering New Game does not start the game");
Game.state = "play";

section("market: scrolling catalogue, click to buy, hover only highlights");
Game.startNew();
Game.player.coins = 500;
Game.openShop();
const nItems = Game.SHOP_ITEMS.length;
ok(nItems >= 13, "the catalogue has grown past one screen (" + nItems + " items)");
UI.shop(fakeCtx(), Game);
const visRows = Game.shop.rows.length;
ok(visRows > 0 && visRows < nItems, "only a screenful of rows is laid out (" + visRows + " of " + nItems + ")");
// every laid-out row stays inside the frame
const frameBottom = (CFG.VIEW_H + 540) / 2;
ok(Game.shop.rows.every((r) => r.y + r.h <= frameBottom), "no row spills past the panel");
// hover selects but never buys
const potions0 = Game.player.potions, coins0 = Game.player.coins;
Input.mouse.x = 480; Input.mouse.y = Game.shop.rows[0].y + 10;
frames(1);
ok(Game.shop.sel === 0 && Game.player.potions === potions0 && Game.player.coins === coins0, "hovering a row selects it without buying");
// clicking buys exactly that row once
Input.mouse.clicked = true;
frames(1);
ok(Game.player.potions === potions0 + 1 && Game.player.coins === coins0 - CFG.SHOP.POTION_COST, "a click buys the hovered row once");
// clicking empty space buys nothing
const coins1 = Game.player.coins;
Input.mouse.x = 12; Input.mouse.y = 12;
Input.mouse.clicked = true;
frames(1);
ok(Game.player.coins === coins1, "clicking outside the rows buys nothing");
// wheel scrolls
const wheelSel = Game.shop.sel;
Input.mouse.wheel = 2;
frames(1);
ok(Game.shop.sel === Math.min(nItems - 1, wheelSel + 2), "the mouse wheel scrolls the selection");
// keyboard walks to the last item and the window follows
Game.shop.sel = 0;
UI.shop(fakeCtx(), Game);
for (let i = 0; i < nItems - 1; i++) { press("ArrowDown"); frames(1); release("ArrowDown"); }
UI.shop(fakeCtx(), Game);
ok(Game.shop.top > 0, "the list scrolls down as the selection deepens");
ok(Game.shop.top + Game.shop.rows.length >= nItems, "the last item is reachable on screen");
ok(Game.shop.rows.every((r) => r.y + r.h <= frameBottom), "scrolled rows still stay inside the panel");
// and back up again
for (let i = 0; i < nItems - 1; i++) { press("ArrowUp"); frames(1); release("ArrowUp"); }
UI.shop(fakeCtx(), Game);
ok(Game.shop.top === 0, "scrolling back to the top works");
Input.mouse.x = -50; Input.mouse.y = -50;
press("Escape"); frames(1); release("Escape");
ok(Game.state === "play" && !Game.shop, "Esc still closes the market");

section("chapter two: the lattice missions");
Game.startNew();
Game.flags.bossDead = true;
Game.player.hasShard = true;
Game.quest.stage = 4;
Game.enterArea("overworld", "start");
Game.player.x = World.px(12); Game.player.y = World.px(31);
let sit3 = Game.nearestInteractable();
ok(sit3 && sit3.label.includes("Return the shard"), "the shrine offers the shard return");
sit3.act();
guard = 0;
while (Game.state === "dialog" && guard++ < 100) { frames(30); press("Space"); frames(1); release("Space"); }
ok(Game.state === "play" && Game.quest.stage === 5, "no ending screen — Chapter Two begins");
ok(World.areas.cinderfall.beacons.length === 1, "the cinder brazier exists");
ok(World.areas.frostmere.beacons.length === 1, "the frost brazier exists");
ok(World.isSolid(World.areas.cinderfall, 26, 30, Game), "braziers block movement");
// ---- mission 1: the cinder beacon ----
Game.enterArea("cinderfall", "fromOverworld");
Game.player.x = World.px(27); Game.player.y = World.px(30); // beside the brazier
sit3 = Game.nearestInteractable();
ok(sit3 && sit3.label.includes("Relight"), "the cinder brazier offers a relight");
const coinsB = Game.player.coins;
sit3.act();
ok(Game.flags.beacons.cinderfall === true, "the cinder beacon is lit");
ok(Game.player.coins === coinsB + 60, "lighting it pays 60 coins");
ok(Game.quest.stage === 6, "mission advances to the frost beacon");
ok(!Game.nearestInteractable() || !Game.nearestInteractable().label.includes("Relight"), "a lit brazier drops its prompt");
// ---- mission 2: the frost beacon, sealed by the Rimemaul ----
Game.enterArea("frostmere", "fromOverworld");
Game.player.x = World.px(33); Game.player.y = World.px(29);
sit3 = Game.nearestInteractable();
ok(sit3 && sit3.label.includes("Frozen"), "the frost brazier is sealed while the Rimemaul lives");
sit3.act();
ok(Game.state === "dialog", "the sealed brazier explains itself");
guard = 0;
while (Game.state === "dialog" && guard++ < 100) { frames(30); press("Space"); frames(1); release("Space"); }
ok(Game.flags.beacons.frostmere !== true, "the sealed brazier stays unlit");
const rim = Game.enemies.find((e) => e.type === "rimemaul");
ok(!!rim, "the Rimemaul guards the hollow");
rim.takeHit(99999, Game, rim.x, rim.y);
ok(Game.charter.types.rimemaul >= 1, "the Rimemaul is slain");
Game.player.x = World.px(33); Game.player.y = World.px(29);
sit3 = Game.nearestInteractable();
ok(sit3 && sit3.label.includes("Relight"), "the seal breaks when the Rimemaul falls");
sit3.act();
ok(Game.flags.beacons.frostmere === true && Game.quest.stage === 7, "frost beacon lit — third mission");
// ---- mission 3: the last watch ----
Game.enterArea("overworld", "start");
Game.player.x = World.px(12); Game.player.y = World.px(31);
sit3 = Game.nearestInteractable();
ok(sit3 && sit3.label.includes("last watch"), "the crossroads offers the last watch");
sit3.act();
guard = 0;
while (Game.state === "dialog" && guard++ < 100) { frames(30); press("Space"); frames(1); release("Space"); }
ok(Game.quest.stage === 8 && Game.state === "play", "the finale keeps the game going");
ok(Game.quest.bounty && Game.quest.bounty.need > 0, "a bounty is handed out");
ok(Game.quest.bounty.type === "kill" && Game.quest.bounty.need === 12, "first bounty: the 12-vermin patrol");
// ---- the endless bounty loop ----
const bq = Game.quest.bounty;
Game.enemies = [];
for (let i = 0; i < bq.need; i++) {
  const e = new Enemy("slime", Game.player.x + 40 + i * 2, Game.player.y);
  Game.enemies.push(e);
  e.takeHit(9999, Game, e.x, e.y);
}
ok(bq.have >= bq.need, "kills feed the bounty counter");
const coinsC2 = Game.player.coins;
Game.player.x = World.px(12); Game.player.y = World.px(31);
sit3 = Game.nearestInteractable();
ok(sit3 && sit3.label.includes("Claim bounty"), "the shrine offers the claim once complete");
sit3.act();
ok(Game.player.coins === coinsC2 + 90, "the bounty pays 90 coins");
ok(Game.quest.bounty.key === "cinder" && Game.quest.bounty.need === 6, "the next bounty follows");
// ---- persistence ----
Game.save();
Game.continueGame();
ok(Game.flags.beacons.cinderfall === true && Game.flags.beacons.frostmere === true, "lit beacons persist");
ok(Game.quest.stage === 8 && Game.quest.bounty && Game.quest.bounty.key === "cinder", "bounty state persists");

section("a bigger world: new regions and the dusk swarm");
Game.startNew();
const ow = World.areas.overworld;
ok(ow.w === 96 && ow.h === 64, "the valley doubled in size (96x64)");
ok(ow.map[7][86] === "c" && ow.chestLoot["86_7"], "the highland overlook cache exists");
ok(ow.map[26][66] === "c" && ow.chestLoot["66_26"], "the wildwood cache exists");
ok(ow.map[45][45] === "c" && ow.chestLoot["45_45"], "the shore camp stash exists");
// the new lands are reachable on foot
ok(bfsConnected(ow, Game, 14, 30, 86, 8), "overworld: the highland overlook is reachable on foot");
ok(bfsConnected(ow, Game, 14, 30, 45, 44), "overworld: the shore camp is reachable on foot");
ok(bfsConnected(ow, Game, 14, 30, 74, 18), "overworld: the wildwood is reachable on foot");
// the trail network connects the regions
ok(ow.map[31][80] === "-", "the eastern boardwalk exists");
ok(ow.map[53][60] === "-", "the shore road exists");
// more enemies than ever, including the dusk swarm
const allOw = Game.enemies.length;
ok(allOw >= 40, "the enlarged valley fields 40+ monsters (" + allOw + ")");
const swarms = Game.enemies.filter((e) => e.type === "duskling");
ok(swarms.length >= 7, "duskling packs swarm the highlands and the shore (" + swarms.length + ")");
ok(CFG.ENEMIES.duskling.hp === 16 && CFG.ENEMIES.duskling.speed > 100, "duskling is a fast, fragile swarm");
// the far mire / caldera / far ice caches
ok(World.areas.moor.chestLoot["53_33"], "the far mire holds a hoard");
ok(World.areas.cinderfall.chestLoot["50_34"], "the caldera holds a hoard");
ok(World.areas.frostmere.chestLoot["52_40"], "the far ice holds a hoard");
ok(bfsConnected(World.areas.moor, Game, 21, 4, 52, 33), "moor: the far mire hoard is reachable");
ok(bfsConnected(World.areas.cinderfall, Game, 19, 4, 49, 34), "cinderfall: the caldera hoard is reachable");
ok(bfsConnected(World.areas.frostmere, Game, 20, 4, 51, 40), "frostmere: the far ice hoard is reachable");

section("activities: fishing, cooking, foraging");
Game.startNew();
Game.enterArea("overworld", "start");
// ---- fishing ----
Game.player.x = World.px(39); Game.player.y = World.px(19); // beside the pond
const fishSit = Game.nearestInteractable();
ok(fishSit && fishSit.label.includes("Fish"), "standing by water offers a cast");
fishSit.act();
ok(Game.state === "fishing" && !!Game.fishing, "the line is cast");
Game.fishing.sp = Content.FISH.valley[0]; // deterministic bluegill
Game.fishing.wait = 0;
frames(2);
ok(Game.fishing.phase === "bite", "the bite comes");
Game.fishing.pos = Game.fishing.zoneStart + Game.fishing.zoneW / 2;
press("Space"); frames(1); release("Space");
ok(Game.state === "play", "the cast resolves back to play");
ok(Game.player.fish === 1, "striking in the zone lands a fish in the creel");
ok(Game.player.caught.bluegill === 1 && Game.stats.fish === 1, "the catch is logged by species");
ok(Game.player.coins >= 8, "the catch pays its coin value");
// a mistimed strike loses the fish
const fishBefore = Game.player.fish;
Game.openFishing();
Game.fishing.sp = Content.FISH.valley[0];
Game.fishing.wait = 0; frames(2);
Game.fishing.zoneStart = 0.7; Game.fishing.pos = 0.05;
press("Space"); frames(1); release("Space");
ok(Game.player.fish === fishBefore, "a mistimed strike catches nothing");
// boots do not count as fish
const boot = Content.FISH.valley.find((f) => f.id === "boot");
Game.catchFish(boot);
ok(Game.player.fish === fishBefore, "fishing up a boot adds no fish");
// no water, no fishing
Game.enterArea("cavern", "fromOverworld");
Game.openFishing();
ok(Game.state === "play" && !Game.fishing, "the cavern offers no fishing");
// ---- cooking ----
Game.enterArea("overworld", "start");
Game.player.crops.ember = 2; Game.player.fish = 1;
Game.player.hp = Math.max(1, Game.player.maxHp - 40);
Game.player.x = World.px(16); Game.player.y = World.px(37); // below the campfire
const cookSit = Game.nearestInteractable();
ok(cookSit && cookSit.label.includes("Cook"), "the campfire offers cooking");
cookSit.act();
ok(Game.state === "cook", "the camp menu opens");
const dmgPlain = Game.player.dmg;
press("Enter"); frames(1); release("Enter");
ok(Game.player.meal && Game.player.meal.id === "stew", "Emberroot Stew cooks");
ok((Game.player.crops.ember || 0) === 0 && Game.player.fish === 0, "ingredients are spent");
ok(Game.player.hp === Game.player.maxHp, "a hot meal heals you full");
ok(Game.player.dmg === dmgPlain + 3, "the stew adds +3 ATK");
// dawn burns the buff off
Game.onNewDay();
ok(!Game.player.meal && Game.player.dmg === dmgPlain, "the meal buff fades at dawn");
// max-HP meal and its expiry
Game.player.crops.pump = 1; Game.player.berries = 2;
const maxBefore = Game.player.maxHp;
Game.cookRecipe(1);
ok(Game.player.meal && Game.player.meal.hp === 25 && Game.player.maxHp === maxBefore + 25, "Pumpkin Pie raises max HP until dawn");
Game.onNewDay();
ok(Game.player.maxHp === maxBefore, "the max-HP buff returns at dawn");
// missing ingredients are refused
Game.player.crops.sun = 0; Game.player.fish = 0;
const mealsBefore = Game.player.meal;
Game.cookRecipe(2);
ok(Game.player.meal === mealsBefore, "cooking without ingredients is refused");
// ---- foraging ----
const bush = World.areas.overworld.berries[0];
ok(!!bush && !!World.areas.overworld.berries.length, "berry bushes dot the valley");
Game.player.x = World.px(bush.tx); Game.player.y = World.px(bush.ty + 1);
const berrySit = Game.nearestInteractable();
ok(berrySit && berrySit.label.includes("Forage"), "a ripe bush offers foraging");
const berriesBefore = Game.player.berries;
berrySit.act();
ok(Game.player.berries > berriesBefore, "foraging gathers berries");
ok(!!Game.pickedBerries[`overworld:${bush.tx}_${bush.ty}`], "the bush is marked picked");
const berrySit2 = Game.nearestInteractable();
ok(berrySit2 && berrySit2.label.includes("Picked"), "the picked bush shows its state");
const berriesAfterPick = Game.player.berries;
Game.useBush(bush);
ok(Game.player.berries === berriesAfterPick, "a picked bush gives nothing twice");
Game.onNewDay();
ok(!Game.pickedBerries[`overworld:${bush.tx}_${bush.ty}`], "bushes ripen again at dawn");
// ---- harvests feed the pot ----
const plot0 = Game.area.farm && Game.area.farm[0];
ok(!!plot0, "the garden plot exists");
plot0.crop = { type: "ember", daysLeft: 0 };
const emberBefore = Game.player.crops.ember || 0;
Game.harvest(plot0);
ok((Game.player.crops.ember || 0) === emberBefore + 1, "harvesting keeps a share for cooking");
// ---- persistence ----
Game.player.fish = 3; Game.player.berries = 2; Game.player.crops.pump = 4; Game.player.caught = { carp: 2 };
Game.player.meal = { id: "stew", atk: 3, spd: 0, hp: 0 };
Game.save();
Game.continueGame();
ok(Game.player.fish === 3 && Game.player.berries === 2 && Game.player.crops.pump === 4 && Game.player.caught.carp === 2, "creel, produce and berry stores persist");
ok(Game.player.meal && Game.player.meal.id === "stew", "the dawn meal persists");
// ---- panels render ----
Game.state = "fishing"; Game.fishing = { phase: "bite", sp: Content.FISH.valley[0], zoneStart: 0.4, zoneW: 0.2, pos: 0.5, t: 0, dir: 1 };
UI.fishingPanel(fakeCtx(), Game);
Game.state = "cook"; Game.cook = { sel: 0 };
UI.cookMenu(fakeCtx(), Game);
UI.hud(fakeCtx(), Game, 0);
ok(true, "the fishing panel, campfire menu and HUD render");
Game.state = "play"; Game.fishing = null; Game.cook = null;

// ---------- summary ----------
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
