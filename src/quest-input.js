export const QUEST_READ_MS = 420;

export function createQuestInput(onLock) {
  let unlockTime = 0;
  let timer;

  function clear() {
    clearTimeout(timer);
    unlockTime = 0;
    onLock(false);
  }

  function lock() {
    clearTimeout(timer);
    unlockTime = performance.now() + QUEST_READ_MS;
    onLock(true);
    timer = setTimeout(clear, QUEST_READ_MS);
  }

  return { lock, clear, ready: () => performance.now() >= unlockTime };
}
