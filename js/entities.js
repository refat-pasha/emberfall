// ============ EMBERFALL — entities: player, enemies, boss, pickups, particles ============
"use strict";

// ---------------------------------------------------------------- particles
class ParticleSystem {
  constructor() { this.list = []; }

  spawn(o) {
    this.list.push({
      x: o.x, y: o.y,
      vx: o.vx || 0, vy: o.vy || 0,
      life: o.life || 0.5, maxLife: o.life || 0.5,
      size: o.size || 3,
      color: o.color || "#fff",
      grav: o.grav || 0,
      fade: o.fade !== false,
      shrink: o.shrink !== false,
      shape: o.shape || "circle",
    });
  }

  sparks(x, y, color, n = 8, speed = 120) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = speed * (0.4 + Math.random() * 0.8);
      this.spawn({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.25 + Math.random() * 0.2, size: 2 + Math.random() * 2, color });
    }
  }

  burst(x, y, color, n = 14, speed = 90) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.4;
      this.spawn({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, life: 0.5 + Math.random() * 0.3, size: 2.5, color, grav: 60 });
    }
  }

  goo(x, y, color = "#54b04a", n = 10) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn({ x, y, vx: Math.cos(a) * (40 + Math.random() * 60), vy: Math.sin(a) * (40 + Math.random() * 60) - 60, life: 0.4 + Math.random() * 0.3, size: 2 + Math.random() * 3, color, grav: 400 });
    }
  }

  dust(x, y, n = 4) {
    for (let i = 0; i < n; i++) {
      this.spawn({ x: x + (Math.random() - 0.5) * 10, y: y + (Math.random() - 0.5) * 4, vx: (Math.random() - 0.5) * 30, vy: -20 - Math.random() * 20, life: 0.3 + Math.random() * 0.25, size: 2.5, color: "rgba(180,170,150,0.6)", grav: 0 });
    }
  }

  ember(x, y) {
    this.spawn({ x, y, vx: (Math.random() - 0.5) * 12, vy: -18 - Math.random() * 14, life: 0.8 + Math.random() * 0.6, size: 1.5 + Math.random() * 1.5, color: `rgba(255,${140 + Math.random() * 60 | 0},50,0.8)`, grav: -10 });
  }

  leaf(x, y) {
    this.spawn({ x, y, vx: -14 - Math.random() * 12, vy: 12 + Math.random() * 10, life: 2.2 + Math.random() * 1.5, size: 2.5, color: ["#7ba04a", "#a8934a", "#5f8a4a"][Math.random() * 3 | 0], grav: 4 });
  }

  levelBurst(x, y) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      this.spawn({ x, y: y - 14, vx: Math.cos(a) * 70, vy: Math.sin(a) * 70 - 40, life: 0.7, size: 3, color: i % 2 ? "#ffe27a" : "#7af2dc", grav: 40 });
    }
  }

  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.life -= dt;
      if (p.life <= 0) { this.list.splice(i, 1); continue; }
      p.vy += p.grav * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }
  }

  draw(ctx) {
    for (const p of this.list) {
      const a = p.fade ? Math.max(0, p.life / p.maxLife) : 1;
      const sz = p.shrink ? p.size * a : p.size;
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, Math.max(0.5, sz), 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- damage numbers
class DamageNumbers {
  constructor() { this.list = []; }
  add(x, y, val, color = "#fff", big = false) {
    this.list.push({ x: x + (Math.random() - 0.5) * 8, y, vy: -46, val: Math.round(val), life: 0.8, maxLife: 0.8, color, big });
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const d = this.list[i];
      d.life -= dt;
      d.y += d.vy * dt;
      d.vy *= 0.94;
      if (d.life <= 0) this.list.splice(i, 1);
    }
  }
  draw(ctx) {
    for (const d of this.list) {
      const a = Math.min(1, d.life / (d.maxLife * 0.5));
      ctx.globalAlpha = a;
      ctx.font = `bold ${d.big ? 22 : 15}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(0,0,0,0.6)";
      ctx.fillText(d.val, d.x + 1, d.y + 1);
      ctx.fillStyle = d.color;
      ctx.fillText(d.val, d.x, d.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
  }
}

// ---------------------------------------------------------------- pickups
class Pickup {
  constructor(type, x, y, val = 1, item = null) {
    this.type = type; this.x = x; this.y = y;
    // gear drops carry their item descriptor (bow/wand/armor) in val
    this.val = item !== null && item !== undefined ? item : val;
    this.bobT = Math.random() * 6;
    this.age = 0;
    this.auto = false; // auto-collect: flies to the player on its own
    this.vx = (Math.random() - 0.5) * 60;
    this.vy = -60 - Math.random() * 40;
  }
  update(dt, game) {
    this.age += dt;
    this.bobT += dt;
    const p = game.player;
    if (this.age < 0.3) { // little pop out
      this.vy += 300 * dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      return;
    }
    if (this.auto) {
      // vacuum: loot zips straight to the hero
      const dx = p.x - this.x, dy = (p.y - 8) - this.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      const sp = 430;
      this.x += (dx / d) * sp * dt;
      this.y += (dy / d) * sp * dt;
      if (Math.random() < 0.35)
        game.particles.spawn({ x: this.x, y: this.y, life: 0.16, size: 1.5, color: "rgba(255,238,170,0.5)" });
      if (d < 24) this.collect(game);
      return;
    }
    const dx = p.x - this.x, dy = p.y - this.y - 8;
    const d = Math.hypot(dx, dy);
    if (this.age > 0.25 && d < CFG.PLAYER.MAGNET_R && this.type !== "key" && this.type !== "shard" && this.type !== "sword") {
      const pull = 260 * dt * (1 - d / CFG.PLAYER.MAGNET_R);
      this.x += (dx / d) * pull * 3;
      this.y += (dy / d) * pull * 3;
    }
    // collect
    if (d < 18 && this.age > 0.15) this.collect(game);
  }

  collect(game) {
    if (this.dead) return;
    this.dead = true;
    const p = game.player;
    switch (this.type) {
      case "coin":
        p.coins += this.val;
        game.stats.coinsEarned += this.val;
        game.charterCoin(this.val);
        AudioSys.sfx.coin();
        game.dmgNums.add(this.x, this.y - 10, "+" + this.val, "#ffd94a");
        break;
      case "heart":
        p.heal(20, game);
        AudioSys.sfx.heart();
        break;
      case "potion":
        p.potions += this.val;
        AudioSys.sfx.potion();
        game.toast(`+${this.val} Potion${this.val > 1 ? "s" : ""} (Q to drink)`, "#9fe0ff");
        break;
      case "gear": {
        // bows/wands/armor ride in the val slot
        const item = this.val;
        if (!item) break;
        game.addToBag(Object.assign({}, item));
        AudioSys.sfx.key();
        break;
      }
      case "dusk":
        p.duskShards += this.val;
        AudioSys.sfx.clink();
        game.dmgNums.add(this.x, this.y - 10, "+Dusk", "#b89aff");
        break;
      case "key":
        p.hasKey = true;
        AudioSys.sfx.key();
        game.toast("Iron Key obtained!", "#ffd94a");
        game.particles.burst(this.x, this.y - 10, "#ffd94a", 12);
        break;
      case "shard":
        p.hasShard = true;
        AudioSys.sfx.key();
        game.toast("Ember Shard obtained! It hums like a heartbeat.", "#ffb050");
        game.particles.burst(this.x, this.y - 10, "#ffb050", 16);
        break;
      case "sword":
        p.swordTier = Math.max(p.swordTier, this.val);
        AudioSys.sfx.chest();
        game.toast(`${CFG.SWORDS[this.val].name} equipped — the forge-fires of old still live in this blade.`, "#ff9b3d");
        game.particles.burst(this.x, this.y - 10, "#ff9b3d", 14);
        break;
    }
  }
}

// ---------------------------------------------------------------- projectiles
class Projectile {
  constructor(kind, x, y, vx, vy, dmg, owner) {
    this.kind = kind; this.x = x; this.y = y; this.vx = vx; this.vy = vy;
    this.dmg = dmg; this.life = 3; this.spin = Math.random() * 7;
    this.owner = owner || null;   // "player" = hero-fired, anything else hits the hero
    this.dead = false;
  }
  update(dt, game) {
    this.life -= dt;
    if (this.life <= 0) this.dead = true;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    // trail
    if ((this.kind === "bolt" || this.kind === "pbolt") && Math.random() < 0.6)
      game.particles.spawn({ x: this.x, y: this.y, life: 0.25, size: 2, color: this.kind === "pbolt" ? "rgba(170,130,255,0.7)" : "rgba(120,190,255,0.7)", fade: true, shrink: true });
    // wall hit
    const area = game.area;
    const hit = World.rectBlocked(area, this.x - 3, this.y - 3, 6, 6, game);
    if (hit) {
      this.dead = true;
      game.particles.sparks(this.x, this.y, this.kind === "bolt" ? "#9fe0ff" : this.kind === "pbolt" ? "#c0a0ff" : "#8a8f98", 6, 80);
      return;
    }
    // hero-fired: arrows & wand bolts strike enemies
    if (this.owner === "player") {
      for (const e of game.enemies) {
        if (e.dead) continue;
        const dx = e.x - this.x, dy = (e.y - e.r) - this.y;
        if (Math.hypot(dx, dy) < e.r + 5) {
          this.dead = true;
          e.takeHit(this.dmg, game, this.x, this.y + 10);
          return;
        }
      }
      return; // hero shots never harm the hero
    }
    // enemy shot: player hit
    const p = game.player;
    if (!p.dead && p.iframe <= 0 && p.rollT <= 0) {
      const dx = p.x - this.x, dy = p.y - 10 - this.y;
      if (Math.hypot(dx, dy) < (this.kind === "bolt" ? 14 : 16)) {
        this.dead = true;
        p.takeDamage(this.dmg, game, this.x);
      }
    }
  }
}

// ---------------------------------------------------------------- player
class Player {
  constructor(x, y) {
    this.x = x; this.y = y;
    this.hw = 9; this.hh = 7;         // feet hitbox half-extents
    this.dir = "down";
    this.moving = false;
    this.walkT = 0;

    this.maxHp = CFG.PLAYER.BASE_HP;
    this.hp = Content.START.hp;   // Ch.1: you wake bruised at 88/100
    this.level = 1;
    this.xp = 0;
    this.coins = Content.START.coins;
    this.potions = Content.START.potions;
    this.swordTier = 0;
    this.whet = 0;          // whetstone sharpenings from Bram (max 3)
    this.temper = 0;         // +N temper track (infinite, fed by Dusk Shards)
    this.attune = 0;         // beacon attunements (infinite, fed by Harvest Essence)
    this.duskShards = 0;     // currency of the endless forge
    this.essence = 0;        // harvest essence
    this.heartBought = false; // heart tonic purchased
    this.boots = 0;           // Traveler's Boots from Bram (+5% speed each, max 4)
    this.weaponType = "sword"; // sword | bow | wand
    this.wtiers = { sword: 0, bow: 0, wand: 0 }; // tier per weapon type
    this.armor = null;        // { id, name, dr }
    this.bag = [];            // backpack of gear items
    this.seeds = { dewleaf: 0, ember: 0, pump: 0, sun: 0 };
    this.crops = { dewleaf: 0, ember: 0, pump: 0, sun: 0 }; // harvested produce (cooking)
    this.fish = 0;          // fish in the creel (cooking)
    this.caught = {};       // species -> count (fishing log)
    this.berries = 0;       // foraged berries
    this.meal = null;       // dawn-long cooking buff { id, atk, spd, hp }
    this.hasKey = false;
    this.hasShard = false;

    this.attackT = 0; this.attackCd = 0;
    this.rollT = 0; this.rollCd = 0; this.rollDir = "down";
    this.iframe = 0;
    this.hurtT = 0;
    this.stepT = 0;
    this.dead = false;
    this.swingHits = new Set();
    this.kbx = 0; this.kby = 0;
    this.ivx = 0; this.ivy = 0; // ice momentum (frostmere)
  }

  get dmg() {
    const wt = CFG.WEAPON_TYPES[this.weaponType] || CFG.WEAPON_TYPES.sword;
    const tier = this.weaponType === "sword" ? this.swordTier : (this.wtiers[this.weaponType] || 0);
    const base = wt.tiers[Math.min(tier, wt.tiers.length - 1)].dmg;
    return base
      + this.whet * CFG.SHOP.WHET_BONUS
      + this.temper * CFG.TEMPER.dmgPerTemper
      + (this.level - 1) * CFG.LEVEL.autoDmg
      + (this.meal && this.meal.atk ? this.meal.atk : 0);
  }
  get dr() { return this.armor ? this.armor.dr : 0; }
  get speedFactor() {
    return 1 + Math.min(0.2, this.boots * CFG.BOOTS.BONUS) + (this.meal && this.meal.spd ? this.meal.spd : 0);
  }
  get speed() { return CFG.PLAYER.SPEED * this.speedFactor; }
  get cropValueMult() { return 1 + this.attune * CFG.ATTUNE.valueBonus; }
  get seedCount() { return this.seeds.dewleaf + this.seeds.ember + this.seeds.pump + this.seeds.sun; }

  heal(n, game) {
    const before = this.hp;
    this.hp = Math.min(this.maxHp, this.hp + n);
    if (this.hp > before) {
      game.dmgNums.add(this.x, this.y - 30, "+" + (this.hp - before), "#6dff6d");
      game.particles.burst(this.x, this.y - 16, "#ff7a8a", 8, 60);
    }
  }

  addXP(n, game) {
    this.xp += n;
    game.dmgNums.add(this.x, this.y - 36, "+" + n + " XP", "#b9a0ff");
    while (this.xp >= CFG.LEVEL.xpFor(this.level)) {
      this.xp -= CFG.LEVEL.xpFor(this.level);
      this.level++;
      this.maxHp += CFG.LEVEL.autoHp;
      this.hp = Math.min(this.maxHp, this.hp + CFG.LEVEL.autoHeal);
      game.particles.levelBurst(this.x, this.y);
      game.shake(4, 0.3);
      AudioSys.sfx.levelup();
      game.toast(`Level ${this.level}! +${CFG.LEVEL.autoHp} max HP, +${CFG.LEVEL.autoDmg} damage`, "#ffe27a");
    }
  }

  takeDamage(n, game, srcX) {
    if (this.iframe > 0 || this.rollT > 0 || this.dead) return;
    if (this.armor) n = Math.max(1, Math.round(n * (1 - this.dr)));
    this.hp -= n;
    this.hurtT = 0.3;
    this.iframe = CFG.PLAYER.IFRAME;
    AudioSys.sfx.hurt();
    game.shake(5, 0.25);
    game.dmgNums.add(this.x, this.y - 28, n, "#ff6a5a", true);
    // knockback
    const dx = this.x - srcX;
    const d = Math.max(1, Math.abs(dx));
    this.kbx = (dx / d) * 180;
    this.kby = -60;
    if (this.hp <= 0) {
      this.hp = 0;
      this.dead = true;
      game.onPlayerDeath();
    }
  }

  attack() {
    this.attackT = CFG.PLAYER.ATTACK_TIME;
    this.attackCd = CFG.PLAYER.ATTACK_TIME + CFG.PLAYER.ATTACK_CD;
    this.swingHits.clear();
    AudioSys.sfx.sword();
  }

  // bow / wand: fire a hero-owned projectile
  shoot(game) {
    const wt = CFG.WEAPON_TYPES[this.weaponType];
    this.attackCd = wt.cadence;
    const ang = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[this.dir];
    const kind = this.weaponType === "bow" ? "arrow" : "pbolt";
    game.projectiles.push(new Projectile(kind, this.x, this.y - 12, Math.cos(ang) * wt.projSpeed, Math.sin(ang) * wt.projSpeed, this.dmg, "player"));
    AudioSys.sfx.bolt();
    game.particles.sparks(this.x, this.y - 12, this.weaponType === "bow" ? "#e8d8b0" : "#b8a0ff", 4, 60);
  }

  // Auto-face the nearest enemy when attacking — no more swinging at empty air.
  autoFaceEnemy(game) {
    let best = null, bestD = CFG.PLAYER.AUTO_FACE_RANGE;
    for (const e of game.enemies) {
      if (e.dead) continue;
      const dx = e.x - this.x;
      const dy = (e.y - e.r) - (this.y - 10); // enemy body center vs player center
      const d = Math.hypot(dx, dy);
      if (d < bestD) { bestD = d; best = { dx, dy }; }
    }
    if (!best) return; // nothing nearby: keep current facing
    if (Math.abs(best.dx) >= Math.abs(best.dy)) this.dir = best.dx > 0 ? "right" : "left";
    else this.dir = best.dy > 0 ? "down" : "up";
  }

  roll(vec) {
    this.rollT = CFG.PLAYER.ROLL_TIME;
    this.rollCd = CFG.PLAYER.ROLL_TIME + CFG.PLAYER.ROLL_CD;
    if (vec.x || vec.y) {
      if (Math.abs(vec.x) > Math.abs(vec.y)) this.rollDir = vec.x > 0 ? "right" : "left";
      else this.rollDir = vec.y > 0 ? "down" : "up";
    } else {
      this.rollDir = this.dir;
    }
    AudioSys.sfx.roll();
  }

  update(dt, game) {
    const P = CFG.PLAYER;
    this.attackCd = Math.max(0, this.attackCd - dt);
    this.rollCd = Math.max(0, this.rollCd - dt);
    this.iframe = Math.max(0, this.iframe - dt);
    this.hurtT = Math.max(0, this.hurtT - dt);

    const vec = Input.moveVec();
    this.moving = false;

    // --- roll ---
    if (Input.pressed("ShiftLeft", "ShiftRight", "KeyK") && this.rollCd <= 0 && this.rollT <= 0) {
      this.roll(vec);
    }
    if (this.rollT > 0) {
      this.rollT -= dt;
      const sp = P.ROLL_SPEED * this.speedFactor * (this.rollT / P.ROLL_TIME * 0.5 + 0.5);
      let vx = 0, vy = 0;
      if (this.rollDir === "left") vx = -sp;
      else if (this.rollDir === "right") vx = sp;
      else if (this.rollDir === "up") vy = -sp;
      else vy = sp;
      World.move(game.area, this, vx * dt, vy * dt, game);
      if (Math.random() < 0.5) game.particles.dust(this.x, this.y, 1);
      return;
    }

    // --- attack ---
    if ((Input.pressed("Space", "KeyJ") || (Input.mouse.clicked && game.mouseAim)) && this.attackCd <= 0) {
      // melee swings auto-face the nearest enemy; ranged shots fire along
      // your facing (aim by moving) so a wandering foe can't hijack your aim
      if (this.weaponType === "sword") { this.autoFaceEnemy(game); this.attack(); }
      else this.shoot(game);
    }
    if (this.attackT > 0) this.attackT -= dt;

    // --- movement ---
    // terrain: ash bogs slow you down; ice takes your momentum and keeps it
    const terr = World.terrainAt(game.area, this.x, this.y);
    let vx = vec.x * this.speed, vy = vec.y * this.speed;
    if (terr.slide) {
      const accel = 1500;
      this.ivx = (this.ivx || 0) + vec.x * accel * dt;
      this.ivy = (this.ivy || 0) + vec.y * accel * dt;
      const fr = Math.pow(0.14, dt); // light friction — you glide
      this.ivx *= fr; this.ivy *= fr;
      const sp = Math.hypot(this.ivx, this.ivy), cap = this.speed * 1.4;
      if (sp > cap) { this.ivx *= cap / sp; this.ivy *= cap / sp; }
      vx = this.ivx; vy = this.ivy;
    } else {
      this.ivx = 0; this.ivy = 0;
      vx *= terr.slow; vy *= terr.slow;
    }
    if (this.attackT > P.ATTACK_TIME * 0.55) { vx *= 0.25; vy *= 0.25; } // slight slow during swing
    // knockback decay
    this.kbx *= Math.pow(0.001, dt); this.kby *= Math.pow(0.001, dt);
    vx += this.kbx; vy += this.kby;

    if (vx || vy) {
      this.moving = true;
      this.walkT += dt;
      if (Math.abs(vec.x) > Math.abs(vec.y)) this.dir = vec.x > 0 ? "right" : "left";
      else if (vec.y || vec.x) this.dir = vec.y > 0 ? "down" : "up";
      this.stepT -= dt;
      if (this.stepT <= 0) { this.stepT = 0.28; game.particles.dust(this.x, this.y, 1); }
    }
    const before = { x: this.x, y: this.y };
    const res = World.move(game.area, this, vx * dt, vy * dt, game);
    game.handleBumps(res, this);

    // swing hitbox -> damage enemies
    if (this.attackT > 0) {
      const prog = 1 - this.attackT / P.ATTACK_TIME;
      if (prog > 0.15) {
        const hb = this.swingBox();
        for (const e of game.enemies) {
          if (e.dead || this.swingHits.has(e)) continue;
          if (this.overlapEnemy(hb, e)) {
            this.swingHits.add(e);
            e.takeHit(this.dmg, game, this.x, this.y);
          }
        }
        // also breakable? none
      }
    }
  }

  swingBox() {
    const P = CFG.PLAYER;
    const cx = this.x, cy = this.y - 10;
    let ox = 0, oy = 0;
    if (this.dir === "left") ox = -P.ATTACK_REACH - 8;
    if (this.dir === "right") ox = P.ATTACK_REACH + 8;
    if (this.dir === "up") oy = -P.ATTACK_REACH - 8;
    if (this.dir === "down") oy = P.ATTACK_REACH + 8;
    return { x: cx + ox - P.ATTACK_W / 2, y: cy + oy - P.ATTACK_H / 2, w: P.ATTACK_W, h: P.ATTACK_H };
  }

  overlapEnemy(hb, e) {
    const ex = e.x - e.r, ey = e.y - e.r - e.z, ew = e.r * 2, eh = e.r * 2;
    return hb.x < ex + ew && hb.x + hb.w > ex && hb.y < ey + eh && hb.y + hb.h > ey;
  }

  draw(ctx, t) { Sprites.player(ctx, this, t); }
}

// ---------------------------------------------------------------- enemies
class Enemy {
  constructor(type, x, y) {
    const c = CFG.ENEMIES[type];
    this.type = type;
    this.x = x; this.y = y;
    this.z = 0;
    this.hw = c.r * 0.7; this.hh = c.r * 0.55;
    this.r = c.r;
    this.hp = c.hp; this.maxHp = c.hp;
    this.dmg = c.dmg;
    this.speed = c.speed;
    this.aggro = c.aggro;
    this.dead = false;
    this.hurtT = 0;
    this.animT = Math.random() * 10;
    this.seed = Math.random();
    this.state = "idle";
    this.stateT = 0;
    this.contactCd = 0;
    this.faceX = 0;
    this.kbx = 0; this.kby = 0;
    this.moving = false;
    this.nightSpawn = false;
    // slime
    this.hopT = Math.random() * 1.2;
    this.hopping = false;
    this.hopPhase = 0;
    this.hopVx = 0; this.hopVy = 0;
    // skeleton
    this.wanderT = 0; this.wanderDir = { x: 0, y: 0 };
    this.lungeDone = false;
    // wisp
    this.fireT = 1 + Math.random() * 1.5;
  }

  distTo(p) { return Math.hypot(p.x - this.x, p.y - this.y); }

  takeHit(dmg, game, fromX, fromY) {
    this.hp -= dmg;
    this.hurtT = 0.12;
    AudioSys.sfx.hit();
    game.shake(2.5, 0.12);
    const dx = this.x - fromX, dy = this.y - fromY;
    const d = Math.max(1, Math.hypot(dx, dy));
    this.kbx = (dx / d) * 200; this.kby = (dy / d) * 200;
    game.dmgNums.add(this.x, this.y - this.r - 12, dmg, dmg >= 20 ? "#ffd94a" : "#fff");
    const col = { slime: "#54b04a", skeleton: "#e6e2d6", wisp: "#9fe0ff", golem: "#8a8595" }[this.type];
    game.particles.sparks(this.x, this.y - this.r, col, 6, 100);
    if (this.hp <= 0) this.die(game);
  }

  die(game) {
    this.dead = true;
    const c = CFG.ENEMIES[this.type];
    game.stats.kills++;
    game.charterKill(this.type);
    if (this.type === "slime" || this.type === "crawler") {
      game.particles.goo(this.x, this.y, this.type === "crawler" ? "#6a4a8a" : "#54b04a");
      if (game.quest.stage === 1) game.quest.slimeKills++;
    } else if (this.type === "skeleton") {
      game.particles.burst(this.x, this.y - 10, "#e6e2d6", 12, 110);
    } else if (this.type === "wisp" || this.type === "stalker" || this.type === "flamecaller" || this.type === "iceweaver") {
      game.particles.burst(this.x, this.y - 16, this.type === "iceweaver" ? "#bfe8ff" : this.type === "flamecaller" ? "#ff9a3a" : "#9fe0ff", 14, 120);
      if (this.type === "flamecaller") game.particles.burst(this.x, this.y - 10, "#ff5a1a", 8, 90);
    } else if (this.type === "cinderling" || this.type === "hound") {
      game.particles.burst(this.x, this.y - 10, this.type === "hound" ? "#a85a30" : "#ff7a2a", 12, 110);
    } else if (this.type === "frostling" || this.type === "rimehound" || this.type === "rimemaul") {
      game.particles.burst(this.x, this.y - 12, this.type === "rimemaul" ? "#dff0ff" : "#bfe0f4", 14, 110);
    }
    if (this.type === "golem") { game.onBossDeath(this); return; }
    AudioSys.sfx.die();
    game.player.addXP(c.xp, game);
    // spawn-point monsters return after a while (bosses, summons & night wisps don't)
    if (!this.nightSpawn && this.spawnIdx !== undefined) game.scheduleRespawn(this);
    // drops — auto-collect: they zip to the hero
    const coins = c.coins[0] + Math.floor(Math.random() * (c.coins[1] - c.coins[0] + 1));
    const drop = (pk) => { pk.auto = true; game.pickups.push(pk); };
    for (let i = 0; i < coins; i++) drop(new Pickup("coin", this.x, this.y - 6));
    if (Math.random() < 0.32) drop(new Pickup("heart", this.x + 8, this.y - 6));
    if (Math.random() < 0.08) drop(new Pickup("potion", this.x - 8, this.y - 6, 1));
    // Dusk Shards — the currency of the endless forge
    if (c.duskChance && Math.random() < c.duskChance) {
      const n = c.duskCount || 1;
      for (let i = 0; i < n; i++) drop(new Pickup("dusk", this.x + (Math.random() - 0.5) * 16, this.y - 8));
    }
    // gear: bows, wands and armor ride the drop table
    if (c.gearDrop && Math.random() < c.gearDrop.chance) {
      const pick = c.gearDrop.pool[Math.floor(Math.random() * c.gearDrop.pool.length)];
      const [kind, arg] = pick.split(":");
      const item = kind === "armor"
        ? { kind: "armor", armorId: arg }
        : { kind: "weapon", weaponType: kind, tier: Number(arg) };
      drop(new Pickup("gear", this.x + (Math.random() - 0.5) * 12, this.y - 10, 1, item));
    }
    if (this.type === "alpha") game.toast("The Alpha Crawler falls — the north road breathes easier.", "#b89aff");
    if (this.type === "rimemaul") game.toast("The Rimemaul shatters — the hollow is quiet at last.", "#9fd8f0");
  }

  update(dt, game) {
    const p = game.player;
    this.hurtT = Math.max(0, this.hurtT - dt);
    this.stateT -= dt;
    this.contactCd -= dt;
    this.animT += dt;
    this.kbx *= Math.pow(0.001, dt); this.kby *= Math.pow(0.001, dt);
    const d = this.distTo(p);
    const alive = !p.dead;

    switch (CFG.ENEMIES[this.type].ai || "hop") {
      case "hop": this.updateSlime(dt, game, p, d, alive); break;
      case "lunge": this.updateSkeleton(dt, game, p, d, alive); break;
      case "brute": this.updateSkeleton(dt, game, p, d, alive); break;
      case "ranged": this.updateWisp(dt, game, p, d, alive); break;
      case "boss": this.updateGolem(dt, game, p, d, alive); break;
    }

    // contact damage
    if (alive && this.contactCd <= 0 && d < this.r + 10 && p.iframe <= 0 && p.rollT <= 0) {
      p.takeDamage(this.dmg, game, this.x);
      this.contactCd = 0.8;
    }
  }

  applyKb(dt, game) {
    if (Math.abs(this.kbx) > 1 || Math.abs(this.kby) > 1) {
      World.move(game.area, this, this.kbx * dt, this.kby * dt, game);
    }
  }

  updateSlime(dt, game, p, d, alive) {
    this.moving = false;
    this.applyKb(dt, game);
    if (this.hopping) {
      this.hopPhase += dt / 0.38;
      World.move(game.area, this, this.hopVx * dt, this.hopVy * dt, game);
      if (this.hopPhase >= 1) { this.hopping = false; this.hopT = 0.9 + Math.random() * 0.5; }
      return;
    }
    this.hopT -= dt;
    if (this.hopT <= 0) {
      if (alive && d < this.aggro) {
        const dx = p.x - this.x, dy = p.y - this.y;
        const dd = Math.max(1, Math.hypot(dx, dy));
        this.hopVx = (dx / dd) * 150; this.hopVy = (dy / dd) * 150;
        this.faceX = Math.sign(dx);
      } else {
        const a = Math.random() * Math.PI * 2;
        this.hopVx = Math.cos(a) * 60; this.hopVy = Math.sin(a) * 60;
        this.faceX = Math.sign(this.hopVx);
      }
      this.hopping = true; this.hopPhase = 0;
    }
  }

  updateSkeleton(dt, game, p, d, alive) {
    this.applyKb(dt, game);
    if (this.state === "telegraph") {
      this.moving = false;
      if (this.stateT <= 0) {
        this.state = "lunge"; this.stateT = 0.24; this.lungeDone = false;
        const dx = p.x - this.x, dy = p.y - this.y;
        const dd = Math.max(1, Math.hypot(dx, dy));
        this.hopVx = (dx / dd) * 300; this.hopVy = (dy / dd) * 300;
      }
      return;
    }
    if (this.state === "lunge") {
      this.moving = true;
      World.move(game.area, this, this.hopVx * dt, this.hopVy * dt, game);
      if (this.stateT <= 0) { this.state = "cool"; this.stateT = 1.1; }
      return;
    }
    if (this.state === "cool") { this.moving = false; if (this.stateT <= 0) this.state = "idle"; return; }

    // idle / chase
    if (alive && d < this.aggro) {
      this.state = "chase";
      this.moving = true;
      const dx = p.x - this.x, dy = p.y - this.y;
      const dd = Math.max(1, Math.hypot(dx, dy));
      World.move(game.area, this, (dx / dd) * this.speed * dt, (dy / dd) * this.speed * dt, game);
      if (d < 56) { this.state = "telegraph"; this.stateT = 0.38; }
    } else {
      this.state = "idle";
      // wander
      this.wanderT -= dt;
      if (this.wanderT <= 0) {
        this.wanderT = 1.6 + Math.random() * 2.4;
        const a = Math.random() * Math.PI * 2;
        this.wanderDir = Math.random() < 0.35 ? { x: 0, y: 0 } : { x: Math.cos(a), y: Math.sin(a) };
      }
      if (this.wanderDir.x || this.wanderDir.y) {
        this.moving = true;
        World.move(game.area, this, this.wanderDir.x * this.speed * 0.4 * dt, this.wanderDir.y * this.speed * 0.4 * dt, game);
      }
    }
  }

  updateWisp(dt, game, p, d, alive) {
    this.applyKb(dt, game);
    this.moving = false;
    if (!alive || d > this.aggro + 60) return;
    const c = CFG.ENEMIES.wisp;
    const dx = p.x - this.x, dy = p.y - this.y;
    const dd = Math.max(1, d);
    let mx = 0, my = 0;
    if (d < c.keepDist - 40) { mx = -dx / dd; my = -dy / dd; }
    else if (d > c.keepDist + 50) { mx = dx / dd; my = dy / dd; }
    else { mx = -dy / dd; my = dx / dd; } // strafe
    this.moving = true;
    World.move(game.area, this, mx * this.speed * dt, my * this.speed * dt, game);
    // fire
    this.fireT -= dt;
    if (this.fireT <= 0 && d < c.aggro) {
      this.fireT = c.fireCD + Math.random() * 0.5;
      const bx = p.x - this.x, by = (p.y - 12) - (this.y - 18);
      const bd = Math.max(1, Math.hypot(bx, by));
      game.projectiles.push(new Projectile("bolt", this.x, this.y - 18, (bx / bd) * c.boltSpeed, (by / bd) * c.boltSpeed, c.dmg));
      AudioSys.sfx.bolt();
    }
  }

  updateGolem(dt, game, p, d, alive) {
    this.applyKb(dt, game);
    const c = CFG.ENEMIES.golem;
    if (!this.enraged && this.hp < this.maxHp * 0.4) {
      this.enraged = true;
      this.speed *= 1.5;
      AudioSys.sfx.roar();
      game.shake(8, 0.5);
      game.toast("Maldrek is enraged!", "#ff6a4a");
    }
    // summons at thresholds
    if (!this.summoned1 && this.hp < this.maxHp * 0.66) { this.summoned1 = true; this.summon(game, 2); }
    if (!this.summoned2 && this.hp < this.maxHp * 0.33) { this.summoned2 = true; this.summon(game, 2); }

    switch (this.state) {
      case "slamWind":
        this.moving = false;
        if (this.stateT <= 0) {
          this.state = "cool"; this.stateT = 1.3;
          AudioSys.sfx.slam();
          game.shake(12, 0.4);
          game.particles.burst(this.x, this.y, "#8a8595", 22, 200);
          game.particles.dust(this.x, this.y, 10);
          if (this.distTo(p) < c.slamR + 14) p.takeDamage(c.slamDmg, game, this.x);
        }
        return;
      case "throwWind":
        this.moving = false;
        if (this.stateT <= 0) {
          this.state = "cool"; this.stateT = 1.5;
          AudioSys.sfx.throwRock();
          const baseA = Math.atan2((p.y - 14) - (this.y - 30), p.x - this.x);
          for (const off of [-0.32, 0, 0.32]) {
            const a = baseA + off;
            game.projectiles.push(new Projectile("rock", this.x, this.y - 34, Math.cos(a) * 210, Math.sin(a) * 210, c.rockDmg));
          }
        }
        return;
      case "cool":
        this.moving = false;
        if (this.stateT <= 0) this.state = "walk";
        return;
      default: {
        // walk toward player
        this.moving = true;
        const dx = p.x - this.x, dy = p.y - this.y;
        const dd = Math.max(1, d);
        World.move(game.area, this, (dx / dd) * this.speed * dt, (dy / dd) * this.speed * dt, game);
        this.stateT -= dt;
        if (this.attackDecide === undefined || this.attackDecide <= 0) {
          if (d < 120) { this.state = "slamWind"; this.stateT = 0.62; }
          else if (d < 380) { this.state = "throwWind"; this.stateT = 0.5; }
          this.attackDecide = 1.0;
        }
        break;
      }
    }
    this.attackDecide -= dt;
  }

  summon(game, n) {
    AudioSys.sfx.roar();
    game.shake(6, 0.4);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const sx = this.x + Math.cos(a) * 60, sy = this.y + Math.sin(a) * 60;
      const e = new Enemy("slime", sx, sy);
      game.enemies.push(e);
      game.particles.goo(sx, sy);
    }
  }

  draw(ctx, t) {
    const fn = Sprites[this.type] ? this.type : "slime"; // sprite per enemy type
    Sprites[fn](ctx, this, t);
  }
}
