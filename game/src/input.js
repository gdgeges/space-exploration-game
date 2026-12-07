// Lantern Reach - player input.
// Keyboard state, mouse position and a click queue. Clicks carry chart
// coordinates once main.js has translated them through the camera; the
// game itself never touches the DOM.

export class Input {
  constructor() {
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.clicks = [];        // {x, y} in screen space, drained each frame
    this.pressed = new Set(); // keys that went down this frame
  }

  attach(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouseDown = true;
      const r = canvas.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width) * canvas.width;
      const y = ((e.clientY - r.top) / r.height) * canvas.height;
      this.clicks.push({ x, y });
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  down(...names) {
    return names.some((n) => this.keys.has(n));
  }

  tapped(...names) {
    return names.some((n) => this.pressed.has(n));
  }

  endFrame() {
    this.pressed.clear();
    this.clicks.length = 0;
  }
}

// A silent stand-in with the same shape, for the selftest and shots,
// which drive the ship by setting fields directly.
export function fakeInput() {
  return {
    keys: new Set(),
    mouseX: 0,
    mouseY: 0,
    mouseDown: false,
    clicks: [],
    pressed: new Set(),
    down(...names) {
      return names.some((n) => this.keys.has(n));
    },
    tapped(...names) {
      return names.some((n) => this.pressed.has(n));
    },
    endFrame() {
      this.pressed.clear();
      this.clicks.length = 0;
    },
  };
}
