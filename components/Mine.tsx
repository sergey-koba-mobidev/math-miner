import React, { useRef, useEffect, useLayoutEffect, useState } from 'react';
import type { TileData } from '../types';
import { TILE_COLS, TILE_SIZE_PX } from '../constants';
import { drawTile, getTileBaseColor } from '../services/drawing/tileDrawers';
import { MineLayer, isAnimatedTile } from '../services/drawing/mineLayer';
import { subscribeToFrames } from '../services/animationLoop';
import { TileType } from '../types';

interface MineProps {
  grid: TileData[][];
  onDig: (row: number, col: number) => void;
  deepestRow: number;
  diggingAnimationTarget: { row: number; col: number; isDynamite: boolean } | null;
}

// Helper function to determine if a tile is adjacent to an empty space
const isDiggable = (row: number, col: number, grid: TileData[][]): boolean => {
  if (grid[row][col].type === TileType.EMPTY) return false;
  const neighbors = [
    grid[row - 1]?.[col],
    grid[row + 1]?.[col],
    grid[row]?.[col - 1],
    grid[row]?.[col + 1],
  ];
  return neighbors.some(n => n && n.type === TileType.EMPTY);
};

// --- New High-Impact Animation System ---

interface Particle {
    x: number; y: number;
    vx: number; vy: number;
    life: number;
    color: string;
    size: number;
}

const drawImprovedPickaxe = (ctx: CanvasRenderingContext2D, progress: number) => {
    ctx.save();

    const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
    const swingProgress = easeOutCubic(Math.min(1, progress / 0.5));
    const recoilProgress = Math.max(0, (progress - 0.5) / 0.5);

    let rot = -135; let x = 40; let y = -40;

    if (progress <= 0.5) { // Swinging in
        rot = -135 + (180 * swingProgress);
        x = 40 * (1 - swingProgress);
        y = -40 * (1 - swingProgress);
    } else { // Recoiling
        rot = 45 - (30 * recoilProgress);
        x = 0; y = 0;
    }

    ctx.translate(x, y);
    ctx.rotate(rot * Math.PI / 180);
    ctx.scale(1.2, 1.2);

    // Handle
    const handleGrad = ctx.createLinearGradient(0, -20, 0, 20);
    handleGrad.addColorStop(0, '#a1887f');
    handleGrad.addColorStop(1, '#6d4c41');
    ctx.fillStyle = handleGrad;
    ctx.fillRect(-2, -25, 4, 30);

    // Head
    const headGrad = ctx.createLinearGradient(-15, 0, 15, 0);
    headGrad.addColorStop(0, '#e0e0e0');
    headGrad.addColorStop(0.5, '#f5f5f5');
    headGrad.addColorStop(1, '#bdbdbd');
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.moveTo(0, -28); ctx.lineTo(-4, -25);
    ctx.lineTo(-15, -23); ctx.quadraticCurveTo(-12, -27, -4, -27);
    ctx.lineTo(4, -27); ctx.quadraticCurveTo(12, -27, 15, -23);
    ctx.lineTo(4, -25); ctx.closePath();
    ctx.fill();

    ctx.restore();
};


const MAX_PIXEL_RATIO = 2;
const GLOW_MARGIN = 20;

// Outline of a diggable tile. Canvas shadows are far too slow to draw every frame
// (especially in Safari), so it is rendered once and then only its opacity is animated.
const createGlowSprite = (scale: number): HTMLCanvasElement => {
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = Math.ceil((TILE_SIZE_PX + GLOW_MARGIN * 2) * scale);
  const ctx = sprite.getContext('2d');
  if (ctx) {
    ctx.scale(scale, scale);
    ctx.shadowColor = 'rgba(255, 235, 150, 0.7)';
    ctx.shadowBlur = 20 * scale; // shadows ignore the canvas transform
    ctx.strokeStyle = 'rgb(255, 255, 224)';
    ctx.lineWidth = 2;
    ctx.strokeRect(GLOW_MARGIN + 2, GLOW_MARGIN + 2, TILE_SIZE_PX - 4, TILE_SIZE_PX - 4);
  }
  return sprite;
};

interface Layout {
  tilePx: number;   // tile size in device pixels, always an integer
  tileSize: number; // tile size in CSS pixels
  height: number;   // visible height in CSS pixels
  ratio: number;    // device pixels per CSS pixel
}

// Fits all columns into the container; tiles never grow beyond their native size.
const measureLayout = (container: HTMLElement): Layout | null => {
  const { clientWidth, clientHeight } = container;
  if (!clientWidth || !clientHeight) return null;
  const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
  const tilePx = Math.max(1, Math.floor(Math.min(clientWidth / TILE_COLS, TILE_SIZE_PX) * ratio));
  return { tilePx, tileSize: tilePx / ratio, height: clientHeight, ratio };
};

export const Mine: React.FC<MineProps> = ({ grid, onDig, deepestRow, diggingAnimationTarget }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameCounter = useRef(0);
  const [layout, setLayout] = useState<Layout | null>(null);

  const diggingAnimationState = useRef<{
    progress: number;
    target: { row: number; col: number };
    particles: Particle[];
    impactTriggered: boolean;
    isDynamite: boolean;
  } | null>(null);

  const tileSize = layout?.tileSize ?? 0;

  // Track the container size: rotation, window resize, Safari toolbars collapsing, etc.
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const update = () => setLayout(prev => {
      const next = measureLayout(container);
      const unchanged = prev && next && prev.tilePx === next.tilePx && prev.height === next.height && prev.ratio === next.ratio;
      return unchanged ? prev : next ?? prev;
    });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Keep the same rows in view when the tile size changes.
  const previousTileSize = useRef(0);
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (container && tileSize && previousTileSize.current) {
      container.scrollTop *= tileSize / previousTileSize.current;
    }
    previousTileSize.current = tileSize;
  }, [tileSize]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!container || !canvas || !ctx || !layout) return;

    const { tilePx, height, ratio } = layout;
    const scale = tilePx / TILE_SIZE_PX;
    const layer = new MineLayer(grid, tilePx);
    const glowSprite = createGlowSprite(scale);
    const maxScrollTop = grid.length * layout.tileSize - height;
    const viewHeight = canvas.height / scale; // visible height in tile units (64 per tile)
    let lastTime: number | null = null;

    const render = (timestamp: number) => {
      frameCounter.current += 1;
      const deltaTime = lastTime === null ? 0 : timestamp - lastTime;
      lastTime = timestamp;

      // Safari reports out-of-range values while rubber-banding.
      const scrollTop = Math.max(0, Math.min(container.scrollTop, maxScrollTop));
      const scrollPx = Math.round(scrollTop * ratio);
      const top = scrollPx / scale;

      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      layer.draw(ctx, scrollPx, canvas.height);

      // Everything below is drawn in tile units.
      ctx.setTransform(scale, 0, 0, scale, 0, 0);

      const startRow = Math.floor(top / TILE_SIZE_PX);
      const endRow = Math.min(grid.length - 1, Math.floor((top + viewHeight) / TILE_SIZE_PX));

      for (let r = startRow; r <= endRow; r++) {
        for (let c = 0; c < grid[r].length; c++) {
          const tile = grid[r][c];

          if (isAnimatedTile(tile.type)) {
            ctx.save();
            ctx.translate(c * TILE_SIZE_PX, r * TILE_SIZE_PX - top);
            drawTile(ctx, tile.type, tile.variant, frameCounter.current, tile.id);
            ctx.restore();
          }

          if (isDiggable(r, c, grid)) {
            ctx.globalAlpha = 0.6 + Math.sin(frameCounter.current * 0.1 + r * 0.5 + c * 0.3) * 0.4;
            ctx.drawImage(
              glowSprite,
              c * TILE_SIZE_PX - GLOW_MARGIN, r * TILE_SIZE_PX - top - GLOW_MARGIN,
              TILE_SIZE_PX + GLOW_MARGIN * 2, TILE_SIZE_PX + GLOW_MARGIN * 2
            );
            ctx.globalAlpha = 1;
          }
        }
      }

      if (diggingAnimationState.current) {
        diggingAnimationState.current.progress += deltaTime / 600;
        const { progress, target, particles, impactTriggered, isDynamite } = diggingAnimationState.current;
        const impactTime = 0.5;

        if (progress >= impactTime && !impactTriggered) {
          const particleCount = isDynamite ? 100 : 20;
          const speedMultiplier = isDynamite ? 2.5 : 1;

          const createParticles = (r: number, c: number) => {
              const tile = grid[r]?.[c];
              if (!tile) return;
              const colors = getTileBaseColor(tile.type);
              for (let i = 0; i < particleCount / (isDynamite ? 9 : 1); i++) {
                const angle = Math.random() * Math.PI * 2;
                const speed = (Math.random() * 5 + 2) * speedMultiplier;
                particles.push({
                  x: (c + 0.5) * TILE_SIZE_PX, 
                  y: (r + 0.5) * TILE_SIZE_PX,
                  vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
                  life: Math.random() * 30 + 30, // 30-60 frames
                  color: colors[Math.floor(Math.random() * colors.length)],
                  size: Math.random() * 3 + 2,
                });
              }
          }
          if (isDynamite) {
              for (let rOffset = -1; rOffset <= 1; rOffset++) {
                  for (let cOffset = -1; cOffset <= 1; cOffset++) {
                      createParticles(target.row + rOffset, target.col + cOffset);
                  }
              }
          } else {
              createParticles(target.row, target.col);
          }
          diggingAnimationState.current.impactTriggered = true;
        }

        ctx.save();
        ctx.translate(0, -top);
        particles.forEach(p => {
          p.x += p.vx; p.y += p.vy; p.vy += 0.2; // gravity
          p.life -= 1;
          ctx.globalAlpha = Math.max(0, p.life / 60);
          ctx.fillStyle = p.color;
          ctx.fillRect(p.x, p.y, p.size, p.size);
        });
        diggingAnimationState.current.particles = particles.filter(p => p.life > 0);
        ctx.globalAlpha = 1;
        ctx.restore();
        
        ctx.save();
        ctx.translate(
            (target.col + 0.5) * TILE_SIZE_PX,
            (target.row + 0.5) * TILE_SIZE_PX - top
        );

        if (isDynamite) {
          // Explosion Animation
          if (progress < 1) {
              const easeOutQuint = (t: number) => 1 - Math.pow(1 - t, 5);
              const explosionProgress = easeOutQuint(progress);
              const radius = explosionProgress * TILE_SIZE_PX * 2.5;
              const alpha = 1 - progress;

              const grad = ctx.createRadialGradient(0, 0, radius * 0.2, 0, 0, radius);
              grad.addColorStop(0, `rgba(255, 204, 0, ${alpha * 0.9})`);
              grad.addColorStop(0.5, `rgba(255, 107, 0, ${alpha * 0.7})`);
              grad.addColorStop(1, `rgba(183, 28, 28, 0)`);
              
              ctx.fillStyle = grad;
              ctx.beginPath();
              ctx.arc(0, 0, radius, 0, Math.PI * 2);
              ctx.fill();
          }
        } else {
          // Pickaxe Animation
           if (progress >= impactTime) {
            // Draw empty tile under particles after impact
            ctx.save();
            ctx.translate(-TILE_SIZE_PX/2, -TILE_SIZE_PX/2);
            drawTile(ctx, TileType.EMPTY, 0, 0, '0-0');
            ctx.restore();
          }

          if (progress > impactTime && progress < impactTime + 0.2) {
              const flashAlpha = 1 - (progress - impactTime) / 0.2;
              ctx.fillStyle = `rgba(255, 255, 224, ${flashAlpha * 0.9})`;
              ctx.shadowColor = 'white'; ctx.shadowBlur = 20 * scale;
              ctx.beginPath();
              for(let i=0; i<5; i++) {
                  const angle = (i/5) * Math.PI * 2;
                  ctx.moveTo(0,0);
                  ctx.lineTo(Math.cos(angle) * 30, Math.sin(angle) * 30);
                  ctx.lineTo(Math.cos(angle + 0.1) * 15, Math.sin(angle + 0.1) * 15);
              }
              ctx.fill();
              ctx.shadowBlur = 0;
          }
          drawImprovedPickaxe(ctx, progress);
        }
        
        ctx.restore();
        if (progress >= 1) diggingAnimationState.current = null;
      }

    };

    const unsubscribe = subscribeToFrames(render);
    return () => {
      unsubscribe();
      layer.dispose();
    };
  }, [grid, layout]);

  useEffect(() => {
    if (diggingAnimationTarget) {
      diggingAnimationState.current = {
        progress: 0,
        target: { row: diggingAnimationTarget.row, col: diggingAnimationTarget.col },
        particles: [],
        impactTriggered: false,
        isDynamite: diggingAnimationTarget.isDynamite,
      };
    }
  }, [diggingAnimationTarget]);

  // Follow the player down. Reads the tile size through a ref so that resizing alone never scrolls.
  const isReady = layout !== null;
  useEffect(() => {
    const container = containerRef.current;
    const size = previousTileSize.current;
    if (!container || !isReady || deepestRow <= 5) return;
    const targetScrollTop = Math.max(0, (deepestRow - 3) * size);
    if (Math.abs(container.scrollTop - targetScrollTop) > size * 2) {
      container.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
    }
  }, [deepestRow, isReady]);

  const handleInteraction = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const container = containerRef.current;
    if (!container || !tileSize || diggingAnimationState.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const row = Math.floor((e.clientY - rect.top + container.scrollTop) / tileSize);
    const col = Math.floor((e.clientX - rect.left) / tileSize);

    if (grid[row]?.[col] && isDiggable(row, col, grid)) {
      onDig(row, col);
    }
  };

  const width = tileSize * TILE_COLS;

  return (
    <div
      ref={containerRef}
      data-testid="mine"
      className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden overscroll-none cursor-pointer"
    >
      <div className="mx-auto" style={{ width, height: tileSize * grid.length }}>
        {layout && (
          <canvas
            ref={canvasRef}
            width={layout.tilePx * TILE_COLS}
            height={Math.round(layout.height * layout.ratio)}
            onClick={handleInteraction}
            className="block sticky top-0"
            style={{ width, height: layout.height }}
          />
        )}
      </div>
    </div>
  );
};
