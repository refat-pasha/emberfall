// ============ EMBERFALL — UI: HUD, menus, dialog rendering ============
"use strict";

const UI = {
  font: "Georgia, 'Times New Roman', serif",
  buttons: [],       // rebuilt each frame during menu draws: {x,y,w,h,label,cb,id}
  hotBtn: null,

  panel(ctx, x, y, w, h, opts = {}) {
    ctx.save();
    ctx.globalAlpha = opts.alpha ?? 0.92;
    ctx.fillStyle = "#14121c";
    ctx.fillRect(x, y, w, h);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = opts.accent || "#8a7a5a";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.strokeRect(x + 4, y + 4, w - 8, h - 8);
    ctx.restore();
  },

  // ---------- buttons (canvas) ----------
  button(ctx, x, y, w, h, label, id, cb, opts = {}) {
    const m = Input.mouse;
    const hover = m.x >= x && m.x <= x + w && m.y >= y && m.y <= y + h;
    const active = hover || (opts.hotkey && Input.pressed(opts.hotkey));
    if (hover) this.hotBtn = id;
    ctx.save();
    ctx.fillStyle = hover ? "#2a2438" : "#1c1826";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = hover ? (opts.accent || "#ffcf6a") : "#6a5f4a";
    ctx.lineWidth = 2;
    ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    ctx.fillStyle = hover ? "#ffe9b0" : "#cfc6b0";
    ctx.font = `bold ${opts.size || 20}px ${this.font}`;
    ctx.textAlign = "center";
    ctx.fillText(label, x + w / 2, y + h / 2 + (opts.size || 20) * 0.34);
    ctx.restore();
    if ((hover && Input.mouse.clicked) || active) { cb && cb(); return true; }
    return false;
  },

  // ---------- HUD ----------
  hud(ctx, game, t) {
    const p = game.player;

    // --- HP / level panel (top-left) ---
    const ph = p.hasShard ? 114 : 94;
    this.panel(ctx, 12, 12, 232, ph);
    ctx.textAlign = "left";
    // level badge
    ctx.fillStyle = "#2a2438";
    ctx.fillRect(20, 20, 40, 48);
    ctx.strokeStyle = "#8a7a5a";
    ctx.strokeRect(20.5, 20.5, 39, 47);
    ctx.fillStyle = "#ffe27a";
    ctx.font = `bold 12px ${this.font}`;
    ctx.fillText("LV", 33, 34);
    ctx.fillStyle = "#fff";
    ctx.font = `bold 22px ${this.font}`;
    ctx.fillText(String(p.level), 33, 56);

    // HP bar
    const hx = 70, hy = 22, hw = 162, hh = 16;
    ctx.fillStyle = "#0a0a10";
    ctx.fillRect(hx, hy, hw, hh);
    const hpr = Math.max(0, p.hp / p.maxHp);
    const grad = ctx.createLinearGradient(hx, 0, hx + hw, 0);
    grad.addColorStop(0, hpr > 0.35 ? "#e0483c" : "#ff8a5a");
    grad.addColorStop(1, hpr > 0.35 ? "#a02c24" : "#c05030");
    ctx.fillStyle = grad;
    ctx.fillRect(hx, hy, hw * hpr, hh);
    ctx.strokeStyle = "#5a4f3a";
    ctx.strokeRect(hx + 0.5, hy + 0.5, hw - 1, hh - 1);
    ctx.fillStyle = "rgba(255,255,255,0.15)";
    ctx.fillRect(hx, hy, hw * hpr, 4);
    ctx.fillStyle = "#fff";
    ctx.font = `bold 12px ${this.font}`;
    ctx.textAlign = "center";
    ctx.fillText(`${Math.ceil(p.hp)} / ${p.maxHp}`, hx + hw / 2, hy + 12);

    // XP bar
    const xy = hy + hh + 6;
    ctx.fillStyle = "#0a0a10";
    ctx.fillRect(hx, xy, hw, 8);
    const need = CFG.LEVEL.xpFor(p.level);
    ctx.fillStyle = "#8a6ff2";
    ctx.fillRect(hx, xy, hw * Math.min(1, p.xp / need), 8);
    ctx.strokeStyle = "#5a4f3a";
    ctx.strokeRect(hx + 0.5, xy + 0.5, hw - 1, 7);

    // potion + coins + key row
    ctx.textAlign = "left";
    const iy = xy + 16;
    // potion bottle
    ctx.fillStyle = "#b04848";
    ctx.fillRect(72, iy, 8, 10);
    ctx.fillStyle = "#d8dee8";
    ctx.fillRect(74, iy - 3, 4, 4);
    ctx.fillStyle = "#cfc6b0";
    ctx.font = `bold 12px ${this.font}`;
    ctx.fillText(`x${p.potions}`, 84, iy + 9);
    ctx.fillStyle = "#8a8272";
    ctx.font = `12px ${this.font}`;
    ctx.fillText("[Q]", 110, iy + 9);
    // coins
    ctx.fillStyle = "#f2c832";
    ctx.beginPath(); ctx.arc(136, iy + 5, 5, 0, 7); ctx.fill();
    ctx.fillStyle = "#c89a18";
    ctx.beginPath(); ctx.arc(136, iy + 5, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = "#cfc6b0";
    ctx.font = `bold 12px ${this.font}`;
    ctx.fillText(String(p.coins), 146, iy + 9);
    // key
    if (p.hasKey) {
      ctx.strokeStyle = "#ffd94a";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(182, iy + 3, 3, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(185, iy + 5); ctx.lineTo(190, iy + 10); ctx.stroke();
      ctx.fillStyle = "#cfc6b0";
      ctx.font = `12px ${this.font}`;
      ctx.fillText("Key", 194, iy + 9);
    }
    // ATK / SPD + resource stat rows (high contrast)
    ctx.font = `bold 12px ${this.font}`;
    const statY = iy + 24;
    ctx.fillStyle = "#cfc6b0";
    ctx.fillText(`ATK ${p.dmg}`, 72, statY);
    ctx.fillStyle = "#9fe0c8";
    ctx.fillText(`SPD ${Math.round(p.speed)}`, 134, statY);
    ctx.fillStyle = "#7af2dc";
    ctx.fillText(`★${game.shrineTier()}`, 200, statY);
    const resY = statY + 14;
    ctx.fillStyle = "#b89aff";
    ctx.fillText(`Dusk ${p.duskShards}`, 72, resY);
    ctx.fillStyle = "#9fe86a";
    ctx.fillText(`Ess ${p.essence}`, 142, resY);
    if (p.seedCount > 0) {
      ctx.fillStyle = "#8a8272";
      ctx.fillText(`seeds ${p.seedCount}`, 200, resY);
    }
    if (p.temper > 0) {
      ctx.fillStyle = "#b89aff";
      ctx.fillText(`+${p.temper}`, 252, statY);
    }
    if (p.hasShard) {
      ctx.fillStyle = "#ffb050";
      ctx.beginPath();
      ctx.moveTo(72, iy + 40); ctx.lineTo(76, iy + 34); ctx.lineTo(80, iy + 40); ctx.lineTo(76, iy + 45);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#cfc6b0";
      ctx.font = `12px ${this.font}`;
      ctx.fillText("Ember Shard", 84, iy + 43);
    }

    // --- day / night clock (top-center) ---
    ctx.font = `bold 14px ${this.font}`;
    const dayTxt = `Day ${game.clock.day}`;
    ctx.font = `12px ${this.font}`;
    const phTxt = game.phaseName();
    const dayW = ctx.measureText(dayTxt).width;
    ctx.font = `bold 14px ${this.font}`;
    const dayW2 = Math.max(dayW, ctx.measureText(dayTxt).width);
    const cw = Math.max(150, dayW2 + 20 + ctx.measureText(phTxt).width + 34), cx2 = (CFG.VIEW_W - cw) / 2;
    this.panel(ctx, cx2, 12, cw, 34, { alpha: 0.85 });
    const ph2 = game.phase();
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffe9b0";
    ctx.font = `bold 14px ${this.font}`;
    ctx.fillText(dayTxt, cx2 + 12, 34);
    ctx.fillStyle = ph2 === "night" ? "#9fb0e8" : (ph2 === "dusk" ? "#ffb46a" : "#c8c0a8");
    ctx.font = `12px ${this.font}`;
    ctx.fillText(phTxt, cx2 + 16 + dayW2, 34);
    // phase icon
    const ix = cx2 + cw - 20, iy2 = 29;
    if (ph2 === "day") {
      ctx.fillStyle = "#ffd94a";
      ctx.beginPath(); ctx.arc(ix, iy2, 5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#ffd94a"; ctx.lineWidth = 1.5;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(ix + Math.cos(a) * 7, iy2 + Math.sin(a) * 7);
        ctx.lineTo(ix + Math.cos(a) * 10, iy2 + Math.sin(a) * 10);
        ctx.stroke();
      }
    } else if (ph2 === "night") {
      ctx.fillStyle = "#cfd8ff";
      ctx.beginPath(); ctx.arc(ix, iy2, 6, 0, 7); ctx.fill();
      ctx.fillStyle = "#14121c";
      ctx.beginPath(); ctx.arc(ix + 3, iy2 - 2, 5, 0, 7); ctx.fill();
      ctx.fillStyle = "#cfd8ff";
      ctx.fillRect(ix - 8, iy2 - 7, 1.5, 3);
      ctx.fillRect(ix + 4, iy2 - 9, 1.5, 3);
    } else { // dawn / dusk
      ctx.fillStyle = ph2 === "dusk" ? "#ff9b3d" : "#ffc46a";
      ctx.beginPath(); ctx.arc(ix, iy2 + 3, 6, Math.PI, 0); ctx.fill();
      ctx.strokeStyle = ph2 === "dusk" ? "#ff9b3d" : "#ffc46a"; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(ix - 9, iy2 + 2); ctx.lineTo(ix - 12, iy2 + 2);
      ctx.moveTo(ix + 9, iy2 + 2); ctx.lineTo(ix + 12, iy2 + 2);
      ctx.stroke();
    }

    // --- autosave indicator (fades under the clock chip) ---
    if (game.autosaveFlash > 0) {
      const a = Math.min(1, game.autosaveFlash / 0.9);
      ctx.globalAlpha = a;
      ctx.textAlign = "center";
      ctx.font = `bold 12px ${this.font}`;
      ctx.fillStyle = "#0a0806";
      ctx.fillText("\u2726 autosaved", CFG.VIEW_W / 2 + 1, 56);
      ctx.fillStyle = "#7af2dc";
      ctx.fillText("\u2726 autosaved", CFG.VIEW_W / 2, 55);
      ctx.globalAlpha = 1;
    }

    // --- quest tracker (top-right, safely inside the frame) ---
    const qt = game.questText();
    ctx.font = `bold 13px ${this.font}`;
    const qw = ctx.measureText(qt).width;
    const qPanelW = Math.max(200, qw + 36);
    const qx = CFG.VIEW_W - 16 - qPanelW;
    this.panel(ctx, qx, 12, qPanelW, 34);
    ctx.fillStyle = "#ffd94a";
    ctx.font = `bold 13px ${this.font}`;
    ctx.textAlign = "right";
    ctx.fillText(qt, CFG.VIEW_W - 34, 33);

    // --- minimap (bottom-right) ---
    this.minimap(ctx, game);

    // --- boss bar ---
    const boss = game.enemies.find((e) => e.type === "golem" && !e.dead);
    if (boss && game.bossFightActive) {
      const bw = 420, bx = (CFG.VIEW_W - bw) / 2, by = CFG.VIEW_H - 46;
      ctx.textAlign = "center";
      ctx.fillStyle = "#e8d8c0";
      ctx.font = `bold 15px ${this.font}`;
      ctx.fillText("MALDREK, STONE WARDEN", CFG.VIEW_W / 2, by - 8);
      ctx.fillStyle = "#0a0a10";
      ctx.fillRect(bx, by, bw, 14);
      const br = Math.max(0, boss.hp / boss.maxHp);
      const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      bg.addColorStop(0, "#c8503c");
      bg.addColorStop(1, "#7a2818");
      ctx.fillStyle = bg;
      ctx.fillRect(bx, by, bw * br, 14);
      ctx.strokeStyle = "#8a7a5a";
      ctx.strokeRect(bx + 0.5, by + 0.5, bw - 1, 13);
    }

    // --- interaction prompt ---
    const it = game.nearestInteractable();
    if (it && !game.dialog) {
      const ix3 = it.x, iy3 = it.y - 46 + Math.sin(t * 4) * 2;
      ctx.fillStyle = "rgba(10,10,16,0.85)";
      const label = it.label || "E";
      ctx.font = `bold 12px ${this.font}`;
      const lw = ctx.measureText(label).width + 14;
      ctx.fillRect(ix3 - lw / 2, iy3 - 11, lw, 18);
      ctx.strokeStyle = "#ffcf6a";
      ctx.strokeRect(ix3 - lw / 2 + 0.5, iy3 - 10.5, lw - 1, 17);
      ctx.fillStyle = "#ffe9b0";
      ctx.textAlign = "center";
      ctx.fillText(label, ix3, iy3 + 2);
    }
  },
  minimap(ctx, game) {
    const area = game.area;
    const mw = 150, mh = Math.round(150 * (area.h / area.w));
    const mx = CFG.VIEW_W - mw - 14, my = CFG.VIEW_H - mh - 14;
    this.panel(ctx, mx - 4, my - 4, mw + 8, mh + 8, { alpha: 0.75 });
    ctx.drawImage(area.minimap, mx, my, mw, mh);
    const sx = mw / area.w / CFG.TILE, sy = mh / area.h / CFG.TILE;
    // entities
    for (const e of game.enemies) {
      if (e.dead) continue;
      ctx.fillStyle = e.type === "golem" ? "#c85aff" : "#ff5a4a";
      ctx.fillRect(mx + e.x * sx - 1, my + e.y * sy - 1, e.type === "golem" ? 5 : 2.5, e.type === "golem" ? 5 : 2.5);
    }
    for (const n of game.npcs) {
      ctx.fillStyle = "#ffe27a";
      ctx.fillRect(mx + n.x * sx - 1.5, my + n.y * sy - 1.5, 3, 3);
    }
    for (const c of area.chests) {
      if (c.open) continue;
      ctx.fillStyle = "#d9b64a";
      ctx.fillRect(mx + World.px(c.tx) * sx - 1.5, my + World.px(c.ty) * sy - 1.5, 3, 3);
    }
    // player
    ctx.fillStyle = "#fff";
    ctx.fillRect(mx + game.player.x * sx - 2, my + game.player.y * sy - 2, 4, 4);
    ctx.strokeStyle = "#000";
    ctx.strokeRect(mx + game.player.x * sx - 2.5, my + game.player.y * sy - 2.5, 5, 5);
  },

  // ---------- toasts & quest banner ----------
  toasts(ctx, game) {
    let y = 74;
    for (const toast of game.toasts) {
      const a = toast.life > toast.maxLife - 0.3 ? 1 - (toast.maxLife - toast.life) / 0.3
        : toast.life < 0.4 ? toast.life / 0.4 : 1;
      ctx.globalAlpha = a;
      ctx.font = `bold 15px ${this.font}`;
      const tw = ctx.measureText(toast.text).width + 28;
      const x = (CFG.VIEW_W - tw) / 2;
      ctx.fillStyle = "rgba(12,10,18,0.88)";
      ctx.fillRect(x, y, tw, 28);
      ctx.strokeStyle = "rgba(255,207,106,0.5)";
      ctx.strokeRect(x + 0.5, y + 0.5, tw - 1, 27);
      ctx.fillStyle = toast.color || "#ffe9b0";
      ctx.textAlign = "center";
      ctx.fillText(toast.text, CFG.VIEW_W / 2, y + 19);
      y += 34;
      ctx.globalAlpha = 1;
    }
  },

  banner(ctx, game) {
    const b = game.banner;
    if (!b) return;
    const a = Math.min(1, b.life / 0.4, (b.maxLife - b.life) / 0.4 + 0.4);
    ctx.globalAlpha = Math.max(0, a);
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(10,8,14,0.5)";
    ctx.fillRect(0, 190, CFG.VIEW_W, 74);
    ctx.fillStyle = "#ffcf6a";
    ctx.font = `bold 34px ${this.font}`;
    ctx.fillText(b.text, CFG.VIEW_W / 2 + 2, 228 + 2);
    ctx.fillStyle = b.color || "#ffe9b0";
    ctx.fillText(b.text, CFG.VIEW_W / 2, 228);
    if (b.sub) {
      ctx.font = `italic 16px ${this.font}`;
      ctx.fillStyle = "#cfc6b0";
      ctx.fillText(b.sub, CFG.VIEW_W / 2, 254);
    }
    ctx.globalAlpha = 1;
  },

  // ---------- shop (Ferra's Forge) ----------
  shop(ctx, game) {
    ctx.fillStyle = "rgba(8,6,12,0.68)";
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);

    const w = 540, h = 560; // 10 rows: 60 header + 10x48 = 540 + footer
    const x = (CFG.VIEW_W - w) / 2, y = (CFG.VIEW_H - h) / 2;
    this.panel(ctx, x, y, w, h, { accent: "#ffcf6a" });

    // header
    ctx.textAlign = "left";
    ctx.font = `bold 22px ${this.font}`;
    ctx.fillStyle = "#ffe9b0";
    ctx.fillText("BRAM'S FORGE", x + 22, y + 32);
    ctx.font = `italic 12px ${this.font}`;
    ctx.fillStyle = "#8a8272";
    ctx.fillText("“Coin sharpens steel, and Dusk shards temper it. What'll it be?”", x + 22, y + 50);

    // coin purse (top-right)
    const p = game.player;
    ctx.fillStyle = "#f2c832";
    ctx.beginPath(); ctx.arc(x + w - 100, y + 28, 6, 0, 7); ctx.fill();
    ctx.fillStyle = "#c89a18";
    ctx.beginPath(); ctx.arc(x + w - 100, y + 28, 3, 0, 7); ctx.fill();
    ctx.font = `bold 16px ${this.font}`;
    ctx.fillStyle = "#ffe9b0";
    ctx.textAlign = "right";
    ctx.fillText(String(p.coins), x + w - 26, y + 34);
    ctx.textAlign = "left";
    ctx.font = `12px ${this.font}`;
    ctx.fillStyle = "#8a8272";
    ctx.fillText("your coin", x + w - 100, y + 48);

    // items (compact rows — the catalogue grows with every chapter)
    const rows = [];
    const items = game.SHOP_ITEMS;
    const stride = 48, rowH = 44;
    let ry = y + 60;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const selected = game.shop.sel === i;
      ctx.fillStyle = selected ? "rgba(255,207,106,0.09)" : "rgba(255,255,255,0.02)";
      ctx.fillRect(x + 14, ry, w - 28, rowH);
      if (selected) {
        ctx.strokeStyle = "#ffcf6a";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 14.5, ry + 0.5, w - 29, rowH - 1);
      }
      rows.push({ x: x + 14, y: ry, w: w - 28, h: rowH });

      this.shopIcon(ctx, it.id, x + 28, ry + 22, game);

      ctx.textAlign = "left";
      ctx.font = `bold 13px ${this.font}`;
      ctx.fillStyle = selected ? "#ffe9b0" : "#e8e0cc";
      ctx.fillText(it.name, x + 52, ry + 18);
      ctx.font = `11px ${this.font}`;
      ctx.fillStyle = "#8a8272";
      ctx.fillText(it.desc, x + 52, ry + 34);

      const owned = !it.can(game);
      ctx.textAlign = "right";
      ctx.font = `bold 13px ${this.font}`;
      if (owned) ctx.fillStyle = "#6a7a6a";
      else if (p.coins < it.cost) ctx.fillStyle = "#a86050";
      else ctx.fillStyle = "#ffd94a";
      ctx.fillText(owned ? "✓ OWNED" : `${it.cost} c`, x + w - 24, ry + 26);
      ry += stride;
    }
    game.shop.rows = rows;

    // footer hints
    ctx.textAlign = "center";
    ctx.font = `12px ${this.font}`;
    ctx.fillStyle = "#8a8272";
    ctx.fillText("↑↓ or hover — choose      Enter / E / click — buy      Esc — leave", CFG.VIEW_W / 2, y + h - 12);
  },
  shopIcon(ctx, id, cx, cy, game) {
    switch (id) {
      case "potion": {
        ctx.fillStyle = "#d8dee8";
        ctx.fillRect(cx - 2, cy - 11, 4, 4);
        ctx.fillStyle = "#b04848";
        ctx.beginPath();
        ctx.moveTo(cx - 6, cy - 7);
        ctx.lineTo(cx + 6, cy - 7);
        ctx.lineTo(cx + 5, cy + 8);
        ctx.lineTo(cx - 5, cy + 8);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(cx - 3, cy - 4, 2, 7);
        break;
      }
      case "iron": {
        ctx.save();
        ctx.translate(cx, cy + 8);
        ctx.rotate(-0.75);
        Sprites.swordShape(ctx, CFG.SWORDS[1], 13);
        ctx.restore();
        break;
      }
      case "whet": {
        ctx.fillStyle = "#7d828d";
        ctx.beginPath();
        ctx.moveTo(cx - 9, cy + 4);
        ctx.lineTo(cx - 6, cy - 5);
        ctx.lineTo(cx + 6, cy - 4);
        ctx.lineTo(cx + 9, cy + 4);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(cx - 5, cy - 2, 10, 2);
        ctx.fillStyle = "#ffd94a";
        ctx.fillRect(cx + 5, cy - 8, 2, 2);
        ctx.fillRect(cx + 8, cy - 4, 2, 2);
        ctx.fillRect(cx + 2, cy - 11, 2, 2);
        break;
      }
      case "heart": {
        ctx.fillStyle = "#e0483c";
        ctx.beginPath();
        ctx.arc(cx - 4, cy - 4, 4.5, 0, 7);
        ctx.arc(cx + 4, cy - 4, 4.5, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 2);
        ctx.lineTo(cx, cy + 9);
        ctx.lineTo(cx + 8, cy - 2);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(cx - 4, cy - 6, 2, 2);
        break;
      }
      case "seed_ember": case "seed_pump": case "seed_sun": {
        // seed pouch with a colored marker
        const dot = { seed_ember: "#e0483c", seed_pump: "#e8934a", seed_sun: "#ffd94a" }[id];
        ctx.fillStyle = "#c8a868";
        ctx.beginPath();
        ctx.moveTo(cx - 8, cy - 6);
        ctx.quadraticCurveTo(cx, cy - 12, cx + 8, cy - 6);
        ctx.lineTo(cx + 7, cy + 8);
        ctx.quadraticCurveTo(cx, cy + 12, cx - 7, cy + 8);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = "#8a6f42"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - 4, cy - 8); ctx.lineTo(cx + 4, cy - 8); ctx.stroke();
        ctx.fillStyle = dot;
        ctx.beginPath(); ctx.arc(cx, cy + 2, 3.4, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.beginPath(); ctx.arc(cx - 1, cy + 1, 1.1, 0, 7); ctx.fill();
        break;
      }
    }
  },

  // ---------- plant chooser ----------
  plantMenu(ctx, game) {
    if (!game.plant) return;
    const pl = game.plant;
    ctx.fillStyle = "rgba(8,6,12,0.55)";
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    const w = 320, h = 70 + pl.owned.length * 52;
    const x = (CFG.VIEW_W - w) / 2, y = (CFG.VIEW_H - h) / 2;
    this.panel(ctx, x, y, w, h, { accent: "#9fe86a" });
    ctx.textAlign = "center";
    ctx.font = `bold 17px ${this.font}`;
    ctx.fillStyle = "#ffe9b0";
    ctx.fillText("Plant what?", CFG.VIEW_W / 2, y + 28);
    const rows = [];
    let ry = y + 42;
    for (let i = 0; i < pl.owned.length; i++) {
      const key = pl.owned[i];
      const crop = CFG.CROPS[key];
      const selected = pl.sel === i;
      ctx.fillStyle = selected ? "rgba(159,232,106,0.12)" : "rgba(255,255,255,0.02)";
      ctx.fillRect(x + 12, ry, w - 24, 46);
      if (selected) { ctx.strokeStyle = "#9fe86a"; ctx.lineWidth = 2; ctx.strokeRect(x + 12.5, ry + 0.5, w - 25, 45); }
      rows.push({ x: x + 12, y: ry, w: w - 24, h: 46 });
      this.cropIcon(ctx, key, x + 32, ry + 23);
      ctx.textAlign = "left";
      ctx.font = `bold 14px ${this.font}`;
      ctx.fillStyle = selected ? "#ffe9b0" : "#e8e0cc";
      ctx.fillText(crop.name, x + 54, ry + 20);
      ctx.font = `12px ${this.font}`;
      ctx.fillStyle = "#8a8272";
      ctx.fillText(`${crop.days} day${crop.days > 1 ? "s" : ""} \u00b7 sells ${crop.value}c \u00b7 x${game.player.seeds[key]}`, x + 54, ry + 36);
      ry += 52;
    }
    pl.rows = rows;
    ctx.textAlign = "center";
    ctx.font = `12px ${this.font}`;
    ctx.fillStyle = "#8a8272";
    ctx.fillText("Enter \u2014 plant    Esc \u2014 cancel", CFG.VIEW_W / 2, y + h - 10);
  },

  cropIcon(ctx, key, cx, cy) {
    if (key === "ember") {
      ctx.fillStyle = "#e0483c";
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 4, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#4f9436";
      ctx.fillRect(cx - 1, cy - 6, 2, 7);
      ctx.fillRect(cx - 4, cy - 4, 3, 2); ctx.fillRect(cx + 2, cy - 4, 3, 2);
    } else if (key === "pump") {
      ctx.fillStyle = "#e8934a";
      ctx.beginPath(); ctx.arc(cx, cy + 2, 6.5, 0, 7); ctx.fill();
      ctx.strokeStyle = "#c06a2a"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - 4, cy + 2); ctx.lineTo(cx - 4, cy + 2); ctx.moveTo(cx, cy - 4.5); ctx.lineTo(cx, cy + 8.5); ctx.stroke();
      ctx.fillStyle = "#5f8a4a";
      ctx.fillRect(cx - 1, cy - 8, 2, 3);
    } else {
      ctx.strokeStyle = "#5f8a4a"; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(cx, cy + 9); ctx.lineTo(cx, cy - 4); ctx.stroke();
      ctx.fillStyle = "#ffd94a";
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(cx + Math.cos(a) * 5, cy - 6 + Math.sin(a) * 5, 2.6, 1.4, a, 0, 7);
        ctx.fill();
      }
      ctx.fillStyle = "#8a5a28";
      ctx.beginPath(); ctx.arc(cx, cy - 6, 2.6, 0, 7); ctx.fill();
    }
  },

  // ---------- level-up boon choice ----------
  levelup(ctx, game) {
    if (!game.levelup) return;
    const lu = game.levelup;
    ctx.fillStyle = "rgba(8,6,12,0.62)";
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    ctx.textAlign = "center";
    ctx.font = `bold 30px ${this.font}`;
    ctx.fillStyle = "#0a0806";
    ctx.fillText(`LEVEL ${game.player.level}`, CFG.VIEW_W / 2 + 2, 162);
    ctx.fillStyle = "#ffe27a";
    ctx.fillText(`LEVEL ${game.player.level}`, CFG.VIEW_W / 2, 160);
    ctx.font = `italic 14px ${this.font}`;
    ctx.fillStyle = "#9a917e";
    ctx.fillText("Choose a boon \u2014 the valley remembers what you become.", CFG.VIEW_W / 2, 188);

    const cards = [];
    const BOONS = CFG.CREST_BRANCHES;
    const cw = 200, chh = 200, gap = 24;
    const totalW = BOONS.length * cw + (BOONS.length - 1) * gap;
    const x0 = (CFG.VIEW_W - totalW) / 2, y0 = 216;
    for (let i = 0; i < BOONS.length; i++) {
      const b = BOONS[i];
      const cx = x0 + i * (cw + gap);
      const selected = lu.sel === i;
      this.panel(ctx, cx, y0, cw, chh, { accent: selected ? "#ffcf6a" : "#8a7a5a" });
      if (selected) { ctx.strokeStyle = "#ffcf6a"; ctx.lineWidth = 3; ctx.strokeRect(cx + 1.5, y0 + 1.5, cw - 3, chh - 3); }
      cards.push({ x: cx, y: y0, w: cw, h: chh });
      // icon per crest branch
      const ix = cx + cw / 2, iy = y0 + 52;
      if (b.id === "blade") {
        ctx.save();
        ctx.translate(ix, iy + 14);
        ctx.rotate(-0.75);
        Sprites.swordShape(ctx, CFG.SWORDS[2], 22);
        ctx.restore();
      } else if (b.id === "harvest") {
        this.cropIcon(ctx, "pump", ix, iy);
        ctx.fillStyle = "#9fe86a";
        ctx.beginPath(); ctx.arc(ix - 12, iy - 10, 2.2, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(ix + 12, iy - 8, 2.2, 0, 7); ctx.fill();
      } else {
        // beacon glyph: a small cyan crystal on a plinth
        ctx.fillStyle = "#8a8f9a";
        ctx.fillRect(ix - 9, iy + 12, 18, 6);
        ctx.fillStyle = "#7af2dc";
        ctx.beginPath();
        ctx.moveTo(ix, iy - 14); ctx.lineTo(ix + 7, iy + 2); ctx.lineTo(ix, iy + 14); ctx.lineTo(ix - 7, iy + 2);
        ctx.closePath(); ctx.fill();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const bg2 = ctx.createRadialGradient(ix, iy, 2, ix, iy, 22);
        bg2.addColorStop(0, "rgba(122,242,220,0.5)");
        bg2.addColorStop(1, "rgba(122,242,220,0)");
        ctx.fillStyle = bg2;
        ctx.beginPath(); ctx.arc(ix, iy, 22, 0, 7); ctx.fill();
        ctx.restore();
      }
      ctx.textAlign = "center";
      ctx.font = `bold 19px ${this.font}`;
      ctx.fillStyle = selected ? "#ffe9b0" : "#e8e0cc";
      ctx.fillText(b.name, cx + cw / 2, y0 + 118);
      ctx.font = `13px ${this.font}`;
      ctx.fillStyle = "#9a917e";
      const [l1, l2] = b.desc.split("\n");
      ctx.fillText(l1, cx + cw / 2, y0 + 144);
      ctx.fillText(l2, cx + cw / 2, y0 + 162);
      ctx.font = `bold 13px ${this.font}`;
      ctx.fillStyle = "#6a6352";
      ctx.fillText(`[${i + 1}]`, cx + cw / 2, y0 + 186);
    }
    lu.cards = cards;
    ctx.font = `12px ${this.font}`;
    ctx.fillStyle = "#8a8272";
    ctx.fillText("\u2190\u2192 or 1 / 2 / 3 \u2014 choose", CFG.VIEW_W / 2, y0 + chh + 30);
  },

  // ---------- prologue cutscene ----------
  prologue(ctx, game, t) {
    const pr = game.prologue;
    if (!pr) return;
    const page = game.PROLOGUE[pr.page];

    this.prologueArt(ctx, pr.page, t, game);

    // readability veil over the lower half
    const g = ctx.createLinearGradient(0, 270, 0, 600);
    g.addColorStop(0, "rgba(6,5,10,0)");
    g.addColorStop(0.35, "rgba(6,5,10,0.82)");
    g.addColorStop(1, "rgba(6,5,10,0.96)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 270, CFG.VIEW_W, 330);

    ctx.textAlign = "center";
    ctx.fillStyle = "#0a0806";
    ctx.font = `bold 30px ${this.font}`;
    ctx.fillText(page.title, CFG.VIEW_W / 2 + 2, 374);
    ctx.fillStyle = "#ffcf6a";
    ctx.fillText(page.title, CFG.VIEW_W / 2, 372);

    // typewriter lines
    ctx.font = `17px ${this.font}`;
    ctx.fillStyle = "#e8e0cc";
    let remaining = Math.floor(pr.chars);
    let yy = 416;
    for (const line of page.lines) {
      if (remaining <= 0) break;
      ctx.fillText(line.substring(0, remaining), CFG.VIEW_W / 2, yy);
      remaining -= line.length;
      yy += 26;
    }

    // page dots
    for (let i = 0; i < game.PROLOGUE.length; i++) {
      ctx.fillStyle = i === pr.page ? "#ffcf6a" : "#4a4358";
      ctx.beginPath();
      ctx.arc(CFG.VIEW_W / 2 + (i - (game.PROLOGUE.length - 1) / 2) * 26, 560, i === pr.page ? 4 : 3, 0, 7);
      ctx.fill();
    }

    ctx.font = `12px ${this.font}`;
    ctx.fillStyle = "#8a8272";
    ctx.fillText("Enter — continue    Esc — skip", CFG.VIEW_W / 2, 586);

    game.particles.draw(ctx);
  },

  prologueArt(ctx, page, t, game) {
    const W = CFG.VIEW_W, H = CFG.VIEW_H;
    switch (page) {
      case 0: { // The Fall — night sky, shard streak
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#0a0c1e");
        sky.addColorStop(0.7, "#171228");
        sky.addColorStop(1, "#241a2e");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        // stars
        for (let i = 0; i < 60; i++) {
          const sx = hash2(i, 7) * W, sy = hash2(i, 13) * 300;
          const tw = 0.4 + Math.sin(t * 2 + i) * 0.3 + hash2(i, 3) * 0.3;
          ctx.fillStyle = `rgba(230,230,255,${tw})`;
          ctx.fillRect(sx, sy, 2, 2);
        }
        // moon
        ctx.fillStyle = "#d8d4c8";
        ctx.beginPath(); ctx.arc(780, 90, 34, 0, 7); ctx.fill();
        ctx.fillStyle = "#c0bcb0";
        ctx.beginPath(); ctx.arc(770, 82, 6, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.arc(790, 100, 4, 0, 7); ctx.fill();
        // mountains
        ctx.fillStyle = "#151022";
        ctx.beginPath();
        ctx.moveTo(0, 320); ctx.lineTo(180, 190); ctx.lineTo(360, 330);
        ctx.lineTo(520, 230); ctx.lineTo(700, 340); ctx.lineTo(960, 250); ctx.lineTo(960, 400); ctx.lineTo(0, 400);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#0d0a18";
        ctx.beginPath();
        ctx.moveTo(0, 400); ctx.lineTo(240, 280); ctx.lineTo(430, 410);
        ctx.lineTo(660, 300); ctx.lineTo(960, 420); ctx.lineTo(960, 460); ctx.lineTo(0, 460);
        ctx.closePath(); ctx.fill();
        // the shard streak
        const pulse = 0.7 + Math.sin(t * 3) * 0.3;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const gg = ctx.createRadialGradient(500, 210, 4, 500, 210, 60 * pulse);
        gg.addColorStop(0, "rgba(255,200,110,0.9)");
        gg.addColorStop(0.4, "rgba(255,140,50,0.5)");
        gg.addColorStop(1, "rgba(255,90,20,0)");
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(500, 210, 60 * pulse, 0, 7); ctx.fill();
        ctx.restore();
        ctx.strokeStyle = "rgba(255,170,80,0.75)";
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(660, 60); ctx.lineTo(508, 205); ctx.stroke();
        ctx.strokeStyle = "rgba(255,220,150,0.9)";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(560, 130); ctx.lineTo(510, 200); ctx.stroke();
        // shard itself
        ctx.fillStyle = "#ffb050";
        ctx.beginPath();
        ctx.moveTo(500, 196); ctx.lineTo(508, 210); ctx.lineTo(500, 226); ctx.lineTo(492, 210);
        ctx.closePath(); ctx.fill();
        break;
      }
      case 1: { // The Long Winter — grey village
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#232630");
        sky.addColorStop(1, "#3a3d46");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        // frozen field rows
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i % 2 ? "#2c3038" : "#333842";
          ctx.fillRect(0, 330 + i * 26, W, 26);
        }
        // houses, dark
        const house = (x, y, w, h) => {
          ctx.fillStyle = "#171a20";
          ctx.fillRect(x, y, w, h);
          ctx.beginPath();
          ctx.moveTo(x - 8, y); ctx.lineTo(x + w / 2, y - 30); ctx.lineTo(x + w + 8, y);
          ctx.closePath(); ctx.fill();
        };
        house(120, 300, 120, 70);
        house(430, 285, 100, 60);
        house(700, 300, 130, 75);
        // dead trees
        ctx.strokeStyle = "#12141a"; ctx.lineWidth = 5;
        for (const [tx2, ty2] of [[320, 340], [620, 330], [850, 345]]) {
          ctx.beginPath(); ctx.moveTo(tx2, ty2 + 40); ctx.lineTo(tx2, ty2 - 30); ctx.stroke();
          ctx.lineWidth = 3;
          ctx.beginPath(); ctx.moveTo(tx2, ty2 - 10); ctx.lineTo(tx2 - 16, ty2 - 28); ctx.stroke();
          ctx.beginPath(); ctx.moveTo(tx2, ty2 - 18); ctx.lineTo(tx2 + 14, ty2 - 34); ctx.stroke();
          ctx.lineWidth = 5;
        }
        // the dim shrine
        const dim = 0.25 + Math.sin(t * 1.5) * 0.08;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const sg = ctx.createRadialGradient(540, 330, 2, 540, 330, 46);
        sg.addColorStop(0, `rgba(110,235,215,${dim})`);
        sg.addColorStop(1, "rgba(110,235,215,0)");
        ctx.fillStyle = sg;
        ctx.beginPath(); ctx.arc(540, 330, 46, 0, 7); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#3f4a50";
        ctx.fillRect(532, 332, 16, 22);
        ctx.fillStyle = "#4a6d70";
        ctx.beginPath();
        ctx.moveTo(540, 316); ctx.lineTo(546, 330); ctx.lineTo(540, 342); ctx.lineTo(534, 330);
        ctx.closePath(); ctx.fill();
        // drifting snow
        for (let i = 0; i < 50; i++) {
          const px2 = (hash2(i, 21) * W + t * 12 * (0.4 + hash2(i, 5))) % W;
          const py2 = (hash2(i, 9) * 340 + t * 16) % 340;
          ctx.fillStyle = "rgba(235,238,245,0.5)";
          ctx.fillRect(px2, py2, 2, 2);
        }
        // fog bands
        ctx.fillStyle = "rgba(180,185,195,0.06)";
        ctx.fillRect(0, 300 + Math.sin(t * 0.7) * 8, W, 22);
        ctx.fillRect(0, 360 + Math.sin(t * 0.5 + 2) * 10, W, 30);
        break;
      }
      case 2: { // The Warden — cave, silhouette with shard
        ctx.fillStyle = "#0c0a12";
        ctx.fillRect(0, 0, W, H);
        // cave walls
        ctx.fillStyle = "#1c1824";
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(W, 0); ctx.lineTo(W, 120);
        ctx.lineTo(820, 200); ctx.lineTo(760, 420); ctx.lineTo(830, 600);
        ctx.lineTo(W, 600); ctx.lineTo(W, 0);
        ctx.closePath(); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(0, 0); ctx.lineTo(140, 0); ctx.lineTo(190, 180);
        ctx.lineTo(120, 400); ctx.lineTo(160, 600); ctx.lineTo(0, 600);
        ctx.closePath(); ctx.fill();
        // floor
        ctx.fillStyle = "#141019";
        ctx.fillRect(0, 460, W, 140);
        // torches on walls
        for (const [fx2, fy2] of [[170, 190], [800, 210]]) {
          const fl = Math.sin(t * 10 + fx2) * 2;
          ctx.save();
          ctx.globalCompositeOperation = "lighter";
          const fg = ctx.createRadialGradient(fx2, fy2, 2, fx2, fy2, 50 + fl * 4);
          fg.addColorStop(0, "rgba(255,190,100,0.7)");
          fg.addColorStop(1, "rgba(255,90,20,0)");
          ctx.fillStyle = fg;
          ctx.beginPath(); ctx.arc(fx2, fy2, 50 + fl * 4, 0, 7); ctx.fill();
          ctx.restore();
          ctx.fillStyle = "#ffdd77";
          ctx.fillRect(fx2 - 2, fy2 - 6 + fl, 4, 8);
        }
        // golem silhouette
        const bx2 = 480, by2 = 470;
        ctx.fillStyle = "#2a2534";
        ctx.fillRect(bx2 - 55, by2 - 170, 110, 130); // body
        ctx.fillRect(bx2 - 22, by2 - 205, 44, 40);   // head
        ctx.fillRect(bx2 - 90, by2 - 160, 34, 90);   // left arm
        ctx.fillRect(bx2 + 56, by2 - 160, 34, 90);   // right arm
        ctx.fillRect(bx2 - 40, by2 - 45, 30, 45);    // legs
        ctx.fillRect(bx2 + 10, by2 - 45, 30, 45);
        // hunched shoulders
        ctx.beginPath();
        ctx.moveTo(bx2 - 55, by2 - 170); ctx.quadraticCurveTo(bx2, by2 - 195, bx2 + 55, by2 - 170);
        ctx.closePath(); ctx.fill();
        // eyes — dim, sad orange
        const dim2 = 0.5 + Math.sin(t * 2) * 0.2;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = `rgba(255,120,50,${dim2})`;
        ctx.fillRect(bx2 - 12, by2 - 190, 7, 4);
        ctx.fillRect(bx2 + 5, by2 - 190, 7, 4);
        ctx.restore();
        // the shard cradled in his hands
        const cr = 0.75 + Math.sin(t * 2.6) * 0.25;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const cg = ctx.createRadialGradient(bx2, by2 - 120, 3, bx2, by2 - 120, 90 * cr);
        cg.addColorStop(0, "rgba(255,170,60,0.85)");
        cg.addColorStop(0.45, "rgba(255,120,30,0.4)");
        cg.addColorStop(1, "rgba(255,80,10,0)");
        ctx.fillStyle = cg;
        ctx.beginPath(); ctx.arc(bx2, by2 - 120, 90 * cr, 0, 7); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#ffb050";
        ctx.beginPath();
        ctx.moveTo(bx2, by2 - 140); ctx.lineTo(bx2 + 10, by2 - 120);
        ctx.lineTo(bx2, by2 - 98); ctx.lineTo(bx2 - 10, by2 - 120);
        ctx.closePath(); ctx.fill();
        // his hands around it
        ctx.fillStyle = "#2a2534";
        ctx.fillRect(bx2 - 26, by2 - 118, 18, 26);
        ctx.fillRect(bx2 + 8, by2 - 118, 18, 26);
        break;
      }
      case 3: { // The Road — dawn, tiny hero, path to the mountain
        const sky = ctx.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, "#1d1837");
        sky.addColorStop(0.45, "#4a2c4e");
        sky.addColorStop(0.72, "#b0532f");
        sky.addColorStop(1, "#e8934a");
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, W, H);
        // rising sun
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const sun = ctx.createRadialGradient(480, 400, 6, 480, 400, 130);
        sun.addColorStop(0, "rgba(255,230,150,0.95)");
        sun.addColorStop(0.4, "rgba(255,160,70,0.5)");
        sun.addColorStop(1, "rgba(255,120,40,0)");
        ctx.fillStyle = sun;
        ctx.beginPath(); ctx.arc(480, 400, 130, 0, 7); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#ffe9b0";
        ctx.beginPath(); ctx.arc(480, 400, 26, 0, 7); ctx.fill();
        // distant mountain with cave mouth
        ctx.fillStyle = "#231a2e";
        ctx.beginPath();
        ctx.moveTo(280, 430); ctx.lineTo(480, 250); ctx.lineTo(680, 430);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#0d0a14";
        ctx.beginPath();
        ctx.moveTo(455, 430); ctx.lineTo(480, 330); ctx.lineTo(505, 430);
        ctx.closePath(); ctx.fill();
        // ground
        ctx.fillStyle = "#2e2436";
        ctx.beginPath();
        ctx.moveTo(0, 430); ctx.lineTo(W, 430); ctx.lineTo(W, H); ctx.lineTo(0, H);
        ctx.closePath(); ctx.fill();
        // winding road
        ctx.fillStyle = "#8a6f52";
        ctx.beginPath();
        ctx.moveTo(430, H);
        ctx.quadraticCurveTo(360, 520, 480, 470);
        ctx.quadraticCurveTo(560, 445, 485, 432);
        ctx.lineTo(505, 432);
        ctx.quadraticCurveTo(600, 450, 560, 520);
        ctx.quadraticCurveTo(560, 560, 590, H);
        ctx.closePath(); ctx.fill();
        // waymarker posts
        for (const [mx2, my2] of [[420, 500], [560, 540], [500, 455]]) {
          ctx.fillStyle = "#5f4630";
          ctx.fillRect(mx2, my2 - 26, 5, 26);
          ctx.fillStyle = "#c8a868";
          ctx.fillRect(mx2 - 2, my2 - 26, 9, 6);
        }
        // tiny hero walking up the road
        const bob = Math.sin(t * 6) * 2;
        const hx = 512, hy = 488 + bob;
        ctx.fillStyle = "#1a1a22";
        ctx.fillRect(hx - 6, hy - 20, 12, 14);  // body
        ctx.fillStyle = "#8c2f39";
        ctx.fillRect(hx - 6, hy - 22, 12, 5);   // shoulders/cape
        ctx.fillStyle = "#aab4c2";
        ctx.fillRect(hx - 5, hy - 28, 10, 7);    // helm
        ctx.fillStyle = "#e8b88a";
        ctx.fillRect(hx - 4, hy - 23, 8, 4);     // face
        ctx.fillStyle = "#1a1a22";
        ctx.fillRect(hx - 5, hy - 7, 4, 7);      // legs
        ctx.fillRect(hx + 1, hy - 7, 4, 7);
        // sword at side, catching the dawn
        ctx.strokeStyle = "#e8e2d0"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(hx + 9, hy - 14); ctx.lineTo(hx + 15, hy - 26); ctx.stroke();
        ctx.strokeStyle = "#6b4a2a";
        ctx.beginPath(); ctx.moveTo(hx + 8, hy - 12); ctx.lineTo(hx + 10, hy - 15); ctx.stroke();
        break;
      }
    }
  },

  // ---------- dialog ----------
  dialog(ctx, game) {
    const d = game.dialog;
    if (!d) return;
    const w = 680, h = 130;
    const x = (CFG.VIEW_W - w) / 2, y = CFG.VIEW_H - h - 24;
    this.panel(ctx, x, y, w, h, { accent: "#ffcf6a" });
    // name tag
    if (d.name) {
      ctx.font = `bold 15px ${this.font}`;
      const nw = ctx.measureText(d.name).width + 20;
      ctx.fillStyle = "#2a2438";
      ctx.fillRect(x + 14, y - 14, nw, 24);
      ctx.strokeStyle = "#8a7a5a";
      ctx.strokeRect(x + 14.5, y - 13.5, nw - 1, 23);
      ctx.fillStyle = "#ffe9b0";
      ctx.textAlign = "left";
      ctx.fillText(d.name, x + 24, y + 3);
    }
    // portrait-less text with typewriter
    const line = d.lines[d.idx] || "";
    const shown = line.substring(0, Math.floor(d.chars));
    ctx.fillStyle = "#e8e0cc";
    ctx.font = `16px ${this.font}`;
    this.wrappedText(ctx, shown, x + 22, y + 34, w - 44, 22);
    if (d.chars >= line.length) {
      const by = y + h - 18 + Math.sin(performance.now() / 200) * 2;
      ctx.fillStyle = "#ffcf6a";
      ctx.beginPath();
      ctx.moveTo(CFG.VIEW_W / 2 - 7, by);
      ctx.lineTo(CFG.VIEW_W / 2 + 7, by);
      ctx.lineTo(CFG.VIEW_W / 2, by + 7);
      ctx.closePath(); ctx.fill();
    }
  },

  wrappedText(ctx, text, x, y, maxW, lineH) {
    const words = text.split(" ");
    let line = "", yy = y;
    ctx.textAlign = "left";
    for (const wd of words) {
      const test = line ? line + " " + wd : wd;
      if (ctx.measureText(test).width > maxW) {
        ctx.fillText(line, x, yy);
        line = wd; yy += lineH;
      } else line = test;
    }
    if (line) ctx.fillText(line, x, yy);
  },

  // ---------- screens ----------
  title(ctx, game, t) {
    // background
    const g = ctx.createLinearGradient(0, 0, 0, CFG.VIEW_H);
    g.addColorStop(0, "#141020");
    g.addColorStop(0.6, "#1c1424");
    g.addColorStop(1, "#0e0a14");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    // ember particles
    game.particles.update(1 / 60);
    game.particles.draw(ctx);
    // glow behind logo
    const lg = ctx.createRadialGradient(CFG.VIEW_W / 2, 150, 10, CFG.VIEW_W / 2, 150, 240);
    lg.addColorStop(0, "rgba(255,140,50,0.20)");
    lg.addColorStop(1, "rgba(255,140,50,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);

    ctx.textAlign = "center";
    ctx.fillStyle = "#3a2a14";
    ctx.font = `bold 68px ${this.font}`;
    ctx.fillText("EMBERFALL", CFG.VIEW_W / 2 + 3, 163);
    const lg2 = ctx.createLinearGradient(0, 100, 0, 170);
    lg2.addColorStop(0, "#ffd88a");
    lg2.addColorStop(0.55, "#ff9b3d");
    lg2.addColorStop(1, "#c05818");
    ctx.fillStyle = lg2;
    ctx.fillText("EMBERFALL", CFG.VIEW_W / 2, 160);
    ctx.font = `italic 17px ${this.font}`;
    ctx.fillStyle = "#8a8272";
    ctx.fillText("a tiny handcrafted action adventure RPG", CFG.VIEW_W / 2, 192);

    // buttons
    const hasSave = !!localStorage.getItem(CFG.SAVE_KEY);
    const bw = 240, bh = 46;
    const bx = (CFG.VIEW_W - bw) / 2;
    this.button(ctx, bx, 260, bw, bh, "New Game", "new", () => game.startNew(true), { hotkey: null });
    if (hasSave)
      this.button(ctx, bx, 318, bw, bh, "Continue", "cont", () => game.continueGame(), {});
    this.button(ctx, bx, hasSave ? 376 : 318, bw, bh, "How to Play", "help", () => { game.showHelp = !game.showHelp; }, {});

    if (game.showHelp) {
      this.panel(ctx, CFG.VIEW_W / 2 - 260, hasSave ? 440 : 382, 520, hasSave ? 150 : 130);
      ctx.textAlign = "left";
      ctx.fillStyle = "#cfc6b0";
      ctx.font = `14px ${this.font}`;
      const lines = [
        "Move  \u2014  WASD / Arrows          Attack  \u2014  Space / J",
        "Roll (dodge!)  \u2014  Shift / K       Interact  \u2014  E",
        "Drink potion  \u2014  Q                Pause  \u2014  Esc",
        "",
        "Roll through enemy attacks \u2014 you are untouchable mid-roll.",
        "Save your journey at the village shrine. Mute music with M.",
      ];
      let yy = hasSave ? 466 : 408;
      for (const ln of lines) { ctx.fillText(ln, CFG.VIEW_W / 2 - 240, yy); yy += 20; }
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#4a4358";
    ctx.font = `12px ${this.font}`;
    ctx.fillText("v1.0 \u00b7 everything you see is drawn by code", CFG.VIEW_W / 2, CFG.VIEW_H - 18);
  },

  pause(ctx, game) {
    ctx.fillStyle = "rgba(8,6,12,0.72)";
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffe9b0";
    ctx.font = `bold 40px ${this.font}`;
    ctx.fillText("PAUSED", CFG.VIEW_W / 2, 140);
    ctx.font = `italic 14px ${this.font}`;
    ctx.fillStyle = "#8a8272";
    ctx.fillText(game.area.name, CFG.VIEW_W / 2, 168);

    const bw = 260, bh = 44, bx = (CFG.VIEW_W - bw) / 2;
    this.button(ctx, bx, 210, bw, bh, "Resume", "resume", () => { game.state = "play"; }, {});
    this.button(ctx, bx, 264, bw, bh, AudioSys.muted ? "Unmute (M)" : "Mute (M)", "mute", () => { AudioSys.toggleMute(); }, {});
    this.button(ctx, bx, 318, bw, bh, "How to Play", "help2", () => { game.showHelp = !game.showHelp; }, {});
    this.button(ctx, bx, 372, bw, bh, "Quit to Title", "quit", () => { game.toTitle(); }, { accent: "#e0483c" });

    if (game.showHelp) {
      this.panel(ctx, CFG.VIEW_W / 2 - 260, 440, 520, 132);
      ctx.textAlign = "left";
      ctx.fillStyle = "#cfc6b0";
      ctx.font = `14px ${this.font}`;
      const lines = [
        "Move \u2014 WASD/Arrows   Attack \u2014 Space/J   Roll \u2014 Shift/K",
        "Interact \u2014 E   Potion \u2014 Q   Save \u2014 at the village shrine",
        "",
        "Rolling grants invincibility \u2014 dodge everything, even boss slams.",
      ];
      let yy = 466;
      for (const ln of lines) { ctx.fillText(ln, CFG.VIEW_W / 2 - 240, yy); yy += 20; }
    }
  },

  gameOver(ctx, game) {
    ctx.fillStyle = "rgba(20,4,4,0.82)";
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#e0483c";
    ctx.font = `bold 52px ${this.font}`;
    ctx.fillText("YOU HAVE FALLEN", CFG.VIEW_W / 2, 200);
    ctx.font = `italic 16px ${this.font}`;
    ctx.fillStyle = "#a8888a";
    ctx.fillText("The embers of your quest still glow...", CFG.VIEW_W / 2, 236);
    const bw = 260, bh = 46, bx = (CFG.VIEW_W - bw) / 2;
    this.button(ctx, bx, 300, bw, bh, "Rise Again", "rise", () => game.respawn(), { accent: "#ffcf6a" });
    this.button(ctx, bx, 360, bw, bh, "Quit to Title", "quit2", () => game.toTitle(), {});
  },

  victory(ctx, game, t) {
    ctx.fillStyle = "rgba(16,10,6,0.86)";
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    const lg = ctx.createRadialGradient(CFG.VIEW_W / 2, 180, 10, CFG.VIEW_W / 2, 180, 300);
    lg.addColorStop(0, `rgba(255,170,60,${0.25 + Math.sin(t * 2) * 0.06})`);
    lg.addColorStop(1, "rgba(255,140,50,0)");
    ctx.fillStyle = lg;
    ctx.fillRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#ffd88a";
    ctx.font = `bold 44px ${this.font}`;
    ctx.fillText("SEASON ONE — THE BEACON BURNS", CFG.VIEW_W / 2, 116);
    ctx.font = `italic 15px ${this.font}`;
    ctx.fillStyle = "#cfc6b0";

    // epilogue
    this.panel(ctx, CFG.VIEW_W / 2 - 300, 140, 600, 84, { accent: "#ff9b3d" });
    ctx.font = `14px ${this.font}`;
    ctx.fillStyle = "#e8e0cc";
    const epi = [
      "The shard drinks the dawn. For the first time in three winters, every window",
      "in Eldergrove glows amber. Crops will remember how to be gold.",
    ];
    ctx.fillText(epi[0], CFG.VIEW_W / 2, 166);
    ctx.fillText(epi[1], CFG.VIEW_W / 2, 186);
    ctx.font = `italic 13px ${this.font}`;
    ctx.fillStyle = "#9a917e";
    ctx.fillText("\u201cThe watch is over,\u201d the Elder says \u2014 and for the first time in years, he smiles.", CFG.VIEW_W / 2, 210);
    ctx.fillText("Somewhere beneath the hills, an old watchman finally sleeps.", CFG.VIEW_W / 2, 228);

    // stats
    const s = game.stats;
    const mins = Math.floor(s.time / 60), secs = Math.floor(s.time % 60);
    this.panel(ctx, CFG.VIEW_W / 2 - 200, 248, 400, 150);
    ctx.font = `16px ${this.font}`;
    ctx.fillStyle = "#e8e0cc";
    const rows = [
      ["Days survived", String(game.clock.day)],
      ["Time", `${mins}:${String(secs).padStart(2, "0")}`],
      ["Level reached", String(game.player.level)],
      ["Monsters slain", String(s.kills)],
      ["Coins gathered", String(s.coinsEarned)],
      ["Times fallen", String(s.deaths)],
    ];
    let yy = 270;
    for (const [k, v] of rows) {
      ctx.textAlign = "left";
      ctx.fillStyle = "#8a8272";
      ctx.fillText(k, CFG.VIEW_W / 2 - 176, yy);
      ctx.textAlign = "right";
      ctx.fillStyle = "#ffe9b0";
      ctx.fillText(v, CFG.VIEW_W / 2 + 176, yy);
      yy += 25;
    }
    const bw = 260, bh = 46, bx = (CFG.VIEW_W - bw) / 2;
    this.button(ctx, bx, 424, bw, bh, "Keep Playing", "keep", () => game.startFreeplay(), { accent: "#7af2dc" });
    this.button(ctx, bx, 478, bw, bh, "Play Again", "again", () => game.startNew(true), {});
  },
};
