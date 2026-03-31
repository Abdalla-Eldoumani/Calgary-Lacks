import { useCallback, useRef, useState, useEffect } from 'react';

/**
 * Wraps getUserMedia + AnalyserNode to detect microphone input level.
 * Used by The Scream slider. Returns a 0-100 level based on
 * input loudness (RMS of frequency data).
 */
export function useMicrophone(audioContext: AudioContext | null) {
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number>(0);
  const [level, setLevel] = useState(0);
  const [permissionState, setPermissionState] = useState<'prompt' | 'granted' | 'denied'>('prompt');
  const [error, setError] = useState<string | null>(null);

  const analyse = useCallback(() => {
    if (!analyserRef.current) return;

    const data = new Uint8Array(analyserRef.current.fftSize);
    analyserRef.current.getByteTimeDomainData(data);

    // Compute RMS (root mean square) for a stable loudness reading
    let sum = 0;
    for (let i = 0; i < data.length; i++) {
      const normalized = (data[i] - 128) / 128; // center around 0
      sum += normalized * normalized;
    }
    const rms = Math.sqrt(sum / data.length);

    // Map RMS to 0-100. Typical speech is ~0.05-0.2 RMS, yelling ~0.3-0.6
    // Multiply by 200 and clamp to get a usable 0-100 range
    const mapped = Math.min(100, Math.round(rms * 200));
    setLevel(mapped);

    rafRef.current = requestAnimationFrame(analyse);
  }, []);

  const start = useCallback(async () => {
    if (!audioContext) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      setPermissionState('granted');

      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 512;

      source.connect(analyser);
      // Don't connect analyser to destination — we don't want feedback
      analyserRef.current = analyser;

      rafRef.current = requestAnimationFrame(analyse);
    } catch (err) {
      setPermissionState('denied');
      setError('The slider requires your voice. It feeds on sound. (Microphone access denied)');
    }
  }, [audioContext, analyse]);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    analyserRef.current = null;
    setLevel(0);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  return { start, stop, level, permissionState, error };
}
