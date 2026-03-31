interface VolumeDisplayProps {
  volume: number;
}

export function VolumeDisplay({ volume }: VolumeDisplayProps) {
  return (
    <span className="font-mono font-semibold text-lg tabular-nums text-[var(--museum-text)]">
      {volume}%
    </span>
  );
}
