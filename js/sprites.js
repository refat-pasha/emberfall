// ============ EMBERFALL — procedural sprites & tiles (all art is code) ============
"use strict";

const Sprites = {

  // ------------------------------------------------------------------
  // TILES (base layer, prerendered once per area)
  // ------------------------------------------------------------------
  drawTileBase(ctx, ch, px, py, area, tx, ty) {
    const s = CFG.TILE;
    const theme = area.theme; // "overworld" | "cavern"
    const r1 = hash2(tx, ty), r2 = hash2(tx + 111, ty + 57), r3 = hash2(tx * 3 + 7, ty * 5 + 3);

    // underlying floors
    if (ch === "_") { // volcanic ash flat (cinderfall) — drags your boots
      ctx.fillStyle = r1 < 0.5 ? "#3a3330" : "#332d2b";
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = "rgba(160,150,140,0.16)";
      for (let i = 0; i < 3; i++) {
        const gx = px + hash2(tx + i * 31, ty) * (s - 5) + 2;
        const gy = py + hash2(tx, ty + i * 17) * (s - 5) + 2;
        ctx.fillRect(gx, gy, 2, 2);
      }
      // faint ember cracks
      if (r3 < 0.14) {
        ctx.strokeStyle = "rgba(255,120,50,0.5)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(px + 6 + r1 * 8, py + 8);
        ctx.lineTo(px + 12 + r2 * 10, py + 16);
        ctx.lineTo(px + 8 + r3 * 20, py + 24);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(20,16,14,0.25)";
      if (r2 < 0.3) ctx.fillRect(px + 4, py + 20, s - 10, 3);
      return;
    }

    if (ch === "%") { // molten lava (cinderfall) — solid, glows at night
      ctx.fillStyle = "#2a1612";
      ctx.fillRect(px, py, s, s);
      // crust rim + molten core
      const cx2 = px + s / 2 + (r1 - 0.5) * 4, cy2 = py + s / 2 + (r2 - 0.5) * 4;
      ctx.fillStyle = "#ff5a1a";
      ctx.beginPath(); ctx.arc(cx2, cy2, s * 0.42, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffb038";
      ctx.beginPath(); ctx.arc(cx2 - 3, cy2 - 2, s * 0.26, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffe08a";
      ctx.beginPath(); ctx.arc(cx2 - 5, cy2 - 4, s * 0.10, 0, 7); ctx.fill();
      // dark crust islands
      ctx.fillStyle = "#1c0f0c";
      if (r3 < 0.5) { ctx.beginPath(); ctx.arc(px + 6 + r1 * 6, py + 7 + r2 * 6, 3.4, 0, 7); ctx.fill(); }
      if (r3 > 0.55) { ctx.beginPath(); ctx.arc(px + s - 8, py + s - 9, 4, 0, 7); ctx.fill(); }
      return;
    }

    if (ch === "^") { // basalt spine (cinderfall) — solid volcanic rock
      ctx.fillStyle = "#332d2b";
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = "#241f26";
      ctx.beginPath();
      ctx.moveTo(px + 2, py + s - 3);
      ctx.lineTo(px + s * (0.3 + r1 * 0.2), py + 2 + r2 * 5);
      ctx.lineTo(px + s - 2, py + s - 6);
      ctx.lineTo(px + s - 3, py + s - 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(120,110,120,0.35)";
      ctx.beginPath();
      ctx.moveTo(px + s * (0.3 + r1 * 0.2), py + 2 + r2 * 5);
      ctx.lineTo(px + s * 0.55, py + s * 0.5);
      ctx.lineTo(px + s * 0.4, py + s * 0.55);
      ctx.closePath(); ctx.fill();
      // heat crack
      ctx.strokeStyle = "rgba(255,110,40,0.35)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + s * 0.2, py + s - 4);
      ctx.lineTo(px + s * 0.5, py + s * 0.7);
      ctx.stroke();
      return;
    }

    if (ch === "&") { // ember crystal cluster (cinderfall) — solid, glows
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "#26120e";
      ctx.beginPath(); ctx.ellipse(px + s / 2, py + s - 6, 12, 4, 0, 0, 7); ctx.fill();
      const shards = [[0.5, 20, 12], [0.32, 14, 9], [0.68, 15, 8]];
      for (const [rx, hgt, wdt] of shards) {
        ctx.fillStyle = r1 < 0.5 ? "#ff8a3a" : "#ff6a2a";
        ctx.beginPath();
        ctx.moveTo(px + s * rx - wdt / 2, py + s - 6);
        ctx.lineTo(px + s * rx, py + s - 6 - hgt);
        ctx.lineTo(px + s * rx + wdt / 2, py + s - 6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,230,160,0.85)";
        ctx.beginPath();
        ctx.moveTo(px + s * rx - 2, py + s - 8);
        ctx.lineTo(px + s * rx, py + s - 6 - hgt + 3);
        ctx.lineTo(px + s * rx + 2, py + s - 8);
        ctx.closePath(); ctx.fill();
      }
      return;
    }

    if (ch === "*") { // deep snow (frostmere) — slows you
      ctx.fillStyle = r1 < 0.5 ? "#e8eef6" : "#e0e8f2";
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = "rgba(150,175,205,0.35)";
      for (let i = 0; i < 3; i++) {
        const gx = px + hash2(tx + i * 31, ty) * (s - 5) + 2;
        const gy = py + hash2(tx, ty + i * 17) * (s - 5) + 2;
        ctx.fillRect(gx, gy, 3, 2);
      }
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      if (r3 < 0.2) { ctx.fillRect(px + 8, py + 10, 2, 2); ctx.fillRect(px + 20, py + 22, 2, 2); }
      // drift shadow
      ctx.fillStyle = "rgba(170,190,215,0.22)";
      if (r2 < 0.28) ctx.fillRect(px + 3, py + 24, s - 8, 3);
      return;
    }

    if (ch === "i") { // slick ice (frostmere) — momentum carries you
      ctx.fillStyle = r1 < 0.5 ? "#cfe4f2" : "#c4dcee";
      ctx.fillRect(px, py, s, s);
      // sheen diagonals
      ctx.strokeStyle = "rgba(255,255,255,0.55)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 4 + r1 * 6, py + s - 6);
      ctx.lineTo(px + s - 8, py + 6 + r2 * 6);
      ctx.stroke();
      ctx.strokeStyle = "rgba(140,175,205,0.5)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 8);
      ctx.lineTo(px + 14, py + 14);
      ctx.lineTo(px + 10, py + 22);
      ctx.stroke();
      // frosted rim
      ctx.fillStyle = "rgba(255,255,255,0.75)";
      ctx.fillRect(px, py, s, 2);
      return;
    }

    if (ch === "@") { // frost rock (frostmere) — solid, snow-capped
      ctx.fillStyle = "#e8eef6";
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = "#6d7f92";
      ctx.beginPath();
      ctx.moveTo(px + 3, py + s - 4);
      ctx.lineTo(px + s * (0.28 + r1 * 0.2), py + 5 + r2 * 4);
      ctx.lineTo(px + s - 3, py + s - 7);
      ctx.lineTo(px + s - 4, py + s - 3);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "rgba(230,240,250,0.9)";
      ctx.beginPath();
      ctx.moveTo(px + s * (0.22 + r1 * 0.2), py + 8 + r2 * 4);
      ctx.lineTo(px + s * (0.4 + r2 * 0.15), py + 3);
      ctx.lineTo(px + s * 0.56, py + 10);
      ctx.closePath(); ctx.fill();
      return;
    }

    if (ch === "v") { // berry bush — leaves baked; berries drawn live
      this.floorUnder(ctx, ch, px, py, theme, r1);
      // leafy clump
      ctx.fillStyle = "#2f5a28";
      ctx.beginPath(); ctx.ellipse(px + 16, py + 20, 13, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#3f7233";
      ctx.beginPath(); ctx.ellipse(px + 13, py + 16, 8, 6, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px + 22, py + 18, 7, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(190,235,150,0.35)";
      ctx.beginPath(); ctx.arc(px + 11, py + 13, 2.2, 0, 7); ctx.fill();
      // twiggy base
      ctx.strokeStyle = "#5a4630";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 16, py + 26); ctx.lineTo(px + 15, py + 31);
      ctx.moveTo(px + 19, py + 26); ctx.lineTo(px + 21, py + 31);
      ctx.stroke();
      return;
    }

    if (ch === "k") { // campfire — ring of stones + logs, flame drawn live
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "#5a5560";
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(px + 16 + Math.cos(a) * 12, py + 22 + Math.sin(a) * 7, 3.4, 2.6, a, 0, 7);
        ctx.fill();
      }
      // crossed logs
      ctx.strokeStyle = "#6b4a2a";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(px + 8, py + 22); ctx.lineTo(px + 24, py + 18); ctx.stroke();
      ctx.strokeStyle = "#553a20";
      ctx.beginPath(); ctx.moveTo(px + 9, py + 18); ctx.lineTo(px + 23, py + 23); ctx.stroke();
      // char
      ctx.fillStyle = "#241a14";
      ctx.beginPath(); ctx.ellipse(px + 16, py + 21, 6, 3.4, 0, 0, 7); ctx.fill();
      return;
    }

    if (ch === "z") { // lattice brazier — stone bowl, flame drawn live
      this.floorUnder(ctx, ch, px, py, theme, r1);
      // pedestal
      ctx.fillStyle = "#4a4450";
      ctx.fillRect(px + 10, py + 18, 12, 12);
      ctx.fillStyle = "#5c5564";
      ctx.fillRect(px + 10, py + 18, 12, 3);
      // bowl
      ctx.fillStyle = "#6d6474";
      ctx.beginPath();
      ctx.moveTo(px + 6, py + 12);
      ctx.lineTo(px + 26, py + 12);
      ctx.lineTo(px + 22, py + 20);
      ctx.lineTo(px + 10, py + 20);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#3a3440";
      ctx.fillRect(px + 8, py + 11, 16, 3);
      // cold ember dust
      ctx.fillStyle = "rgba(255,150,80,0.25)";
      ctx.fillRect(px + 12, py + 14, 8, 2);
      // rune notches
      ctx.fillStyle = "#8a7a5a";
      ctx.fillRect(px + 12, py + 24, 2, 4);
      ctx.fillRect(px + 18, py + 24, 2, 4);
      return;
    }

    if (ch === "u") { // marsh mud (moor)
      ctx.fillStyle = "#4a4436";
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = "rgba(90,80,60,0.35)";
      if (hash2(tx * 3, ty) > 0.5) ctx.fillRect(px + 4, py + 6, 12, 6);
      if (hash2(tx, ty * 3) > 0.6) ctx.fillRect(px + 16, py + 20, 10, 5);
      ctx.fillStyle = "rgba(200,190,160,0.15)";
      ctx.fillRect(px + 6, py + 16, 3, 2);
      return;
    }

    if (ch === "." || ch === "," || ch === ";") {
      if (theme === "moor") {
        ctx.fillStyle = r1 < 0.5 ? "#42565a" : "#3c4f52";
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = "rgba(140,180,170,0.12)";
        for (let i = 0; i < 3; i++) {
          const gx = px + hash2(tx + i * 31, ty) * (s - 4) + 2;
          const gy = py + hash2(tx, ty + i * 17) * (s - 4) + 2;
          ctx.fillRect(gx, gy, 2, 3);
        }
        if (ch === ";") { // marsh reeds
          ctx.strokeStyle = "#6d8a5a";
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            const bx = px + 5 + i * 7 + r3 * 3;
            ctx.beginPath();
            ctx.moveTo(bx, py + s - 2);
            ctx.quadraticCurveTo(bx + 2, py + 16, bx + 4, py + 9);
            ctx.stroke();
          }
          ctx.fillStyle = "#8a6a42";
          ctx.fillRect(px + 14, py + 14, 2, 8);
        }
        return;
      }
      if (theme === "cinder" || theme === "frost") {
        const cinder = theme === "cinder";
        ctx.fillStyle = cinder
          ? (r1 < 0.5 ? "#3a3330" : "#332d2b")
          : (r1 < 0.5 ? "#e8eef6" : "#e0e8f2");
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = cinder ? "rgba(160,150,140,0.18)" : "rgba(150,175,205,0.35)";
        for (let i = 0; i < 3; i++) {
          const gx = px + hash2(tx + i * 31, ty) * (s - 5) + 2;
          const gy = py + hash2(tx, ty + i * 17) * (s - 5) + 2;
          ctx.fillRect(gx, gy, 2, 2);
        }
        if (ch === ";") { // frozen reeds / charred stalks
          ctx.strokeStyle = cinder ? "#5a4438" : "#8fa8b8";
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            const bx = px + 5 + i * 7 + r3 * 3;
            ctx.beginPath();
            ctx.moveTo(bx, py + s - 2);
            ctx.quadraticCurveTo(bx + 2, py + 16, bx + 4, py + 9);
            ctx.stroke();
          }
          if (!cinder) { // snow tuft at the base
            ctx.fillStyle = "rgba(255,255,255,0.75)";
            ctx.fillRect(px + 10, py + s - 5, 12, 3);
          }
        }
        return;
      }
      if (theme === "overworld") {
        ctx.fillStyle = r1 < 0.5 ? "#63a63f" : "#5c9c39";
        ctx.fillRect(px, py, s, s);
        // lush speckle tufts
        ctx.fillStyle = "rgba(190,235,140,0.35)";
        for (let i = 0; i < 3; i++) {
          const gx = px + hash2(tx + i * 31, ty) * (s - 6) + 3;
          const gy = py + hash2(tx, ty + i * 17) * (s - 6) + 3;
          ctx.fillRect(gx, gy, 2, 3);
          ctx.fillRect(gx + 2, gy + 1, 1, 2);
        }
        ctx.fillStyle = "rgba(46,90,34,0.18)";
        if (r2 < 0.3) ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
        if (r3 < 0.2) {
          ctx.fillStyle = "rgba(52,100,40,0.4)";
          ctx.fillRect(px + 6, py + 8, 3, 2);
          ctx.fillRect(px + 20, py + 20, 4, 2);
        }
        if (ch === ",") this.flowers(ctx, px, py, r1, r2);
        if (ch === ";") this.tallGrass(ctx, px, py, r3);
        // micro-clutter: clover clusters & tiny stones break the grid
        if (r3 > 0.55 && r3 < 0.68) {
          ctx.fillStyle = "#4f9436";
          const cx2 = px + 6 + r1 * 16, cy2 = py + 8 + r2 * 16;
          for (let k = 0; k < 3; k++) {
            ctx.beginPath(); ctx.arc(cx2 + (k - 1) * 3, cy2, 2, 0, 7); ctx.fill();
          }
          ctx.fillStyle = "rgba(220,255,180,0.4)";
          ctx.beginPath(); ctx.arc(cx2 - 1, cy2 - 1, 1, 0, 7); ctx.fill();
        }
        if (r2 > 0.72 && r2 < 0.8) {
          ctx.fillStyle = "#8d927f";
          ctx.beginPath(); ctx.ellipse(px + 8 + r1 * 14, py + 18 + r3 * 10, 3, 2.2, r1 * 3, 0, 7); ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.25)";
          ctx.beginPath(); ctx.ellipse(px + 7 + r1 * 14, py + 17 + r3 * 10, 1.4, 1, r1 * 3, 0, 7); ctx.fill();
        }
        // weeds tucked against fence bases
        const atAny = (x2, y2) => (area.map[y2] && area.map[y2][x2] ? area.map[y2][x2] : null);
        if (atAny(tx, ty - 1) === "F" || atAny(tx - 1, ty) === "F" || atAny(tx + 1, ty) === "F") {
          ctx.strokeStyle = "#3d7c30";
          ctx.lineWidth = 1.4;
          for (let i = 0; i < 3; i++) {
            const wx = px + 5 + i * 9 + r1 * 4, wy = atAny(tx, ty - 1) === "F" ? py + 2 : py + 20 + r2 * 8;
            ctx.beginPath();
            ctx.moveTo(wx, wy + 4);
            ctx.quadraticCurveTo(wx + 2, wy, wx + 3.4, wy - 4);
            ctx.stroke();
          }
        }
        // trampled dirt below house doors & around the shrine
        const aboveCh = atAny(tx, ty - 1);
        if (aboveCh === "d" || aboveCh === "f") {
          ctx.fillStyle = "rgba(120,90,55,0.38)";
          ctx.beginPath(); ctx.ellipse(px + s / 2, py + 8, 13, 8, 0, 0, 7); ctx.fill();
          ctx.fillStyle = "rgba(90,65,40,0.4)";
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.arc(px + 10 + hash2(tx + i, ty) * 12, py + 4 + hash2(ty, tx + i) * 9, 1.2, 0, 7);
            ctx.fill();
          }
        }
      } else {
        ctx.fillStyle = r1 < 0.5 ? "#565064" : "#4e4858";
        ctx.fillRect(px, py, s, s);
        ctx.strokeStyle = "rgba(0,0,0,0.14)";
        ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
        if (ch === ",") { // cracked floor
          ctx.strokeStyle = "rgba(0,0,0,0.25)";
          ctx.beginPath();
          ctx.moveTo(px + r2 * s, py + 2);
          ctx.lineTo(px + r3 * s, py + s * 0.5);
          ctx.lineTo(px + r1 * s, py + s - 2);
          ctx.stroke();
        }
      }
      return;
    }

    if (ch === "M") { // tilled farm soil with timber stakes at row ends
      ctx.fillStyle = "#6b4a2e";
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = "#7d5836";
      ctx.fillRect(px, py, s, 3); // top highlight
      ctx.fillStyle = "#5a3d24";
      for (let i = 0; i < 4; i++) ctx.fillRect(px, py + 6 + i * 7, s, 3); // furrows
      ctx.fillStyle = "rgba(0,0,0,0.15)";
      ctx.fillRect(px, py + s - 2, s, 2);
      // corner stakes where a soil row ends
      const at = (x2, y2) => (area.map[y2] && area.map[y2][x2] ? area.map[y2][x2] : null);
      if (at(tx - 1, ty) !== "M") {
        ctx.fillStyle = "rgba(24,28,14,0.22)";
        ctx.beginPath(); ctx.ellipse(px + 4, py + s - 3, 5, 2.4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#8a6a42";
        ctx.fillRect(px + 2, py + 4, 5, s - 7);
        ctx.fillStyle = "#a5824f";
        ctx.fillRect(px + 2, py + 4, 5, 2.4);
      }
      if (at(tx + 1, ty) !== "M") {
        ctx.fillStyle = "#8a6a42";
        ctx.fillRect(px + s - 7, py + 4, 5, s - 7);
        ctx.fillStyle = "#a5824f";
        ctx.fillRect(px + s - 7, py + 4, 5, 2.4);
      }
      return;
    }

    if (ch === "F") { // wooden fence — drawn dynamically (Y-sorted), bake only ground
      this.floorUnder(ctx, ch, px, py, theme, r1);
      return;
    }

    if (ch === "s") { // signpost — drawn dynamically (Y-sorted), bake only ground
      this.floorUnder(ctx, ch, px, py, theme, r1);
      return;
    }

    // ---- baked props (solid, with contact shadows) ----
    if (ch === "b") { // bush
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "rgba(24,28,14,0.25)";
      ctx.beginPath(); ctx.ellipse(px + s / 2 + 3, py + s - 5, 13, 5, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#2e6426";
      ctx.beginPath(); ctx.arc(px + 11, py + 18, 9, 0, 7); ctx.arc(px + 21, py + 19, 10, 0, 7); ctx.fill();
      ctx.fillStyle = "#3d7c30";
      ctx.beginPath(); ctx.arc(px + 10, py + 14, 6, 0, 7); ctx.arc(px + 20, py + 15, 7, 0, 7); ctx.fill();
      ctx.fillStyle = "#55a044";
      ctx.beginPath(); ctx.arc(px + 8, py + 11, 3, 0, 7); ctx.arc(px + 18, py + 12, 3.4, 0, 7); ctx.fill();
      if (r2 < 0.5) { // tiny berries
        ctx.fillStyle = "#c23b4a";
        ctx.beginPath(); ctx.arc(px + 14, py + 20, 1.8, 0, 7); ctx.arc(px + 23, py + 17, 1.8, 0, 7); ctx.fill();
      }
      return;
    }

    if (ch === "B") { // barrel
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "rgba(24,28,14,0.28)";
      ctx.beginPath(); ctx.ellipse(px + s / 2 + 3, py + s - 4, 11, 4.4, 0, 0, 7); ctx.fill();
      const bx = px + 8, by = py + 7;
      ctx.fillStyle = "#8a6238";
      ctx.beginPath();
      ctx.moveTo(bx, by + 4);
      ctx.quadraticCurveTo(bx - 2, by + 11, bx, by + 18);
      ctx.lineTo(bx + 16, by + 18);
      ctx.quadraticCurveTo(bx + 18, by + 11, bx + 16, by + 4);
      ctx.quadraticCurveTo(bx + 8, by, bx, by + 4);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#6b4a2a";
      ctx.fillRect(bx - 1, by + 6, 18, 2.4);
      ctx.fillRect(bx - 1, by + 13, 18, 2.4);
      ctx.fillStyle = "#a5824f";
      ctx.beginPath(); ctx.ellipse(bx + 8, by + 4, 8, 3, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#5a3d24"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(bx + 8, by + 4, 8, 3, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fillRect(bx + 2, by + 8, 3, 8);
      return;
    }

    if (ch === "X") { // crate
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "rgba(24,28,14,0.26)";
      ctx.beginPath(); ctx.ellipse(px + s / 2 + 3, py + s - 4, 11, 4.4, 0, 0, 7); ctx.fill();
      const cx = px + 7, cy = py + 9, cw = 18, chh = 16;
      ctx.fillStyle = "#a5773f";
      ctx.fillRect(cx, cy, cw, chh);
      ctx.strokeStyle = "#7a5230"; ctx.lineWidth = 2;
      ctx.strokeRect(cx + 1, cy + 1, cw - 2, chh - 2);
      ctx.beginPath();
      ctx.moveTo(cx, cy); ctx.lineTo(cx + cw, cy + chh);
      ctx.moveTo(cx + cw, cy); ctx.lineTo(cx, cy + chh);
      ctx.stroke();
      ctx.fillStyle = "rgba(255,235,200,0.16)";
      ctx.fillRect(cx + 1, cy + 1, cw - 2, 2);
      return;
    }

    if (ch === "W") { // stone well
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "rgba(24,28,14,0.3)";
      ctx.beginPath(); ctx.ellipse(px + s / 2 + 3, py + s - 4, 14, 5, 0, 0, 7); ctx.fill();
      // stone ring
      ctx.fillStyle = "#7d828d";
      ctx.beginPath(); ctx.ellipse(px + 16, py + 22, 13, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#1c2430";
      ctx.beginPath(); ctx.ellipse(px + 16, py + 21, 9, 6, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(90,160,220,0.4)";
      ctx.beginPath(); ctx.ellipse(px + 16, py + 21, 7, 4.4, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#5a5f6a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(px + 16, py + 22, 13, 9, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = "#9a9aa5";
      ctx.fillRect(px + 8, py + 16, 4, 3); ctx.fillRect(px + 20, py + 17, 4, 3);
      // posts + roof + rope
      ctx.fillStyle = "#6b4a2a";
      ctx.fillRect(px + 4, py + 4, 3, 16); ctx.fillRect(px + 25, py + 4, 3, 16);
      ctx.fillStyle = "#b0503a";
      ctx.beginPath();
      ctx.moveTo(px, py + 7); ctx.lineTo(px + 16, py); ctx.lineTo(px + 32, py + 7);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#c8b088"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px + 16, py + 8); ctx.lineTo(px + 16, py + 16); ctx.stroke();
      ctx.fillStyle = "#8a6f42";
      ctx.fillRect(px + 13, py + 16, 6, 4);
      return;
    }

    if (ch === "y") { // hay bale
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "rgba(24,28,14,0.26)";
      ctx.beginPath(); ctx.ellipse(px + s / 2 + 3, py + s - 4, 12, 4.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#d8b64a";
      ctx.beginPath(); ctx.ellipse(px + 16, py + 20, 12, 9, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = "#b08f2f"; ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath(); ctx.ellipse(px + 16, py + 20, 12 - i * 3.4, 9 - i * 2.6, 0, 0, 7); ctx.stroke();
      }
      ctx.fillStyle = "rgba(255,240,180,0.3)";
      ctx.beginPath(); ctx.ellipse(px + 12, py + 15, 4, 2.4, 0, 0, 7); ctx.fill();
      return;
    }

    if (ch === "P") { // woodpile
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "rgba(24,28,14,0.26)";
      ctx.beginPath(); ctx.ellipse(px + s / 2 + 3, py + s - 4, 13, 4.4, 0, 0, 7); ctx.fill();
      const log = (lx, ly) => {
        ctx.fillStyle = "#8a6a42";
        ctx.fillRect(lx, ly, 18, 6);
        ctx.fillStyle = "#c8a868";
        ctx.beginPath(); ctx.ellipse(lx + 18, ly + 3, 3, 3, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "#6b4a2a"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.ellipse(lx + 18, ly + 3, 2, 2, 0, 0, 7); ctx.stroke();
      };
      log(px + 6, py + 12); log(px + 6, py + 19); log(px + 8, py + 26 - 6);
      return;
    }

    if (ch === "-") { // dirt path — organic edges, rounded corners, stones
      if (theme === "cinder" || theme === "frost") {
        const cinder = theme === "cinder";
        ctx.fillStyle = cinder ? (r1 < 0.5 ? "#4a3e36" : "#443931") : (r1 < 0.5 ? "#c8d6e4" : "#c0cfdd");
        ctx.fillRect(px, py, s, s);
        // scattered grit / ice chunks
        ctx.fillStyle = cinder ? "rgba(120,100,90,0.5)" : "rgba(255,255,255,0.7)";
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(px + hash2(tx + i, ty) * (s - 6) + 3, py + hash2(tx, ty + i) * (s - 6) + 3, 1.3, 0, 7);
          ctx.fill();
        }
        if (!cinder && r3 < 0.2) { // packed-snow highlight
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          ctx.fillRect(px + 6, py + 18, s - 14, 3);
        }
        return;
      }
      const at = (x2, y2) => (area.map[y2] && area.map[y2][x2] ? area.map[y2][x2] : "-");
      const isPath = (c2) => c2 === "-" || c2 === "S";
      const openSide = (c2) => !isPath(c2);
      const up = openSide(at(tx, ty - 1)), down = openSide(at(tx, ty + 1));
      const left = openSide(at(tx - 1, ty)), right = openSide(at(tx + 1, ty));
      ctx.fillStyle = "#c9a86a";
      ctx.fillRect(px, py, s, s);
      // rounded corners: carve grass quarter-arcs at open corner joints
      ctx.fillStyle = r1 < 0.5 ? "#63a63f" : "#5c9c39";
      if (up && left) { ctx.beginPath(); ctx.moveTo(px, py); ctx.quadraticCurveTo(px + 7, py, px + 7, py + 7); ctx.quadraticCurveTo(px, py + 7, px, py); ctx.fill(); }
      if (up && right) { ctx.beginPath(); ctx.moveTo(px + s, py); ctx.quadraticCurveTo(px + s - 7, py, px + s - 7, py + 7); ctx.quadraticCurveTo(px + s, py + 7, px + s, py); ctx.fill(); }
      if (down && left) { ctx.beginPath(); ctx.moveTo(px, py + s); ctx.quadraticCurveTo(px + 7, py + s, px + 7, py + s - 7); ctx.quadraticCurveTo(px, py + s - 7, px, py + s); ctx.fill(); }
      if (down && right) { ctx.beginPath(); ctx.moveTo(px + s, py + s); ctx.quadraticCurveTo(px + s - 7, py + s, px + s - 7, py + s - 7); ctx.quadraticCurveTo(px + s, py + s - 7, px + s, py + s); ctx.fill(); }
      // soft edge tint on open sides
      ctx.fillStyle = "rgba(255,240,200,0.18)";
      if (up) ctx.fillRect(px, py, s, 4);
      if (down) ctx.fillRect(px, py + s - 4, s, 4);
      if (left) ctx.fillRect(px, py, 4, s);
      if (right) ctx.fillRect(px + s - 4, py, 4, s);
      // pebbles + occasional stepping stones
      ctx.fillStyle = "rgba(150,115,70,0.5)";
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(px + hash2(tx + i, ty) * (s - 6) + 3, py + hash2(tx, ty + i) * (s - 6) + 3, 1.4, 0, 7);
        ctx.fill();
      }
      if (r3 < 0.14) {
        ctx.fillStyle = "#b59a68";
        ctx.beginPath(); ctx.ellipse(px + 10, py + 12, 5, 3.6, 0.3, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.ellipse(px + 21, py + 21, 4, 3, -0.4, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,240,210,0.3)";
        ctx.fillRect(px + 8, py + 10, 3, 1.4);
      }
      // worn trampled dirt in front of house doors + shrine
      const above = at(tx, ty - 1);
      const worn = above === "d" || (above === "f");
      if (worn) {
        ctx.fillStyle = "rgba(120,90,55,0.4)";
        ctx.beginPath(); ctx.ellipse(px + s / 2, py + 10, 12, 8, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(150,115,70,0.55)";
        for (let i = 0; i < 3; i++) ctx.beginPath(), ctx.arc(px + 12 + hash2(tx + i, ty * 2) * 10, py + 8 + i * 5, 1.2, 0, 7), ctx.fill();
      }
      // grass blades overhanging the path edges
      ctx.strokeStyle = "#4f9436";
      ctx.lineWidth = 1.6;
      const blade = (bx, by, dir) => {
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.quadraticCurveTo(bx + dir * 2, by - 3, bx + dir * 3.4, by - 6);
        ctx.stroke();
      };
      if (up) for (let i = 0; i < 3; i++) blade(px + 4 + i * 11 + r2 * 4, py + 2, i % 2 ? 1 : -1);
      if (left) for (let i = 0; i < 2; i++) blade(px + 2, py + 6 + i * 12, i % 2 ? 1 : -1);
      if (right) for (let i = 0; i < 2; i++) blade(px + s - 2, py + 6 + i * 12, i % 2 ? -1 : 1);
      return;
    }

    if (ch === "=") { // bridge
      ctx.fillStyle = "#8a6844";
      ctx.fillRect(px, py, s, s);
      ctx.fillStyle = "#77573a";
      for (let i = 0; i < 4; i++) ctx.fillRect(px, py + i * 8 + 6, s, 2);
      return;
    }

    if (ch === "~") { // water / bog / frozen mere
      if (theme === "frost") { // frozen pond: pale sheet, cracks, snow rim
        ctx.fillStyle = r1 < 0.5 ? "#a8c8dc" : "#9fc0d6";
        ctx.fillRect(px, py, s, s);
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(px + 4, py + 10 + r2 * 6);
        ctx.lineTo(px + 14, py + 14 + r1 * 4);
        ctx.lineTo(px + 20, py + 8 + r3 * 8);
        ctx.moveTo(px + 14, py + 14 + r1 * 4);
        ctx.lineTo(px + 26, py + 22);
        ctx.stroke();
        ctx.fillStyle = "rgba(240,248,255,0.8)";
        ctx.beginPath(); ctx.arc(px + 9 + r1 * 6, py + 21 + r2 * 4, 1.6, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(230,240,250,0.9)";
        ctx.fillRect(px, py, s, 3);
        return;
      }
      ctx.fillStyle = theme === "moor" ? "#2e3d42" : "#3a7ec2";
      ctx.fillRect(px, py, s, s);
      if (theme === "moor") {
        ctx.fillStyle = "rgba(120,150,140,0.10)";
        ctx.fillRect(px, py + 10, s, 3);
        ctx.fillStyle = "rgba(90,110,100,0.18)";
        ctx.fillRect(px + 4, py + 22, s - 8, 2);
      }
      const at = (x2, y2) => (area.map[y2] && area.map[y2][x2] ? area.map[y2][x2] : "#");
      const land = (c2) => c2 !== "~" && c2 !== "=";
      ctx.fillStyle = "#d8c88a";
      if (land(at(tx, ty - 1))) ctx.fillRect(px, py, s, 5);
      if (land(at(tx, ty + 1))) ctx.fillRect(px, py + s - 5, s, 5);
      if (land(at(tx - 1, ty))) ctx.fillRect(px, py, 5, s);
      if (land(at(tx + 1, ty))) ctx.fillRect(px + s - 5, py, 5, s);
      ctx.fillStyle = "rgba(255,255,255,0.35)";
      if (land(at(tx, ty - 1))) ctx.fillRect(px, py + 5, s, 1);
      if (land(at(tx, ty + 1))) ctx.fillRect(px, py + s - 6, s, 1);
      if (land(at(tx - 1, ty))) ctx.fillRect(px + 5, py, 1, s);
      if (land(at(tx + 1, ty))) ctx.fillRect(px + s - 6, py, 1, s);
      // lily pads on open water
      if (!land(at(tx, ty - 1)) && !land(at(tx - 1, ty))) {
        const lr = hash2(tx * 5, ty * 9);
        if (lr < 0.22) {
          const lx = px + 8 + lr * 40, ly = py + 10 + hash2(ty, tx) * 16;
          ctx.fillStyle = "#4f8a3c";
          ctx.beginPath();
          ctx.ellipse(lx, ly, 6, 4.4, 0, 0.4, 5.9);
          ctx.fill();
          ctx.fillStyle = "rgba(220,255,180,0.35)";
          ctx.beginPath(); ctx.ellipse(lx - 1.4, ly - 1.4, 2.4, 1.6, 0, 0, 7); ctx.fill();
          if (lr < 0.06) {
            ctx.fillStyle = "#e8b0d0";
            ctx.beginPath(); ctx.arc(lx + 5, ly - 4, 2.2, 0, 7); ctx.fill();
            ctx.fillStyle = "#f2d94e";
            ctx.beginPath(); ctx.arc(lx + 5, ly - 4, 0.9, 0, 7); ctx.fill();
          }
        }
      }
      return;
    }

    if (ch === "#") { // tree / cavern wall / moor dead tree / frost pine
      if (theme === "frost") { // snow-laden pine
        ctx.fillStyle = "#e8eef6";
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = "rgba(40,70,60,0.25)";
        ctx.beginPath(); ctx.ellipse(px + s / 2, py + s - 4, 12, 4, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#1e3a32";
        for (let i = 0; i < 3; i++) {
          const wdt = 13 - i * 3.2, yy = py + 8 + i * 7.5;
          ctx.beginPath();
          ctx.moveTo(px + 16, yy - 4.5);
          ctx.lineTo(px + 16 - wdt, yy + 8);
          ctx.lineTo(px + 16 + wdt, yy + 8);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = "rgba(245,250,255,0.85)";
        for (let i = 0; i < 3; i++) {
          const wdt = 10 - i * 3, yy = py + 9 + i * 7.5;
          ctx.beginPath();
          ctx.moveTo(px + 16, yy - 2.5);
          ctx.lineTo(px + 16 - wdt, yy + 5);
          ctx.lineTo(px + 16 + wdt, yy + 5);
          ctx.closePath(); ctx.fill();
        }
        ctx.fillStyle = "#43362a";
        ctx.fillRect(px + 14, py + s - 6, 4, 5);
        return;
      }
      if (theme === "moor") {
        ctx.fillStyle = "#33403f";
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = "rgba(0,0,0,0.25)";
        ctx.beginPath(); ctx.ellipse(px + s / 2, py + s - 5, 12, 5, 0, 0, 7); ctx.fill();
        ctx.strokeStyle = "#4d4436";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(px + 16, py + s - 4); ctx.lineTo(px + 14, py + 12);
        ctx.stroke();
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(px + 14, py + 18); ctx.lineTo(px + 6, py + 8);
        ctx.moveTo(px + 14, py + 16); ctx.lineTo(px + 24, py + 6);
        ctx.moveTo(px + 14, py + 22); ctx.lineTo(px + 4, py + 16);
        ctx.stroke();
        return;
      }
      if (theme === "overworld") {
        ctx.fillStyle = r1 < 0.5 ? "#457538" : "#416d35";
        ctx.fillRect(px, py, s, s);
        this.tree(ctx, px, py, tx, ty);
      } else {
        this.cavernWall(ctx, px, py, tx, ty, r1, r2);
      }
      return;
    }

    if (ch === "t") { // cavern wall w/ torch sconce (flame drawn live)
      this.cavernWall(ctx, px, py, tx, ty, r1, r2);
      ctx.fillStyle = "#5a4a33";
      ctx.fillRect(px + s / 2 - 2, py + 14, 4, 12);
      ctx.fillStyle = "#3d3122";
      ctx.fillRect(px + s / 2 - 4, py + 24, 8, 3);
      return;
    }

    if (ch === "o") { // boulder
      if (theme === "overworld") {
        ctx.fillStyle = r1 < 0.5 ? "#457538" : "#416d35";
        ctx.fillRect(px, py, s, s);
      } else {
        ctx.fillStyle = "#4a4550";
        ctx.fillRect(px, py, s, s);
      }
      this.rock(ctx, px, py, r1, r2);
      return;
    }

    if (ch === "p") { // pit
      ctx.fillStyle = "#0a0a10";
      ctx.fillRect(px, py, s, s);
      ctx.strokeStyle = "#241f2b";
      ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
      return;
    }

    if (ch === "h" || ch === "d") { // house: roof rows above, wall face + door on bottom row
      const below = area.map[ty + 1] ? area.map[ty + 1][tx] : "#";
      const above = area.map[ty - 1] ? area.map[ty - 1][tx] : "#";
      // each house gets its own palette
      const slate = tx >= 14; // house B (east) wears slate, house A wears warm shingle
      const roofA = ["#b0503a", "#c8684a", "#8a3a2a"];
      const roofB = ["#62708e", "#7a8aa8", "#4a566e"];
      const RC = slate ? roofB : roofA;
      if (below === "h" || below === "d") {
        // roof — overlapping shingle rows with ridge + moss
        ctx.fillStyle = RC[0];
        ctx.fillRect(px, py, s, s);
        // shingle arcs
        for (let row = 0; row < 4; row++) {
          const ry2 = py + row * 8;
          ctx.fillStyle = RC[1];
          for (let col = 0; col < 3; col++) {
            const sx2 = px + col * 12 + (row % 2 ? 6 : 0) - 3;
            ctx.beginPath();
            ctx.arc(sx2, ry2 + 8, 7, Math.PI, 0);
            ctx.fill();
          }
          ctx.fillStyle = RC[2];
          ctx.fillRect(px, ry2 + 7, s, 1.6);
        }
        ctx.fillStyle = RC[1];
        ctx.fillRect(px, py, s, 3); // ridge highlight
        ctx.fillStyle = "#6b4a2a";
        ctx.fillRect(px, py, 2, s); ctx.fillRect(px + s - 2, py, 2, s);
        // moss & weathering specks
        if (hash2(tx * 3, ty) > 0.6) {
          ctx.fillStyle = "rgba(90,150,80,0.35)";
          ctx.fillRect(px + 5, py + 20, 4, 2.4);
          ctx.fillRect(px + 22, py + 27, 3, 2);
        }
        // chimney on the top roof row (world._collect matches this condition)
        if (above !== "h" && above !== "d" && hash2(tx * 7, ty * 3) > 0.55) {
          const chx = px + 19;
          ctx.fillStyle = "#8a5a48";
          ctx.fillRect(chx, py - 12, 9, 18);
          ctx.fillStyle = "#6b4436";
          ctx.fillRect(chx, py - 12, 9, 3);
          ctx.fillStyle = "#a5776a";
          ctx.fillRect(chx + 1.4, py - 8, 2, 10);
          ctx.fillRect(chx + 5, py - 8, 2, 10);
          ctx.fillStyle = "#5a3a30";
          ctx.fillRect(chx - 2, py - 14, 13, 3); // cap
        }
      } else {
        // wall face — cream plaster, stone base, timber, eave overhang
        ctx.fillStyle = "#e8d8b0";
        ctx.fillRect(px, py, s, s);
        ctx.fillStyle = "#9a9186"; // stone foundation
        ctx.fillRect(px, py + s - 6, s, 6);
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(px + 4, py + s - 6, 5, 2);
        // eave overhang: roof lip + its shadow on the wall
        ctx.fillStyle = RC[0];
        ctx.fillRect(px - 1, py - 3, s + 2, 5);
        ctx.fillStyle = RC[1];
        ctx.fillRect(px - 1, py - 3, s + 2, 2);
        const eg = ctx.createLinearGradient(0, py + 2, 0, py + 9);
        eg.addColorStop(0, "rgba(30,24,14,0.3)");
        eg.addColorStop(1, "rgba(30,24,14,0)");
        ctx.fillStyle = eg;
        ctx.fillRect(px, py + 2, s, 7);
        ctx.fillStyle = "#7a5a38";
        ctx.fillRect(px, py + 2, s, 3);
        ctx.fillRect(px, py, 2, s); ctx.fillRect(px + s - 2, py, 2, s);
        // window on some segments (with flower box sometimes)
        if (r1 < 0.4 && ch !== "d") {
          ctx.fillStyle = "#7a5a38";
          ctx.fillRect(px + 8, py + 9, 16, 13);
          ctx.fillStyle = "#ffd97a";
          ctx.fillRect(px + 10, py + 11, 12, 9);
          ctx.fillStyle = "#7a5a38";
          ctx.fillRect(px + 15, py + 11, 2, 9);
          ctx.fillRect(px + 10, py + 15, 12, 2);
          // glass reflection
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.beginPath();
          ctx.moveTo(px + 11, py + 19); ctx.lineTo(px + 14, py + 11); ctx.lineTo(px + 16, py + 11); ctx.lineTo(px + 13, py + 19);
          ctx.closePath(); ctx.fill();
          // flower box under some windows
          if (r2 < 0.45) {
            ctx.fillStyle = "#6b4a2a";
            ctx.fillRect(px + 8, py + 23, 16, 4);
            ctx.fillStyle = "#e8618c";
            ctx.beginPath(); ctx.arc(px + 12, py + 22, 2, 0, 7); ctx.fill();
            ctx.fillStyle = "#f2d94e";
            ctx.beginPath(); ctx.arc(px + 16, py + 22, 2, 0, 7); ctx.fill();
            ctx.fillStyle = "#e8b0d0";
            ctx.beginPath(); ctx.arc(px + 20, py + 22, 2, 0, 7); ctx.fill();
            ctx.fillStyle = "#4f9436";
            ctx.fillRect(px + 10, py + 20, 2, 2); ctx.fillRect(px + 18, py + 20, 2, 2);
          }
        }
        if (ch === "d") { // wooden door with braces + porch step
          ctx.fillStyle = "#6b4226";
          ctx.fillRect(px + 5, py + 4, s - 10, s - 4);
          ctx.fillStyle = "#5a3820";
          ctx.fillRect(px + 5, py + 4, s - 10, 3);
          ctx.strokeStyle = "rgba(0,0,0,0.3)";
          ctx.strokeRect(px + 5.5, py + 7.5, s - 11, s - 9);
          ctx.strokeStyle = "rgba(0,0,0,0.35)";
          ctx.beginPath();
          ctx.moveTo(px + 5, py + 8); ctx.lineTo(px + s - 5, py + 8);
          ctx.moveTo(px + 5, py + 16); ctx.lineTo(px + s - 5, py + 16);
          ctx.stroke();
          ctx.fillStyle = "#d9b64a";
          ctx.fillRect(px + s - 13, py + 17, 3, 3);
          // porch step + worn welcome patch (below the door line)
          ctx.fillStyle = "#8a6f4a";
          ctx.fillRect(px + 3, py + s - 3, s - 6, 3);
          ctx.fillStyle = "rgba(120,90,55,0.4)";
          ctx.beginPath(); ctx.ellipse(px + s / 2, py + s + 4, 12, 5, 0, 0, 7); ctx.fill();
        }
      }
      return;
    }

    if (ch === "N" || ch === "H" || ch === "K" || ch === "R" || ch === "Q") { // realm portals: stepping stones + glow
      this.floorUnder(ctx, ch, px, py, theme, r1);
      ctx.fillStyle = "#8a9298";
      for (let i = 0; i < 3; i++)
        ctx.fillRect(px + 3 + i * 10, py + 6 + (i % 2) * 12, 8, 6);
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const g2 = ctx.createRadialGradient(px + s / 2, py + s / 2, 2, px + s / 2, py + s / 2, 16);
      const glowCol = ch === "N" ? "rgba(122,242,220,0.35)"
        : ch === "K" ? "rgba(255,120,60,0.4)"
        : ch === "R" ? "rgba(160,220,255,0.4)"
        : "rgba(255,180,90,0.35)";
      g2.addColorStop(0, glowCol);
      g2.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g2;
      ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, 16, 0, 7); ctx.fill();
      ctx.restore();
      return;
    }

    if (ch === "S") { // stairs (down / up)
      this.floorUnder(ctx, ch, px, py, theme, r1);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? "#3a3540" : "#565064";
        ctx.fillRect(px + 4 + i * 3, py + 5 + i * 6, s - 8 - i * 6, 6);
      }
      return;
    }

    // dynamic tiles get plain floor beneath in the base layer:
    // 'f' shrine pedestal, 'c' chest, 'L' cavern lock, 'G' gate, 'V' vault gate
    if ("fcLGV".includes(ch)) { this.floorUnder(ctx, ch, px, py, theme, r1); return; }

    // fallback
    ctx.fillStyle = theme === "cavern" ? "#4a4550" : "#457538";
    ctx.fillRect(px, py, s, s);
  },

  floorUnder(ctx, ch, px, py, theme, r1) {
    if (theme === "overworld") {
      ctx.fillStyle = r1 < 0.5 ? "#4a7c3f" : "#457538";
      ctx.fillRect(px, py, CFG.TILE, CFG.TILE);
    } else if (theme === "moor") {
      ctx.fillStyle = r1 < 0.5 ? "#42565a" : "#3c4f52";
      ctx.fillRect(px, py, CFG.TILE, CFG.TILE);
    } else if (theme === "cinder") {
      ctx.fillStyle = r1 < 0.5 ? "#3a3330" : "#332d2b";
      ctx.fillRect(px, py, CFG.TILE, CFG.TILE);
    } else if (theme === "frost") {
      ctx.fillStyle = r1 < 0.5 ? "#e8eef6" : "#e0e8f2";
      ctx.fillRect(px, py, CFG.TILE, CFG.TILE);
    } else {
      ctx.fillStyle = r1 < 0.5 ? "#514c58" : "#4a4550";
      ctx.fillRect(px, py, CFG.TILE, CFG.TILE);
    }
  },

  flowers(ctx, px, py, r1, r2) {
    const cols = ["#e8618c", "#f2d94e", "#d977f2", "#f2f2f2"];
    for (let i = 0; i < 3; i++) {
      const fx = px + hash2(px + i * 13, py) * 24 + 4;
      const fy = py + hash2(px, py + i * 29) * 24 + 4;
      ctx.fillStyle = cols[Math.floor(hash2(fx, fy) * cols.length)];
      ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, 7); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.6)";
      ctx.fillRect(fx - 0.5, fy - 0.5, 1, 1);
    }
  },

  tallGrass(ctx, px, py, r) {
    ctx.strokeStyle = "#3a6430";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      const bx = px + 4 + i * 7 + r * 3;
      ctx.beginPath();
      ctx.moveTo(bx, py + CFG.TILE - 3);
      ctx.quadraticCurveTo(bx + (i % 2 ? 3 : -3), py + 18, bx + (i % 2 ? 5 : -4), py + 8);
      ctx.stroke();
    }
  },

  tree(ctx, px, py, tx, ty) {
    // baked: trunk + ground shadow only — the canopy is drawn dynamically
    const s = CFG.TILE;
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(px + s / 2 + 2, py + s - 5, 13, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(px + s / 2 - 3, py + 14, 6, s - 18);
    ctx.fillStyle = "#5a3d24";
    ctx.fillRect(px + s / 2 + 1, py + 14, 2, s - 18);
    // root flare
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(px + s / 2 - 5, py + s - 6, 10, 4);
  },

  // dynamic canopy — Y-sorted so the player walks behind it, gently swaying
  treeCanopy(ctx, tx, ty, t) {
    const s = CFG.TILE;
    const px = tx * s, py = ty * s;
    const r = hash2(tx, ty);
    const sway = Math.sin(t * 0.9 + tx * 0.7 + ty * 0.3) * 1.6;
    const cx = px + s / 2 + (r < 0.5 ? 0 : 2) + sway, cy = py + 12;
    ctx.fillStyle = "#2e6426";
    ctx.beginPath(); ctx.arc(cx, cy, 14, 0, 7); ctx.fill();
    ctx.fillStyle = "#3d7c30";
    ctx.beginPath(); ctx.arc(cx - 3, cy - 4, 11, 0, 7); ctx.fill();
    ctx.fillStyle = "#55a044";
    ctx.beginPath(); ctx.arc(cx - 6 + sway, cy - 7, 6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(cx + 5, cy - 3, 4, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(220,255,180,0.35)";
    ctx.beginPath(); ctx.arc(cx - 7, cy - 8, 3, 0, 7); ctx.fill();
    // dappled under-shade
    ctx.fillStyle = "rgba(20,40,16,0.25)";
    ctx.beginPath(); ctx.arc(cx + 3, cy + 7, 8, 0, 7); ctx.fill();
  },

  // dynamic fence segment (Y-sorted)
  fence(ctx, area, tx, ty) {
    const s = CFG.TILE;
    const px = tx * s, py = ty * s;
    const right = area.map[ty] ? area.map[ty][tx + 1] : null;
    ctx.fillStyle = "#8a6a42";
    ctx.fillRect(px + 3, py + 6, 6, s - 9);
    ctx.fillStyle = "#a5824f";
    ctx.fillRect(px + 3, py + 6, 6, 3);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(px + 7, py + 6, 2, s - 9);
    // rail to the next post
    if (right === "F") {
      ctx.fillStyle = "#8a6a42";
      ctx.fillRect(px + 9, py + 10, s - 9, 4);
      ctx.fillRect(px + 9, py + 20, s - 9, 4);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.fillRect(px + 9, py + 10, s - 9, 1);
      ctx.fillRect(px + 9, py + 20, s - 9, 1);
      ctx.fillStyle = "rgba(0,0,0,0.18)";
      ctx.fillRect(px + 9, py + 13, s - 9, 1);
      ctx.fillRect(px + 9, py + 23, s - 9, 1);
    } else {
      ctx.fillStyle = "#8a6a42";
      ctx.fillRect(px + 3, py + 10, 6, 4);
      ctx.fillRect(px + 3, py + 20, 6, 4);
    }
    // post cap
    ctx.fillStyle = "#a5824f";
    ctx.fillRect(px + 2, py + 5, 8, 3);
  },

  // dynamic signpost (Y-sorted)
  signpost(ctx, area, tx, ty) {
    const s = CFG.TILE;
    const px = tx * s, py = ty * s;
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(px + s / 2 - 2, py + 12, 4, s - 14);
    ctx.fillStyle = "#a5773f";
    ctx.fillRect(px + 4, py + 5, s - 8, 12);
    ctx.strokeStyle = "rgba(0,0,0,0.3)";
    ctx.strokeRect(px + 4.5, py + 5.5, s - 9, 11);
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.fillRect(px + 7, py + 9, s - 14, 2);
    ctx.fillRect(px + 7, py + 13, s - 18, 2);
    ctx.fillStyle = "rgba(255,235,200,0.25)";
    ctx.fillRect(px + 5, py + 6, s - 10, 2);
    // little moss at the base
    ctx.fillStyle = "rgba(90,150,80,0.4)";
    ctx.fillRect(px + 12, py + s - 5, 5, 3);
  },

  rock(ctx, px, py, r1, r2) {
    const s = CFG.TILE;
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath(); ctx.ellipse(px + s / 2, py + s - 6, 13, 5, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#82868f";
    ctx.beginPath();
    ctx.moveTo(px + 5, py + s - 7);
    ctx.lineTo(px + 6 + r1 * 4, py + 7 + r2 * 3);
    ctx.lineTo(px + s - 6 - r2 * 4, py + 6 + r1 * 4);
    ctx.lineTo(px + s - 4, py + s - 7);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.moveTo(px + 8, py + 10);
    ctx.lineTo(px + 13, py + 7);
    ctx.lineTo(px + 11, py + 15);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.moveTo(px + s - 6, py + 12);
    ctx.lineTo(px + s - 4, py + s - 7);
    ctx.lineTo(px + s - 12, py + s - 8);
    ctx.closePath(); ctx.fill();
  },

  cavernWall(ctx, px, py, tx, ty, r1, r2) {
    const s = CFG.TILE;
    ctx.fillStyle = "#39343f";
    ctx.fillRect(px, py, s, s);
    // top highlight if floor below
    ctx.fillStyle = "#4c4756";
    ctx.fillRect(px, py, s, 6);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    if (r1 < 0.5) ctx.fillRect(px + 4, py + 12, 10, 6);
    if (r2 < 0.4) ctx.fillRect(px + 18, py + 20, 8, 5);
    // moss flecks
    ctx.fillStyle = "rgba(90,150,80,0.28)";
    if (r1 > 0.55) ctx.fillRect(px + 3, py + 8, 4, 3);
    if (r2 > 0.6) ctx.fillRect(px + 22, py + 14, 5, 3);
    if (r1 > 0.3 && r2 > 0.75) ctx.fillRect(px + 12, py + 24, 4, 3);
    ctx.strokeStyle = "rgba(0,0,0,0.2)";
    ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);
  },

  vaultGate(ctx, px, py) {
    const s = CFG.TILE;
    // ornate sealed gate — carved stone with an ember lock
    ctx.fillStyle = "#2a2530";
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = "#4c4756";
    ctx.fillRect(px, py, s, 4);
    ctx.fillStyle = "#5d5d6b";
    for (let i = 0; i < 3; i++) ctx.fillRect(px + 2 + i * 11, py, 6, s);
    ctx.fillStyle = "#45454f";
    ctx.fillRect(px, py + 7, s, 4);
    ctx.fillRect(px, py + 21, s, 4);
    // ember seal
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(px + s / 2, py + s / 2, 1, px + s / 2, py + s / 2, 8);
    g.addColorStop(0, "rgba(255,120,40,0.7)");
    g.addColorStop(1, "rgba(255,80,20,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, 8, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#ff8a40";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(px + s / 2 - 4, py + s / 2 - 3);
    ctx.lineTo(px + s / 2 + 4, py + s / 2 - 3);
    ctx.moveTo(px + s / 2, py + s / 2 - 3);
    ctx.lineTo(px + s / 2, py + s / 2 + 4);
    ctx.stroke();
  },

  // crops — stage: 0 planted, 1 sprout, 2 mature
  crop(ctx, plot, stage, t) {
    const s = CFG.TILE;
    const px = plot.tx * s, py = plot.ty * s;
    const cx = px + s / 2, base = py + s - 6;
    const type = plot.crop.type;
    const sway = Math.sin(t * 2 + plot.tx) * 1.2;
    if (stage === 0) {
      // freshly planted: little mound + seed speck
      ctx.fillStyle = "#4f3a22";
      ctx.beginPath(); ctx.ellipse(cx, base, 7, 3, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#d8c89a";
      ctx.fillRect(cx - 1, base - 3, 2, 2);
      return;
    }
    if (type === "dewleaf") {
      // Dewleaf: low glossy teal leaves with a dew bead
      const grow = stage === 2 ? 1 : 0.55 + stage * 0.2;
      ctx.strokeStyle = "#4f9c78";
      ctx.lineWidth = 2.4;
      const leaves = stage === 2 ? 5 : 3;
      for (let i = 0; i < leaves; i++) {
        const a = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.5;
        const lx = cx + Math.cos(a) * 9 * grow, ly = base - Math.sin(-a) * 6 * grow - 4 * grow;
        ctx.beginPath();
        ctx.moveTo(cx, base);
        ctx.quadraticCurveTo((cx + lx) / 2 + sway, (base + ly) / 2, lx, ly);
        ctx.stroke();
      }
      ctx.fillStyle = "#7af2dc";
      ctx.beginPath(); ctx.arc(cx + sway * 0.6, base - 12 * grow, 2, 0, 7); ctx.fill();
      if (stage === 2) {
        ctx.fillStyle = "#e8fff8";
        ctx.beginPath(); ctx.arc(cx - 1 + sway * 0.6, base - 13 * grow, 0.9, 0, 7); ctx.fill();
      }
    } else if (type === "ember") {
      // emberroot: green fronds, red tuber when mature
      const fronds = stage === 2 ? 5 : 3;
      ctx.strokeStyle = "#4f9436";
      ctx.lineWidth = 2;
      for (let i = 0; i < fronds; i++) {
        const a = -Math.PI / 2 + (i - (fronds - 1) / 2) * 0.4;
        ctx.beginPath();
        ctx.moveTo(cx, base);
        ctx.quadraticCurveTo(cx + Math.cos(a) * 5, base - 6, cx + Math.cos(a) * 8 + sway, base - 11);
        ctx.stroke();
      }
      if (stage === 2) {
        ctx.fillStyle = "#e0483c";
        ctx.beginPath(); ctx.ellipse(cx, base - 1, 5, 6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.35)";
        ctx.fillRect(cx - 2, base - 5, 2, 5);
        ctx.fillStyle = "#8a2c24";
        ctx.fillRect(cx - 1, base + 4, 2, 2);
      }
    } else if (type === "pump") {
      // pumpkin vine
      ctx.strokeStyle = "#5f8a4a";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx - 8, base - 2);
      ctx.quadraticCurveTo(cx, base - 6 + sway * 0.5, cx + 8, base - 2);
      ctx.stroke();
      ctx.fillStyle = "#5f8a4a";
      ctx.fillRect(cx - 6, base - 8 + sway * 0.5, 3, 3);
      const pr = stage === 2 ? 8 : 4;
      ctx.fillStyle = stage === 2 ? "#e8934a" : "#7fae5a";
      ctx.beginPath(); ctx.arc(cx + 2, base - pr * 0.4, pr, 0, 7); ctx.fill();
      if (stage === 2) {
        ctx.strokeStyle = "#c06a2a";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx + 2, base - pr * 0.4 - pr);
        ctx.lineTo(cx + 2, base - pr * 0.4 + pr);
        ctx.moveTo(cx + 2 - pr, base - pr * 0.4);
        ctx.lineTo(cx + 2 + pr, base - pr * 0.4);
        ctx.stroke();
        ctx.fillStyle = "#5f8a4a";
        ctx.fillRect(cx, base - pr * 0.4 - pr - 3, 3, 4);
      }
    } else {
      // sunflower: growing stalk, big bloom when mature
      const h = stage === 2 ? 26 : 12;
      ctx.strokeStyle = "#5f8a4a";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(cx, base);
      ctx.quadraticCurveTo(cx + sway, base - h * 0.5, cx, base - h);
      ctx.stroke();
      ctx.fillStyle = "#5f8a4a";
      ctx.fillRect(cx - 6, base - h * 0.55, 5, 3);
      ctx.fillRect(cx + 2, base - h * 0.8, 5, 3);
      if (stage === 2) {
        const hy = base - h - 2;
        ctx.fillStyle = "#ffd94a";
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          ctx.beginPath();
          ctx.ellipse(cx + Math.cos(a) * 6, hy + Math.sin(a) * 6, 3, 1.6, a, 0, 7);
          ctx.fill();
        }
        ctx.fillStyle = "#8a5a28";
        ctx.beginPath(); ctx.arc(cx, hy, 3.4, 0, 7); ctx.fill();
      }
    }
  },

  // ------------------------------------------------------------------
  // DYNAMIC TILE OVERLAYS (drawn every frame)
  // ------------------------------------------------------------------
  waterAnim(ctx, px, py, t, tx, ty) {
    const s = CFG.TILE;
    const ph = Math.sin(t * 2 + tx * 0.9 + ty * 1.3);
    ctx.fillStyle = "rgba(120,190,240,0.30)";
    ctx.fillRect(px, py + 6 + ph * 3, s, 3);
    ctx.fillStyle = "rgba(200,235,255,0.22)";
    ctx.fillRect(px + 4, py + 18 - ph * 3, s - 10, 2);
    if (ph > 0.8) {
      ctx.fillStyle = "rgba(255,255,255,0.3)";
      ctx.fillRect(px + 8 + ph * 4, py + 10, 6, 2);
    }
  },

  // quest marker: bobbing gold diamond + halo at the objective
  questMarker(ctx, x, y, t) {
    const bob = Math.sin(t * 2.6) * 4;
    const pulse = 0.5 + Math.sin(t * 4) * 0.5;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y - 26 + bob, 2, x, y - 26 + bob, 22);
    g.addColorStop(0, `rgba(255,220,110,${0.4 + pulse * 0.25})`);
    g.addColorStop(1, "rgba(255,180,60,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y - 26 + bob, 22, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = `rgba(255,217,74,${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x, y - 26 + bob, 8 + pulse * 2, 0, 7); ctx.stroke();
    ctx.fillStyle = "#ffd94a";
    ctx.beginPath();
    ctx.moveTo(x, y - 34 + bob);
    ctx.lineTo(x + 5, y - 26 + bob);
    ctx.lineTo(x, y - 18 + bob);
    ctx.lineTo(x - 5, y - 26 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.fillRect(x - 1, y - 31 + bob, 2, 5);
  },
  swayGrass(ctx, px, py, t) {
    const sway = Math.sin(t * 1.7 + px * 0.12 + py * 0.3) * 2.4;
    ctx.strokeStyle = "rgba(120,200,90,0.55)";
    ctx.lineWidth = 1.8;
    for (let i = 0; i < 3; i++) {
      const bx = px + 6 + i * 9;
      const by = py + 26;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.quadraticCurveTo(bx + sway * 0.5, by - 6, bx + sway, by - 11);
      ctx.stroke();
    }
  },

  // warm light spilling from a window at dusk/night
  windowGlow(ctx, wx, wy, t) {
    const flick = 0.8 + Math.sin(t * 3.1 + wx * 0.21) * 0.06;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(wx, wy, 2, wx, wy, 26 * flick);
    g.addColorStop(0, "rgba(255,210,120,0.34)");
    g.addColorStop(0.55, "rgba(255,170,70,0.15)");
    g.addColorStop(1, "rgba(255,140,50,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(wx, wy, 26 * flick, 0, 7); ctx.fill();
    ctx.restore();
  },

  // drifting cloud shadow (drawn in world space, day only)
  cloudShadow(ctx, x, y, w, h, a) {
    ctx.fillStyle = `rgba(16,24,10,${a})`;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + w * 0.6, y + h * 0.3, w * 0.6, h * 0.7, 0, 0, 7);
    ctx.fill();
  },

  bushBerries(ctx, x, y, t, ripe) {
    if (!ripe) return;
    const bob = Math.sin(t * 2 + x) * 0.6;
    ctx.fillStyle = "#d8405a";
    for (const [dx, dy] of [[-6, -4], [2, -6], [6, 1], [-2, 2], [-8, 3]]) {
      ctx.beginPath(); ctx.arc(x + 16 + dx, y + 17 + dy + bob, 2.2, 0, 7); ctx.fill();
    }
    ctx.fillStyle = "rgba(255,200,200,0.55)";
    ctx.beginPath(); ctx.arc(x + 12.4, y + 12 + bob, 0.9, 0, 7); ctx.fill();
  },

  campFlame(ctx, x, y, t) {
    const bx = x + 16, by = y + 18;
    const f = Math.sin(t * 11) * 0.5 + Math.sin(t * 17) * 0.3;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(bx, by - 4, 1, bx, by - 4, 20);
    g.addColorStop(0, "rgba(255,170,80,0.5)");
    g.addColorStop(1, "rgba(255,90,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by - 4, 20, 0, 7); ctx.fill();
    ctx.restore();
    const layers = [["#ff5a1a", 5.5, 13], ["#ffa63a", 3.8, 9], ["#ffe6a0", 2, 5]];
    for (const [col, w, hgt] of layers) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(bx - w, by);
      ctx.quadraticCurveTo(bx - w * 0.4, by - hgt * 0.7, bx + f * 1.6, by - hgt);
      ctx.quadraticCurveTo(bx + w * 0.5, by - hgt * 0.6, bx + w, by);
      ctx.closePath(); ctx.fill();
    }
    // sparks
    for (let i = 0; i < 2; i++) {
      const ph = ((t * 1.4 + i * 0.5) % 1);
      ctx.fillStyle = `rgba(255,190,110,${0.8 * (1 - ph)})`;
      ctx.fillRect(bx + Math.sin(t * 4 + i * 3) * 3, by - 6 - ph * 16, 1.5, 1.5);
    }
  },

  // lattice brazier flame — lit: a living fire; unlit: a cold smolder
  beaconFlame(ctx, x, y, t, lit) {
    const bx = x, by = y - 20; // bowl mouth
    if (!lit) {
      ctx.save();
      ctx.globalAlpha = 0.5 + Math.sin(t * 2.2) * 0.15;
      ctx.fillStyle = "rgba(255,140,70,0.5)";
      ctx.beginPath(); ctx.arc(bx, by - 2, 2.4, 0, 7); ctx.fill();
      ctx.restore();
      return;
    }
    // glow
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(bx, by - 6, 2, bx, by - 6, 30);
    g.addColorStop(0, "rgba(255,180,90,0.55)");
    g.addColorStop(0.5, "rgba(255,120,50,0.22)");
    g.addColorStop(1, "rgba(255,90,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(bx, by - 6, 30, 0, 7); ctx.fill();
    ctx.restore();
    // three-layer flame with flicker
    const f = Math.sin(t * 9) * 0.5 + Math.sin(t * 14.3) * 0.3;
    const h = 20 + f * 3;
    const layers = [
      ["#ff5a1a", 7.5, h],
      ["#ffa63a", 5.2, h * 0.72],
      ["#ffe6a0", 2.8, h * 0.42],
    ];
    for (const [col, w, hh] of layers) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(bx - w, by);
      ctx.quadraticCurveTo(bx - w * 0.4, by - hh * 0.7, bx + f * 2, by - hh);
      ctx.quadraticCurveTo(bx + w * 0.5, by - hh * 0.6, bx + w, by);
      ctx.closePath(); ctx.fill();
    }
    // rising sparks
    for (let i = 0; i < 3; i++) {
      const ph = ((t * 0.9 + i * 0.33) % 1);
      ctx.fillStyle = `rgba(255,${170 + i * 20 | 0},90,${0.8 * (1 - ph)})`;
      ctx.fillRect(bx + Math.sin(t * 3 + i * 2) * 5, by - 10 - ph * 26, 2, 2);
    }
  },

  torchFlame(ctx, px, py, t) {
    const s = CFG.TILE;
    const fx = px + s / 2, fy = py + 10;
    const fl = Math.sin(t * 11 + px * 0.3) * 1.5;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(fx, fy, 1, fx, fy, 8 + fl);
    g.addColorStop(0, "rgba(255,220,120,0.9)");
    g.addColorStop(0.5, "rgba(255,140,40,0.5)");
    g.addColorStop(1, "rgba(255,80,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(fx, fy, 9 + fl, 0, 7); ctx.fill();
    ctx.fillStyle = "#ffdd77";
    ctx.beginPath();
    ctx.moveTo(fx, fy - 6 - fl);
    ctx.quadraticCurveTo(fx + 3, fy - 1, fx, fy + 2);
    ctx.quadraticCurveTo(fx - 3, fy - 1, fx, fy - 6 - fl);
    ctx.fill();
    ctx.restore();
  },

  shrine(ctx, px, py, t, game) {
    const s = CFG.TILE;
    const cx = px + s / 2, cy = py + 8;
    // teal ground halo — the crystal genuinely lights its alcove
    const gp = 0.6 + Math.sin(t * 2.4) * 0.4;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const hg = ctx.createRadialGradient(cx, py + 18, 4, cx, py + 18, 34);
    hg.addColorStop(0, `rgba(90,230,205,${0.16 * gp})`);
    hg.addColorStop(0.6, `rgba(70,200,180,${0.08 * gp})`);
    hg.addColorStop(1, "rgba(70,200,180,0)");
    ctx.fillStyle = hg;
    ctx.beginPath(); ctx.ellipse(cx, py + 18, 34, 18, 0, 0, 7); ctx.fill();
    ctx.restore();
    // stone pedestal
    ctx.fillStyle = "#8a8f9a";
    ctx.fillRect(px + 8, py + 14, 16, 12);
    ctx.fillStyle = "#6d727d";
    ctx.fillRect(px + 6, py + 24, 20, 4);
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    ctx.fillRect(px + 8, py + 14, 16, 2);
    // crystal
    const pulse = 0.75 + Math.sin(t * 2.4) * 0.25;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(cx, cy, 1, cx, cy, 20 * pulse);
    g.addColorStop(0, "rgba(120,255,230,0.8)");
    g.addColorStop(1, "rgba(120,255,230,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(cx, cy, 20 * pulse, 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#7af2dc";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx + 5, cy);
    ctx.lineTo(cx, cy + 8);
    ctx.lineTo(cx - 5, cy);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.fillRect(cx - 1, cy - 6, 2, 6);
    // beacon tier: orbiting wisp rings — the lattice wakes sector by sector
    const tier = (game && game.shrineTier) ? game.shrineTier() : 1;
    for (let i = 0; i < tier; i++) {
      const a = t * (0.8 + i * 0.22) + (i / Math.max(1, tier)) * Math.PI * 2;
      const rr = 14 + i * 4.5;
      const ox = cx + Math.cos(a) * rr;
      const oy = py + 12 + Math.sin(a) * rr * 0.45;
      ctx.fillStyle = `rgba(122,242,220,${0.75 - i * 0.1})`;
      ctx.beginPath(); ctx.arc(ox, oy, 2.2 - i * 0.15, 0, 7); ctx.fill();
    }
  },

  chest(ctx, px, py, open) {
    const s = CFG.TILE;
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath(); ctx.ellipse(px + s / 2, py + s - 5, 13, 5, 0, 0, 7); ctx.fill();
    const lid = open ? 6 : 0;
    ctx.fillStyle = "#7a5230";
    ctx.fillRect(px + 5, py + 13 + lid, 22, 13);
    // lid
    ctx.fillStyle = "#8f6238";
    ctx.fillRect(px + 5, py + 8 + (open ? -6 : 0), 22, 7);
    ctx.fillStyle = "#d9b64a";
    ctx.fillRect(px + 14, py + 12, 4, open ? 3 : 14);
    ctx.fillStyle = "#d9b64a";
    ctx.fillRect(px + 5, py + 15, 22, 2);
    ctx.strokeStyle = "rgba(0,0,0,0.35)";
    ctx.strokeRect(px + 5.5, py + 8.5 + (open ? -6 : 0), 21, 17 + (open ? 6 : 0));
    if (open) {
      ctx.fillStyle = "rgba(255,215,90,0.25)";
      ctx.fillRect(px + 6, py + 10, 20, 12);
    }
  },

  lockedDoor(ctx, px, py, t) {
    const s = CFG.TILE;
    // stone frame
    ctx.fillStyle = "#3d3745";
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = "#4c4756";
    ctx.fillRect(px, py, s, 5);
    ctx.fillStyle = "#565064";
    ctx.fillRect(px + 2, py + 5, 4, s - 5);
    ctx.fillRect(px + s - 6, py + 5, 4, s - 5);
    // iron door
    ctx.fillStyle = "#2c2c34";
    ctx.fillRect(px + 7, py + 6, s - 14, s - 6);
    ctx.fillStyle = "#45454f";
    for (let i = 0; i < 3; i++) ctx.fillRect(px + 7, py + 9 + i * 8, s - 14, 2);
    ctx.fillStyle = "#5d5d6b";
    ctx.fillRect(px + 14, py + 6, 3, s - 6);
    // glowing lock rune
    const p = 0.6 + Math.sin(t * 3) * 0.4;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `rgba(255,170,60,${0.7 * p})`;
    ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2 + 4, 4, 0, 7); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = "#ffaa50";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2 + 4, 4.5, 0, 7); ctx.stroke();
    ctx.fillStyle = "#ffaa50";
    ctx.fillRect(px + s / 2 - 1, py + s / 2 - 1, 2, 5);
  },

  gate(ctx, px, py) {
    const s = CFG.TILE;
    ctx.fillStyle = "#26262e";
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = "#5d5d6b";
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 3 + i * 8, py, 4, s);
    ctx.fillStyle = "#45454f";
    ctx.fillRect(px, py + 6, s, 4);
    ctx.fillRect(px, py + 20, s, 4);
  },

  // ------------------------------------------------------------------
  // CHARACTERS — draw at (x, y) = feet center
  // ------------------------------------------------------------------
  shadow(ctx, x, y, w) {
    // soft directional contact shadow (sun up-left: shadow spills slightly right-down)
    const g = ctx.createRadialGradient(x + w * 0.15, y, w * 0.2, x, y, w * 1.5);
    g.addColorStop(0, "rgba(20,24,12,0.34)");
    g.addColorStop(0.6, "rgba(20,24,12,0.2)");
    g.addColorStop(1, "rgba(20,24,12,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.15, y, w * 1.5, w * 0.62, 0, 0, 7);
    ctx.fill();
  },

  player(ctx, p, t) {
    const { x, y } = p;
    const bob = p.moving ? Math.sin(p.walkT * 11) * 2 : Math.sin(t * 2) * 0.8;
    this.shadow(ctx, x, y, 11);
    if (p.iframe > 0 && Math.floor(t * 18) % 2 === 0) ctx.globalAlpha = 0.45;
    if (p.rollT > 0) { this.playerRoll(ctx, p, t); ctx.globalAlpha = 1; return; }

    const face = p.dir; // down up left right
    // cape
    ctx.fillStyle = "#8c2f39";
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 20 + bob);
    ctx.quadraticCurveTo(x - 10, y - 6, x - 6, y - 2);
    ctx.lineTo(x + 6, y - 2);
    ctx.quadraticCurveTo(x + 10, y - 6, x + 8, y - 20 + bob);
    ctx.closePath(); ctx.fill();

    // legs
    ctx.fillStyle = "#4a3220";
    const legSwing = p.moving ? Math.sin(p.walkT * 11) * 3 : 0;
    ctx.fillRect(x - 6, y - 9, 5, 9 + legSwing * 0.4);
    ctx.fillRect(x + 1, y - 9, 5, 9 - legSwing * 0.4);

    // body tunic
    ctx.fillStyle = "#3d5a98";
    ctx.fillRect(x - 8, y - 22 + bob, 16, 14);
    ctx.fillStyle = "#2d4478";
    ctx.fillRect(x - 8, y - 22 + bob, 16, 4);
    // belt
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(x - 8, y - 12 + bob, 16, 3);
    ctx.fillStyle = "#d9b64a";
    ctx.fillRect(x - 2, y - 12 + bob, 4, 3);

    if (face === "down" || face === "up") {
      // head
      const hy = y - 30 + bob;
      ctx.fillStyle = "#e8b88a";
      ctx.fillRect(x - 6, hy, 12, 9);
      // helmet
      ctx.fillStyle = "#aab4c2";
      ctx.fillRect(x - 7, hy - 2, 14, 6);
      ctx.fillRect(x - 7, hy - 5, 14, 4);
      ctx.fillStyle = "#7d8794";
      ctx.fillRect(x - 7, hy - 2, 14, 1);
      // plume
      ctx.fillStyle = "#c23b4a";
      ctx.fillRect(x - 1.5, hy - 10, 3, 6);
      if (face === "down") {
        // eyes
        ctx.fillStyle = "#20242c";
        ctx.fillRect(x - 4, hy + 3, 2, 2);
        ctx.fillRect(x + 2, hy + 3, 2, 2);
      } else {
        ctx.fillStyle = "#7d8794";
        ctx.fillRect(x - 7, hy + 2, 14, 4); // back of helm
      }
    } else {
      // side profile
      const hy = y - 30 + bob;
      const dirSign = face === "left" ? -1 : 1;
      ctx.fillStyle = "#e8b88a";
      ctx.fillRect(x - 6, hy, 12, 9);
      ctx.fillStyle = "#aab4c2";
      ctx.fillRect(x - 7, hy - 2, 14, 6);
      ctx.fillRect(x - 7, hy - 5, 14, 4);
      ctx.fillStyle = "#c23b4a";
      ctx.fillRect(x - 1.5, hy - 10, 3, 6);
      ctx.fillStyle = "#20242c";
      ctx.fillRect(x + dirSign * 3, hy + 3, 2, 2);
    }

    // shield on back when facing up
    if (face === "up") {
      ctx.fillStyle = "#8c6f3a";
      ctx.beginPath(); ctx.arc(x, y - 15 + bob, 7, 0, 7); ctx.fill();
      ctx.strokeStyle = "#d9b64a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y - 15 + bob, 7, 0, 7); ctx.stroke();
    }

    // sword
    this.playerSword(ctx, p, bob, t);
    ctx.globalAlpha = 1;
  },

  playerSword(ctx, p, bob, t) {
    const sw = CFG.SWORDS[p.swordTier];
    const swing = p.attackT > 0 ? 1 - p.attackT / CFG.PLAYER.ATTACK_TIME : null;
    ctx.save();
    ctx.translate(p.x, p.y - 14 + bob);
    if (swing === null) {
      // idle sword at side
      let a = 0.5;
      if (p.dir === "left") a = Math.PI - 0.5;
      if (p.dir === "up") a = -Math.PI / 2 + 0.4;
      if (p.dir === "down") a = Math.PI / 2 - 0.4;
      ctx.rotate(a);
      this.swordShape(ctx, sw, 14);
    } else {
      // swing arc across facing direction
      const base = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 }[p.dir];
      const a0 = base - 1.9, a1 = base + 1.9;
      const ang = a0 + (a1 - a0) * (swing < 0.5 ? swing * 2 : (1 - swing) * 2); // quick out-back
      const ease = swing < 0.35 ? 0 : 1; // draw sword only after windup
      // slash arc visual
      ctx.save();
      ctx.rotate(base);
      ctx.globalCompositeOperation = "lighter";
      ctx.strokeStyle = sw.glow || "rgba(255,255,255,0.45)";
      ctx.lineWidth = 5;
      ctx.beginPath();
      const arcProg = Math.min(1, swing * 1.6);
      ctx.arc(0, 0, 20, -1.4 + (-2.0 + arcProg * 2.8), 1.4 + (-2.0 + arcProg * 2.8));
      ctx.stroke();
      ctx.restore();
      if (ease) {
        ctx.rotate(ang);
        this.swordShape(ctx, sw, 16);
      }
    }
    ctx.restore();
  },

  swordShape(ctx, sw, len) {
    // hilt
    ctx.fillStyle = sw.hilt;
    ctx.fillRect(-2, 4, 4, 8);
    ctx.fillStyle = "#d9b64a";
    ctx.fillRect(-4, 2, 8, 3);
    // blade
    ctx.fillStyle = sw.blade;
    ctx.beginPath();
    ctx.moveTo(-2.5, 2);
    ctx.lineTo(-2.5, -len);
    ctx.lineTo(0, -len - 4);
    ctx.lineTo(2.5, -len);
    ctx.lineTo(2.5, 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.fillRect(-0.8, -len + 2, 1.6, len - 2);
    if (sw.glow) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.fillStyle = sw.glow;
      ctx.fillRect(-3, -len, 6, len + 4);
      ctx.restore();
    }
  },

  playerRoll(ctx, p, t) {
    // tucked roll: spinning ball with helm tint
    const { x, y } = p;
    const prog = 1 - p.rollT / CFG.PLAYER.ROLL_TIME;
    const rot = prog * Math.PI * 2 * (p.rollDir === "left" ? -1 : 1);
    ctx.save();
    ctx.translate(x, y - 10);
    ctx.rotate(rot * (["up", "down"].includes(p.rollDir) ? 0 : 1) + (["up", "down"].includes(p.rollDir) ? rot : 0));
    ctx.fillStyle = "#3d5a98";
    ctx.beginPath(); ctx.arc(0, 0, 10, 0, 7); ctx.fill();
    ctx.fillStyle = "#aab4c2";
    ctx.beginPath(); ctx.arc(3, -3, 5, 0, 7); ctx.fill();
    ctx.fillStyle = "#2d4478";
    ctx.beginPath(); ctx.arc(-3, 3, 6, 0, 7); ctx.fill();
    ctx.restore();
  },

  // ---------------- enemies ----------------
  slime(ctx, e, t) {
    const { x, y } = e;
    const hop = e.hopPhase || 0; // 0..1 during hop
    const squash = e.hopping ? 1 + Math.sin(hop * Math.PI) * 0.25 : 1 + Math.sin(t * 4 + e.seed * 6) * 0.06;
    const lift = e.hopping ? Math.sin(hop * Math.PI) * 9 : 0;
    this.shadow(ctx, x, y, 10 * (1 / squash));
    const w = 15 * squash, h = 13 * (2 - squash);
    ctx.fillStyle = e.hurtT > 0 ? "#ffffff" : "#54b04a";
    ctx.beginPath();
    ctx.ellipse(x, y - h / 2 - lift, w, h / 2 + 2, 0, 0, 7);
    ctx.fill();
    // gloss
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath(); ctx.ellipse(x - w * 0.35, y - h - lift + 3, 3, 2, 0, 0, 7); ctx.fill();
    // eyes
    const dx = e.faceX || 0;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2, y - h * 0.62 - lift, 2.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2, y - h * 0.62 - lift, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = "#1c2420";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2.6, y - h * 0.62 - lift, 1.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2.6, y - h * 0.62 - lift, 1.2, 0, 7); ctx.fill();
    // hp bar if damaged
    this.enemyHp(ctx, e, x, y - h - lift - 8);
  },

  crawler(ctx, e, t) {
    // Dusk-Crawler: violet blob with ember cracks and dim orange eyes
    const { x, y } = e;
    const hop = e.hopPhase || 0;
    const squash = e.hopping ? 1 + Math.sin(hop * Math.PI) * 0.25 : 1 + Math.sin(t * 4 + e.seed * 6) * 0.06;
    const lift = e.hopping ? Math.sin(hop * Math.PI) * 9 : 0;
    this.shadow(ctx, x, y, 10 * (1 / squash));
    const w = 14 * squash, h = 12 * (2 - squash);
    ctx.fillStyle = e.hurtT > 0 ? "#ffffff" : "#5a3d7a";
    ctx.beginPath();
    ctx.ellipse(x, y - h / 2 - lift, w, h / 2 + 2, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : "#7a55a0";
    ctx.beginPath(); ctx.ellipse(x - w * 0.3, y - h * 0.65 - lift, w * 0.45, h * 0.3, 0, 0, 7); ctx.fill();
    // ember cracks
    ctx.strokeStyle = "rgba(255,140,60,0.75)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(x - 5, y - h - lift + 4); ctx.lineTo(x - 2, y - h * 0.6 - lift);
    ctx.moveTo(x + 4, y - h - lift + 3); ctx.lineTo(x + 6, y - h * 0.55 - lift);
    ctx.stroke();
    // eyes — dim furnace dots
    const dx = e.faceX || 0;
    ctx.fillStyle = "#ff9b50";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2, y - h * 0.6 - lift, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2, y - h * 0.6 - lift, 2, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a1430";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2.4, y - h * 0.6 - lift, 0.9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2.4, y - h * 0.6 - lift, 0.9, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - h - lift - 8);
  },

  alpha(ctx, e, t) {
    // Alpha Crawler: the north road's dusk-champion — big, cracked, horned
    const { x, y } = e;
    const hop = e.hopPhase || 0;
    const squash = e.hopping ? 1 + Math.sin(hop * Math.PI) * 0.22 : 1 + Math.sin(t * 3 + e.seed * 5) * 0.05;
    const lift = e.hopping ? Math.sin(hop * Math.PI) * 12 : 0;
    this.shadow(ctx, x, y, 20 * (1 / squash));
    const w = 24 * squash, h = 20 * (2 - squash);
    ctx.fillStyle = e.hurtT > 0 ? "#ffffff" : "#4a2d66";
    ctx.beginPath();
    ctx.ellipse(x, y - h / 2 - lift, w, h / 2 + 3, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : "#68458e";
    ctx.beginPath(); ctx.ellipse(x - w * 0.3, y - h * 0.62 - lift, w * 0.5, h * 0.32, 0, 0, 7); ctx.fill();
    // horns
    ctx.fillStyle = "#2e1a42";
    ctx.beginPath();
    ctx.moveTo(x - 10, y - h - lift + 6); ctx.lineTo(x - 16, y - h - lift - 4); ctx.lineTo(x - 6, y - h - lift + 2);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 10, y - h - lift + 6); ctx.lineTo(x + 16, y - h - lift - 4); ctx.lineTo(x + 6, y - h - lift + 2);
    ctx.closePath(); ctx.fill();
    // wide ember cracks
    ctx.strokeStyle = "rgba(255,120,40,0.85)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - 9, y - h - lift + 6); ctx.lineTo(x - 4, y - h * 0.55 - lift); ctx.lineTo(x - 9, y - h * 0.3 - lift);
    ctx.moveTo(x + 7, y - h - lift + 4); ctx.lineTo(x + 11, y - h * 0.5 - lift);
    ctx.moveTo(x - 1, y - h - lift + 2); ctx.lineTo(x + 1, y - h * 0.4 - lift);
    ctx.stroke();
    // eyes
    ctx.fillStyle = "#ffaa4a";
    ctx.beginPath(); ctx.arc(x - 6, y - h * 0.62 - lift, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6, y - h * 0.62 - lift, 3, 0, 7); ctx.fill();
    ctx.fillStyle = "#200f28";
    ctx.beginPath(); ctx.arc(x - 6, y - h * 0.62 - lift, 1.2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 6, y - h * 0.62 - lift, 1.2, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - h - lift - 12);
  },


  // ---------------- moor enemies ----------------
  bogling(ctx, e, t) {
    // Murky bog-slime with swamp bubbles
    const { x, y } = e;
    const hop = e.hopPhase || 0;
    const squash = e.hopping ? 1 + Math.sin(hop * Math.PI) * 0.25 : 1 + Math.sin(t * 3.5 + e.seed * 7) * 0.06;
    const lift = e.hopping ? Math.sin(hop * Math.PI) * 9 : 0;
    this.shadow(ctx, x, y, 11 * (1 / squash));
    const w = 15 * squash, h = 13 * (2 - squash);
    ctx.fillStyle = e.hurtT > 0 ? "#ffffff" : "#5d7a4a";
    ctx.beginPath();
    ctx.ellipse(x, y - h / 2 - lift, w, h / 2 + 2, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "#7a9a5f";
    ctx.beginPath(); ctx.ellipse(x - w * 0.3, y - h * 0.7 - lift, 5, 3, 0, 0, 7); ctx.fill();
    // bubbles
    ctx.fillStyle = "rgba(200,230,190,0.5)";
    ctx.beginPath(); ctx.arc(x - 4, y - h - lift + 4, 1.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 5, y - h * 0.7 - lift, 2.2, 0, 7); ctx.fill();
    // eyes
    const dx = e.faceX || 0;
    ctx.fillStyle = "#ffef9a";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2, y - h * 0.62 - lift, 2.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2, y - h * 0.62 - lift, 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = "#1c2416";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2.6, y - h * 0.62 - lift, 1.1, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2.6, y - h * 0.62 - lift, 1.1, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - h - lift - 8);
  },

  stalker(ctx, e, t) {
    // Marsh toad: crouched, spits globs (reuses ranged AI)
    const { x, y } = e;
    const bob = Math.sin(t * 3 + e.seed * 8) * 1.5;
    this.shadow(ctx, x, y, 13);
    // body
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : "#4a6a52";
    ctx.beginPath();
    ctx.ellipse(x, y - 10 + bob, 14, 10, 0, 0, 7);
    ctx.fill();
    // back bumps
    ctx.fillStyle = "#5d7f64";
    ctx.beginPath(); ctx.arc(x - 6, y - 16 + bob, 4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 5, y - 17 + bob, 3, 0, 7); ctx.fill();
    // eyes on top
    ctx.fillStyle = "#ffe27a";
    ctx.beginPath(); ctx.arc(x - 5, y - 19 + bob, 3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 5, y - 19 + bob, 3, 0, 7); ctx.fill();
    ctx.fillStyle = "#141a14";
    ctx.beginPath(); ctx.arc(x - 5, y - 19.5 + bob, 1.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 5, y - 19.5 + bob, 1.3, 0, 7); ctx.fill();
    // legs
    ctx.fillStyle = "#3a5540";
    ctx.fillRect(x - 12, y - 4, 6, 4);
    ctx.fillRect(x + 6, y - 4, 6, 4);
    this.enemyHp(ctx, e, x, y - 28 + bob);
  },

  brute(ctx, e, t) {
    // Moor brute: hulking swamp ogre
    const { x, y } = e;
    const bob = e.moving ? Math.sin(e.animT * 6) * 2 : Math.sin(t * 1.4 + e.seed * 6) * 1;
    const telegraph = e.state === "telegraph";
    this.shadow(ctx, x, y, 17);
    // legs
    ctx.fillStyle = "#3c4a34";
    ctx.fillRect(x - 13, y - 10, 9, 10);
    ctx.fillRect(x + 4, y - 10, 9, 10);
    // torso
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : (telegraph && Math.floor(t * 10) % 2 ? "#c8b090" : "#5f6d4a");
    ctx.fillRect(x - 15, y - 34 + bob, 30, 25);
    ctx.fillStyle = "#4d5a3c";
    ctx.fillRect(x - 15, y - 34 + bob, 30, 5);
    // moss patches
    ctx.fillStyle = "rgba(110,150,90,0.4)";
    ctx.fillRect(x - 12, y - 30 + bob, 8, 4);
    // head
    ctx.fillStyle = "#6d7a52";
    ctx.fillRect(x - 7, y - 44 + bob, 14, 11);
    // jaw + tusks
    ctx.fillStyle = "#5a6646";
    ctx.fillRect(x - 5, y - 36 + bob, 10, 3);
    ctx.fillStyle = "#eee8d0";
    ctx.fillRect(x - 6, y - 38 + bob, 2, 5);
    ctx.fillRect(x + 4, y - 38 + bob, 2, 5);
    // eyes
    ctx.fillStyle = telegraph ? "#ff8a50" : "#d8d0a0";
    ctx.fillRect(x - 4, y - 41 + bob, 3, 3);
    ctx.fillRect(x + 1, y - 41 + bob, 3, 3);
    // club arm
    ctx.fillStyle = "#8a6a42";
    ctx.fillRect(x - 20, y - 28 + bob, 6, 16);
    ctx.fillStyle = "#6d5230";
    ctx.beginPath(); ctx.arc(x - 17, y - 30 + bob, 6, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - 50 + bob);
  },

  // ---------------- the dusk swarm ----------------
  duskling(ctx, e, t) {
    // small, fast dusk-slime that hunts in packs
    const { x, y } = e;
    const hop = e.hopPhase || 0;
    const squash = e.hopping ? 1 + Math.sin(hop * Math.PI) * 0.28 : 1 + Math.sin(t * 5 + e.seed * 7) * 0.08;
    const lift = e.hopping ? Math.sin(hop * Math.PI) * 7 : 0;
    this.shadow(ctx, x, y, 8 * (1 / squash));
    const w = 11 * squash, h = 10 * (2 - squash);
    ctx.fillStyle = e.hurtT > 0 ? "#ffffff" : "#4a3468";
    ctx.beginPath();
    ctx.ellipse(x, y - h / 2 - lift, w, h / 2 + 2, 0, 0, 7);
    ctx.fill();
    // dusk wisps off the back
    ctx.fillStyle = "rgba(190,150,255,0.5)";
    ctx.beginPath(); ctx.arc(x - 3, y - h - lift, 1.8, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 3, y - h * 0.8 - lift, 1.3, 0, 7); ctx.fill();
    // antennae
    ctx.strokeStyle = "#8a6ad8";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x - 2, y - h - lift + 1); ctx.lineTo(x - 5, y - h - lift - 4);
    ctx.moveTo(x + 2, y - h - lift + 1); ctx.lineTo(x + 5, y - h - lift - 4);
    ctx.stroke();
    // eyes
    const dx = e.faceX || 0;
    ctx.fillStyle = "#e0c8ff";
    ctx.beginPath(); ctx.arc(x - 3 + dx * 2, y - h * 0.6 - lift, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 3 + dx * 2, y - h * 0.6 - lift, 2, 0, 7); ctx.fill();
    ctx.fillStyle = "#1a1028";
    ctx.beginPath(); ctx.arc(x - 3 + dx * 2.5, y - h * 0.6 - lift, 0.9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 3 + dx * 2.5, y - h * 0.6 - lift, 0.9, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - h - lift - 7);
  },

  // ---------------- cinderfall enemies ----------------
  cinderling(ctx, e, t) {
    // Molten hop-slime: cracked igneous shell, glowing core
    const { x, y } = e;
    const hop = e.hopPhase || 0;
    const squash = e.hopping ? 1 + Math.sin(hop * Math.PI) * 0.25 : 1 + Math.sin(t * 3.2 + e.seed * 7) * 0.06;
    const lift = e.hopping ? Math.sin(hop * Math.PI) * 9 : 0;
    this.shadow(ctx, x, y, 11 * (1 / squash));
    const w = 15 * squash, h = 13 * (2 - squash);
    ctx.fillStyle = e.hurtT > 0 ? "#ffffff" : "#3a2a26";
    ctx.beginPath();
    ctx.ellipse(x, y - h / 2 - lift, w, h / 2 + 2, 0, 0, 7);
    ctx.fill();
    // glowing cracks
    ctx.strokeStyle = "#ff7a2a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 4 - lift);
    ctx.lineTo(x - 3, y - 9 - lift);
    ctx.lineTo(x + 1, y - 5 - lift);
    ctx.lineTo(x + 6, y - 11 - lift);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,180,80,0.85)";
    ctx.beginPath(); ctx.arc(x - 2, y - 7 - lift, 2.2, 0, 7); ctx.fill();
    // eyes
    const dx = e.faceX || 0;
    ctx.fillStyle = "#ffe08a";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2, y - h * 0.62 - lift, 2.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2, y - h * 0.62 - lift, 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = "#2a0f08";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2.6, y - h * 0.62 - lift, 1.1, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2.6, y - h * 0.62 - lift, 1.1, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - h - lift - 8);
  },

  hound(ctx, e, t) {
    // Cinder hound: lean low quadruped that lunges
    const { x, y } = e;
    const bob = e.moving ? Math.sin(e.animT * 12) * 1.5 : Math.sin(t * 2 + e.seed * 6) * 0.8;
    const telegraph = e.state === "telegraph";
    const lean = telegraph ? 3 : 0;
    this.shadow(ctx, x, y, 13);
    // legs
    ctx.fillStyle = "#2a1c18";
    ctx.fillRect(x - 9, y - 7, 4, 7);
    ctx.fillRect(x + 5, y - 7, 4, 7);
    // body
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : (telegraph && Math.floor(t * 12) % 2 ? "#a85a30" : "#4a2c22");
    ctx.beginPath();
    ctx.ellipse(x + lean * 0.4, y - 13 + bob, 12, 8, 0, 0, 7);
    ctx.fill();
    // spine embers
    ctx.fillStyle = "rgba(255,130,50,0.85)";
    for (let i = -1; i <= 1; i++) ctx.fillRect(x + i * 6 + lean * 0.4, y - 20 + bob + (i === 0 ? -1 : 0), 2, 3);
    // head
    ctx.fillStyle = "#552f22";
    ctx.beginPath();
    ctx.ellipse(x + 11 + lean, y - 16 + bob, 6, 5, 0, 0, 7);
    ctx.fill();
    // jaw
    ctx.fillStyle = "#2a1410";
    ctx.fillRect(x + 13 + lean, y - 13 + bob, 4, 2);
    // eye
    ctx.fillStyle = telegraph ? "#ffd24a" : "#ff9a3a";
    ctx.beginPath(); ctx.arc(x + 13 + lean, y - 17 + bob, 1.7, 0, 7); ctx.fill();
    // tail ember
    ctx.strokeStyle = "#8a4426";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 16 + bob);
    ctx.quadraticCurveTo(x - 17, y - 22 + bob, x - 15, y - 26 + bob);
    ctx.stroke();
    ctx.fillStyle = "#ff8a3a";
    ctx.beginPath(); ctx.arc(x - 15, y - 27 + bob, 2, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - 34 + bob);
  },

  flamecaller(ctx, e, t) {
    // Flamecaller: robed ember-caster that lobs fire bolts
    const { x, y } = e;
    const float = Math.sin(t * 2.4 + e.seed * 9) * 2;
    const telegraph = e.state === "telegraph";
    this.shadow(ctx, x, y, 10);
    // robe
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : "#4a2418";
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 2);
    ctx.lineTo(x - 6, y - 26 + float);
    ctx.lineTo(x + 6, y - 26 + float);
    ctx.lineTo(x + 10, y - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#331812";
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 2);
    ctx.lineTo(x, y - 8);
    ctx.lineTo(x + 10, y - 2);
    ctx.closePath(); ctx.fill();
    // hood
    ctx.fillStyle = "#5a2b1c";
    ctx.beginPath(); ctx.arc(x, y - 29 + float, 7.5, 0, 7); ctx.fill();
    // face glow
    ctx.fillStyle = telegraph ? "#ffe08a" : "#ff8a3a";
    ctx.beginPath(); ctx.arc(x - 2.6, y - 29 + float, 2, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 2.6, y - 29 + float, 2, 0, 7); ctx.fill();
    // cinder orb in hand
    const orbX = x + (e.faceX >= 0 ? 11 : -11), orbY = y - 18 + float;
    ctx.fillStyle = "rgba(255,140,60,0.9)";
    ctx.beginPath(); ctx.arc(orbX, orbY, telegraph ? 4.5 : 3, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,230,170,0.9)";
    ctx.beginPath(); ctx.arc(orbX, orbY, 1.4, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - 42 + float);
  },

  // ---------------- frostmere enemies ----------------
  frostling(ctx, e, t) {
    // Rime slime: snow-crusted, leaking cold mist
    const { x, y } = e;
    const hop = e.hopPhase || 0;
    const squash = e.hopping ? 1 + Math.sin(hop * Math.PI) * 0.25 : 1 + Math.sin(t * 3.4 + e.seed * 7) * 0.06;
    const lift = e.hopping ? Math.sin(hop * Math.PI) * 9 : 0;
    this.shadow(ctx, x, y, 11 * (1 / squash));
    const w = 15 * squash, h = 13 * (2 - squash);
    ctx.fillStyle = e.hurtT > 0 ? "#ffffff" : "#a8c8e0";
    ctx.beginPath();
    ctx.ellipse(x, y - h / 2 - lift, w, h / 2 + 2, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    ctx.beginPath(); ctx.ellipse(x - w * 0.3, y - h * 0.75 - lift, 5, 3, 0, 0, 7); ctx.fill();
    // ice spikes on the back
    ctx.fillStyle = "#dff0ff";
    ctx.beginPath();
    ctx.moveTo(x + 3, y - h + 1 - lift);
    ctx.lineTo(x + 6, y - h - 6 - lift);
    ctx.lineTo(x + 9, y - h + 2 - lift);
    ctx.closePath(); ctx.fill();
    // eyes
    const dx = e.faceX || 0;
    ctx.fillStyle = "#0e2a3a";
    ctx.beginPath(); ctx.arc(x - 4 + dx * 2, y - h * 0.62 - lift, 2.4, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 4 + dx * 2, y - h * 0.62 - lift, 2.4, 0, 7); ctx.fill();
    ctx.fillStyle = "#dff6ff";
    ctx.beginPath(); ctx.arc(x - 4.8 + dx * 2.6, y - h * 0.64 - lift, 1, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 3.2 + dx * 2.6, y - h * 0.64 - lift, 1, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - h - lift - 8);
  },

  rimehound(ctx, e, t) {
    // Rime hound: white wolf-shape with frost breath
    const { x, y } = e;
    const bob = e.moving ? Math.sin(e.animT * 12) * 1.5 : Math.sin(t * 2 + e.seed * 6) * 0.8;
    const telegraph = e.state === "telegraph";
    const lean = telegraph ? 3 : 0;
    this.shadow(ctx, x, y, 13);
    ctx.fillStyle = "#8fa8bc";
    ctx.fillRect(x - 9, y - 7, 4, 7);
    ctx.fillRect(x + 5, y - 7, 4, 7);
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : (telegraph && Math.floor(t * 12) % 2 ? "#dff0ff" : "#c8dcec");
    ctx.beginPath();
    ctx.ellipse(x + lean * 0.4, y - 13 + bob, 12, 8, 0, 0, 7);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillRect(x - 8 + lean * 0.4, y - 19 + bob, 14, 3);
    ctx.fillStyle = "#b0c8dc";
    ctx.beginPath();
    ctx.ellipse(x + 11 + lean, y - 16 + bob, 6, 5, 0, 0, 7);
    ctx.fill();
    // ears
    ctx.fillStyle = "#9fb8cc";
    ctx.beginPath();
    ctx.moveTo(x + 8 + lean, y - 20 + bob); ctx.lineTo(x + 10 + lean, y - 26 + bob); ctx.lineTo(x + 12 + lean, y - 20 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#2a4258";
    ctx.fillRect(x + 13 + lean, y - 14 + bob, 3, 2);
    ctx.fillStyle = telegraph ? "#ff5a6a" : "#4ad0ff";
    ctx.beginPath(); ctx.arc(x + 13 + lean, y - 17 + bob, 1.7, 0, 7); ctx.fill();
    // tail
    ctx.strokeStyle = "#a8c0d4";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - 16 + bob);
    ctx.quadraticCurveTo(x - 17, y - 22 + bob, x - 15, y - 26 + bob);
    ctx.stroke();
    // frost breath
    if (telegraph) {
      ctx.fillStyle = "rgba(220,245,255,0.5)";
      ctx.beginPath(); ctx.arc(x + 18 + lean, y - 14 + bob, 3.5, 0, 7); ctx.fill();
    }
    this.enemyHp(ctx, e, x, y - 34 + bob);
  },

  iceweaver(ctx, e, t) {
    // Ice weaver: floating crystal spider that flings shards
    const { x, y } = e;
    const float = Math.sin(t * 2.2 + e.seed * 9) * 2.5;
    const telegraph = e.state === "telegraph";
    this.shadow(ctx, x, y, 10);
    // legs
    ctx.strokeStyle = "#8fb4cc";
    ctx.lineWidth = 1.6;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(x + i * 4, y - 14 + float);
      ctx.lineTo(x + i * 9 - 4, y - 6 + float);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + i * 4, y - 14 + float);
      ctx.lineTo(x + i * 9 + 4, y - 6 + float);
      ctx.stroke();
    }
    // crystal core
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : (telegraph ? "#dff6ff" : "#7fb4d8");
    ctx.beginPath();
    ctx.moveTo(x, y - 28 + float);
    ctx.lineTo(x + 8, y - 18 + float);
    ctx.lineTo(x + 5, y - 8 + float);
    ctx.lineTo(x - 5, y - 8 + float);
    ctx.lineTo(x - 8, y - 18 + float);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(x - 2, y - 24 + float);
    ctx.lineTo(x + 2, y - 16 + float);
    ctx.lineTo(x - 3, y - 12 + float);
    ctx.closePath(); ctx.fill();
    // eyes
    ctx.fillStyle = "#0e2a3a";
    ctx.beginPath(); ctx.arc(x - 3, y - 18 + float, 1.6, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + 3, y - 18 + float, 1.6, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - 36 + float);
  },

  rimemaul(ctx, e, t) {
    // The Rimemaul: glacier-brute elite, ice-crusted tusked hulk
    const { x, y } = e;
    const bob = e.moving ? Math.sin(e.animT * 5) * 2 : Math.sin(t * 1.2 + e.seed * 6) * 1;
    const telegraph = e.state === "telegraph";
    this.shadow(ctx, x, y, 20);
    // legs
    ctx.fillStyle = "#5a7288";
    ctx.fillRect(x - 15, y - 12, 10, 12);
    ctx.fillRect(x + 5, y - 12, 10, 12);
    // torso
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : (telegraph && Math.floor(t * 10) % 2 ? "#dff0ff" : "#7d97ad");
    ctx.fillRect(x - 18, y - 38 + bob, 36, 28);
    ctx.fillStyle = "#65808f";
    ctx.fillRect(x - 18, y - 38 + bob, 36, 6);
    // ice crust
    ctx.fillStyle = "rgba(240,250,255,0.85)";
    ctx.beginPath();
    ctx.moveTo(x - 16, y - 36 + bob);
    ctx.lineTo(x - 9, y - 44 + bob);
    ctx.lineTo(x - 2, y - 37 + bob);
    ctx.lineTo(x + 6, y - 45 + bob);
    ctx.lineTo(x + 15, y - 36 + bob);
    ctx.closePath(); ctx.fill();
    // head
    ctx.fillStyle = "#8aa4b8";
    ctx.fillRect(x - 8, y - 50 + bob, 16, 12);
    ctx.fillStyle = "#6d8899";
    ctx.fillRect(x - 6, y - 42 + bob, 12, 3);
    ctx.fillStyle = "#eef8ff";
    ctx.fillRect(x - 7, y - 44 + bob, 2, 6);
    ctx.fillRect(x + 5, y - 44 + bob, 2, 6);
    ctx.fillStyle = telegraph ? "#ff5a6a" : "#9fe6ff";
    ctx.fillRect(x - 5, y - 47 + bob, 3, 3);
    ctx.fillRect(x + 2, y - 47 + bob, 3, 3);
    // ice maul arm
    ctx.fillStyle = "#a8c0d4";
    ctx.fillRect(x - 25, y - 32 + bob, 7, 18);
    ctx.fillStyle = "#dff0ff";
    ctx.beginPath(); ctx.arc(x - 21, y - 34 + bob, 7, 0, 7); ctx.fill();
    ctx.fillStyle = "#9fc8e0";
    ctx.beginPath(); ctx.arc(x - 21, y - 34 + bob, 3.4, 0, 7); ctx.fill();
    this.enemyHp(ctx, e, x, y - 56 + bob);
  },

  skeleton(ctx, e, t) {
    const { x, y } = e;
    const bob = e.moving ? Math.sin(e.animT * 9) * 2 : Math.sin(t * 1.5 + e.seed * 9) * 1;
    const telegraph = e.state === "telegraph" || e.state === "windup";
    this.shadow(ctx, x, y, 10);
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : (telegraph && Math.floor(t * 12) % 2 ? "#ffb0a0" : "#e6e2d6");
    // legs
    const ls = e.moving ? Math.sin(e.animT * 9) * 3 : 0;
    ctx.fillRect(x - 5, y - 10 + ls * 0.3, 4, 10);
    ctx.fillRect(x + 1, y - 10 - ls * 0.3, 4, 10);
    // spine + ribs
    ctx.fillRect(x - 2, y - 20 + bob, 4, 11);
    for (let i = 0; i < 3; i++) ctx.fillRect(x - 6, y - 19 + bob + i * 4, 12, 2);
    // pelvis
    ctx.fillRect(x - 4, y - 11 + bob, 8, 3);
    // skull
    ctx.fillRect(x - 5, y - 29 + bob, 10, 9);
    ctx.fillStyle = "#1a1d22";
    ctx.fillRect(x - 3, y - 26 + bob, 2, 2);
    ctx.fillRect(x + 1, y - 26 + bob, 2, 2);
    ctx.fillRect(x - 1, y - 22 + bob, 2, 2);
    // jaw
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : "#d8d2c4";
    ctx.fillRect(x - 3, y - 20 + bob, 6, 2);
    // arms — raised when telegraphing, one holds rusty blade
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : "#e6e2d6";
    const armA = telegraph ? -0.9 : 0.35 + Math.sin(e.animT * 9 + 1) * 0.2;
    ctx.save();
    ctx.translate(x + 6, y - 18 + bob);
    ctx.rotate(armA);
    ctx.fillRect(0, -2, 10, 3);
    if (telegraph) {
      ctx.fillStyle = "#8a6f52";
      ctx.fillRect(9, -12, 3, 12);
      ctx.fillStyle = "#c8c8d2";
      ctx.beginPath();
      ctx.moveTo(9, -12); ctx.lineTo(10.5, -22); ctx.lineTo(12, -12);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillRect(x - 9 - 3, y - 18 + bob, 3, 9);
    this.enemyHp(ctx, e, x, y - 36 + bob);
  },

  wisp(ctx, e, t) {
    const { x, y } = e;
    const fl = Math.sin(t * 5 + e.seed * 10) * 3;
    const cy = y - 20 + fl;
    this.shadow(ctx, x, y, 7);
    // tail
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, cy, 2, x, cy, 18);
    g.addColorStop(0, "rgba(120,220,255,0.55)");
    g.addColorStop(1, "rgba(60,120,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, cy, 18, 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = e.hurtT > 0 ? "#fff" : "#9fe0ff";
    ctx.beginPath(); ctx.arc(x, cy, 7, 0, 7); ctx.fill();
    ctx.fillStyle = "#3a78c8";
    ctx.beginPath();
    ctx.arc(x - 2, cy - 1, 1.8, 0, 7);
    ctx.arc(x + 2, cy - 1, 1.8, 0, 7);
    ctx.fill();
    // trailing wisps
    ctx.fillStyle = "rgba(120,200,255,0.35)";
    for (let i = 1; i <= 3; i++) {
      const tw = t * 6 + i * 2 + e.seed * 5;
      ctx.beginPath();
      ctx.arc(x + Math.sin(tw) * 5, cy + i * 5, 4 - i, 0, 7);
      ctx.fill();
    }
    this.enemyHp(ctx, e, x, cy - 16);
  },

  golem(ctx, e, t) {
    const { x, y } = e;
    const bob = Math.sin(e.animT * 3) * 2;
    const telegraph = e.state === "slamWind" || e.state === "throwWind";
    const enraged = e.enraged;
    this.shadow(ctx, x, y, 26);
    const body = e.hurtT > 0 ? "#ffffff" : "#8d8798";
    const dark = e.hurtT > 0 ? "#f0f0f8" : "#6b6678";
    // warm backing glow — the Warden reads through the cavern dark
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const bg = ctx.createRadialGradient(x, y - 34 + bob, 8, x, y - 34 + bob, 52);
    bg.addColorStop(0, `rgba(255,140,60,${0.16 + Math.sin(t * 2.2) * 0.05})`);
    bg.addColorStop(1, "rgba(255,110,30,0)");
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.arc(x, y - 34 + bob, 52, 0, 7); ctx.fill();
    ctx.restore();
    // legs
    ctx.fillStyle = dark;
    ctx.fillRect(x - 20, y - 26, 14, 26);
    ctx.fillRect(x + 6, y - 26, 14, 26);
    ctx.fillStyle = "rgba(0,0,0,0.25)";
    ctx.fillRect(x - 20, y - 8, 14, 3);
    ctx.fillRect(x + 6, y - 8, 14, 3);
    // body
    ctx.fillStyle = body;
    ctx.fillRect(x - 24, y - 62 + bob, 48, 38);
    ctx.fillStyle = dark;
    ctx.fillRect(x - 24, y - 62 + bob, 48, 8);
    // cracks: embers always smolder, blazing when enraged/telegraphing
    const crackCol = (enraged || telegraph)
      ? `rgba(255,${enraged ? 60 : 140},30,${0.9 + Math.sin(t * 8) * 0.1})`
      : `rgba(255,140,50,${0.55 + Math.sin(t * 3 + x * 0.1) * 0.15})`;
    ctx.strokeStyle = crackCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 10, y - 58 + bob); ctx.lineTo(x - 4, y - 48 + bob); ctx.lineTo(x - 12, y - 40 + bob);
    ctx.moveTo(x + 8, y - 56 + bob); ctx.lineTo(x + 3, y - 46 + bob); ctx.lineTo(x + 12, y - 36 + bob);
    ctx.stroke();
    // moss
    ctx.fillStyle = "rgba(90,150,80,0.35)";
    ctx.fillRect(x - 22, y - 60 + bob, 10, 5);
    ctx.fillRect(x + 12, y - 34 + bob, 8, 4);
    // head
    ctx.fillStyle = body;
    ctx.fillRect(x - 12, y - 76 + bob, 24, 16);
    ctx.fillStyle = dark;
    ctx.fillRect(x - 12, y - 76 + bob, 24, 4);
    // eyes: always burning
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = enraged ? "rgba(255,60,30,1)" : "rgba(255,160,70,0.95)";
    ctx.fillRect(x - 8, y - 70 + bob, 5, 4);
    ctx.fillRect(x + 3, y - 70 + bob, 5, 4);
    ctx.restore();
    // arms — big clubs, raised on telegraph
    const armY = y - 56 + bob;
    const armLift = telegraph ? -16 : 0;
    ctx.fillStyle = dark;
    ctx.fillRect(x - 38, armY + armLift, 16, 30);
    ctx.fillRect(x + 22, armY + armLift, 16, 30);
    ctx.fillStyle = body;
    ctx.fillRect(x - 36, armY + armLift - 4, 12, 30);
    ctx.fillRect(x + 24, armY + armLift - 4, 12, 30);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fillRect(x - 36, armY + armLift + 22, 12, 4);
    ctx.fillRect(x + 24, armY + armLift + 22, 12, 4);
  },

  elder(ctx, npc, t) {
    const { x, y } = npc;
    const bob = Math.sin(t * 1.2) * 1;
    this.shadow(ctx, x, y, 10);
    // robe
    ctx.fillStyle = "#7a5a3a";
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 2);
    ctx.lineTo(x - 7, y - 22 + bob);
    ctx.lineTo(x + 7, y - 22 + bob);
    ctx.lineTo(x + 9, y - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#5f4630";
    ctx.fillRect(x - 9, y - 8, 18, 3);
    // head
    ctx.fillStyle = "#e8b88a";
    ctx.fillRect(x - 5, y - 31 + bob, 10, 9);
    // hair + beard
    ctx.fillStyle = "#d8d8d8";
    ctx.fillRect(x - 6, y - 33 + bob, 12, 4);
    ctx.beginPath();
    ctx.moveTo(x - 5, y - 24 + bob);
    ctx.lineTo(x + 5, y - 24 + bob);
    ctx.lineTo(x + 3, y - 14 + bob);
    ctx.lineTo(x - 3, y - 14 + bob);
    ctx.closePath(); ctx.fill();
    // eyes (with the occasional gentle blink)
    if (Math.sin(t * 1.1 + x * 0.3) > -0.985) {
      ctx.fillStyle = "#20242c";
      ctx.fillRect(x - 3, y - 28 + bob, 2, 2);
      ctx.fillRect(x + 1, y - 28 + bob, 2, 2);
    }
    // staff with crystal
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(x + 8, y - 34 + bob, 3, 34);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = `rgba(130,255,220,${0.5 + Math.sin(t * 3) * 0.3})`;
    ctx.beginPath(); ctx.arc(x + 9.5, y - 36 + bob, 5, 0, 7); ctx.fill();
    ctx.restore();
  },

  villager(ctx, npc, t) {
    const { x, y } = npc;
    const bob = Math.sin(t * 1.6) * 1;
    this.shadow(ctx, x, y, 9);
    // dress
    ctx.fillStyle = "#5f8a4a";
    ctx.beginPath();
    ctx.moveTo(x - 8, y - 2);
    ctx.lineTo(x - 6, y - 20 + bob);
    ctx.lineTo(x + 6, y - 20 + bob);
    ctx.lineTo(x + 8, y - 2);
    ctx.closePath(); ctx.fill();
    // apron
    ctx.fillStyle = "#d8cfa8";
    ctx.fillRect(x - 4, y - 16 + bob, 8, 12);
    // head + hair
    ctx.fillStyle = "#e8b88a";
    ctx.fillRect(x - 5, y - 30 + bob, 10, 9);
    ctx.fillStyle = "#8a5a28";
    ctx.fillRect(x - 6, y - 32 + bob, 12, 5);
    ctx.fillRect(x - 6, y - 30 + bob, 2, 7);
    ctx.fillRect(x + 4, y - 30 + bob, 2, 7);
    if (Math.sin(t * 1.4 + x * 0.5) > -0.985) {
      ctx.fillStyle = "#20242c";
      ctx.fillRect(x - 3, y - 27 + bob, 2, 2);
      ctx.fillRect(x + 1, y - 27 + bob, 2, 2);
    }
    // basket
    ctx.fillStyle = "#a5773f";
    ctx.fillRect(x + 7, y - 12 + bob, 7, 5);
    ctx.fillStyle = "#e8613c";
    ctx.beginPath(); ctx.arc(x + 9, y - 13 + bob, 2.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#f2d94e";
    ctx.beginPath(); ctx.arc(x + 12, y - 14 + bob, 2.5, 0, 7); ctx.fill();
  },

  smith(ctx, npc, t) {
    const { x, y } = npc;
    const bob = Math.sin(t * 1.1) * 1;
    this.shadow(ctx, x, y, 11);
    // legs + boots
    ctx.fillStyle = "#4a3220";
    ctx.fillRect(x - 7, y - 11, 6, 8);
    ctx.fillRect(x + 1, y - 11, 6, 8);
    ctx.fillStyle = "#2e2018";
    ctx.fillRect(x - 7, y - 4, 6, 4);
    ctx.fillRect(x + 1, y - 4, 6, 4);
    // red shirt + dark leather apron
    ctx.fillStyle = "#8c3b30";
    ctx.fillRect(x - 9, y - 26 + bob, 18, 16);
    ctx.fillStyle = "#3a3a42";
    ctx.beginPath();
    ctx.moveTo(x - 6, y - 26 + bob);
    ctx.lineTo(x + 6, y - 26 + bob);
    ctx.lineTo(x + 5, y - 4 + bob);
    ctx.lineTo(x - 5, y - 4 + bob);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#57575f";
    ctx.fillRect(x - 6, y - 25 + bob, 12, 3); // apron bib
    // apron strap (behind neck)
    ctx.strokeStyle = "#57575f"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x - 6, y - 25 + bob); ctx.lineTo(x + 6, y - 31 + bob); ctx.stroke();
    // arms — strong
    ctx.fillStyle = "#e8b88a";
    ctx.fillRect(x - 13, y - 24 + bob, 5, 12);
    ctx.fillRect(x + 8, y - 24 + bob, 5, 12);
    // hammer resting on her shoulder
    ctx.save();
    ctx.translate(x + 11, y - 28 + bob);
    ctx.rotate(0.55);
    ctx.fillStyle = "#6b4a2a";
    ctx.fillRect(-2, -2, 4, 16);
    ctx.fillStyle = "#9a9aa5";
    ctx.fillRect(-7, -8, 14, 7);
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.fillRect(-7, -8, 14, 2);
    ctx.restore();
    // head
    ctx.fillStyle = "#e8b88a";
    ctx.fillRect(x - 5, y - 35 + bob, 10, 9);
    // red bandana
    ctx.fillStyle = "#c23b4a";
    ctx.fillRect(x - 6, y - 37 + bob, 12, 4);
    ctx.fillRect(x - 7, y - 35 + bob, 2, 3);
    ctx.fillRect(x + 5, y - 35 + bob, 2, 3);
    // hair under bandana
    ctx.fillStyle = "#5a3a20";
    ctx.fillRect(x - 6, y - 32 + bob, 2, 5);
    ctx.fillRect(x + 4, y - 32 + bob, 2, 5);
    // eyes (blinks now and then)
    if (Math.sin(t * 0.9 + x * 0.7) > -0.985) {
      ctx.fillStyle = "#20242c";
      ctx.fillRect(x - 3, y - 32 + bob, 2, 2);
      ctx.fillRect(x + 1, y - 32 + bob, 2, 2);
    }
    // anvil spark occasionally? skip — the forge glow:
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y - 12 + bob, 1, x, y - 12 + bob, 14);
    g.addColorStop(0, `rgba(255,150,60,${0.18 + Math.sin(t * 5) * 0.06})`);
    g.addColorStop(1, "rgba(255,120,40,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y - 12 + bob, 14, 0, 7); ctx.fill();
    ctx.restore();
  },

  enemyHp(ctx, e, x, top) {
    if (e.hp >= e.maxHp || e.dead) return;
    const w = Math.max(22, e.r * 2);
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    ctx.fillRect(x - w / 2, top, w, 4);
    ctx.fillStyle = "#e0483c";
    ctx.fillRect(x - w / 2 + 1, top + 1, (w - 2) * Math.max(0, e.hp / e.maxHp), 2);
  },

  // ---------------- projectiles & pickups ----------------
  bolt(ctx, b, t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, 10);
    g.addColorStop(0, "rgba(200,240,255,0.95)");
    g.addColorStop(0.4, "rgba(90,170,255,0.7)");
    g.addColorStop(1, "rgba(60,110,255,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, 10, 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#dff2ff";
    ctx.beginPath(); ctx.arc(b.x, b.y, 3, 0, 7); ctx.fill();
  },


  arrowProj(ctx, b, t) {
    const ang = Math.atan2(b.vy, b.vx);
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(ang);
    ctx.strokeStyle = "#e8d8b0";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(6, 0); ctx.stroke();
    ctx.fillStyle = "#c8c8d2";
    ctx.beginPath();
    ctx.moveTo(10, 0); ctx.lineTo(4, -3); ctx.lineTo(4, 3);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#8a9a6a";
    ctx.beginPath(); ctx.moveTo(-8, 0); ctx.lineTo(-12, -3); ctx.lineTo(-12, 3);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  },

  playerBolt(ctx, b, t) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, 9);
    g.addColorStop(0, "rgba(190,160,255,0.95)");
    g.addColorStop(0.4, "rgba(130,100,240,0.7)");
    g.addColorStop(1, "rgba(90,60,200,0)");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, 9, 0, 7); ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#e0d8ff";
    ctx.beginPath(); ctx.arc(b.x, b.y, 2.6, 0, 7); ctx.fill();
  },

  rockProj(ctx, r, t) {
    this.shadow(ctx, r.x, r.y + 8, 8);
    ctx.save();
    ctx.translate(r.x, r.y);
    ctx.rotate(t * 8 + r.spin);
    ctx.fillStyle = "#7d7285";
    ctx.beginPath();
    ctx.moveTo(-8, -5); ctx.lineTo(3, -9); ctx.lineTo(9, -1); ctx.lineTo(5, 8); ctx.lineTo(-6, 6);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(9, -1); ctx.lineTo(5, 8); ctx.closePath(); ctx.fill();
    ctx.restore();
  },

  pickup(ctx, pk, t) {
    const { x, y } = pk;
    const bob = Math.sin(t * 4 + pk.bobT) * 3;
    const py = y - 8 - bob;
    this.shadow(ctx, x, y, 7);
    switch (pk.type) {
      case "coin": {
        const sq = Math.abs(Math.sin(t * 5 + pk.bobT));
        ctx.fillStyle = "#f2c832";
        ctx.beginPath(); ctx.ellipse(x, py, 6 * sq + 1, 6, 0, 0, 7); ctx.fill();
        ctx.fillStyle = "#c89a18";
        ctx.beginPath(); ctx.ellipse(x, py, (6 * sq + 1) * 0.55, 3.4, 0, 0, 7); ctx.fill();
        break;
      }
      case "dusk": {
        // Dusk Shard — violet crystal of the endless forge
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const dg = ctx.createRadialGradient(x, py, 1, x, py, 12);
        dg.addColorStop(0, "rgba(184,154,255,0.6)");
        dg.addColorStop(1, "rgba(184,154,255,0)");
        ctx.fillStyle = dg;
        ctx.beginPath(); ctx.arc(x, py, 12, 0, 7); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#8a5fc0";
        ctx.beginPath();
        ctx.moveTo(x, py - 7);
        ctx.lineTo(x + 4, py);
        ctx.lineTo(x, py + 7);
        ctx.lineTo(x - 4, py);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#c8aaff";
        ctx.fillRect(x - 1, py - 4, 2, 6);
        break;
      }
      case "gear": {
        // draws whichever weapon/armor this drop carries
        const item = this.val || {};
        const drawType = item.kind === "armor" ? "armor" : item.weaponType;
        this.pickup(ctx, { type: drawType, x, y, bobT: pk.bobT, age: pk.age, val: item.tier || 0 }, t);
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const gg = ctx.createRadialGradient(x, py, 1, x, py, 14);
        gg.addColorStop(0, "rgba(200,176,255,0.4)");
        gg.addColorStop(1, "rgba(200,176,255,0)");
        ctx.fillStyle = gg;
        ctx.beginPath(); ctx.arc(x, py, 14, 0, 7); ctx.fill();
        ctx.restore();
        break;
      }
      case "heart": {
        ctx.fillStyle = "#e0483c";
        ctx.beginPath();
        ctx.arc(x - 3, py - 2, 3.6, 0, 7);
        ctx.arc(x + 3, py - 2, 3.6, 0, 7);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(x - 6.2, py - 1);
        ctx.lineTo(x, py + 6.5);
        ctx.lineTo(x + 6.2, py - 1);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        ctx.fillRect(x - 3, py - 4, 2, 2);
        break;
      }
      case "potion": {
        ctx.fillStyle = "#d8dee8";
        ctx.fillRect(x - 2, py - 7, 4, 3);
        ctx.fillStyle = "#b04848";
        ctx.beginPath();
        ctx.moveTo(x - 5, py - 4);
        ctx.lineTo(x + 5, py - 4);
        ctx.lineTo(x + 4, py + 6);
        ctx.lineTo(x - 4, py + 6);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.45)";
        ctx.fillRect(x - 3, py - 2, 2, 5);
        break;
      }
      case "key": {
        ctx.fillStyle = "#c8c8d2";
        ctx.beginPath(); ctx.arc(x - 4, py - 3, 3.5, 0, 7); ctx.stroke();
        ctx.strokeStyle = "#c8c8d2";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(x - 4, py - 3, 3.5, 0, 7); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x - 1, py - 1); ctx.lineTo(x + 6, py + 6); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 4, py + 2); ctx.lineTo(x + 7, py - 1); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 6, py + 4); ctx.lineTo(x + 9, py + 1); ctx.stroke();
        break;
      }
      case "shard": {
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const g = ctx.createRadialGradient(x, py, 1, x, py, 16);
        g.addColorStop(0, "rgba(255,170,60,0.9)");
        g.addColorStop(1, "rgba(255,110,20,0)");
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(x, py, 16, 0, 7); ctx.fill();
        ctx.restore();
        ctx.fillStyle = "#ffb050";
        ctx.beginPath();
        ctx.moveTo(x, py - 8);
        ctx.lineTo(x + 4, py);
        ctx.lineTo(x, py + 8);
        ctx.lineTo(x - 4, py);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        ctx.fillRect(x - 1, py - 5, 2, 7);
        break;
      }
      case "bow": {
        ctx.strokeStyle = "#a5824f";
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(x, py + 2, 8, -Math.PI * 0.5, Math.PI * 0.5, true);
        ctx.stroke();
        ctx.strokeStyle = "rgba(240,235,215,0.8)";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 8, py - 6);
        ctx.lineTo(x + 8, py + 10);
        ctx.stroke();
        break;
      }
      case "wand": {
        ctx.strokeStyle = "#7a5a3a";
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(x - 6, py + 8); ctx.lineTo(x + 4, py - 6); ctx.stroke();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        const wg = ctx.createRadialGradient(x + 5, py - 7, 1, x + 5, py - 7, 8);
        wg.addColorStop(0, "rgba(190,160,255,0.8)");
        wg.addColorStop(1, "rgba(130,100,240,0)");
        ctx.fillStyle = wg;
        ctx.beginPath(); ctx.arc(x + 5, py - 7, 8, 0, 7); ctx.fill();
        ctx.restore();
        break;
      }
      case "armor": {
        ctx.fillStyle = "#8a8598";
        ctx.beginPath();
        ctx.moveTo(x - 7, py - 8);
        ctx.lineTo(x + 7, py - 8);
        ctx.lineTo(x + 6, py + 8);
        ctx.lineTo(x - 6, py + 8);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#6b6678";
        ctx.fillRect(x - 7, py - 4, 14, 3);
        ctx.fillStyle = "rgba(255,255,255,0.25)";
        ctx.fillRect(x - 6, py - 8, 3, 14);
        break;
      }
      case "sword": {
        const sw = CFG.SWORDS[this.val] || CFG.SWORDS[CFG.SWORDS.length - 1];
        ctx.save();
        ctx.translate(x, py + 6);
        ctx.rotate(-0.7);
        this.swordShape(ctx, sw, 12);
        ctx.restore();
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = "rgba(255,150,50,0.25)";
        ctx.beginPath(); ctx.arc(x, py, 14, 0, 7); ctx.fill();
        ctx.restore();
        break;
      }
    }
  },
};
