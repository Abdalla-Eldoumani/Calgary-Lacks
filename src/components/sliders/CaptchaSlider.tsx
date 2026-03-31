import { useState, useCallback, useMemo } from 'react';
import { SliderProps } from '../../types';

function randomColor(): string {
  const h = Math.floor(Math.random() * 360);
  const s = 40 + Math.floor(Math.random() * 40);
  const l = 30 + Math.floor(Math.random() * 40);
  return `hsl(${h}, ${s}%, ${l}%)`;
}

function generateSquare(): string {
  const type = Math.random();
  if (type < 0.33) {
    return `linear-gradient(${Math.floor(Math.random() * 360)}deg, ${randomColor()}, ${randomColor()})`;
  } else if (type < 0.66) {
    return `radial-gradient(circle at ${30 + Math.random() * 40}% ${30 + Math.random() * 40}%, ${randomColor()}, ${randomColor()})`;
  }
  return randomColor();
}

const FAILURE_MESSAGES = [
  'Incorrect. Please try again.',
  'Still incorrect. Look more carefully.',
  '', // 3rd failure handled separately
];

export function CaptchaSlider({ onVolumeChange }: SliderProps) {
  const [targetVolume, setTargetVolume] = useState(() => Math.floor(Math.random() * 101));
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [attempts, setAttempts] = useState(0);
  const [message, setMessage] = useState('');
  const [forced, setForced] = useState(false);
  const [squares, setSquares] = useState(() => Array.from({ length: 9 }, generateSquare));

  const toggleSquare = useCallback((idx: number) => {
    if (forced) return;
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  }, [forced]);

  const handleVerify = useCallback(() => {
    const attempt = attempts + 1;
    setAttempts(attempt);

    if (attempt >= 3) {
      const randomVol = Math.floor(Math.random() * 101);
      onVolumeChange(randomVol);
      setMessage(`Verification failed. Volume has been set to ${randomVol}% for your convenience.`);
      setForced(true);
    } else {
      setMessage(FAILURE_MESSAGES[attempt - 1]);
      setSelected(new Set());
    }
  }, [attempts, onVolumeChange]);

  const handleNewCaptcha = useCallback(() => {
    setTargetVolume(Math.floor(Math.random() * 101));
    setSquares(Array.from({ length: 9 }, generateSquare));
    setSelected(new Set());
    setAttempts(0);
    setMessage('');
    setForced(false);
  }, []);

  const gridKey = useMemo(() => squares.join(','), [squares]);

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-3 p-4"
      style={{ fontFamily: "'DM Sans', sans-serif" }}
    >
      {/* CAPTCHA header */}
      <div
        className="w-full max-w-[240px] p-3 rounded-t"
        style={{ backgroundColor: '#4285F4', color: '#fff' }}
      >
        <p className="text-xs font-medium leading-snug">
          Select all images containing volume level {targetVolume}%
        </p>
      </div>

      {/* Grid */}
      <div
        key={gridKey}
        className="grid grid-cols-3 gap-0.5 w-full max-w-[240px]"
        style={{ backgroundColor: '#ddd' }}
      >
        {squares.map((bg, i) => (
          <div
            key={i}
            onClick={() => toggleSquare(i)}
            className="aspect-square cursor-pointer relative"
            style={{ background: bg }}
          >
            {selected.has(i) && (
              <div
                className="absolute inset-0 flex items-center justify-center"
                style={{
                  border: '3px solid #4285F4',
                  backgroundColor: 'rgba(66, 133, 244, 0.2)',
                }}
              >
                <span className="text-white text-lg font-bold drop-shadow">✓</span>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Message */}
      {message && (
        <p className="text-xs text-center max-w-[240px]"
          style={{ color: forced ? 'var(--museum-accent)' : '#DC2626' }}
        >
          {message}
        </p>
      )}

      {/* Buttons */}
      <div className="flex gap-2">
        {!forced ? (
          <button
            onClick={handleVerify}
            disabled={selected.size === 0}
            className="px-4 py-1.5 text-sm font-medium rounded"
            style={{
              backgroundColor: selected.size > 0 ? '#4285F4' : '#a0c4ff',
              color: '#fff',
              border: 'none',
              cursor: selected.size > 0 ? 'pointer' : 'not-allowed',
            }}
          >
            Verify
          </button>
        ) : (
          <button
            onClick={handleNewCaptcha}
            className="px-4 py-1.5 text-sm font-medium rounded"
            style={{
              backgroundColor: '#4285F4',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
            }}
          >
            New Captcha
          </button>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 mt-1">
        <div
          className="w-5 h-5 rounded border flex items-center justify-center"
          style={{ borderColor: '#ccc', backgroundColor: '#fafafa' }}
        >
          {forced && <span className="text-xs">✓</span>}
        </div>
        <span className="text-xs" style={{ color: 'var(--museum-text-muted)' }}>
          I'm not a robot
        </span>
      </div>
    </div>
  );
}
