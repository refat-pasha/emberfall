// ============ EMBERFALL — boot & main loop ============
// Two render passes:
//   1. the world renders into a half-resolution buffer and is blitted with
//      nearest-neighbor — that's the pixel-art look;
//   2. ALL UI text renders directly on the device-resolution canvas, so
//      fonts stay crisp and readable on every screen size and DPI.
"use strict";

(function () {
  const viewCanvas = document.getElementById("gameCanvas");
  const vctx = viewCanvas.getContext("2d");
  viewCanvas.style.position = "fixed";
  viewCanvas.style.left = "0";
  viewCanvas.style.top = "0";

  // ---- pixel-art world buffer ----
  const PIXEL_SCALE = 2;
  const low = document.createElement("canvas");
  low.width = CFG.VIEW_W / PIXEL_SCALE;
  low.height = CFG.VIEW_H / PIXEL_SCALE;
  const lowCtx = low.getContext("2d");
  lowCtx.imageSmoothingEnabled = false;
  lowCtx.scale(1 / PIXEL_SCALE, 1 / PIXEL_SCALE);

  Input.init(viewCanvas);
  Game.init(low); // Game draws the world into the low-res buffer
  Game.buffer = low;

  // ---- responsive device-resolution canvas (no CSS scaling of content) ----
  let dpr = 1;
  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    const iw = window.innerWidth, ih = window.innerHeight;
    viewCanvas.width = Math.max(1, Math.floor(iw * dpr));
    viewCanvas.height = Math.max(1, Math.floor(ih * dpr));
    viewCanvas.style.width = iw + "px";
    viewCanvas.style.height = ih + "px";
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
    if (dt > 0.05) dt = 0.05;
    if (dt < 0) dt = 0;

    try {
      Game.update(dt);
      Game.draw(); // world -> low buffer (design coords)
    } catch (err) {
      console.error(err);
    }

    // world blit: letterboxed, nearest-neighbor (chunky pixels)
    const cw = viewCanvas.width, ch = viewCanvas.height;
    const sc = Math.min(cw / CFG.VIEW_W, ch / CFG.VIEW_H);
    const ox = (cw - CFG.VIEW_W * sc) / 2;
    const oy = (ch - CFG.VIEW_H * sc) / 2;
    vctx.fillStyle = "#0b0d14";
    vctx.fillRect(0, 0, cw, ch);
    vctx.imageSmoothingEnabled = false;
    vctx.drawImage(low, ox, oy, CFG.VIEW_W * sc, CFG.VIEW_H * sc);

    // UI pass: same letterbox transform, but rasterized at device
    // resolution — text stays crisp on every screen size and DPI
    vctx.save();
    vctx.translate(ox, oy);
    vctx.scale(sc, sc);
    try {
      Game.drawUI(vctx);
    } catch (err) {
      console.error(err);
    }
    vctx.restore();

    // tell the input mapper where the design space sits (CSS pixels)
    Game.viewInfo = { ox: ox / dpr, oy: oy / dpr, scale: sc / dpr };

    Input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
