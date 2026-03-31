import { useCallback, useRef, useState, useEffect } from 'react';

/**
 * Wraps Web Audio API to play a continuous tone whose volume
 * can be adjusted in real-time. The tone is a 440Hz sine wave
 * (concert A — inoffensive, clearly audible).
 *
 * AudioContext must be passed in because it has to be created
 * inside a user gesture handler. App.tsx handles that.
 */
export function useAudio(audioContext: AudioContext | null) {
  const oscillatorRef = useRef<OscillatorNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isReady, setIsReady] = useState(false);

  // Set up the audio graph: oscillator -> gain -> destination
  useEffect(() => {
    if (!audioContext) return;

    // Resume if suspended (some browsers suspend by default)
    if (audioContext.state === 'suspended') {
      audioContext.resume();
    }

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(440, audioContext.currentTime);
    gain.gain.setValueAtTime(0, audioContext.currentTime); // start silent

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();

    oscillatorRef.current = oscillator;
    gainRef.current = gain;
    setIsReady(true);

    return () => {
      oscillator.stop();
      oscillator.disconnect();
      gain.disconnect();
    };
  }, [audioContext]);

  const setVolume = useCallback((volume: number) => {
    if (!gainRef.current || !audioContext || isMuted) return;
    // Map 0-100 to 0.0-0.3 (0.3 is plenty loud, 1.0 is painful)
    const gain = Math.max(0, Math.min(volume, 100)) / 100 * 0.3;
    gainRef.current.gain.setTargetAtTime(gain, audioContext.currentTime, 0.02);
  }, [audioContext, isMuted]);

  const toggleMute = useCallback(() => {
    if (!gainRef.current || !audioContext) return;
    if (isMuted) {
      // Unmute — volume will be set by next setVolume call
      setIsMuted(false);
    } else {
      gainRef.current.gain.setTargetAtTime(0, audioContext.currentTime, 0.02);
      setIsMuted(true);
    }
  }, [audioContext, isMuted]);

  return { setVolume, toggleMute, isMuted, isReady };
}
