import { useState, useRef, useCallback } from 'react';
import { SliderProps } from '../../types';

function getMessage(changeCount: number, jump: number, rapid: boolean): string {
  if (rapid) return 'Please slow down. Take a breath. The volume will still be here.';
  if (jump > 20) return "Whoa. That's a big change. Do you want to talk about what's really going on?";
  if (changeCount <= 2) return `Are you sure? You just changed the volume...`;
  if (changeCount <= 5) return `You've changed the volume ${changeCount} times now. Maybe the problem isn't the volume.`;
  if (changeCount <= 8) return "I'm starting to worry about you.";
  if (changeCount <= 11) return "This isn't healthy volume adjustment behavior.";
  return "I've contacted your emergency volume contact.";
}

export function EmotionalSupportSlider({ volume, onVolumeChange }: SliderProps) {
  const [showPopup, setShowPopup] = useState(false);
  const [popupMessage, setPopupMessage] = useState('');
  const changeCountRef = useRef(0);
  const lastChangeTimeRef = useRef(0);
  const previousVolumeRef = useRef(volume);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = Number(e.target.value);
    const now = Date.now();
    const jump = Math.abs(newVol - previousVolumeRef.current);
    const rapid = now - lastChangeTimeRef.current < 1000 && changeCountRef.current > 0;

    changeCountRef.current++;
    lastChangeTimeRef.current = now;

    const msg = getMessage(changeCountRef.current, jump, rapid);
    setPopupMessage(msg);
    setShowPopup(true);

    previousVolumeRef.current = volume;
    onVolumeChange(newVol);
  }, [volume, onVolumeChange]);

  const handleOk = useCallback(() => {
    setShowPopup(false);
  }, []);

  const handleSorry = useCallback(() => {
    onVolumeChange(previousVolumeRef.current);
    setShowPopup(false);
  }, [onVolumeChange]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-6 relative">
      {/* A perfectly normal slider */}
      <div className="w-full max-w-xs">
        <input
          type="range"
          min={0}
          max={100}
          value={volume}
          onChange={handleChange}
          className="w-full h-2 rounded-lg appearance-none cursor-pointer"
          style={{
            accentColor: '#6366F1',
          }}
        />
      </div>

      <p className="text-xs" style={{ color: 'var(--museum-text-muted)' }}>
        Changes made: {changeCountRef.current}
      </p>

      {/* The guilt popup */}
      {showPopup && (
        <div className="absolute inset-0 flex items-center justify-center z-10"
          style={{ backgroundColor: 'rgba(0,0,0,0.3)' }}
        >
          <div
            className="mx-4 p-5 rounded shadow-xl max-w-xs text-center"
            style={{
              backgroundColor: '#fff',
              border: '1px solid var(--museum-border)',
            }}
          >
            <p className="text-2xl mb-3">
              {changeCountRef.current > 8 ? '😰' : changeCountRef.current > 5 ? '😟' : '🤔'}
            </p>
            <p className="text-sm mb-4" style={{ color: 'var(--museum-text)', lineHeight: 1.5 }}>
              {popupMessage}
            </p>
            <div className="flex gap-3 justify-center">
              <button
                onClick={handleOk}
                className="px-4 py-1.5 text-sm font-medium rounded"
                style={{
                  backgroundColor: '#6366F1',
                  color: '#fff',
                  border: 'none',
                  cursor: 'pointer',
                }}
              >
                OK
              </button>
              <button
                onClick={handleSorry}
                className="px-4 py-1.5 text-sm font-medium rounded"
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--museum-text-muted)',
                  border: '1px solid var(--museum-border)',
                  cursor: 'pointer',
                }}
              >
                I'm sorry
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
