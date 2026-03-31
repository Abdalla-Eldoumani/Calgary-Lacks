import { useEffect, useState, useCallback, useRef } from 'react';
import { SliderProps } from '../../types';
import { useMicrophone } from '../../hooks/useMicrophone';

function getLevelText(level: number): string {
  if (level < 5) return "I can't hear you...";
  if (level < 20) return 'Speak up.';
  if (level < 40) return 'Getting there.';
  if (level < 60) return "Now we're talking.";
  if (level < 80) return 'LOUDER!';
  return "THAT'S THE SPIRIT";
}

export function ScreamSlider({ onVolumeChange, audioContext }: SliderProps) {
  const { start, stop, level, permissionState, error } = useMicrophone(audioContext ?? null);
  const [listening, setListening] = useState(false);
  const [calibrating, setCal] = useState(false);
  const calRef = useRef(false);
  const highRef = useRef(false);

  const handleStart = useCallback(() => { start(); setListening(true); }, [start]);
  const handleStop = useCallback(() => { stop(); setListening(false); }, [stop]);

  useEffect(() => {
    if (listening && permissionState === 'granted' && !calRef.current) {
      onVolumeChange(level);

      // Troll: after hitting 80+, "calibrate" mic and reset
      if (level >= 80 && !highRef.current) {
        highRef.current = true;
        setTimeout(() => {
          calRef.current = true;
          setCal(true);
          onVolumeChange(0);
          setTimeout(() => {
            calRef.current = false;
            setCal(false);
            highRef.current = false;
          }, 2500);
        }, 1500);
      }
    }
  }, [level, listening, permissionState, onVolumeChange]);

  useEffect(() => { return () => { stop(); }; }, [stop]);

  if (permissionState === 'denied') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-5xl">🤐</p>
        <p className="text-sm font-bold" style={{ color: '#FF0000' }}>{error}</p>
        <p className="text-xs" style={{ color: '#666' }}>Check browser settings to re-enable mic.</p>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-4 p-4"
      style={{
        background: `radial-gradient(circle, ${level > 50 ? '#FF000033' : '#33000011'}, transparent)`,
      }}
    >
      {calibrating && (
        <div className="absolute inset-0 flex items-center justify-center z-10"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
        >
          <div className="text-center">
            <p className="text-lg font-bold mb-2" style={{ color: '#FFFF00', fontFamily: "'Comic Neue', cursive" }}>
              Calibrating microphone...
            </p>
            <p className="text-sm" style={{ color: '#FF6600' }}>
              Please wait. Volume has been reset.
            </p>
          </div>
        </div>
      )}

      {/* VU meter */}
      <div className="w-full max-w-xs">
        <div className="w-full h-10 overflow-hidden" style={{ border: '3px solid #FF0000', background: '#000' }}>
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${level}%`,
              background: level > 60
                ? 'repeating-linear-gradient(90deg, #FF0000 0px, #FF0000 6px, #FF6600 6px, #FF6600 12px)'
                : 'repeating-linear-gradient(90deg, #00FF00 0px, #00FF00 6px, #003300 6px, #003300 12px)',
              boxShadow: level > 60 ? '0 0 20px #FF0000' : 'none',
            }}
          />
        </div>
      </div>

      <p
        className="text-lg font-bold text-center"
        style={{
          color: level > 60 ? '#FF0000' : level > 30 ? '#FF6600' : '#00FF00',
          fontFamily: "'Comic Neue', cursive",
          textShadow: level > 60 ? '0 0 10px #FF0000' : 'none',
          animation: level > 70 ? 'subtle-drift 0.2s ease-in-out infinite' : 'none',
        }}
      >
        {listening ? getLevelText(level) : ''}
      </p>

      <p className="text-4xl">{listening ? '🎤' : '🎙️'}</p>

      {!listening ? (
        <button
          onClick={handleStart}
          className="px-6 py-2 font-bold text-sm"
          style={{ backgroundColor: '#FF0000', color: '#FFFF00', border: '2px solid #FFFF00', cursor: 'pointer' }}
        >
          START LISTENING
        </button>
      ) : (
        <button
          onClick={handleStop}
          className="px-6 py-2 font-bold text-sm"
          style={{ backgroundColor: '#333', color: '#fff', border: '2px solid #666', cursor: 'pointer' }}
        >
          Stop
        </button>
      )}
    </div>
  );
}
