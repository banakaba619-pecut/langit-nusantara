// Keyboard and mouse input. Held keys are read every frame; one-shot actions
// (pause, restart, mute, confirm, mission pick) are queued as edge events
// and consumed once by the main loop.
export function createInput(canvas) {
  const held = new Set();
  const edges = [];
  let dragX = 0;
  let dragY = 0;
  let dragging = false;
  let lastX = 0;
  let lastY = 0;
  const clicks = [];

  const EDGE_KEYS = {
    KeyP: 'pause',
    Escape: 'pause',
    KeyR: 'restart',
    KeyM: 'mute',
    Enter: 'confirm',
    Digit1: 'mission-0',
    Digit2: 'mission-1',
    Digit3: 'mission-2',
  };

  function onKeyDown(e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      held.add(e.code);
      const edge = EDGE_KEYS[e.code];
      if (edge) edges.push(edge);
    }
  }
  function onKeyUp(e) {
    held.delete(e.code);
  }
  function onBlur() {
    held.clear();
  }
  function onMouseDown(e) {
    dragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
  }
  function onMouseMove(e) {
    if (!dragging) return;
    dragX += e.clientX - lastX;
    dragY += e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
  }
  function onMouseUp(e) {
    dragging = false;
    if (Math.abs(e.clientX - lastX) < 4 && Math.abs(e.clientY - lastY) < 4) {
      clicks.push({ x: e.clientX, y: e.clientY });
    }
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);
  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('mousemove', onMouseMove);
  window.addEventListener('mouseup', onMouseUp);

  return {
    /** Analogue-ish state for this frame's physics step. */
    read() {
      return {
        pitchUp: held.has('ArrowUp'),
        pitchDown: held.has('ArrowDown'),
        rollLeft: held.has('ArrowLeft'),
        rollRight: held.has('ArrowRight'),
        throttleUp: held.has('KeyW'),
        throttleDown: held.has('KeyS'),
        throttleFull: held.has('ShiftLeft') || held.has('ShiftRight'),
        throttleIdle: held.has('ControlLeft') || held.has('ControlRight'),
        brake: held.has('Space'),
      };
    },
    /** Drain one-shot actions queued since the last call. */
    drainEdges() {
      const out = edges.splice(0, edges.length);
      return out;
    },
    /** Mouse drag since the last call, in pixels. */
    drainDrag() {
      const out = { x: dragX, y: dragY };
      dragX = 0;
      dragY = 0;
      return out;
    },
    /** Click positions since the last call. */
    drainClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
