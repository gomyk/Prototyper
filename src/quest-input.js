export const QUEST_READ_MS = 420;

export function createQuestInput(onLock) {
  let unlockTime = 0;
  let timer, frame;

  function stop() {
    clearTimeout(timer);
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  }

  function clear() {
    stop();
    unlockTime = 0;
    onLock(false);
  }

  function startReading() {
    frame = undefined;
    unlockTime = performance.now() + QUEST_READ_MS;
    timer = setTimeout(() => onLock(false), QUEST_READ_MS);
  }

  function lock({afterPaint = false} = {}) {
    stop();
    unlockTime = Infinity;
    onLock(true);
    // A receipt replaces the previous action under the same key or finger.
    // Don't spend the reading interval rendering the previous frame.
    if (afterPaint) frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(startReading);
    });
    else startReading();
  }

  // Use the original input time as queued events can run after the timer.
  return { lock, clear, ready: (at = performance.now()) => at >= unlockTime };
}
