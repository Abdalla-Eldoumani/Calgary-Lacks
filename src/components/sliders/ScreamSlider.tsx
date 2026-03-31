import { useEffect, useState, useCallback } from 'react';
import { SliderProps } from '../../types';
import { useMicrophone } from '../../hooks/useMicrophone';

function getLevelText(level: number): string {
  if (level < 5) return "I can't hear you...";
  if (level < 20) return 'Speak up.';
  if (level < 40) return 'Getting there.';
  if (level < 60) return 'Now we\'re talking.';
  if (level < 80) return 'Louder!';
  return 'THAT\'S THE SPIRIT';
}

function getLevelColor(level: number): string {
  if (level < 20) return '#6B7280';
  if (level < 40) return '#3B82F6';
  if (level < 60) return '#F59E0B';
  if (level < 80) return '#F97316';
  return '#EF4444';
}

export function ScreamSlider({ onVolumeChange, audioContext }: SliderProps) {
  const { start, stop, level, permissionState, error } = useMicrophone(audioContext ?? null);
  const [listening, setListening] = useState(false);

  const handleStart = useCallback(() => {
    start();
    setListening(true);
  }, [start]);

  const handleStop = useCallback(() => {
    stop();
    setListening(false);
  }, [stop]);

  // Pipe mic level to volume
  useEffect(() => {
    if (listening && permissionState === 'granted') {
      onVolumeChange(level);
    }
  }, [level, listening, permissionState, onVolumeChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => { stop(); };
  }, [stop]);

  if (permissionState === 'denied') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-5xl">🤐</p>
        <p className="text-sm" style={{ color: 'var(--museum-accent)' }}>
          {error}
        </p>
        <p className="text-xs" style={{ color: 'var(--museum-text-muted)' }}>
          Check your browser settings to re-enable microphone access.
        </p>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-5 p-4">
      {/* VU meter */}
      <div className="w-full max-w-xs">
        <div
          className="w-full h-8 rounded overflow-hidden"
          style={{ backgroundColor: '#1A1A1A' }}
        >
          <div
            className="h-full transition-all duration-75 rounded"
            style={{
              width: `${level}%`,
              backgroundColor: getLevelColor(level),
              boxShadow: level > 60 ? `0 0 12px ${getLevelColor(level)}` : 'none',
            }}
          />
        </div>
        {/* Tick marks */}
        <div className="flex justify-between mt-1 text-xs font-mono" style={{ color: 'var(--museum-text-muted)' }}>
          <span>0</span>
          <span>25</span>
          <span>50</span>
          <span>75</span>
          <span>100</span>
        </div>
      </div>

      {/* Level feedback text */}
      <p
        className="text-lg font-bold text-center transition-all duration-150"
        style={{ color: getLevelColor(level), minHeight: '1.75rem' }}
      >
        {listening ? getLevelText(level) : ''}
      </p>

      {/* Mic icon + level readout */}
      <p className="text-4xl">{listening ? '🎤' : '🎙️'}</p>

      {/* Start/Stop button */}
      {!listening ? (
        <button
          onClick={handleStart}
          className="px-6 py-2 font-semibold text-sm rounded transition-all hover:scale-105"
          style={{
            backgroundColor: 'var(--museum-accent)',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          Start Listening
        </button>
      ) : (
        <button
          onClick={handleStop}
          className="px-6 py-2 font-semibold text-sm rounded transition-all hover:scale-105"
          style={{
            backgroundColor: '#374151',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
          }}
        >
          Stop
        </button>
      )}
    </div>
  );
}
