// Input: keyboard state, mouse-drag camera orbit, wheel zoom and
// one-shot action keys (interact, map, journal, pause).

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.dragging = false;
    this.lastX = 0;
    this.lastY = 0;
    this.orbitDX = 0;
    this.orbitDY = 0;
    this.zoomDelta = 0;
    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (key === ' ' || key.startsWith('arrow')) e.preventDefault();
      if (!this.keys.has(key)) this.pressed.add(key);
      this.keys.add(key);
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('pointerdown', (e) => {
      this.dragging = true;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this.dragging) return;
      this.orbitDX += e.clientX - this.lastX;
      this.orbitDY += e.clientY - this.lastY;
      this.lastX = e.clientX;
      this.lastY = e.clientY;
    });
    const stop = () => { this.dragging = false; };
    canvas.addEventListener('pointerup', stop);
    canvas.addEventListener('pointercancel', stop);
    canvas.addEventListener('wheel', (e) => {
      this.zoomDelta += Math.sign(e.deltaY);
      e.preventDefault();
    }, { passive: false });
  }

  get forward() { return this.keys.has('w') || this.keys.has('arrowup'); }
  get back() { return this.keys.has('s') || this.keys.has('arrowdown'); }
  get left() { return this.keys.has('a') || this.keys.has('arrowleft'); }
  get right() { return this.keys.has('d') || this.keys.has('arrowright'); }
  get sprint() { return this.keys.has('shift'); }
  get jump() { return this.keys.has(' '); }

  consumePress(key) {
    if (this.pressed.has(key)) {
      this.pressed.delete(key);
      return true;
    }
    return false;
  }

  endFrame() {
    this.pressed.clear();
    this.orbitDX = 0;
    this.orbitDY = 0;
    this.zoomDelta = 0;
  }
}
