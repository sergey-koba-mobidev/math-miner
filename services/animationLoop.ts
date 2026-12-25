type FrameCallback = (timestamp: number) => void;

interface Subscriber {
  callback: FrameCallback;
  interval: number;
  lastRun: number;
}

const subscribers = new Set<Subscriber>();
let animationFrame: number | null = null;

const tick = (timestamp: number) => {
  animationFrame = requestAnimationFrame(tick);
  for (const subscriber of subscribers) {
    if (timestamp - subscriber.lastRun < subscriber.interval) continue;
    subscriber.lastRun = timestamp;
    subscriber.callback(timestamp);
  }
};

/**
 * Runs the callback from the single requestAnimationFrame loop shared by the whole game.
 * @param interval minimum time between calls in ms, 0 for every frame
 * @returns function that stops the animation; the loop itself stops with the last subscriber
 */
export const subscribeToFrames = (callback: FrameCallback, interval = 0): (() => void) => {
  const subscriber: Subscriber = { callback, interval, lastRun: -Infinity };
  subscribers.add(subscriber);
  if (animationFrame === null) animationFrame = requestAnimationFrame(tick);

  return () => {
    subscribers.delete(subscriber);
    if (subscribers.size === 0 && animationFrame !== null) {
      cancelAnimationFrame(animationFrame);
      animationFrame = null;
    }
  };
};
