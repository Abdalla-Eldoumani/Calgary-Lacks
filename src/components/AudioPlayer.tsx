interface AudioPlayerProps {
  activeSliderTitle: string;
  volume: number;
  isMuted: boolean;
  onToggleMute: () => void;
}

export function AudioPlayer({
  activeSliderTitle,
  volume,
  isMuted,
  onToggleMute,
}: AudioPlayerProps) {
  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 flex items-center gap-4 px-6"
      style={{
        height: '3.5rem',
        backgroundColor: 'var(--bar-bg)',
        color: 'var(--bar-text)',
        fontFamily: "'DM Sans', sans-serif",
      }}
    >
      {/* Music note icon */}
      <span className="text-sm opacity-60">♪</span>

      {/* Active slider label */}
      <span className="text-sm whitespace-nowrap">
        Now suffering:{' '}
        <span className="font-semibold">{activeSliderTitle}</span>
      </span>

      {/* Volume bar */}
      <div className="flex-1 h-2 rounded-full overflow-hidden bg-white/10 max-w-md">
        <div
          className="h-full transition-all duration-100 rounded-full"
          style={{
            width: `${isMuted ? 0 : volume}%`,
            backgroundColor: isMuted ? 'var(--bar-mute)' : 'var(--bar-accent)',
          }}
        />
      </div>

      {/* Volume percentage */}
      <span className="font-mono text-sm tabular-nums w-10 text-right">
        {isMuted ? '—' : `${volume}%`}
      </span>

      {/* Mute button */}
      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleMute();
        }}
        className="text-sm px-3 py-1 rounded transition-colors"
        style={{
          backgroundColor: isMuted ? 'var(--bar-mute)' : 'transparent',
          border: `1px solid ${isMuted ? 'var(--bar-mute)' : 'rgba(255,255,255,0.2)'}`,
        }}
      >
        {isMuted ? '🔇 Muted' : '🔊 Mute'}
      </button>
    </div>
  );
}
