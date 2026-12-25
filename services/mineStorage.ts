import { generateInitialMine } from './mineService';
import { TileData, TileType } from '../types';

export const MINE_KEY = 'mineGrid';
export const DUG_TILES_KEY = 'mineDugTiles';

// Above this the whole mine is written again and the list starts over.
const MAX_DUG_TILES = 1000;

/**
 * The mine has 6000 tiles, but digging only ever turns a few of them into empty ones.
 * So the full mine is stored once, and digs are stored as a short list of tile indexes.
 */
export interface StoredMine {
  base: TileData[][]; // the mine exactly as it is stored under MINE_KEY
  grid: TileData[][]; // the current mine, with the dug tiles applied
}

const read = <T>(key: string): T | null => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : null;
  } catch (error) {
    console.error(`Error reading localStorage key "${key}":`, error);
    return null;
  }
};

export const loadMine = (): StoredMine => {
  const base = read<TileData[][]>(MINE_KEY);
  if (!base) return { base: [], grid: generateInitialMine() };

  const dugTiles = new Set(read<number[]>(DUG_TILES_KEY) ?? []);
  if (dugTiles.size === 0) return { base, grid: base };

  const grid = base.map((row, r) => row.map((tile, c) =>
    dugTiles.has(r * row.length + c) ? { ...tile, type: TileType.EMPTY } : tile
  ));
  return { base, grid };
};

/** Saves the mine and returns the new base to compare with next time. */
export const saveMine = (grid: TileData[][], base: TileData[][]): TileData[][] => {
  if (grid === base) return base;
  try {
    const dugTiles = findDugTiles(grid, base);
    if (dugTiles) {
      localStorage.setItem(DUG_TILES_KEY, JSON.stringify(dugTiles));
      return base;
    }
    localStorage.setItem(MINE_KEY, JSON.stringify(grid));
    localStorage.removeItem(DUG_TILES_KEY);
    return grid;
  } catch (error) {
    console.error('Error saving the mine:', error);
    return base;
  }
};

/** Indexes of tiles dug since the base was stored, or null if the whole mine has to be stored. */
const findDugTiles = (grid: TileData[][], base: TileData[][]): number[] | null => {
  if (grid.length !== base.length) return null;
  const dugTiles: number[] = [];
  for (let r = 0; r < grid.length; r++) {
    for (let c = 0; c < grid[r].length; c++) {
      const tile = grid[r][c];
      const old = base[r][c];
      if (tile === old) continue;
      const isDug = tile.type === TileType.EMPTY && tile.id === old?.id && tile.variant === old.variant;
      if (!isDug || dugTiles.length >= MAX_DUG_TILES) return null;
      dugTiles.push(r * grid[r].length + c);
    }
  }
  return dugTiles;
};
