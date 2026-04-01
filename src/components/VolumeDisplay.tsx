import { useMemo } from 'react';

interface VolumeDisplayProps {
  volume: number;
}

export function VolumeDisplay({ volume }: VolumeDisplayProps) {
  // 15% chance the display lies about the actual volume
  const displayVolume = useMemo(() => {
    if (Math.random() < 0.15) {
      const offset = Math.floor(Math.random() * 30) - 15; // +/- 15
      return Math.max(0, Math.min(100, volume + offset));
    }
    return volume;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [volume]);

  return (
    <span
      role="status"
      aria-live="polite"
      aria-label={`Current volume: ${volume}%`}
      className="font-mono font-bold text-lg tabular-nums"
      style={{
        color: volume > 75 ? '#FF0000' : volume > 50 ? '#FF6600' : volume > 25 ? '#FFFF00' : '#00FF00',
        textShadow: '1px 1px 0 rgba(0,0,0,0.3)',
        animation: volume > 80 ? 'subtle-drift 0.3s ease-in-out infinite' : 'none',
      }}
    >
      {displayVolume}%
    </span>
  );
}
