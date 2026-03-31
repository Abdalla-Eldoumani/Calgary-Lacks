/**
 * Audio constants. Kept here so they're easy to tweak without
 * digging through hook code.
 */

// Concert A. Pleasant, recognizable, not annoying (at reasonable volume).
export const DEFAULT_FREQUENCY = 440;

// Max gain value. 0.3 is comfortably loud through laptop speakers.
// 1.0 would be painfully loud and clip.
export const MAX_GAIN = 0.3;

/**
 * Map a 0-100 volume percentage to a 0.0-MAX_GAIN gain value.
 * Clamped at both ends.
 */
export function volumeToGain(volume: number): number {
  const clamped = Math.max(0, Math.min(100, volume));
  return (clamped / 100) * MAX_GAIN;
}

/**
 * Clamp a volume value to the 0-100 integer range.
 * Call this before passing any slider output to onVolumeChange.
 */
export function clampVolume(volume: number): number {
  return Math.max(0, Math.min(100, Math.round(volume)));
}

/**
 * Generate a simple beat pattern for the rhythm game.
 * Returns timestamps (in ms from start) when arrows should appear.
 * BPM determines the speed. Returns about 30 seconds of beats.
 */
export function generateBeatPattern(bpm: number): number[] {
  const beatInterval = 60000 / bpm; // ms per beat
  const duration = 30000; // 30 seconds of beats
  const beats: number[] = [];

  for (let t = beatInterval; t < duration; t += beatInterval) {
    beats.push(Math.round(t));
  }

  return beats;
}
