const WARM_UP = 20;
const SAMPLE = 60;
/** Slower than this and the scene is drawn with fewer pixels, then not at all. */
const SMOOTH = 1 / 45;
const TOO_SLOW = 1 / 26;

type Pace = { onReady: () => void; onSlow: () => void; onFail: () => void };

/** Watches the first frames of a scene. Call the result once for each frame. */
export function keepPace() {
  let frames = 0;
  let time = 0;
  let reduced = false;
  return (delta: number, { onReady, onSlow, onFail }: Pace) => {
    frames += 1;
    if (frames === 3) onReady();
    if (frames > WARM_UP) time += Math.min(delta, 0.25);
    if (frames !== WARM_UP + SAMPLE) return;
    const average = time / SAMPLE;
    if (average > SMOOTH && !reduced) {
      onSlow();
      frames = 3;
      time = 0;
      reduced = true;
    } else if (average > TOO_SLOW) onFail();
  };
}
