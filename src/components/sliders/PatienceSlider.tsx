import { useState, useRef, useCallback, useEffect } from 'react';
import { SliderProps } from '../../types';

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function PatienceSlider({ volume, onVolumeChange }: SliderProps) {
  const [dragging, setDragging] = useState(false);
  const [rushMode, setRushMode] = useState(false);
  const [dragTime, setDragTime] = useState(0);
  const directionRef = useRef<'up' | 'down'>('up');
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  // unrounded, because one frame adds far less than the 0.1 we show
  const volumeRef = useRef(volume);
  const dragTimeRef = useRef(0);

  const tick = useCallback((timestamp: number) => {
    if (lastTimeRef.current === 0) {
      lastTimeRef.current = timestamp;
    }
    const dt = (timestamp - lastTimeRef.current) / 1000;
    lastTimeRef.current = timestamp;

    // Rush mode is a lie — it's actually slower
    const speed = rushMode ? 0.05 : 0.1;
    const delta = directionRef.current === 'up' ? speed * dt : -speed * dt;
    volumeRef.current = Math.max(0, Math.min(100, volumeRef.current + delta));
    onVolumeChange(Math.round(volumeRef.current * 10) / 10);

    dragTimeRef.current += dt;
    setDragTime(dragTimeRef.current);

    rafRef.current = requestAnimationFrame(tick);
  }, [rushMode, onVolumeChange]);

  const handleMouseDown = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const thumbX = (volumeRef.current / 100) * rect.width;
    directionRef.current = clickX > thumbX ? 'up' : 'down';

    setDragging(true);
    lastTimeRef.current = 0;
    rafRef.current = requestAnimationFrame(tick);
  }, [tick]);

  const handleMouseUp = useCallback(() => {
    setDragging(false);
    cancelAnimationFrame(rafRef.current);
  }, []);

  // Global mouseup listener so releasing outside the slider still stops
  useEffect(() => {
    if (dragging) {
      window.addEventListener('mouseup', handleMouseUp);
      return () => window.removeEventListener('mouseup', handleMouseUp);
    }
  }, [dragging, handleMouseUp]);

  // Cleanup on unmount
  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const pct = volume;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-6 p-6">
      {/* The pristine slider */}
      <div className="w-full max-w-sm">
        <div
          className="relative h-10 cursor-pointer select-none"
          onMouseDown={handleMouseDown}
        >
          {/* Track background */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-full h-2 rounded-full"
            style={{ backgroundColor: '#E5E7EB' }}
          />
          {/* Track fill */}
          <div
            className="absolute top-1/2 -translate-y-1/2 h-2 rounded-full transition-none"
            style={{
              width: `${pct}%`,
              background: 'linear-gradient(90deg, #3B82F6, #6366F1)',
            }}
          />
          {/* Thumb */}
          <div
            className="absolute top-1/2 -translate-y-1/2 w-5 h-5 rounded-full shadow-md transition-none"
            style={{
              left: `calc(${pct}% - 10px)`,
              background: '#fff',
              border: '2px solid #6366F1',
              boxShadow: dragging ? '0 0 0 4px rgba(99, 102, 241, 0.2)' : '0 1px 3px rgba(0,0,0,0.2)',
            }}
          />
        </div>
      </div>

      {/* Timer */}
      <div className="text-center">
        <p className="font-mono text-2xl font-semibold" style={{ color: 'var(--museum-text)' }}>
          {formatTime(dragTime)}
        </p>
        <p className="text-xs mt-1" style={{ color: 'var(--museum-text-muted)' }}>
          {dragging ? 'Hold steady...' : 'Click and hold to adjust'}
        </p>
      </div>

      {/* Rush mode toggle */}
      <button
        onClick={() => setRushMode(!rushMode)}
        className="px-4 py-1.5 text-xs font-medium rounded transition-all"
        style={{
          backgroundColor: rushMode ? '#6366F1' : 'transparent',
          color: rushMode ? '#fff' : 'var(--museum-text-muted)',
          border: `1px solid ${rushMode ? '#6366F1' : 'var(--museum-border)'}`,
          cursor: 'pointer',
        }}
      >
        {rushMode ? 'Rush Mode: ON (0.2%/sec)' : 'Rush Mode: OFF (0.1%/sec)'}
      </button>

      {/* Speed context */}
      <p className="text-xs" style={{ color: 'var(--museum-text-muted)' }}>
        {volume > 0 && !dragging
          ? `Time to reach ${Math.round(volume)}%: ${formatTime(volume / (rushMode ? 0.2 : 0.1))}`
          : `Time to reach 100%: ${rushMode ? '8:20' : '16:40'}`}
      </p>
    </div>
  );
}
