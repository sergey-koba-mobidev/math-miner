import { useEffect, useRef } from 'react';
import { subscribeToFrames } from '../services/animationLoop';

type Draw = (ctx: CanvasRenderingContext2D, frame: number) => void;

/** Animates a canvas with the shared loop, but only while it is visible on screen. */
export const useCanvasAnimation = (draw: Draw, interval: number) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawRef = useRef(draw);
  drawRef.current = draw;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    let frame = 0;
    let unsubscribe: (() => void) | null = null;
    const stop = () => {
      unsubscribe?.();
      unsubscribe = null;
    };

    const observer = new IntersectionObserver(entries => {
      const isVisible = entries[entries.length - 1].isIntersecting;
      if (!isVisible) stop();
      else unsubscribe ??= subscribeToFrames(() => drawRef.current(ctx, ++frame), interval);
    });
    observer.observe(canvas);

    return () => {
      observer.disconnect();
      stop();
    };
  }, [interval]);

  return canvasRef;
};
