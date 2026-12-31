// ============ EMBERFALL — in-browser smoke test ========================
// Loaded only with ?smoke=1 (see index.html). Plays the game automatically
// in the real browser, samples rendered pixels, and reports results.
"use strict";

(function () {
  const errors = [];
  const origErr = console.error;
  console.error = function (...a) { errors.push(a.map(String).join(" ")); origErr.apply(console, a); };
  window.addEventListener("error", (e) => errors.push("window.onerror: " + e.message));

  function finish(tag, extra) {
    const report = { result: errors.length ? "FAIL" : "OK", tag, errors, ...extra };
    console.log("EMBERFALL-SMOKE " + JSON.stringify(report));
    document.title = `SMOKE-${report.result}-lvl${extra.level || "?"}-px${extra.distinctColors}`;
    origErr.call(console, "smoke done:", report.result, "errors:", errors.length);
    // report back to the dev server so CLI agents can read it
    try {
      fetch("/report", { method: "POST", body: JSON.stringify(report) });
    } catch (e) { /* file:// mode — console only */ }
  }

  function samplePixels() {
    try {
      const c = Game.canvas;
      const ctx = Game.ctx;
      const w = c.width, h = c.height;
      const colors = new Set();
      for (let i = 0; i < 400; i++) {
        const x = (i * 37) % w, y = ((i * 91) % (h - 40));
        const d = ctx.getImageData(x, y, 1, 1).data;
        colors.add(`${d[0]},${d[1]},${d[2]}`);
      }
      return colors.size;
    } catch (e) { return -1; }
  }

  function step(n, keys) {
    for (let i = 0; i < n; i++) {
      if (keys) for (const k of keys) Input.keys[k] = true;
      Game.update(1 / 60);
      Game.draw();
      Input.endFrame();
    }
    for (const k of Object.keys(Input.keys)) Input.keys[k] = false;
  }

  setTimeout(() => {
    try {
      // let the title screen render some frames first
      step(90);

      Game.startNew();
      step(60); // settle in the village

      // walk east toward the meadow
      step(180, ["KeyD"]);

      // swing the sword a few times
      for (let s = 0; s < 3; s++) {
        Input._justPressed.add("Space");
        step(25);
      }

      // roll
      Input._justPressed.add("ShiftLeft");
      step(30);

      // open pause, then resume
      Input._justPressed.add("Escape");
      step(5);
      Input._justPressed.add("Escape");
      step(5);

      // talk to nobody in particular, then warp to elder & dialog
      const elder = Game.npcs.find((n) => n.id === "elder");
      Game.player.x = elder.x; Game.player.y = elder.y - 30;
      Input._justPressed.add("KeyE");
      step(3);
      let dialogWorked = Game.state === "dialog";
      // advance dialog to completion
      let guard = 0;
      while (Game.state === "dialog" && guard++ < 400) {
        step(60);
        Input._justPressed.add("Space");
        step(1);
      }

      const distinctColors = samplePixels();

      // ---- Roads Beyond: Duskmoor Marsh — bow, gear, backpack ----
      Game.queueSwitch(() => Game.enterArea("moor", "fromOverworld"));
      step(90); // fade + banner
      const moorEntered = Game.areaId === "moor";
      // bow: fire at a bogling and confirm the arrow connects
      Game.addToBag({ kind: "weapon", weaponType: "bow", tier: 1 });
      Game.equipItem(Game.player.bag.findIndex((b) => b.name === "Yew Bow"));
      const bog = Game.enemies.find((e) => e.type === "bogling" && !e.dead);
      // stand on the open entry trail and pull the bogling onto a clear line
      Game.player.x = World.px(21); Game.player.y = World.px(4); Game.player.dir = "right";
      bog.x = Game.player.x + 120; bog.y = Game.player.y;
      const bogHp = bog.hp;
      Input._justPressed.add("Space");
      step(80); // arrow flight
      const bowHit = bog.hp < bogHp;
      // wand bolt also connects
      Game.addToBag({ kind: "weapon", weaponType: "wand", tier: 0 });
      Game.equipItem(Game.player.bag.length - 1);
      const bog2 = Game.enemies.find((e) => e.type === "bogling" && !e.dead);
      Game.player.dir = "left";
      bog2.x = Game.player.x - 130; bog2.y = Game.player.y;
      const bog2Hp = bog2.hp;
      Input._justPressed.add("Space");
      step(80);
      const wandHit = bog2.hp < bog2Hp;
      // armor equip + damage reduction
      Game.addToBag({ kind: "armor", armorId: "leather" });
      Game.equipItem(Game.player.bag.length - 1);
      const armorOn = !!(Game.player.armor && Game.player.armor.id === "leather");
      // backpack UI round trip
      Input._justPressed.add("KeyB"); step(2);
      const bagOpened = Game.state === "bag";
      Input._justPressed.add("Escape"); step(2);
      const bagClosed = Game.state === "play";

      // ---- new lands: cinderfall terrain, frostmere ice, goal charters ----
      Game.enterArea("cinderfall", "fromOverworld");
      step(20); // render ash, lava, basalt, ember crystals + new enemies
      const cinderBuilt = Game.areaId === "cinderfall" && Game.enemies.length > 0;
      const lavaSolid = World.isSolid(Game.area, 9, 7, Game);
      Game.player.x = World.px(19); Game.player.y = World.px(6);
      step(12); // walk the ash
      Game.enterArea("frostmere", "fromOverworld");
      step(20); // render snow, ice, frost rock + rime enemies
      const frostBuilt = Game.areaId === "frostmere" && Game.enemies.some((e) => e.type === "rimemaul");
      // ice slide: momentum survives the key release
      Game.enemies = [];
      Game.player.x = World.px(13); Game.player.y = World.px(19);
      Game.player.ivx = 0; Game.player.ivy = 0;
      Input._justPressed.add("KeyD"); Input.keys.KeyD = true;
      step(10);
      Input.keys.KeyD = false;
      const glideX = Game.player.x;
      step(10);
      const iceGlide = Game.player.x > glideX + 4;
      // goals panel renders with real progress
      Game.charter.kills.moor = 4;
      Game.charter.chests.moor = 2;
      Input._justPressed.add("KeyG"); step(2);
      const goalsOpened = Game.state === "goals";
      step(2); // draw the panel
      Input._justPressed.add("Escape"); step(2);
      const goalsClosed = Game.state === "play";
      const charters = { done: Game.charterCount().done, total: Game.charterCount().total };

      // ---- Chapter Two: beacons, the seal, and bounties ----
      Game.startNew();
      Game.flags.bossDead = true;
      Game.player.hasShard = true;
      Game.quest.stage = 4;
      Game.enterArea("overworld", "start");
      Game.player.x = World.px(12); Game.player.y = World.px(31);
      const shrineSit = Game.nearestInteractable();
      const shardPrompt = shrineSit && shrineSit.label.includes("Return the shard");
      shrineSit.act();
      step(2);
      while (Game.state === "dialog") { Input._justPressed.add("Space"); step(4); }
      const chapterTwo = Game.state === "play" && Game.quest.stage === 5;
      Game.enterArea("cinderfall", "fromOverworld");
      step(4);
      Game.player.x = World.px(27); Game.player.y = World.px(30);
      step(2);
      const cinderPrompt = (Game.nearestInteractable() || {}).label || "";
      const cinderSit = Game.nearestInteractable();
      if (cinderSit) cinderSit.act();
      step(4); // flame renders on the brazier
      const cinderLit = !!Game.flags.beacons.cinderfall && Game.quest.stage === 6;
      Game.enterArea("frostmere", "fromOverworld");
      step(4);
      Game.player.x = World.px(33); Game.player.y = World.px(29);
      step(2);
      const frostSealed = ((Game.nearestInteractable() || {}).label || "").includes("Frozen");
      const rim2 = Game.enemies.find((e) => e.type === "rimemaul");
      if (rim2) rim2.takeHit(99999, Game, rim2.x, rim2.y);
      step(30); // death fx + flame
      Game.player.x = World.px(33); Game.player.y = World.px(29);
      step(2);
      const frostSit = Game.nearestInteractable();
      if (frostSit && frostSit.label.includes("Relight")) frostSit.act();
      step(4);
      const frostLit = !!Game.flags.beacons.frostmere && Game.quest.stage === 7;
      Game.enterArea("overworld", "start");
      Game.player.x = World.px(12); Game.player.y = World.px(31);
      step(2);
      const lastWatch = (Game.nearestInteractable() || {}).label || "";
      Game.useShrine();
      step(2);
      while (Game.state === "dialog") { Input._justPressed.add("Space"); step(4); }
      const freeplay = Game.quest.stage === 8 && !!Game.quest.bounty;
      const bountyLabel = Game.questText();

      // ---- activities: fish, cook, forage ----
      Game.enterArea("overworld", "start");
      Game.player.x = World.px(39); Game.player.y = World.px(19);
      step(2);
      const fishSit2 = Game.nearestInteractable();
      const canFish = fishSit2 && fishSit2.label.includes("Fish");
      if (fishSit2) fishSit2.act();
      step(2);
      const cast = Game.state === "fishing";
      if (Game.fishing) { Game.fishing.sp = Content.FISH.valley[0]; Game.fishing.wait = 0; }
      step(3); // bite arrives, panel renders
      let fishCaught = 0;
      if (Game.fishing) {
        Game.fishing.pos = Game.fishing.zoneStart + Game.fishing.zoneW / 2;
        Input._justPressed.add("Space"); step(2);
        fishCaught = Game.player.fish;
      }
      // cook
      Game.player.crops.ember = 2; Game.player.fish = 1;
      Game.player.x = World.px(16); Game.player.y = World.px(37);
      step(2);
      const cookSit2 = Game.nearestInteractable();
      const canCook = cookSit2 && cookSit2.label.includes("Cook");
      if (cookSit2) cookSit2.act();
      step(2);
      const cookOpen = Game.state === "cook";
      if (Game.state === "cook") { Input._justPressed.add("Enter"); step(2); }
      const meal = Game.player.meal && Game.player.meal.id;
      // forage
      const bush2 = World.areas.overworld.berries[0];
      Game.player.x = World.px(bush2.tx); Game.player.y = World.px(bush2.ty + 1);
      step(2);
      const berrySit3 = Game.nearestInteractable();
      const canForage = berrySit3 && berrySit3.label.includes("Forage");
      if (berrySit3) berrySit3.act();
      step(2);
      const berries = Game.player.berries;
      const activities = { canFish, cast, fishCaught, canCook, cookOpen, meal, canForage, berries };

      finish("complete", {
        state: Game.state,
        stage: Game.quest.stage,
        level: Game.player.level,
        pos: [Math.round(Game.player.x), Math.round(Game.player.y)],
        enemies: Game.enemies.length,
        dialogWorked,
        distinctColors,
        moor: { moorEntered, bowHit, wandHit, armorOn, bagOpened, bagClosed, bagItems: Game.player.bag.length },
        lands: { cinderBuilt, lavaSolid, frostBuilt, iceGlide, goalsOpened, goalsClosed, charters },
        chapter2: {
          shardPrompt, chapterTwo, cinderPrompt, cinderLit, frostSealed, frostLit, lastWatch, freeplay, bountyLabel,
        },
        activities,
      });
    } catch (e) {
      finish("exception", { error: String(e && e.stack ? e.stack : e) });
    }
  }, 400);
})();
