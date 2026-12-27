export function createTouchStick(stick, knob) {
  let pointer = null;
  let vector = { x: 0, y: 0 };

  function update(clientX, clientY) {
    const frame = stick.getBoundingClientRect();
    const radius = Math.min(frame.width, frame.height) * 0.34;
    const x = clientX - (frame.left + frame.width / 2);
    const y = clientY - (frame.top + frame.height / 2);
    const normalizer = Math.max(radius, Math.hypot(x, y));
    vector = Math.hypot(x, y) < radius * 0.14 ? { x: 0, y: 0 } : { x: x / normalizer, y: y / normalizer };
    knob.style.translate = (vector.x * radius) + 'px ' + (vector.y * radius) + 'px';
  }

  function reset() {
    if (pointer !== null && stick.hasPointerCapture(pointer)) stick.releasePointerCapture(pointer);
    pointer = null;
    vector = { x: 0, y: 0 };
    knob.style.translate = '0px 0px';
  }

  stick.addEventListener('pointerdown', event => {
    if (pointer !== null) return;
    event.preventDefault();
    pointer = event.pointerId;
    stick.setPointerCapture(pointer);
    update(event.clientX, event.clientY);
  });
  stick.addEventListener('pointermove', event => {
    if (event.pointerId === pointer) update(event.clientX, event.clientY);
  });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    stick.addEventListener(type, event => {
      if (event.pointerId === pointer) reset();
    });
  }
  return { reset, read: () => vector };
}
