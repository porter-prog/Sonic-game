// CORE: unified input (keyboard + mouse + gamepad)
export type Action = "jump" | "boost" | "spin" | "cyloop" | "interact" | "trick" | "super" | "map" | "pause" | "camReset" | "special" | "inventory";

const KEYMAP: Record<string, Action> = {
  Space: "jump", ShiftLeft: "boost", ShiftRight: "boost", KeyC: "spin", KeyQ: "spin",
  KeyF: "cyloop", KeyE: "interact", KeyR: "trick", KeyX: "super", KeyM: "map", KeyI: "inventory", KeyP: "pause", Escape: "pause", KeyV: "camReset", KeyG: "special",
};

export class Input {
  keys = new Set<string>();
  held: Record<Action, boolean> = { jump: false, boost: false, spin: false, cyloop: false, interact: false, trick: false, super: false, map: false, pause: false, camReset: false, special: false, inventory: false };
  digitPressed: string | null = null;
  pressed = new Set<Action>();
  released = new Set<Action>();
  mouseDX = 0;
  mouseDY = 0;
  locked = false;
  dragging = false;
  moveX = 0;
  moveY = 0;
  camX = 0;
  camY = 0;
  lastMouseTime = -10;
  private padPrev: Record<string, boolean> = {};
  private el: HTMLElement;
  private handlers: [EventTarget, string, EventListener][] = [];

  constructor(el: HTMLElement) {
    this.el = el;
    const on = (t: EventTarget, n: string, f: EventListener) => { t.addEventListener(n, f); this.handlers.push([t, n, f]); };
    on(window, "keydown", (e) => {
      const ke = e as KeyboardEvent;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"].includes(ke.code)) ke.preventDefault();
      if (ke.repeat) return;
      this.keys.add(ke.code);
      if (ke.code.startsWith("Digit")) this.digitPressed = ke.code.slice(5);
      const a = KEYMAP[ke.code];
      if (a) { if (!this.held[a]) this.pressed.add(a); this.held[a] = true; }
    });
    on(window, "keyup", (e) => {
      const ke = e as KeyboardEvent;
      this.keys.delete(ke.code);
      const a = KEYMAP[ke.code];
      if (a) { this.held[a] = false; this.released.add(a); }
    });
    on(window, "blur", () => { this.keys.clear(); (Object.keys(this.held) as Action[]).forEach((k) => (this.held[k] = false)); });
    on(el, "mousedown", (e) => {
      const me = e as MouseEvent;
      if (me.button === 2 || !this.locked) this.dragging = true;
      if (me.button === 0 && this.locked) { this.pressed.add("jump"); this.held.jump = true; }
    });
    on(window, "mouseup", (e) => {
      this.dragging = false;
      if ((e as MouseEvent).button === 0 && this.held.jump && !this.keys.has("Space")) { this.held.jump = false; this.released.add("jump"); }
    });
    on(el, "contextmenu", (e) => e.preventDefault());
    on(window, "mousemove", (e) => {
      const me = e as MouseEvent;
      if (this.locked || this.dragging) {
        this.mouseDX += me.movementX; this.mouseDY += me.movementY;
        this.lastMouseTime = performance.now() / 1000;
      }
    });
    on(document, "pointerlockchange", () => { this.locked = document.pointerLockElement === this.el; });
  }

  requestLock() {
    try { const p = this.el.requestPointerLock() as unknown as Promise<void> | undefined; if (p && p.catch) p.catch(() => {}); } catch { /* ignore */ }
  }

  poll() {
    const k = this.keys;
    let x = (k.has("KeyD") || k.has("ArrowRight") ? 1 : 0) - (k.has("KeyA") || k.has("ArrowLeft") ? 1 : 0);
    let y = (k.has("KeyW") || k.has("ArrowUp") ? 1 : 0) - (k.has("KeyS") || k.has("ArrowDown") ? 1 : 0);
    this.camX = 0; this.camY = 0;
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    for (const gp of pads) {
      if (!gp) continue;
      const dz = (v: number) => (Math.abs(v) < 0.18 ? 0 : v);
      const lx = dz(gp.axes[0] ?? 0), ly = dz(gp.axes[1] ?? 0);
      if (Math.abs(lx) + Math.abs(ly) > 0) { x = lx; y = -ly; }
      this.camX = dz(gp.axes[2] ?? 0); this.camY = dz(gp.axes[3] ?? 0);
      if (this.camX || this.camY) this.lastMouseTime = performance.now() / 1000;
      const b = (i: number) => !!gp.buttons[i]?.pressed;
      const map: [Action, boolean][] = [["jump", b(0)], ["spin", b(1)], ["cyloop", b(3)], ["boost", b(2) || b(7)], ["trick", b(4)], ["interact", b(5)], ["super", b(10)], ["map", b(8)], ["pause", b(9)], ["camReset", b(11)]];
      for (const [a, v] of map) {
        const prev = this.padPrev[a] ?? false;
        if (v && !prev) { this.pressed.add(a); this.held[a] = true; }
        if (!v && prev) { this.held[a] = false; this.released.add(a); }
        this.padPrev[a] = v;
      }
      break;
    }
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    this.moveX = x; this.moveY = y;
  }

  endFrame() {
    this.pressed.clear();
    this.released.clear();
    this.digitPressed = null;
    this.mouseDX = 0; this.mouseDY = 0;
  }

  dispose() {
    for (const [t, n, f] of this.handlers) t.removeEventListener(n, f);
    this.handlers = [];
  }
}
