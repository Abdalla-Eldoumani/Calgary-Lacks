import { useRef, useState, useEffect, useCallback } from 'react';
import { SliderProps } from '../../types';
import { MazeCell } from '../../types';
import { generateMaze, isOnWall, mazeProgress } from '../../utils/maze';

const ROWS = 8;
const COLS = 8;
const WALL_THICKNESS = 3;
const WALL_COLOR = '#1A1A1A';
const PATH_COLOR = '#E5E7EB';
const PLAYER_COLOR = '#EF4444';
const TRAIL_COLOR = '#4ADE80';

function setupCanvas(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; cellSize: number } | null {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.scale(dpr, dpr);
  const cellSize = rect.width / COLS;
  return { ctx, cellSize };
}

function drawMaze(
  ctx: CanvasRenderingContext2D,
  grid: MazeCell[][],
  cellSize: number,
  size: number,
  playerPos: { x: number; y: number } | null,
  trail: Array<{ x: number; y: number }>,
  flash: boolean
) {
  // Background
  ctx.fillStyle = flash ? '#FCA5A5' : PATH_COLOR;
  ctx.fillRect(0, 0, size, size);

  // Trail
  if (trail.length > 1) {
    ctx.beginPath();
    ctx.moveTo(trail[0].x, trail[0].y);
    for (let i = 1; i < trail.length; i++) {
      ctx.lineTo(trail[i].x, trail[i].y);
    }
    ctx.strokeStyle = TRAIL_COLOR;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  }

  // Walls
  ctx.strokeStyle = WALL_COLOR;
  ctx.lineWidth = WALL_THICKNESS;
  ctx.lineCap = 'round';

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const cell = grid[r][c];
      const x = c * cellSize;
      const y = r * cellSize;

      if (cell.walls.top) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + cellSize, y);
        ctx.stroke();
      }
      if (cell.walls.right) {
        ctx.beginPath();
        ctx.moveTo(x + cellSize, y);
        ctx.lineTo(x + cellSize, y + cellSize);
        ctx.stroke();
      }
      if (cell.walls.bottom) {
        ctx.beginPath();
        ctx.moveTo(x, y + cellSize);
        ctx.lineTo(x + cellSize, y + cellSize);
        ctx.stroke();
      }
      if (cell.walls.left) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + cellSize);
        ctx.stroke();
      }
    }
  }

  // Start marker
  const startX = cellSize / 2;
  const startY = cellSize / 2;
  ctx.fillStyle = '#3B82F6';
  ctx.beginPath();
  ctx.arc(startX, startY, 5, 0, Math.PI * 2);
  ctx.fill();

  // End marker
  const endX = (COLS - 0.5) * cellSize;
  const endY = (ROWS - 0.5) * cellSize;
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(endX, endY, 5, 0, Math.PI * 2);
  ctx.fill();

  // Player
  if (playerPos) {
    ctx.fillStyle = PLAYER_COLOR;
    ctx.beginPath();
    ctx.arc(playerPos.x, playerPos.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function MazeSlider({ onVolumeChange }: SliderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [grid, setGrid] = useState(() => generateMaze(ROWS, COLS));
  const [dragging, setDragging] = useState(false);
  const [trollMsg, setTrollMsg] = useState('');
  const hasBeenTrolledRef = useRef(false);
  const playerPosRef = useRef<{ x: number; y: number } | null>(null);
  const trailRef = useRef<Array<{ x: number; y: number }>>([]);
  const flashRef = useRef(false);
  const flashTimerRef = useRef(0);
  const gridRef = useRef(grid);
  gridRef.current = grid;

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const result = setupCanvas(canvas);
    if (!result) return;
    const { ctx, cellSize } = result;
    const size = canvas.getBoundingClientRect().width;
    drawMaze(ctx, gridRef.current, cellSize, size, playerPosRef.current, trailRef.current, flashRef.current);
  }, []);

  const resetPlayer = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const cellSize = canvas.getBoundingClientRect().width / COLS;
    playerPosRef.current = { x: cellSize / 2, y: cellSize / 2 };
    trailRef.current = [{ x: cellSize / 2, y: cellSize / 2 }];
    onVolumeChange(0);

    // Flash red
    flashRef.current = true;
    redraw();
    clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      flashRef.current = false;
      redraw();
    }, 200);
  }, [onVolumeChange, redraw]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cellSize = rect.width / COLS;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Must start near the start cell
    const startX = cellSize / 2;
    const startY = cellSize / 2;
    const dist = Math.sqrt((x - startX) ** 2 + (y - startY) ** 2);
    if (dist > cellSize) return;

    playerPosRef.current = { x: startX, y: startY };
    trailRef.current = [{ x: startX, y: startY }];
    setDragging(true);
    onVolumeChange(0);
    redraw();
  }, [onVolumeChange, redraw]);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!dragging) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const cellSize = rect.width / COLS;
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (isOnWall(x, y, gridRef.current, cellSize, WALL_THICKNESS)) {
      resetPlayer();
      setDragging(false);
      return;
    }

    playerPosRef.current = { x, y };
    trailRef.current.push({ x, y });

    const col = Math.floor(x / cellSize);
    const row = Math.floor(y / cellSize);
    const progress = mazeProgress(row, col, ROWS, COLS);
    onVolumeChange(progress);

    // Troll: at 90%+, regenerate the maze
    if (progress >= 90 && !hasBeenTrolledRef.current) {
      hasBeenTrolledRef.current = true;
      setDragging(false);
      setTrollMsg('Maze expired. Generating new security maze...');
      onVolumeChange(0);
      setTimeout(() => {
        const newGrid = generateMaze(ROWS, COLS);
        setGrid(newGrid);
        gridRef.current = newGrid;
        playerPosRef.current = null;
        trailRef.current = [];
        setTrollMsg('');
        setTimeout(() => { hasBeenTrolledRef.current = false; }, 5000);
        setTimeout(redraw, 0);
      }, 2000);
      return;
    }

    redraw();
  }, [dragging, onVolumeChange, redraw, resetPlayer]);

  const handleMouseUp = useCallback(() => {
    setDragging(false);
  }, []);

  const handleNewMaze = useCallback(() => {
    const newGrid = generateMaze(ROWS, COLS);
    setGrid(newGrid);
    gridRef.current = newGrid;
    playerPosRef.current = null;
    trailRef.current = [];
    flashRef.current = false;
    onVolumeChange(0);
    setTimeout(redraw, 0);
  }, [onVolumeChange, redraw]);

  // Initial draw + redraw on grid change
  useEffect(() => {
    redraw();
  }, [redraw, grid]);

  // Cleanup
  useEffect(() => {
    return () => clearTimeout(flashTimerRef.current);
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 relative">
      {trollMsg && (
        <div className="absolute inset-0 flex items-center justify-center z-10"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}>
          <p className="text-sm font-bold px-4 text-center"
            style={{ color: '#FFFF00', fontFamily: "'Comic Neue', cursive" }}>{trollMsg}</p>
        </div>
      )}
      <canvas
        ref={canvasRef}
        className="cursor-crosshair"
        style={{ width: '256px', height: '256px', borderRadius: '2px' }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      />
      <button
        onClick={handleNewMaze}
        className="text-xs px-3 py-1 rounded"
        style={{
          color: 'var(--museum-text-muted)',
          border: '1px solid var(--museum-border)',
          cursor: 'pointer',
          backgroundColor: 'transparent',
        }}
      >
        New Maze
      </button>
    </div>
  );
}
