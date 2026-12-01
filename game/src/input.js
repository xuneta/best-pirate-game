// input.js — keyboard helm and mouse aim, in one place.

export function makeInput(canvas) {
  const input = {
    left: false, right: false,
    sailUp: false, sailDown: false,
    mouseX: 640, mouseY: 300,
    mouseDown: false,
    clicked: false,   // set on a fresh mouse press, consumed by the loop
    dockKey: false,   // set on a fresh E press
    muteKey: false,
    pauseKey: false,
  };

  const keys = {};
  const update = () => {
    input.left = !!(keys.ArrowLeft || keys.KeyA);
    input.right = !!(keys.ArrowRight || keys.KeyD);
    input.sailUp = !!(keys.ArrowUp || keys.KeyW);
    input.sailDown = !!(keys.ArrowDown || keys.KeyS);
  };

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys[e.code] = true;
    update();
    if (e.code === 'KeyE') input.dockKey = true;
    if (e.code === 'KeyM') input.muteKey = true;
    if (e.code === 'KeyP') input.pauseKey = true;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
    update();
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouseX = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouseY = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    input.mouseDown = true;
    input.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });

  // Synthetic input for staged screenshots: the game can be driven by URL.
  input.press = (code) => { keys[code] = true; update(); };
  input.release = (code) => { keys[code] = false; update(); };
  return input;
}
