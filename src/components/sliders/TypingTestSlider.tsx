import { useState, useCallback, useRef, useEffect } from 'react';
import { SliderProps } from '../../types';

function shuffleDigits(): Record<string, string> {
  const digits = '0123456789'.split('');
  const shuffled = [...digits];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const mapping: Record<string, string> = {};
  for (let i = 0; i < digits.length; i++) {
    mapping[digits[i]] = shuffled[i];
  }
  return mapping;
}

export function TypingTestSlider({ onVolumeChange }: SliderProps) {
  const [keyMap, setKeyMap] = useState(() => shuffleDigits());
  const [input, setInput] = useState('');
  const [penalties, setPenalties] = useState(0);
  const [countdown, setCountdown] = useState(10);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [message, setMessage] = useState('');
  const timerRef = useRef(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const reset = useCallback(() => {
    setKeyMap(shuffleDigits());
    setInput('');
    setPenalties(0);
    setCountdown(10);
    setStarted(false);
    setFinished(false);
    setMessage('');
    clearInterval(timerRef.current);
  }, []);

  // Countdown timer
  useEffect(() => {
    if (started && !finished) {
      timerRef.current = window.setInterval(() => {
        setCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timerRef.current);
            setFinished(true);
            const randomVol = Math.floor(Math.random() * 101);
            onVolumeChange(randomVol);
            setMessage(`Time's up! Volume set to ${randomVol}%.`);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timerRef.current);
    }
  }, [started, finished, onVolumeChange]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent<HTMLInputElement>) => {
    if (finished || e.key === 'Tab') return;

    if (e.key === 'Backspace') {
      e.preventDefault();
      setPenalties(prev => prev + 1);
      setInput(prev => prev.slice(0, -1));
      if (!started) {
        setStarted(true);
      }
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const parsed = parseInt(input, 10);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 100) {
        const finalVol = Math.min(100, parsed + penalties * 10);
        onVolumeChange(finalVol);
        setFinished(true);
        clearInterval(timerRef.current);
        setMessage(
          penalties > 0
            ? `${parsed}% + ${penalties * 10}% penalty = ${finalVol}%`
            : `Volume set to ${finalVol}%.`
        );
      } else {
        setMessage('Enter a number 0-100.');
      }
      return;
    }

    // Only allow digits
    if (!/^[0-9]$/.test(e.key)) {
      e.preventDefault();
      return;
    }

    e.preventDefault();
    const mapped = keyMap[e.key] ?? e.key;
    if (input.length < 3) {
      const newInput = input + mapped;
      setInput(newInput);
      if (!started) setStarted(true);

      // Troll: re-scramble keyboard every 2 characters
      if (newInput.length % 2 === 0) {
        setKeyMap(shuffleDigits());
      }
    }
  }, [input, finished, keyMap, penalties, started, onVolumeChange]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
      {/* Countdown */}
      <div className="text-center">
        <span
          className="font-mono text-3xl font-bold"
          style={{
            color: countdown <= 3 ? '#EF4444' : countdown <= 6 ? '#EAB308' : 'var(--museum-text)',
          }}
        >
          {started && !finished ? countdown : '--'}
        </span>
      </div>

      {/* Input field */}
      <div className="flex items-center gap-2">
        <input
          ref={inputRef}
          type="text"
          value={input}
          readOnly
          className="w-24 text-center font-mono text-xl py-1 rounded"
          style={{
            border: '2px solid var(--museum-border)',
            backgroundColor: '#fff',
            color: 'var(--museum-text)',
          }}
          onKeyDown={handleKeyDown}
          placeholder="%"
        />
        {!finished && input.length > 0 && (
          <button
            onClick={() => {
              const fakeEvent = { key: 'Enter', preventDefault: () => {} } as React.KeyboardEvent<HTMLInputElement>;
              handleKeyDown(fakeEvent);
            }}
            className="px-3 py-1 text-sm font-medium rounded"
            style={{ backgroundColor: 'var(--museum-text)', color: '#fff', border: 'none', cursor: 'pointer' }}
          >
            Submit
          </button>
        )}
      </div>

      {/* Penalty counter */}
      {penalties > 0 && (
        <p className="text-xs font-mono" style={{ color: '#EF4444' }}>
          Penalties: +{penalties * 10}%
        </p>
      )}

      {/* Message */}
      {message && (
        <p className="text-sm font-medium text-center" style={{ color: 'var(--museum-accent)' }}>
          {message}
        </p>
      )}

      {/* Scrambled keyboard */}
      <div className="mt-1">
        <p className="text-xs mb-1 text-center" style={{ color: 'var(--museum-text-muted)' }}>
          Key mapping (physical → displayed):
        </p>
        <div className="flex flex-wrap gap-1 justify-center">
          {Object.entries(keyMap).map(([physical, mapped]) => (
            <div
              key={physical}
              className="flex flex-col items-center w-7 h-10 rounded justify-center"
              style={{
                backgroundColor: '#F3F4F6',
                border: '1px solid #D1D5DB',
                boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
              }}
            >
              <span className="text-xs font-mono font-bold" style={{ color: 'var(--museum-text)' }}>
                {mapped}
              </span>
              <span className="text-[8px] font-mono" style={{ color: '#9CA3AF' }}>
                {physical}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Reset */}
      {finished && (
        <button
          onClick={reset}
          className="text-xs px-3 py-1 rounded mt-1"
          style={{
            border: '1px solid var(--museum-border)',
            backgroundColor: 'transparent',
            color: 'var(--museum-text-muted)',
            cursor: 'pointer',
          }}
        >
          New Round
        </button>
      )}
    </div>
  );
}
