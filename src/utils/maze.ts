import { MazeCell } from '../types';

/**
 * Generate a maze using recursive backtracker (depth-first search).
 * Produces a grid where each cell knows which of its 4 walls are open.
 * The path from top-left to bottom-right always exists.
 */
export function generateMaze(rows: number, cols: number): MazeCell[][] {
  // Initialize grid with all walls up
  const grid: MazeCell[][] = [];
  for (let r = 0; r < rows; r++) {
    grid[r] = [];
    for (let c = 0; c < cols; c++) {
      grid[r][c] = {
        row: r,
        col: c,
        walls: { top: true, right: true, bottom: true, left: true },
        visited: false,
      };
    }
  }

  // Recursive backtracker
  const stack: MazeCell[] = [];
  const start = grid[0][0];
  start.visited = true;
  stack.push(start);

  while (stack.length > 0) {
    const current = stack[stack.length - 1];
    const neighbors = getUnvisitedNeighbors(current, grid, rows, cols);

    if (neighbors.length === 0) {
      stack.pop();
    } else {
      const next = neighbors[Math.floor(Math.random() * neighbors.length)];
      removeWallBetween(current, next);
      next.visited = true;
      stack.push(next);
    }
  }

  return grid;
}

function getUnvisitedNeighbors(
  cell: MazeCell,
  grid: MazeCell[][],
  rows: number,
  cols: number
): MazeCell[] {
  const { row, col } = cell;
  const neighbors: MazeCell[] = [];

  if (row > 0 && !grid[row - 1][col].visited) neighbors.push(grid[row - 1][col]);
  if (row < rows - 1 && !grid[row + 1][col].visited) neighbors.push(grid[row + 1][col]);
  if (col > 0 && !grid[row][col - 1].visited) neighbors.push(grid[row][col - 1]);
  if (col < cols - 1 && !grid[row][col + 1].visited) neighbors.push(grid[row][col + 1]);

  return neighbors;
}

function removeWallBetween(a: MazeCell, b: MazeCell): void {
  const dr = b.row - a.row;
  const dc = b.col - a.col;

  if (dr === -1) { a.walls.top = false; b.walls.bottom = false; }
  if (dr === 1) { a.walls.bottom = false; b.walls.top = false; }
  if (dc === -1) { a.walls.left = false; b.walls.right = false; }
  if (dc === 1) { a.walls.right = false; b.walls.left = false; }
}

/**
 * Check if a pixel position is on a wall in the rendered maze.
 * cellSize is the pixel size of each cell in the canvas.
 * wallThickness is how many pixels wide walls are drawn.
 */
export function isOnWall(
  px: number,
  py: number,
  grid: MazeCell[][],
  cellSize: number,
  wallThickness: number
): boolean {
  const col = Math.floor(px / cellSize);
  const row = Math.floor(py / cellSize);

  if (row < 0 || row >= grid.length || col < 0 || col >= grid[0].length) {
    return true; // out of bounds = wall
  }

  const cell = grid[row][col];
  const localX = px - col * cellSize;
  const localY = py - row * cellSize;
  const wt = wallThickness;

  // Check if we're in the wall zone of any active wall
  if (cell.walls.top && localY < wt) return true;
  if (cell.walls.bottom && localY > cellSize - wt) return true;
  if (cell.walls.left && localX < wt) return true;
  if (cell.walls.right && localX > cellSize - wt) return true;

  return false;
}

/**
 * Calculate progress through the maze as a percentage.
 * Simple version: distance from start to current position vs total maze diagonal.
 */
export function mazeProgress(
  currentRow: number,
  currentCol: number,
  totalRows: number,
  totalCols: number
): number {
  const maxDist = Math.sqrt((totalRows - 1) ** 2 + (totalCols - 1) ** 2);
  if (maxDist === 0) return 0;
  const currentDist = Math.sqrt(currentRow ** 2 + currentCol ** 2);
  return Math.round((currentDist / maxDist) * 100);
}
