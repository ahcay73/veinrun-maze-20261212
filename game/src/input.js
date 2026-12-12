// Three control schemes feeding one intent object: keyboard (WASD and
// arrows, Space pulse), mouse (hold to swim toward the cursor, click
// pulse), touch (swipe to steer, tap pulse) and gamepad (left stick,
// A pulse). The engine reads intent.dir / intent.pulse only.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, inside: false };
    this.touch = { startX: 0, startY: 0, dx: 0, dy: 0, active: false, tapped: false };
    this.pulseQueued = false;
    this.pressed = new Set();
    this.bind();
  }

  bind() {
    addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) e.preventDefault();
      if (!e.repeat) {
        this.pressed.add(key);
        if (key === ' ' || key === 'j') this.pulseQueued = true;
      }
      this.keys.add(key);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    addEventListener('blur', () => this.keys.clear());

    this.canvas.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.inside = true;
    });
    this.canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      this.pulseQueued = true;
      this.pressed.add('mouse');
      const rect = this.canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
    });
    addEventListener('mouseup', () => { this.mouse.down = false; });

    this.canvas.addEventListener('touchstart', (e) => {
      const t = e.changedTouches[0];
      this.touch.startX = t.clientX;
      this.touch.startY = t.clientY;
      this.touch.dx = 0;
      this.touch.dy = 0;
      this.touch.active = true;
      this.touch.tapped = true;
      this.pressed.add('mouse');
      e.preventDefault();
    }, { passive: false });
    this.canvas.addEventListener('touchmove', (e) => {
      const t = e.changedTouches[0];
      this.touch.dx = t.clientX - this.touch.startX;
      this.touch.dy = t.clientY - this.touch.startY;
      if (Math.hypot(this.touch.dx, this.touch.dy) > 24) this.touch.tapped = false;
      e.preventDefault();
    }, { passive: false });
    this.canvas.addEventListener('touchend', () => {
      if (this.touch.tapped) this.pulseQueued = true;
      this.touch.active = false;
      this.touch.dx = 0;
      this.touch.dy = 0;
    });
  }

  // Direction as a unit-ish vector from whichever scheme is active.
  direction(playerScreen) {
    let dx = 0, dy = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) dx -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) dx += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) dy -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) dy += 1;
    if (dx === 0 && dy === 0 && this.mouse.down && playerScreen) {
      dx = this.mouse.x - playerScreen[0];
      dy = this.mouse.y - playerScreen[1];
      if (Math.hypot(dx, dy) < 14) { dx = 0; dy = 0; }
    }
    if (dx === 0 && dy === 0 && this.touch.active) {
      dx = this.touch.dx;
      dy = this.touch.dy;
      if (Math.hypot(dx, dy) < 18) { dx = 0; dy = 0; }
    }
    if (dx === 0 && dy === 0 && navigator.getGamepads) {
      for (const pad of navigator.getGamepads()) {
        if (!pad) continue;
        const ax = pad.axes[0] || 0, ay = pad.axes[1] || 0;
        if (Math.hypot(ax, ay) > 0.35) { dx = ax; dy = ay; }
        if (pad.buttons[0] && pad.buttons[0].pressed) this.pulseQueued = true;
        break;
      }
    }
    const len = Math.hypot(dx, dy);
    return len > 0 ? [dx / len, dy / len] : [0, 0];
  }

  takePulse() {
    const queued = this.pulseQueued;
    this.pulseQueued = false;
    return queued;
  }

  takePressed(key) {
    if (!this.pressed.has(key)) return false;
    this.pressed.delete(key);
    return true;
  }

  clearPressed() {
    this.pressed.clear();
  }
}
