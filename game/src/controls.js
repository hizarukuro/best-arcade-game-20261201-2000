// controls.js — keyboard and mouse input, sampled once a frame by main.js.
// Keyboard is primary: arrows or WASD steer and dive. The mouse works too:
// the boat follows the pointer's x and the net follows its y while the
// pointer is over the sea. Enter starts, R restarts.

export function createControls(canvas) {
  const keys = new Set();
  const mouse = { x: -1, y: -1, active: false };
  let startQueued = false;
  let restartQueued = false;

  addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' '].includes(e.key)) e.preventDefault();
    keys.add(e.key.toLowerCase());
    if (e.key === 'Enter') startQueued = true;
    if (e.key.toLowerCase() === 'r') restartQueued = true;
  });
  addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  canvas.addEventListener('pointermove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    mouse.y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    mouse.active = true;
  });
  canvas.addEventListener('pointerdown', () => {
    startQueued = true;
    restartQueued = true;
  });

  return {
    /** The movement input for sea.js: { move: -1..1, dive: -1..1 }. */
    sample(sea) {
      let move = 0;
      let dive = 0;
      if (keys.has('arrowleft') || keys.has('a')) move -= 1;
      if (keys.has('arrowright') || keys.has('d')) move += 1;
      if (keys.has('arrowup') || keys.has('w')) dive -= 1;
      if (keys.has('arrowdown') || keys.has('s')) dive += 1;
      if (move === 0 && dive === 0 && mouse.active) {
        // Ease toward the pointer instead of snapping to it.
        const dx = mouse.x - sea.boat.x;
        if (Math.abs(dx) > 14) move = Math.max(-1, Math.min(1, dx / 90));
        const dy = mouse.y - sea.net.y;
        if (Math.abs(dy) > 14) dive = Math.max(-1, Math.min(1, dy / 90));
      }
      return { move, dive };
    },
    takeStart() {
      const was = startQueued;
      startQueued = false;
      return was;
    },
    takeRestart() {
      const was = restartQueued;
      restartQueued = false;
      return was;
    },
  };
}
