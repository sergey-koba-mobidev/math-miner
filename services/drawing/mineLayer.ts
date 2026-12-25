import { TILE_COLS, TILE_SIZE_PX } from '../../constants';
import { TileData, TileType } from '../../types';
import { drawTile } from './tileDrawers';

const CHUNK_ROWS = 8;

export const isAnimatedTile = (type: TileType) => type === TileType.CHEST || type === TileType.EASTER_EGG;

/**
 * Pre-rendered static tiles, split into small canvases created on demand.
 *
 * The whole mine must never live in a single canvas: 12x500 tiles is ~24.6M pixels
 * and iOS Safari silently renders nothing for canvases above 16.7M pixels.
 */
export class MineLayer {
  private chunks = new Map<number, HTMLCanvasElement>();

  /** @param tilePx tile size in device pixels (integer, so that tiles have no seams) */
  constructor(private grid: TileData[][], private tilePx: number) {}

  /** Draws all rows intersecting the viewport. All values are in device pixels. */
  draw(ctx: CanvasRenderingContext2D, scrollTop: number, height: number) {
    const chunkPx = CHUNK_ROWS * this.tilePx;
    const lastChunk = Math.ceil(this.grid.length / CHUNK_ROWS) - 1;
    const first = Math.max(0, Math.floor(scrollTop / chunkPx));
    const last = Math.min(lastChunk, Math.floor((scrollTop + height) / chunkPx));

    for (let i = first; i <= last; i++) {
      ctx.drawImage(this.getChunk(i), 0, i * chunkPx - scrollTop);
    }
    for (const [i, chunk] of this.chunks) {
      if (i < first - 1 || i > last + 1) this.release(i, chunk);
    }
  }

  dispose() {
    this.chunks.forEach((chunk, i) => this.release(i, chunk));
  }

  private release(index: number, chunk: HTMLCanvasElement) {
    // Safari frees canvas memory lazily unless the backing store is shrunk explicitly.
    chunk.width = chunk.height = 0;
    this.chunks.delete(index);
  }

  private getChunk(index: number): HTMLCanvasElement {
    const cached = this.chunks.get(index);
    if (cached) return cached;

    const rows = this.grid.slice(index * CHUNK_ROWS, (index + 1) * CHUNK_ROWS);
    const canvas = document.createElement('canvas');
    canvas.width = TILE_COLS * this.tilePx;
    canvas.height = rows.length * this.tilePx;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const scale = this.tilePx / TILE_SIZE_PX;
      rows.forEach((row, r) => row.forEach((tile, c) => {
        if (isAnimatedTile(tile.type)) return;
        ctx.setTransform(scale, 0, 0, scale, c * this.tilePx, r * this.tilePx);
        drawTile(ctx, tile.type, tile.variant, 0, tile.id);
      }));
    }
    this.chunks.set(index, canvas);
    return canvas;
  }
}
