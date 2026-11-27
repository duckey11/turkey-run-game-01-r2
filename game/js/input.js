// input.js -- keyboard and mouse input, with edge-triggered presses.
// The game reads keys through this class so menus, play and pause all
// share one input source. Mouse clicks are reported in canvas coordinates.
//
// Presses and clicks are double-buffered: the handlers collect them while
// a frame runs, and beginFrame() swaps them in for the next frame, so a
// key pressed mid-frame is never swallowed by the end-of-frame clear.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this._pendingPressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.clicked = false;
    this.clickedX = 0;
    this.clickedY = 0;
    this._pendingClick = null;

    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this._pendingPressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      this._pendingClick = {
        x: (e.clientX - r.left) * (canvas.width / r.width),
        y: (e.clientY - r.top) * (canvas.height / r.height),
      };
    });
  }

  // Call at the top of each frame, before the game reads input.
  beginFrame() {
    this.pressed = this._pendingPressed;
    this._pendingPressed = new Set();
    if (this._pendingClick) {
      this.clicked = true;
      this.clickedX = this._pendingClick.x;
      this.clickedY = this._pendingClick.y;
      this._pendingClick = null;
    } else {
      this.clicked = false;
    }
  }

  down(...codes) {
    return codes.some((c) => this.keys.has(c));
  }

  // True only on the frame the key went down.
  wasPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  // True if the last click landed inside the given rect.
  clickedIn(x, y, w, h) {
    return this.clicked && this.clickedX >= x && this.clickedX <= x + w
      && this.clickedY >= y && this.clickedY <= y + h;
  }

  // Call once per frame, after the game has read the input.
  endFrame() {
    // Presses are consumed by beginFrame(); nothing to clear here.
  }
}
