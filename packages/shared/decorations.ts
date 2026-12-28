// What decorates a page without end: the snow, the lights, the sparkles, the light behind a card.
// Every frame it draws costs the computer the game runs on, for as long as the overlay is open. So
// all of it moves together, as often as most streams show, not on every frame the screen can.

const MOVE_MS = 1000 / 30;

const moves = new Set<(seconds: number) => void>();
let timer: ReturnType<typeof setInterval> | undefined;

/** Calls `move` 30 times a second with the seconds to move by. Returns what ends it. */
export function decorate(move: (seconds: number) => void): () => void {
  moves.add(move);
  timer ??= setInterval(() => {
    for (const each of moves) each(MOVE_MS / 1000);
  }, MOVE_MS);
  return () => {
    moves.delete(move);
    if (moves.size > 0) return;
    clearInterval(timer);
    timer = undefined;
  };
}

/** Moves the endless CSS animations with these names that way too. Returns what ends it. */
export function decorateWith(...names: string[]): () => void {
  return decorate((seconds) => {
    for (const animation of document.getAnimations()) {
      if (
        !(animation instanceof CSSAnimation) ||
        !names.includes(animation.animationName)
      )
        continue;
      animation.pause();
      animation.currentTime = Number(animation.currentTime) + seconds * 1000;
    }
  });
}
