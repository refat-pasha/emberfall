// ============ EMBERFALL — the expandable content registry ============
// The Beacon Lattice premise: the game is a chain of self-contained
// chapters. To add a chapter, append one LEVELS record — nothing else.
// This file is the single source of truth an update author touches.
"use strict";

const Content = {

  // ------------------------------------------------------------------
  // LEVELS — every chapter follows the 5-piece template:
  //   door (where it opens) · hazard/twist · new crop + material ·
  //   rescued NPC · finale boss. `status` marks what's live today.
  // ------------------------------------------------------------------
  LEVELS: [
    {
      id: 1,
      name: "The Dimming Crossroads",
      chapter: "Ch.1",
      direction: "Hub",
      levelRange: [1, 4],
      shrineTier: 2,
      status: "live",
      door: "Crossroads Beacon #1 — you wake here on Day 1",
      hazard: "Dusk waves stir at nightfall; wisps drift into the meadow",
      crop: "Dewleaf",
      material: "Dusk Shards",
      npc: "Bram the smith & Mira the gardener",
      boss: "Alpha Crawler (north road)",
      unlocks: "Starter farming, day/night loop, beacon tending",
    },
    {
      id: 2,
      name: "The Broken Timberland",
      chapter: "Ch.2",
      direction: "North",
      levelRange: [5, 9],
      shrineTier: 2,
      status: "planned",
      door: "North road, past the Alpha Crawler's post",
      hazard: "Gray mist thins your lantern; corrupted root nests",
      crop: "Ancient Timber (material) — Heartpine seeds",
      material: "Ancient Timber",
      npc: "Apprentice Carpenter",
      boss: "Hollow Barkwarden",
      unlocks: "Forge anvil (+1..+N tempering), +2 farm beds",
    },
    {
      id: 3,
      name: "The Sunken Mill",
      chapter: "Ch.3",
      direction: "East",
      levelRange: [10, 15],
      shrineTier: 3,
      status: "planned",
      door: "East trail beyond Mira's house",
      hazard: "Dusk blight spreads through water; poison puddles",
      crop: "Aether-Root (grows in wet soil)",
      material: "Harvest Essence refining",
      npc: "Miller's Apprentice (rotating merchant stall)",
      boss: "The Drowned Miller",
      unlocks: "Trading economy, potion tiers, seed mutations",
    },
    {
      id: 4,
      name: "The Hollow Quarry",
      chapter: "Ch.4",
      direction: "West",
      levelRange: [16, 22],
      shrineTier: 4,
      status: "planned",
      door: "West rocks — 'the wardens of old sleep within'",
      hazard: "Something below mimics the beacon's cyan signal",
      crop: "Core Moss (grows on ore)",
      material: "Corestone",
      npc: "Quarry Foreman",
      boss: "Orespine Colossus",
      unlocks: "Lantern towers, stone watch-wall, Vault stairwell",
    },
    {
      id: 5,
      name: "Vault I: The Ashen Seal",
      chapter: "Ch.5",
      direction: "Under Shrine",
      levelRange: [23, 30],
      shrineTier: 5,
      status: "live-partial",
      door: "Beneath the beacon — Ember Cavern & the Warden's Vault",
      hazard: "The Echo learns your own sword",
      crop: "—",
      material: "Warden's relics",
      npc: "—",
      boss: "Maldrek, Stone Warden (the Echo-Bearer's echo)",
      unlocks: "Season One finale + World Gate freeplay",
    },
    {
      id: 6,
      name: "Roads Beyond: Duskmoor Marsh",
      chapter: "RB",
      direction: "South",
      levelRange: [8, null],
      shrineTier: 5,
      status: "live",
      door: "The south trail — woke when the beacon relit",
      hazard: "Bog water pools and marsh mist; richer, meaner vermin",
      crop: "Marsh reeds (future)",
      material: "Dusk Shards in abundance",
      npc: "—",
      boss: "The Moor Brute (elite)",
      unlocks: "Gear drops: bows, wands, armor",
    },
    {
      id: 7,
      name: "Cinderfall Pass",
      chapter: "Ch.7",
      direction: "West road",
      levelRange: [10, 14],
      shrineTier: 4,
      status: "live",
      door: "West road out of the village — the cinder gate",
      hazard: "Ash bogs drag your boots; lava pools are death; ember crystals glow at night",
      crop: "—",
      material: "Ember crystals (future)",
      npc: "—",
      boss: "— (flamecaller packs & cinder hounds)",
      unlocks: "Ash Wand cache, Embercore Wand charter reward",
    },
    {
      id: 8,
      name: "Frostmere Hollow",
      chapter: "Ch.8",
      direction: "North — the frozen gate in the deepwood",
      levelRange: [12, 16],
      shrineTier: 4,
      status: "live",
      door: "Frozen gate north of the forest trail",
      hazard: "Ice sheets carry your momentum; deep snow slows; frozen ponds block",
      crop: "—",
      material: "Rime shards (future)",
      npc: "—",
      boss: "The Rimemaul (elite brute)",
      unlocks: "Warden Plate charter reward, coin vaults",
    },
    {
      // TEMPLATE — copy this record to ship a new chapter. Nothing in
      // Levels 1-5 needs to change; the door picks where it opens.
      id: 99,
      name: "Level N: <Biome Name>",
      chapter: "Ch.6",
      direction: "South / World Gate / Vault II+",
      levelRange: [31, null],
      shrineTier: 6,
      status: "template",
      door: "A locked map edge, an unopened gate, or a deeper Vault floor",
      hazard: "One simple rule (frost needs lanterns / noon is deadly / ...)",
      crop: "1 new crop",
      material: "1 new material",
      npc: "1 rescued NPC (moves into the village)",
      boss: "<Chapter boss>",
      unlocks: "Endless Depth Rift floors fill gaps between updates",
    },
  ],

  // ------------------------------------------------------------------
  // GEAR TIERS — Tier ladder plus the open-ended Temper track (+1..+∞)
  // ------------------------------------------------------------------
  GEAR_TIERS: [
    { tier: 0, name: "Rusty Sword",   dmg: 10, cost: null },
    { tier: 1, name: "Iron Sword",    dmg: 14, cost: { coins: 35 } },
    { tier: 2, name: "Ember Sword",  dmg: 19, cost: null },   // hidden chest
    { tier: 3, name: "Runesteel Edge", dmg: 25, cost: { coins: 120 } },
    { tier: 4, name: "Dawnforged Blade", dmg: 32, cost: null }, // future chapter
  ],
  TEMPER: { dmgPerTemper: 2, coins: 15, duskShards: 3 },
  ATTUNE: { valueBonus: 0.06, coins: 20, essence: 4 },


  // ------------------------------------------------------------------
  // WEAPON TYPES — the hero's arsenal. Swords swing, bows shoot arrows,
  // wands hurl bolts. Each has a tier ladder found as drops/chests.
  // ------------------------------------------------------------------
  WEAPON_TYPES: {
    sword: { name: "Swords", cadence: 0.30, tiers: CFG.SWORDS.map((s) => ({ name: s.name, dmg: s.dmg })) },
    bow:   { name: "Bows", cadence: 0.45, projSpeed: 430,
             tiers: [{ name: "Short Bow", dmg: 7 }, { name: "Yew Bow", dmg: 12 }, { name: "Moorwood Bow", dmg: 18 }] },
    wand:  { name: "Wands", cadence: 0.62, projSpeed: 250,
             tiers: [{ name: "Gnarled Stick", dmg: 11 }, { name: "Ash Wand", dmg: 18 }, { name: "Embercore Wand", dmg: 26 }] },
  },

  // ------------------------------------------------------------------
  // ARMOR — flat damage reduction, worn in the gear slot
  // ------------------------------------------------------------------
  ARMORS: [
    { id: "leather",   name: "Leather Vest",  dr: 0.10 },
    { id: "moormail",  name: "Moor Iron Mail", dr: 0.18 },
    { id: "wardenplate", name: "Warden Plate", dr: 0.25 },
  ],

  // ------------------------------------------------------------------
  // SHRINE (BEACON) TIERS — light radius, growth & loot scale with tier
  // ------------------------------------------------------------------
  SHRINE_TIERS: [
    { tier: 1, radius: 120, growth: 1.0, loot: 1.0, note: "A dim ember" },
    { tier: 2, radius: 150, growth: 1.0, loot: 1.0, note: "The alcove glows again" },
    { tier: 3, radius: 185, growth: 1.0, loot: 1.1, note: "The fog pulls back" },
    { tier: 4, radius: 220, growth: 1.0, loot: 1.15, note: "Roads wake beyond the hills" },
    { tier: 5, radius: 260, growth: 1.0, loot: 1.25, note: "The lattice stirs" },
  ],

  // ------------------------------------------------------------------
  // RESOURCES — the no-cap economy (chapters keep feeding these)
  // ------------------------------------------------------------------
  RESOURCES: {
    duskShards: { name: "Dusk Shards", from: "fallen Dusk vermin & bosses" },
    essence:    { name: "Harvest Essence", from: "every crop harvest" },
    timber:     { name: "Ancient Timber", from: "Ch.2 (planned)" },
    corestone:  { name: "Corestone", from: "Ch.4 (planned)" },
  },

  // ------------------------------------------------------------------
  // ENEMIES — chapter-tagged. New chapters append enemy records here.
  // ------------------------------------------------------------------
  // ACTIVITIES — fishing tables and cooking recipes.
  // Fishing: each area names a table; rarer fish have a smaller strike
  // zone and a faster needle. Cooking: crops + fish + berries become
  // dawn-long buffs served at the village campfire.
  // ------------------------------------------------------------------
  FISH: {
    valley: [
      { id: "bluegill", name: "Bluegill",     value: 8,  zone: 0.30, speed: 0.9, rarity: 40 },
      { id: "carp",     name: "Pond Carp",    value: 14, zone: 0.24, speed: 1.1, rarity: 32 },
      { id: "silverfin", name: "Silverfin",   value: 20, zone: 0.19, speed: 1.3, rarity: 18 },
      { id: "mooncarp", name: "Moon Carp",    value: 42, zone: 0.12, speed: 1.6, rarity: 6 },
      { id: "boot",     name: "Old Boot",     value: 1,  zone: 0.34, speed: 0.8, rarity: 4 },
    ],
    moor: [
      { id: "mudfish",  name: "Mud Darter",   value: 12, zone: 0.28, speed: 0.95, rarity: 40 },
      { id: "bogeel",   name: "Bog Eel",      value: 24, zone: 0.18, speed: 1.35, rarity: 24 },
      { id: "lantern",  name: "Lantern Carp", value: 40, zone: 0.13, speed: 1.55, rarity: 10 },
      { id: "boot",     name: "Old Boot",     value: 1,  zone: 0.34, speed: 0.8, rarity: 6 },
    ],
    frostmere: [
      { id: "char",     name: "Frost Char",   value: 18, zone: 0.26, speed: 1.0, rarity: 38 },
      { id: "pike",     name: "Iron Pike",    value: 30, zone: 0.17, speed: 1.45, rarity: 20 },
      { id: "iceglass", name: "Iceglass Eel", value: 52, zone: 0.11, speed: 1.7, rarity: 7 },
      { id: "boot",     name: "Old Boot",     value: 1,  zone: 0.34, speed: 0.8, rarity: 5 },
    ],
  },

  RECIPES: [
    { id: "stew",   name: "Emberroot Stew",  desc: "Heals you full and +3 ATK until dawn", need: { ember: 2, fish: 1 }, atk: 3 },
    { id: "pie",    name: "Pumpkin Pie",      desc: "Heals you full and +25 max HP until dawn", need: { pump: 1, berry: 2 }, hp: 25 },
    { id: "skewer", name: "Sunfish Skewer",   desc: "Heals you full and +15% speed until dawn", need: { sun: 1, fish: 1 }, spd: 0.15 },
  ],

  // ------------------------------------------------------------------
  // BOUNTIES — the endless mission loop that opens after Chapter Two.
  // The Crossroads beacon hands out one bounty at a time; claim it and
  // the next one follows. Progress rides the same counters as charters.
  // ------------------------------------------------------------------
  BOUNTIES: [
    { key: "patrol",  type: "kill",    area: null,        need: 12, coins: 90,  dusk: 2, label: "slay 12 Dusk vermin anywhere" },
    { key: "cinder",  type: "kill",    area: "cinderfall", need: 6, coins: 70,  dusk: 1, label: "slay 6 vermin in Cinderfall Pass" },
    { key: "moor",    type: "kill",    area: "moor",      need: 6, coins: 70,  dusk: 1, label: "slay 6 vermin in Duskmoor Marsh" },
    { key: "frost",   type: "kill",    area: "frostmere", need: 6, coins: 70,  dusk: 1, label: "slay 6 vermin in Frostmere Hollow" },
    { key: "harvest", type: "harvest", area: null,        need: 4, coins: 60,  dusk: 1, label: "harvest 4 crops" },
    { key: "cache",   type: "chest",   area: null,        need: 2, coins: 80,  dusk: 1, label: "open 2 caches" },
    { key: "purse",   type: "coin",    area: null,        need: 80, coins: 100, dusk: 1, label: "gather 80 coins" },
  ],

  // ------------------------------------------------------------------
  // GOAL CHARTERS — every level carries a three-tier goal ladder.
  // Tier I: the area's basic hunt · Tier II: master its signature loop ·
  // Tier III: the capstone (elite, vault, or signature gear).
  // Progress lives in Game.charter and auto-claims its reward.
  // ------------------------------------------------------------------
  CHARTERS: [
    {
      area: "overworld", name: "Eldergrove Charter", color: "#9fe86a",
      tiers: [
        { title: "Cull the Dusk", desc: "Slay 7 vermin in the valley", type: "kill", need: 7, reward: { coins: 30 } },
        { title: "First Harvest", desc: "Harvest 3 crops", type: "harvest", need: 3, reward: { coins: 40, essence: 2 } },
        { title: "Light the Beacon", desc: "Relight the beacon and finish the tale", type: "flag", key: "beaconLit", need: 1, reward: { coins: 100, duskShards: 3 } },
      ],
    },
    {
      area: "moor", name: "Duskmoor Charter", color: "#9fd8c8",
      tiers: [
        { title: "Thin the Marsh", desc: "Slay 6 moor vermin", type: "kill", need: 6, reward: { coins: 40 } },
        { title: "Dressed for Muck", desc: "Own the Moor Iron Mail", type: "gear", item: { kind: "armor", armorId: "moormail" }, need: 1, reward: { coins: 60, duskShards: 2 } },
        { title: "Warden of the Moor", desc: "Open the moor's three caches", type: "chest", need: 3, reward: { item: { kind: "weapon", weaponType: "bow", tier: 2 } } },
      ],
    },
    {
      area: "cinderfall", name: "Cinderfall Charter", color: "#ff9b5a",
      tiers: [
        { title: "Ash and Ember", desc: "Slay 6 cinder vermin", type: "kill", need: 6, reward: { coins: 50 } },
        { title: "Smelted Purse", desc: "Gather 40 coins in the pass", type: "coin", need: 40, reward: { coins: 60, duskShards: 2 } },
        { title: "Embercore", desc: "Open 2 caches in the pass", type: "chest", need: 2, reward: { item: { kind: "weapon", weaponType: "wand", tier: 2 } } },
      ],
    },
    {
      area: "frostmere", name: "Frostmere Charter", color: "#9fd8f0",
      tiers: [
        { title: "Break the Ice", desc: "Slay 6 rime vermin", type: "kill", need: 6, reward: { coins: 50 } },
        { title: "Cold Comfort", desc: "Open 2 caches in the hollow", type: "chest", need: 2, reward: { coins: 60, duskShards: 2 } },
        { title: "The Silent Cold", desc: "Slay the Rimemaul", type: "slay", enemy: "rimemaul", need: 1, reward: { item: { kind: "armor", armorId: "wardenplate" } } },
      ],
    },
  ],

  // ------------------------------------------------------------------
  ENEMIES: {
    slime:    { chapter: 1, hp: 22,  dmg: 6,  speed: 70,   xp: 8,   coins: [1, 2], aggro: 230, r: 13, duskChance: 0.20, ai: "hop" },
    crawler:  { chapter: 1, hp: 26,  dmg: 7,  speed: 76,   xp: 10,  coins: [1, 3], aggro: 240, r: 13, duskChance: 0.28, ai: "hop" },
    alpha:    { chapter: 1, hp: 90,  dmg: 12, speed: 58,   xp: 30,  coins: [4, 7], aggro: 250, r: 21, duskChance: 1, duskCount: 3, ai: "hop" },
    skeleton: { chapter: 1, hp: 44,  dmg: 10, speed: 92,   xp: 16,  coins: [2, 4], aggro: 260, r: 14, duskChance: 0.22, ai: "lunge" },
    wisp:     { chapter: 1, hp: 26,  dmg: 9,  speed: 78,   xp: 14,  coins: [3, 5], aggro: 300, r: 11, duskChance: 0.25,
                boltSpeed: 195, fireCD: 2.1, keepDist: 175, ai: "ranged" },
    duskling: { chapter: 1, hp: 16,  dmg: 5,  speed: 108, xp: 6,   coins: [1, 2], aggro: 260, r: 10, duskChance: 0.15, ai: "hop" },
    golem:    { chapter: 5, hp: 340, dmg: 16, speed: 52,   xp: 150, coins: [0, 0], aggro: 9999, r: 26, duskChance: 1, duskCount: 4,
                slamR: 98, slamDmg: 16, rockDmg: 12, ai: "boss" },
    // Roads Beyond: Duskmoor Marsh — richer loot, drops gear
    bogling:  { chapter: 6, hp: 34,  dmg: 9,  speed: 84,  xp: 16,  coins: [3, 6],  aggro: 250, r: 13, duskChance: 0.3,
                ai: "hop", gearDrop: { chance: 0.07, pool: ["armor:leather", "bow:0", "wand:0"] } },
    stalker:  { chapter: 6, hp: 30,  dmg: 11, speed: 66,  xp: 22,  coins: [4, 7],  aggro: 320, r: 13, duskChance: 0.3,
                ai: "ranged", boltSpeed: 170, fireCD: 1.9, keepDist: 170,
                gearDrop: { chance: 0.12, pool: ["bow:1", "bow:0", "wand:0", "armor:leather"] } },
    brute:    { chapter: 6, hp: 95,  dmg: 15, speed: 74,  xp: 40,  coins: [7, 12], aggro: 280, r: 19, duskChance: 0.5, duskCount: 2,
                ai: "brute", gearDrop: { chance: 0.16, pool: ["armor:moormail", "wand:1", "bow:1", "armor:leather"] } },
    // Cinderfall Pass — ash & ember vermin (Ch.7)
    cinderling:  { chapter: 7, hp: 40, dmg: 10, speed: 82, xp: 20, coins: [4, 7], aggro: 250, r: 13, duskChance: 0.3, ai: "hop",
                   gearDrop: { chance: 0.08, pool: ["wand:1", "armor:leather"] } },
    hound:       { chapter: 7, hp: 34, dmg: 12, speed: 112, xp: 24, coins: [5, 8], aggro: 300, r: 14, duskChance: 0.3, ai: "lunge",
                   gearDrop: { chance: 0.10, pool: ["bow:1", "bow:0"] } },
    flamecaller: { chapter: 7, hp: 44, dmg: 11, speed: 70, xp: 26, coins: [6, 9], aggro: 320, r: 12, duskChance: 0.35, ai: "ranged",
                   boltSpeed: 210, fireCD: 1.8, keepDist: 185,
                   gearDrop: { chance: 0.12, pool: ["wand:1", "armor:moormail"] } },
    // Frostmere Hollow — rime vermin (Ch.8)
    frostling:  { chapter: 8, hp: 46, dmg: 11, speed: 76, xp: 24, coins: [5, 8], aggro: 250, r: 13, duskChance: 0.32, ai: "hop",
                  gearDrop: { chance: 0.08, pool: ["bow:0", "armor:leather"] } },
    rimehound:  { chapter: 8, hp: 52, dmg: 13, speed: 106, xp: 30, coins: [6, 9], aggro: 310, r: 14, duskChance: 0.32, ai: "lunge",
                  gearDrop: { chance: 0.10, pool: ["bow:1", "wand:0"] } },
    iceweaver:  { chapter: 8, hp: 40, dmg: 10, speed: 72, xp: 28, coins: [7, 10], aggro: 330, r: 12, duskChance: 0.35, ai: "ranged",
                  boltSpeed: 190, fireCD: 2.0, keepDist: 195,
                  gearDrop: { chance: 0.12, pool: ["wand:1", "armor:moormail"] } },
    rimemaul:   { chapter: 8, hp: 150, dmg: 15, speed: 66, xp: 70, coins: [12, 18], aggro: 300, r: 20, duskChance: 0.8, duskCount: 2, ai: "brute",
                  gearDrop: { chance: 0.4, pool: ["armor:moormail", "bow:1", "wand:1"] } },
  },

  // ------------------------------------------------------------------
  // CROPS — Dewleaf is the Ch.1 starter; chapters append their own.
  // ------------------------------------------------------------------
  CROPS: {
    dewleaf: { chapter: 1, name: "Dewleaf",  days: 1, value: 9,  heartChance: 0.15, potionChance: 0 },
    ember:   { chapter: 1, name: "Emberroot", days: 1, value: 12, heartChance: 0.25, potionChance: 0 },
    pump:    { chapter: 1, name: "Pumpkin",  days: 2, value: 30, heartChance: 0.4,  potionChance: 0 },
    sun:     { chapter: 1, name: "Sunflower", days: 3, value: 55, heartChance: 0,   potionChance: 0.6 },
  },

  // The player-facing start of Chapter One (the "you wake up" state)
  START: { hp: 88, potions: 2, coins: 0, note: "bruised, penniless, two cracked flasks" },
};

// ============ live wiring: the registry feeds the running game ============
// Enemies, crops, gear tiers and shrine data all flow from Content into the
// engine's config, so a chapter update is a data change, not an engine one.
(function wire() {
  // enemies: merge + keep existing entries authoritative (registry wins)
  for (const k of Object.keys(Content.ENEMIES)) CFG.ENEMIES[k] = Content.ENEMIES[k];
  // crops: registry replaces the static table (adds dewleaf)
  CFG.CROPS = Content.CROPS;
  CFG.SHOP.SEED_COST.dewleaf = 5;
  // gear: runesteel joins the ladder (dawnforged waits for its chapter)
  if (!CFG.SWORDS[3]) CFG.SWORDS.push({ name: "Runesteel Edge", dmg: 25, blade: "#b8c4ff", hilt: "#3a3f6a", glow: "rgba(150,170,255,0.5)" });
  CFG.WEAPON_TYPES = Content.WEAPON_TYPES;
  CFG.ARMORS = Content.ARMORS;
  CFG.TEMPER = Content.TEMPER;
  CFG.ATTUNE = Content.ATTUNE;
  CFG.SHRINE_TIERS = Content.SHRINE_TIERS;
})();
