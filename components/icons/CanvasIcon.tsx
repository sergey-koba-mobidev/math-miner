import React from 'react';
import { useCanvasAnimation } from '../../hooks/useCanvasAnimation';

interface CanvasIconProps {
  draw: (ctx: CanvasRenderingContext2D, frame: number, size: number) => void;
  className?: string;
  resolution?: number;
}

const FRAME_INTERVAL_MS = 100; // ~10 FPS for icons

const CanvasIcon: React.FC<CanvasIconProps> = ({ draw, className = 'w-8 h-8', resolution = 32 }) => {
  const canvasRef = useCanvasAnimation((ctx, frame) => {
    ctx.clearRect(0, 0, resolution, resolution);
    draw(ctx, frame, resolution);
  }, FRAME_INTERVAL_MS);

  return <canvas ref={canvasRef} width={resolution} height={resolution} className={className} style={{ imageRendering: 'pixelated' }} />;
};

export default CanvasIcon;
