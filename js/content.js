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
      // TEMPLATE — copy this record to ship a new chapter. Nothing in
      // Levels 1-5 needs to change; the door picks where it opens.
      id: 6,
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
  // CREST BRANCHES — one point per level, three repeatable tracks
  // ------------------------------------------------------------------
  CREST_BRANCHES: [
    {
      id: "blade", name: "Blade",
      desc: "+4 attack damage\n(Blade crest)",
      apply: (p) => { p.crest.blade++; },
    },
    {
      id: "harvest", name: "Harvest",
      desc: "+15% crop value\npotions heal +10\n(Harvest crest)",
      apply: (p) => { p.crest.harvest++; },
    },
    {
      id: "beacon", name: "Beacon",
      desc: "+10% speed\n+15% beacon light\n(Beacon crest)",
      apply: (p) => { p.crest.beacon++; },
    },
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
  ENEMIES: {
    slime:    { chapter: 1, hp: 22,  dmg: 6,  speed: 70,   xp: 8,   coins: [1, 2], aggro: 230, r: 13, duskChance: 0.20 },
    crawler:  { chapter: 1, hp: 26,  dmg: 7,  speed: 76,   xp: 10,  coins: [1, 3], aggro: 240, r: 13, duskChance: 0.28 },
    alpha:    { chapter: 1, hp: 90,  dmg: 12, speed: 58,   xp: 30,  coins: [4, 7], aggro: 250, r: 21, duskChance: 1, duskCount: 3 },
    skeleton: { chapter: 1, hp: 44,  dmg: 10, speed: 92,   xp: 16,  coins: [2, 4], aggro: 260, r: 14, duskChance: 0.22 },
    wisp:     { chapter: 1, hp: 26,  dmg: 9,  speed: 78,   xp: 14,  coins: [3, 5], aggro: 300, r: 11, duskChance: 0.25,
                boltSpeed: 195, fireCD: 2.1, keepDist: 175 },
    golem:    { chapter: 5, hp: 340, dmg: 16, speed: 52,   xp: 150, coins: [0, 0], aggro: 9999, r: 26, duskChance: 1, duskCount: 4,
                slamR: 98, slamDmg: 16, rockDmg: 12 },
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
  CFG.TEMPER = Content.TEMPER;
  CFG.ATTUNE = Content.ATTUNE;
  CFG.CREST_BRANCHES = Content.CREST_BRANCHES;
  CFG.SHRINE_TIERS = Content.SHRINE_TIERS;
})();
