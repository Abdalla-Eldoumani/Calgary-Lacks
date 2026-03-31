import { useState, useCallback, useRef } from 'react';
import { Gallery } from './components/Gallery';
import { useAudio } from './hooks/useAudio';

/**
 * Top-level app. Shows an "Enter the Museum" gate on first load
 * to satisfy browser autoplay policy (AudioContext needs a user gesture).
 * After click, creates AudioContext and renders the gallery.
 */
export default function App() {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [entered, setEntered] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);

  const { setVolume, toggleMute, isMuted } = useAudio(audioContext);

  const handleEnter = useCallback(() => {
    // Create AudioContext on user gesture
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = ctx;
    setAudioContext(ctx);
    setEntered(true);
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
            fontFamily: "'Playfair Display', serif",
            color: 'var(--museum-text)',
          }}
        >
          The Museum of Auditory Suffering
        </h1>
        <p
          className="text-lg mb-8 text-center max-w-md"
          style={{
            fontFamily: "'DM Sans', sans-serif",
            color: 'var(--museum-text-muted)',
          }}
        >
          A curated exhibition of fourteen hostile volume sliders.
          <br />
          Audio will play. You have been warned.
        </p>
        <button
          onClick={handleEnter}
          className="px-8 py-3 text-lg font-semibold transition-all duration-200 hover:scale-105"
          style={{
            fontFamily: "'Playfair Display', serif",
            backgroundColor: 'var(--museum-text)',
            color: 'var(--museum-bg)',
            border: 'none',
            cursor: 'pointer',
            borderRadius: '2px',
          }}
        >
          Enter the Museum
        </button>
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
