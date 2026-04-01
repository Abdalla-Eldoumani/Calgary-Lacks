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
const BASE_HIT_WINDOW = 0.15;
const TARGET_Y = 0.85;
const BASE_ARROW_SPEED = 0.4;
const BASE_SPAWN_INTERVAL = 800;

export function RhythmSlider({ volume, onVolumeChange }: SliderProps) {
  const [playing, setPlaying] = useState(false);
  const [arrows, setArrows] = useState<FallingArrow[]>([]);
  const [flash, setFlash] = useState<{ dir: ArrowDirection; type: 'hit' | 'miss' | 'trap' } | null>(null);
  const [combo, setCombo] = useState(0);
  const [comboBroken, setComboBroken] = useState(false);
  const arrowsRef = useRef<FallingArrow[]>([]);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const nextIdRef = useRef(0);
  const spawnTimerRef = useRef(0);
  const volumeRef = useRef(volume);
  const gameTimerRef = useRef(0);
  const hitWindowRef = useRef(BASE_HIT_WINDOW);
  const tempoRef = useRef(1.0);
  const comboRef = useRef(0);
  const lastHitTimeRef = useRef(0);
  const decayIntervalRef = useRef(0);
  volumeRef.current = volume;

  const spawnArrow = useCallback(() => {
    const dir = DIRECTIONS[Math.floor(Math.random() * 4)];
    const isTrap = Math.random() < 0.25;
    const arrow: FallingArrow = {
      id: nextIdRef.current++,
      direction: dir,
      y: 0,
      speed: BASE_ARROW_SPEED * tempoRef.current,
      hit: false,
      missed: false,
      isTrap,
    };
    arrowsRef.current = [...arrowsRef.current, arrow];
  }, []);

  const animate = useCallback((timestamp: number) => {
    if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
    const dt = Math.min((timestamp - lastTimeRef.current) / 1000, 0.1);
    lastTimeRef.current = timestamp;

    gameTimerRef.current += dt;

    // Tempo acceleration: +15% every 5 seconds
    tempoRef.current = 1.0 + Math.floor(gameTimerRef.current / 5) * 0.15;

    if (gameTimerRef.current > 30) {
      setPlaying(false);
      arrowsRef.current = [];
      setArrows([]);
      return;
    }

    // Move arrows with current tempo
    const updated = arrowsRef.current
      .map(a => ({ ...a, y: a.y + BASE_ARROW_SPEED * tempoRef.current * dt }))
      .map(a => {
        if (!a.missed && !a.hit && a.y > TARGET_Y + hitWindowRef.current) {
          if (a.isTrap) {
            // Missed a trap — no penalty (correct behavior)
            return { ...a, missed: true };
          }
          // Missed a real arrow
          const newVol = Math.max(0, volumeRef.current - 5);
          onVolumeChange(newVol);
          volumeRef.current = newVol;
          setFlash({ dir: a.direction, type: 'miss' });
          setTimeout(() => setFlash(null), 150);
          comboRef.current = 0;
          setCombo(0);
          return { ...a, missed: true };
        }
        return a;
      })
      .filter(a => a.y < 1.2);

    arrowsRef.current = updated;
    setArrows([...updated]);
    rafRef.current = requestAnimationFrame(animate);
  }, [onVolumeChange]);

  const startGame = useCallback(() => {
    arrowsRef.current = [];
    setArrows([]);
    lastTimeRef.current = 0;
    gameTimerRef.current = 0;
    hitWindowRef.current = BASE_HIT_WINDOW;
    tempoRef.current = 1.0;
    comboRef.current = 0;
    lastHitTimeRef.current = 0;
    setCombo(0);
    setComboBroken(false);
    setPlaying(true);

    spawnTimerRef.current = window.setInterval(() => {
      // Spawn interval decreases with tempo
      spawnArrow();
    }, BASE_SPAWN_INTERVAL);

    // Also set up accelerating spawn — replace interval every 5s
    const respawnInterval = window.setInterval(() => {
      clearInterval(spawnTimerRef.current);
      const newInterval = Math.max(300, BASE_SPAWN_INTERVAL / tempoRef.current);
      spawnTimerRef.current = window.setInterval(spawnArrow, newInterval);
    }, 5000);

    // Volume decay: -1/sec if no hit for 2s
    decayIntervalRef.current = window.setInterval(() => {
      const now = performance.now();
      if (lastHitTimeRef.current > 0 && now - lastHitTimeRef.current > 2000) {
        const newVol = Math.max(0, volumeRef.current - 1);
        if (newVol !== volumeRef.current) {
          onVolumeChange(newVol);
          volumeRef.current = newVol;
        }
      }
    }, 1000);

    rafRef.current = requestAnimationFrame(animate);

    // Store for cleanup
    (window as any).__rhythmRespawn = respawnInterval;
  }, [animate, spawnArrow, onVolumeChange]);

  // Key handler
  useEffect(() => {
    if (!playing) return;
    const handler = (e: KeyboardEvent) => {
      const dir = KEY_MAP[e.key];
      if (!dir) return;
      e.preventDefault();

      const candidates = arrowsRef.current
        .filter(a => a.direction === dir && !a.hit && !a.missed)
        .filter(a => Math.abs(a.y - TARGET_Y) < hitWindowRef.current);

      if (candidates.length > 0) {
        const best = candidates.reduce((a, b) =>
          Math.abs(a.y - TARGET_Y) < Math.abs(b.y - TARGET_Y) ? a : b
        );

        arrowsRef.current = arrowsRef.current.map(a =>
          a.id === best.id ? { ...a, hit: true } : a
        );

        if (best.isTrap) {
          // Hit a trap — PUNISHMENT
          const newVol = Math.max(0, volumeRef.current - 10);
          onVolumeChange(newVol);
          volumeRef.current = newVol;
          setFlash({ dir, type: 'trap' });
          setTimeout(() => setFlash(null), 150);
          comboRef.current = 0;
          setCombo(0);
        } else {
          // Real hit — shrink window
          hitWindowRef.current *= 0.88;
          const newVol = Math.min(100, volumeRef.current + 5);
          onVolumeChange(newVol);
          volumeRef.current = newVol;
          lastHitTimeRef.current = performance.now();
          setFlash({ dir, type: 'hit' });
          setTimeout(() => setFlash(null), 150);

          comboRef.current++;
          setCombo(comboRef.current);

          // Combo 10 punishment
          if (comboRef.current >= 10) {
            const punishVol = Math.max(0, volumeRef.current - 15);
            onVolumeChange(punishVol);
            volumeRef.current = punishVol;
            comboRef.current = 0;
            setCombo(0);
            setComboBroken(true);
            setTimeout(() => setComboBroken(false), 1500);
          }
        }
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
      clearInterval(decayIntervalRef.current);
      clearInterval((window as any).__rhythmRespawn);
    };
  }, []);

  useEffect(() => {
    if (!playing) {
      clearInterval(spawnTimerRef.current);
      clearInterval(decayIntervalRef.current);
      clearInterval((window as any).__rhythmRespawn);
    }
  }, [playing]);

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-between p-3 rounded select-none"
      style={{ backgroundColor: '#111827', minHeight: '280px' }}
    >
      {/* Combo broken overlay */}
      {comboBroken && (
        <div className="absolute inset-0 flex items-center justify-center z-10"
          style={{ backgroundColor: 'rgba(239,68,68,0.3)' }}
        >
          <p className="text-2xl font-bold" style={{
            color: '#FF0000',
            textShadow: '0 0 20px #FF0000',
            fontFamily: "'Comic Neue', cursive",
          }}>
            COMBO BROKEN! -15%
          </p>
        </div>
      )}

      {/* Play area */}
      <div className="relative w-full flex-1" style={{ maxHeight: '220px' }}>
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
                    ? flash.type === 'hit' ? 'rgba(34,197,94,0.4)'
                      : flash.type === 'trap' ? 'rgba(255,0,255,0.4)'
                      : 'rgba(239,68,68,0.4)'
                    : 'rgba(255,255,255,0.08)',
                  borderTop: `2px solid ${LANE_COLORS[dir]}`,
                  borderBottom: `2px solid ${LANE_COLORS[dir]}`,
                }}
              >
                <span style={{ color: LANE_COLORS[dir], opacity: 0.5, fontSize: '18px', fontWeight: 'bold' }}>
                  {ARROW_GLYPHS[dir]}
                </span>
              </div>

              {/* Falling arrows */}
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
                      opacity: a.isTrap && !a.missed ? 0.7 : 1,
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
          {playing && (
            <>
              <span>{Math.max(0, Math.ceil(30 - gameTimerRef.current))}s</span>
              {combo > 0 && <span style={{ color: '#22C55E' }}>x{combo}</span>}
              <span style={{ color: '#EAB308' }}>{tempoRef.current.toFixed(1)}x</span>
            </>
          )}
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
