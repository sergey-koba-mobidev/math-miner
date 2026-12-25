import React from 'react';
import type { EquipmentLevels } from '../types';
import { useCanvasAnimation } from '../hooks/useCanvasAnimation';
import { drawCharacter } from '../services/drawing/characterDrawers';

interface CharacterSpriteProps {
  spriteKey: string;
  coloration?: { hueRotate: number };
  equipment?: EquipmentLevels;
  isSilhouette?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const FRAME_INTERVAL_MS = 120; // ~8 FPS
const DEFAULT_COLORATION = { hueRotate: 0 };

export const CharacterSprite: React.FC<CharacterSpriteProps> = ({
  spriteKey, coloration = DEFAULT_COLORATION, equipment, isSilhouette, className, style,
}) => {
  const canvasRef = useCanvasAnimation((ctx, frame) => {
    drawCharacter(ctx, spriteKey, frame, { coloration, equipment, isSilhouette });
  }, FRAME_INTERVAL_MS);

  return <canvas ref={canvasRef} width="64" height="64" className={className} style={{ imageRendering: 'pixelated', ...style }} />;
};
