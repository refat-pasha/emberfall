// ============ EMBERFALL — global configuration & balance ============
"use strict";

const CFG = {
  VIEW_W: 960,
  VIEW_H: 600,
  TILE: 32,

  PLAYER: {
    SPEED: 178,            // px/s walk speed
    ROLL_SPEED: 335,      // px/s during roll
    ROLL_TIME: 0.26,      // seconds
    ROLL_CD: 0.45,        // cooldown before next roll
    ATTACK_TIME: 0.20,    // swing duration
    ATTACK_CD: 0.30,      // min time between swings
    ATTACK_REACH: 40,     // hitbox reach in px
    ATTACK_W: 44,         // hitbox width
    ATTACK_H: 40,         // hitbox height
    AUTO_FACE_RANGE: 120, // attacks auto-face the nearest enemy within this radius
    IFRAME: 0.85,         // invulnerability after being hit
    BASE_HP: 100,
    POTION_HEAL: 45,
    MAGNET_R: 64,         // pickup magnet radius
  },

  SWORDS: [
    { name: "Rusty Sword",  dmg: 10, blade: "#9aa3ad", hilt: "#6b5236", glow: null },
    { name: "Iron Sword",   dmg: 14, blade: "#c8d0dc", hilt: "#5a4a3a", glow: null },
    { name: "Ember Sword",  dmg: 19, blade: "#ff9b3d", hilt: "#7a3c14", glow: "rgba(255,150,50,0.55)" },
  ],

  SHOP: {
    POTION_COST: 10,
    IRON_SWORD_COST: 35,
    WHET_COST: 20,
    WHET_MAX: 3,
    WHET_BONUS: 2,
    HEART_TONIC_COST: 45,
    HEART_TONIC_HP: 20,
    SEED_COST: { ember: 8, pump: 16, sun: 24 },
    SEEDS_PER_PURCHASE: 2,
  },

  // day/night: one in-game day lasts this many real seconds
  DAY_LENGTH: 150,
  NIGHT_DARKNESS: 0.55,

  // timed enemy respawns (spawn points recycle their fallen monsters)
  RESPAWN: {
    MIN: 20,            // seconds before a slain enemy can return
    VARIANCE: 12,       // +0..12s random jitter
    MIN_PLAYER_DIST: 170, // don't respawn within this radius of the player
    RETRY: 2,           // re-check interval when the player camps the spot
  },

  // autosave: periodic checkpoints, only at safe moments
  AUTOSAVE: {
    INTERVAL: 45,       // seconds between autosaves during play
    FLASH: 2.2,         // HUD indicator fade time
  },

  CROPS: {
    ember: { name: "Emberroot", days: 1, value: 12, heartChance: 0.25, potionChance: 0 },
    pump:  { name: "Pumpkin",  days: 2, value: 30, heartChance: 0.4,  potionChance: 0 },
    sun:   { name: "Sunflower", days: 3, value: 55, heartChance: 0,  potionChance: 0.6 },
  },

  BOONS: [
    { id: "vit",   name: "Vitality",  desc: "+25 max HP\nand a full heal", hp: 25 },
    { id: "str",   name: "Strength",  desc: "+4 attack\ndamage", dmg: 4 },
    { id: "swift", name: "Swiftness", desc: "+10% move\nspeed (max +40%)", spd: 0.10 },
  ],

  ENEMIES: {
    slime:    { hp: 22,  dmg: 6,  speed: 70,   xp: 8,   coins: [1, 2], aggro: 230, r: 13 },
    skeleton: { hp: 44,  dmg: 10, speed: 92,   xp: 16,  coins: [2, 4], aggro: 260, r: 14 },
    wisp:     { hp: 26,  dmg: 9,  speed: 78,   xp: 14,  coins: [3, 5], aggro: 300, r: 11,
                boltSpeed: 195, fireCD: 2.1, keepDist: 175 },
    golem:    { hp: 340, dmg: 16, speed: 52,   xp: 150, coins: [0, 0], aggro: 9999, r: 26,
                slamR: 98, slamDmg: 16, rockDmg: 12 },
  },

  LEVEL: {
    xpFor: (lv) => Math.floor(42 * Math.pow(lv, 1.35)),  // XP needed to go from lv -> lv+1
    autoHp: 8,    // every level: +8 max HP (automatic, no choice screen)
    autoHeal: 8,  // every level: patch up a little
    autoDmg: 2,   // every level: +2 attack (tools upgrade further at the forge)
  },
  BOOTS: {
    MAX: 4,        // Traveler's Boots stack up to 4
    BONUS: 0.05,   // +5% move speed each
    COST: 60,
  },

  SAVE_KEY: "emberfall_save_v1",
};

// Deterministic pseudo-random (mulberry32-style hash) for stable scenery
function hash2(x, y) {
  let h = (x * 73856093) ^ (y * 19349663);
  h = (h ^ (h >>> 13)) * 1274126177;
  h = h ^ (h >>> 16);
  return ((h >>> 0) % 10000) / 10000;
}
