import { useRef, useState, useEffect, useCallback } from 'react';
import { SliderProps, ArrowDirection, FallingArrow } from '../../types';

const DIRECTIONS: ArrowDirection[] = ['left', 'down', 'up', 'right'];
const ARROW_GLYPHS: Record<ArrowDirection, string> = { left: '←', down: '↓', up: '↑', right: '→' };
const LANE_COLORS: Record<ArrowDirection, string> = {
  left: '#EF4444', down: '#3B82F6', up: '#22C55E', right: '#EAB308',
};
const KEY_MAP: Record<string, ArrowDirection> = {
  ArrowLeft: 'left', ArrowDown: 'down', ArrowUp: 'up', ArrowRight: 'right',
};
const HIT_WINDOW = 0.15; // how close to target line (0-1 scale) counts as hit
const TARGET_Y = 0.85;
const ARROW_SPEED = 0.4; // units per second
const SPAWN_INTERVAL = 800; // ms between arrows

export function RhythmSlider({ volume, onVolumeChange }: SliderProps) {
  const [playing, setPlaying] = useState(false);
  const [arrows, setArrows] = useState<FallingArrow[]>([]);
  const [flash, setFlash] = useState<{ dir: ArrowDirection; type: 'hit' | 'miss' } | null>(null);
  const arrowsRef = useRef<FallingArrow[]>([]);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const nextIdRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const volumeRef = useRef(volume);
  const gameTimerRef = useRef(0);
  volumeRef.current = volume;

  const spawnArrow = useCallback(() => {
    const dir = DIRECTIONS[Math.floor(Math.random() * 4)];
    const arrow: FallingArrow = {
      id: nextIdRef.current++,
      direction: dir,
      y: 0,
      speed: ARROW_SPEED,
      hit: false,
      missed: false,
    };
    arrowsRef.current = [...arrowsRef.current, arrow];
  }, []);

  const animate = useCallback((timestamp: number) => {
    if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
    const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1);
    lastTimeRef.current = timestamp;

    gameTimerRef.current += dt;
    if (gameTimerRef.current > 30) {
      setPlaying(false);
      arrowsRef.current = [];
      setArrows([]);
      return;
    }

    // Move arrows
    const updated = arrowsRef.current
      .map(a => ({ ...a, y: a.y + a.speed * dt }))
      .map(a => {
        if (!a.missed && !a.hit && a.y > TARGET_Y + HIT_WINDOW) {
          // Missed
          const newVol = Math.max(0, volumeRef.current - 5);
          onVolumeChange(newVol);
          volumeRef.current = newVol;
          setFlash({ dir: a.direction, type: 'miss' });
          setTimeout(() => setFlash(null), 150);
          return { ...a, missed: true };
        }
        return a;
      })
      .filter(a => a.y < 1.2); // Remove off-screen

    arrowsRef.current = updated;
    setArrows([...updated]);
    rafRef.current = requestAnimationFrame(animate);
  }, [onVolumeChange]);

  const startGame = useCallback(() => {
    arrowsRef.current = [];
    setArrows([]);
    lastTimeRef.current = 0;
    gameTimerRef.current = 0;
    setPlaying(true);

    spawnTimerRef.current = window.setInterval(spawnArrow, SPAWN_INTERVAL);
    rafRef.current = requestAnimationFrame(animate);
  }, [animate, spawnArrow]);

  // Key handler
  useEffect(() => {
    if (!playing) return;
    const handler = (e: KeyboardEvent) => {
      const dir = KEY_MAP[e.key];
      if (!dir) return;
      e.preventDefault();

      // Find closest unhit arrow in this lane near the target line
      const candidates = arrowsRef.current
        .filter(a => a.direction === dir && !a.hit && !a.missed)
        .filter(a => Math.abs(a.y - TARGET_Y) < HIT_WINDOW);

      if (candidates.length > 0) {
        // Hit!
        const best = candidates.reduce((a, b) =>
          Math.abs(a.y - TARGET_Y) < Math.abs(b.y - TARGET_Y) ? a : b
        );
        arrowsRef.current = arrowsRef.current.map(a =>
          a.id === best.id ? { ...a, hit: true } : a
        );
        const newVol = Math.min(100, volumeRef.current + 5);
        onVolumeChange(newVol);
        volumeRef.current = newVol;
        setFlash({ dir, type: 'hit' });
        setTimeout(() => setFlash(null), 150);
      }
    };

    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [playing, onVolumeChange]);

  // Cleanup
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      clearInterval(spawnTimerRef.current);
    };
  }, []);

  // Stop spawning when game ends
  useEffect(() => {
    if (!playing) {
      clearInterval(spawnTimerRef.current);
    }
  }, [playing]);

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-between p-3 rounded select-none"
      style={{ backgroundColor: '#111827', minHeight: '280px' }}
    >
      {/* Play area */}
      <div className="relative w-full flex-1" style={{ maxHeight: '220px' }}>
        {/* Lanes */}
        <div className="absolute inset-0 flex justify-center gap-1">
          {DIRECTIONS.map(dir => (
            <div
              key={dir}
              className="relative flex-1 max-w-[50px]"
              style={{
                backgroundColor: 'rgba(255,255,255,0.03)',
                borderLeft: '1px solid rgba(255,255,255,0.05)',
                borderRight: '1px solid rgba(255,255,255,0.05)',
              }}
            >
              {/* Target zone */}
              <div
                className="absolute w-full flex items-center justify-center"
                style={{
                  top: `${TARGET_Y * 100}%`,
                  height: '28px',
                  transform: 'translateY(-50%)',
                  backgroundColor: flash?.dir === dir
                    ? flash.type === 'hit' ? 'rgba(34,197,94,0.4)' : 'rgba(239,68,68,0.4)'
                    : 'rgba(255,255,255,0.08)',
                  borderTop: `2px solid ${LANE_COLORS[dir]}`,
                  borderBottom: `2px solid ${LANE_COLORS[dir]}`,
                }}
              >
                <span style={{ color: LANE_COLORS[dir], opacity: 0.5, fontSize: '18px', fontWeight: 'bold' }}>
                  {ARROW_GLYPHS[dir]}
                </span>
              </div>

              {/* Falling arrows in this lane */}
              {arrows
                .filter(a => a.direction === dir && !a.hit)
                .map(a => (
                  <div
                    key={a.id}
                    className="absolute w-full flex items-center justify-center"
                    style={{
                      top: `${a.y * 100}%`,
                      transform: 'translateY(-50%)',
                      fontSize: '22px',
                      fontWeight: 'bold',
                      color: a.missed ? '#666' : LANE_COLORS[dir],
                      textShadow: a.missed ? 'none' : `0 0 8px ${LANE_COLORS[dir]}`,
                    }}
                  >
                    {ARROW_GLYPHS[dir]}
                  </div>
                ))}
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="flex flex-col items-center gap-2 mt-2">
        <div className="flex gap-3 text-xs font-mono" style={{ color: 'rgba(255,255,255,0.5)' }}>
          <span>← ↓ ↑ →</span>
          {playing && <span>{Math.max(0, Math.ceil(30 - gameTimerRef.current))}s</span>}
        </div>
        {!playing && (
          <button
            onClick={startGame}
            className="px-5 py-1.5 font-bold text-sm rounded"
            style={{
              backgroundColor: '#7C3AED',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            {volume > 0 ? 'Play Again' : 'Start'}
          </button>
        )}
      </div>
    </div>
  );
}
