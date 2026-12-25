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
      role="region"
      aria-label="Audio player"
      className="fixed bottom-0 left-0 right-0 z-50 flex items-center gap-2 px-3 sm:gap-4 sm:px-6"
      style={{
        height: '3.5rem',
        backgroundColor: 'var(--bar-bg)',
        color: 'var(--bar-text)',
        fontFamily: "'Comic Neue', cursive",
        borderTop: '3px solid #FF00FF',
      }}
    >
      <span className="text-sm" style={{ animation: 'subtle-drift 0.5s ease-in-out infinite' }}>🔊</span>

      <span className="text-sm min-w-0 truncate">
        Now suffering:{' '}
        <span className="font-bold" style={{ color: '#00FF00' }}>{activeSliderTitle}</span>
      </span>

      <div role="progressbar" aria-valuenow={isMuted ? 0 : volume} aria-valuemin={0} aria-valuemax={100} aria-label={`Volume: ${isMuted ? 'muted' : volume + '%'}`} className="flex-1 h-3 overflow-hidden min-w-8 max-w-md"
        style={{
          border: '2px solid #00FF00',
          background: '#000',
        }}
      >
        <div
          className="h-full transition-all duration-100"
          style={{
            width: `${isMuted ? 0 : volume}%`,
            background: isMuted
              ? '#FF0000'
              : 'repeating-linear-gradient(90deg, #00FF00 0px, #00FF00 8px, #003300 8px, #003300 16px)',
          }}
        />
      </div>

      <span className="font-mono text-sm tabular-nums w-10 text-right font-bold"
        style={{ color: '#FFFF00' }}
      >
        {isMuted ? '---' : `${volume}%`}
      </span>

      <button
        onClick={(e) => {
          e.stopPropagation();
          onToggleMute();
        }}
        aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
        className="text-sm px-3 py-1 font-bold transition-colors shrink-0 whitespace-nowrap"
        style={{
          backgroundColor: isMuted ? '#FF0000' : '#00FF00',
          color: '#000',
          border: '2px solid #FFFF00',
          cursor: 'pointer',
          borderRadius: '0',
        }}
      >
        {isMuted ? '🔇 MUTED' : '🔊 MUTE'}
      </button>
    </div>
  );
}
