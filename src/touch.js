// Keep speed continuous at the dead zone. Ease off the straight-line
// assist between roughly 4 and 10 degrees so steering never jumps.
export function stickVector(x, y, radius) {
  const length = Math.hypot(x, y);
  if (length <= radius * 0.14 || radius <= 0) return { x: 0, y: 0 };
  const speed = Math.min(1, (length / radius - 0.14) / 0.86);
  const steer = Math.max(0, Math.min(1, (Math.min(Math.abs(x), Math.abs(y)) / length - 0.07) / 0.10));
  if (Math.abs(x) < Math.abs(y)) x *= steer;
  else y *= steer;
  const scale = speed / Math.hypot(x, y);
  return { x: x * scale || 0, y: y * scale || 0 };
}

export function createTouchStick(stick, knob) {
  let pointer = null;
  let vector = { x: 0, y: 0 };

  function update(clientX, clientY) {
    const frame = stick.getBoundingClientRect();
    const radius = Math.min(frame.width, frame.height) * 0.34;
    const x = clientX - (frame.left + frame.width / 2);
    const y = clientY - (frame.top + frame.height / 2);
    vector = stickVector(x, y, radius);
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

// Browsers synthesize a click for only the primary touch in a multi-touch gesture.
// Release inside the same button, after the skill strip has processed any swipe.
export function simultaneousControls(hud) {
  const touches = new Map();
  let released = null;
  const buttonAt = event => event.target.closest('button');
  document.addEventListener('pointerdown',()=>{released=null;},true);
  hud.addEventListener('pointerdown', event => {
    const button = buttonAt(event);
    if (event.pointerType !== 'touch' || !button) return;
    // Chromium can omit even a primary click on a quick tap after a swipe.
    // Skill slots already filter long presses and swipes before pointerup bubbles.
    if (event.isPrimary && !button.classList.contains('skill-slot')) return;
    touches.set(event.pointerId, button);
  });
  hud.addEventListener('pointercancel', event => touches.delete(event.pointerId));
  hud.addEventListener('lostpointercapture', event => touches.delete(event.pointerId));
  hud.addEventListener('pointerup', event => {
    const button = touches.get(event.pointerId);
    if (!button) return;
    touches.delete(event.pointerId);
    released = {button,x:event.clientX,y:event.clientY,at:performance.now()};
    if (event.defaultPrevented || !button.contains(document.elementFromPoint(event.clientX, event.clientY))) return;
    event.preventDefault();
    button.click();
  });
  // A slot may open a modal under the finger before the compatibility
  // click is dispatched. Ignore only this touch, never the next pointerdown.
  document.addEventListener('click', event => {
    if (!released || !event.isTrusted || !event.detail) return;
    const samePoint=Math.hypot(event.clientX-released.x,event.clientY-released.y)<5;
    if (released.button===buttonAt(event) || (samePoint && performance.now()-released.at<500)) {
      released=null;
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  window.addEventListener('blur', () => touches.clear());
}

export function gameGestures(active, onBack) {
  function prevent(event) {
    if (active() && event.cancelable) event.preventDefault();
  }
  for (const type of ['gesturestart','gesturechange','gestureend','dblclick']) {
    document.addEventListener(type, prevent, {passive:false});
  }
  document.addEventListener('touchmove', event => {
    if (event.touches.length > 1) prevent(event);
  }, {passive:false});
  document.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) prevent(event);
  }, {passive:false});
  document.addEventListener('keydown', event => {
    if ((event.ctrlKey || event.metaKey) && ['Equal','Minus','NumpadAdd','NumpadSubtract'].includes(event.code)) prevent(event);
  });

  // One same-document entry, created on interaction. After the exit warning
  // leave the previous page reachable until the player resumes playing.
  const flag = 'wellsidePlay';
  let armed = Boolean(history.state?.[flag]);
  function arm() {
    if (armed || !active()) return;
    try {
      history.pushState({...history.state, [flag]:true}, '');
      armed = true;
    } catch { /* Some embedded browsers disallow history writes. */ }
  }
  window.addEventListener('pointerdown', arm, true);
  window.addEventListener('keydown', event => {
    if (!event.metaKey && !event.altKey && !event.ctrlKey && !event.repeat) arm();
  }, true);
  window.addEventListener('popstate', event => {
    if (event.state?.[flag]) { armed = true; return; }
    if (!armed || !active()) return;
    armed = false;
    const dialog = Array.from(document.querySelectorAll('dialog[open]')).at(-1);
    if (dialog && dialog.id !== 'death-dialog') {
      if (dialog.requestClose) dialog.requestClose();
      else dialog.close();
      arm();
    } else onBack();
  });
}
