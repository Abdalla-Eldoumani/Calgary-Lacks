import { useState, useCallback, useRef } from 'react';
import { Gallery } from './components/Gallery';
import { useAudio } from './hooks/useAudio';

export default function App() {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [entered, setEntered] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dodgeCountRef = useRef(0);

  const { setVolume, toggleMute, isMuted } = useAudio(audioContext);

  const handleEnter = useCallback(() => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = ctx;
    setAudioContext(ctx);
    setEntered(true);
  }, []);

  // Button dodges the cursor a few times before letting you click
  const handleMouseEnter = useCallback(() => {
    if (dodgeCountRef.current < 3) {
      dodgeCountRef.current++;
      const btn = buttonRef.current;
      if (!btn) return;
      const x = (Math.random() - 0.5) * 400;
      const y = (Math.random() - 0.5) * 300;
      btn.style.transform = `translate(${x}px, ${y}px)`;
      btn.style.transition = 'transform 0.15s ease-out';
    }
  }, []);

  if (!entered) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center px-4"
        style={{ backgroundColor: 'var(--museum-bg)' }}
      >
        <h1
          className="text-5xl font-bold mb-4 text-center"
          style={{
            fontFamily: "'Bungee Shade', cursive",
            color: 'var(--museum-accent)',
            textShadow: '3px 3px 0 #FF6600, 6px 6px 0 #FFFF00',
          }}
        >
          The Museum of Auditory Suffering
        </h1>
        <p
          className="text-lg mb-8 text-center max-w-md"
          style={{
            fontFamily: "'Comic Neue', cursive",
            color: 'var(--museum-text-muted)',
          }}
        >
          A curated exhibition of fourteen hostile volume sliders.
          <br />
          Audio will play. You have been warned.
        </p>
        <div style={{ position: 'relative', width: '300px', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <button
            ref={buttonRef}
            onClick={handleEnter}
            onMouseEnter={handleMouseEnter}
            className="px-8 py-3 text-lg font-semibold transition-all duration-200"
            style={{
              fontFamily: "'Comic Neue', cursive",
              backgroundColor: 'var(--museum-accent)',
              color: '#FFFF00',
              border: '3px dashed #FF6600',
              cursor: 'pointer',
              borderRadius: '0',
              boxShadow: '4px 4px 0 #000',
            }}
          >
            Enter the Museum
          </button>
        </div>
        {dodgeCountRef.current > 0 && dodgeCountRef.current < 3 && (
          <p className="text-sm mt-4" style={{ color: 'var(--museum-text-muted)' }}>
            Having trouble? Try harder.
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--museum-bg)' }}
    >
      <Gallery
        audioContext={audioContext!}
        setAudioVolume={setVolume}
        isMuted={isMuted}
        onToggleMute={toggleMute}
      />
    </div>
  );
}
