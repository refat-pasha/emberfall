// ============ EMBERFALL — keyboard & mouse input ============
"use strict";

const Input = {
  keys: {},            // currently held
  _justPressed: new Set(),
  mouse: { x: 0, y: 0, down: false, clicked: false, wheel: 0 },
  _canvas: null,
  _scale: 1,

  BLOCK: ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space", "Tab"],

  init(canvas) {
    this._canvas = canvas;
    window.addEventListener("keydown", (e) => {
      if (this.BLOCK.includes(e.code)) e.preventDefault();
      if (!e.repeat) {
        this.keys[e.code] = true;
        this._justPressed.add(e.code);
      }
      AudioSys.unlock();
    });
    window.addEventListener("keyup", (e) => { this.keys[e.code] = false; });
    window.addEventListener("blur", () => { this.keys = {}; });

    canvas.addEventListener("mousemove", (e) => this._updateMouse(e));
    canvas.addEventListener("mousedown", (e) => {
      this._updateMouse(e);
      this.mouse.down = true;
      this.mouse.clicked = true;
      AudioSys.unlock();
    });
    window.addEventListener("mouseup", () => { this.mouse.down = false; });
    canvas.addEventListener("wheel", (e) => {
      this.mouse.wheel += Math.sign(e.deltaY);
      e.preventDefault();
    }, { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  },

  _updateMouse(e) {
    const r = this._canvas.getBoundingClientRect();
    // map into the game's design space, accounting for the letterboxed
    // viewport (falls back to a full-canvas mapping when unavailable)
    const vi = (typeof Game !== "undefined" && Game.viewInfo) || null;
    let x, y;
    if (vi && vi.scale > 0) {
      x = (e.clientX - r.left - vi.ox) / vi.scale;
      y = (e.clientY - r.top - vi.oy) / vi.scale;
    } else {
      this._scale = r.width / CFG.VIEW_W;
      x = (e.clientX - r.left) / this._scale;
      y = (e.clientY - r.top) / this._scale;
    }
    this.mouse.x = x;
    this.mouse.y = y;
  },

  // Held?
  down(...codes) { return codes.some((c) => this.keys[c]); },
  // Pressed this frame?
  pressed(...codes) { return codes.some((c) => this._justPressed.has(c)); },

  // Directional intent as unit vector (uses both WASD & arrows)
  moveVec() {
    let x = 0, y = 0;
    if (this.down("KeyA", "ArrowLeft")) x -= 1;
    if (this.down("KeyD", "ArrowRight")) x += 1;
    if (this.down("KeyW", "ArrowUp")) y -= 1;
    if (this.down("KeyS", "ArrowDown")) y += 1;
    if (x && y) { const n = Math.SQRT1_2; x *= n; y *= n; }
    return { x, y };
  },

  // Call at the END of each frame
  endFrame() {
    this._justPressed.clear();
    this.mouse.clicked = false;
    this.mouse.wheel = 0;
  },
};
