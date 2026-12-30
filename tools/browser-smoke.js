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

      finish("complete", {
        state: Game.state,
        stage: Game.quest.stage,
        level: Game.player.level,
        pos: [Math.round(Game.player.x), Math.round(Game.player.y)],
        enemies: Game.enemies.length,
        dialogWorked,
        distinctColors,
      });
    } catch (e) {
      finish("exception", { error: String(e && e.stack ? e.stack : e) });
    }
  }, 400);
})();
