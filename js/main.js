// ============ EMBERFALL — boot & main loop ============
"use strict";

(function () {
  const viewCanvas = document.getElementById("gameCanvas");
  const wrap = document.getElementById("wrap");
  const vctx = viewCanvas.getContext("2d");

  // ---- pixel-art pipeline ----
  // The game renders into a half-resolution buffer (design coords via a 0.5
  // scale transform), which is then blitted 2x with nearest-neighbor. Every
  // sprite, tile and glyph lands on a chunky 2x2 pixel grid.
  const PIXEL_SCALE = 2;
  const low = document.createElement("canvas");
  low.width = CFG.VIEW_W / PIXEL_SCALE;
  low.height = CFG.VIEW_H / PIXEL_SCALE;
  const lowCtx = low.getContext("2d");
  lowCtx.imageSmoothingEnabled = false;
  lowCtx.scale(1 / PIXEL_SCALE, 1 / PIXEL_SCALE);

  Input.init(viewCanvas);
  Game.init(low); // Game draws into the low-res buffer

  vctx.imageSmoothingEnabled = false;

  // ---- responsive scaling (letterboxed) ----
  function resize() {
    const vw = window.innerWidth, vh = window.innerHeight;
    const scale = Math.min(vw / CFG.VIEW_W, vh / CFG.VIEW_H);
    viewCanvas.style.width = `${Math.floor(CFG.VIEW_W * scale)}px`;
    viewCanvas.style.height = `${Math.floor(CFG.VIEW_H * scale)}px`;
    wrap.style.transform = "translate(-50%, -50%)";
  }
  window.addEventListener("resize", resize);
  resize();

  // pause when tab loses focus — and checkpoint first
  window.addEventListener("blur", () => {
    if (Game.state === "play") {
      Game.autoSaveNow(true);
      Game.state = "pause";
    }
  });

  // ---- main loop ----
  let last = performance.now();
  function frame(now) {
    let dt = (now - last) / 1000;
    last = now;
    if (dt > 0.05) dt = 0.05; // clamp big hitches
    if (dt < 0) dt = 0;

    try {
      Game.update(dt);
      Game.draw();
    } catch (err) {
      // never let one bad frame kill the loop
      console.error(err);
    }

    // blit the low-res buffer up, pixel-perfect
    vctx.clearRect(0, 0, CFG.VIEW_W, CFG.VIEW_H);
    vctx.drawImage(low, 0, 0, CFG.VIEW_W, CFG.VIEW_H);

    Input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
