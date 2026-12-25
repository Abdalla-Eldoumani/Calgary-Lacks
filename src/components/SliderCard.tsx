import { ReactNode, useState, useCallback, useRef } from 'react';
import { VolumeDisplay } from './VolumeDisplay';

const ROMAN_NUMERALS = [
  '', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII',
  'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV',
];

// each card gets a random ugly accent
const CARD_ACCENTS = [
  '#FF00FF', '#00FFFF', '#FF6600', '#00FF00',
  '#FF0066', '#6600FF', '#FFFF00', '#FF0000',
  '#00FF66', '#FF3399', '#33CCFF', '#FF9900',
  '#CC00FF', '#66FF00',
];

interface SliderCardProps {
  exhibitNumber: number;
  title: string;
  description: string;
  volume: number;
  isActive: boolean;
  onActivate: () => void;
  children: ReactNode;
}

export function SliderCard({
  exhibitNumber,
  title,
  description,
  volume,
  isActive,
  onActivate,
  children,
}: SliderCardProps) {
  const accent = CARD_ACCENTS[(exhibitNumber - 1) % CARD_ACCENTS.length];
  const [shiftMargin, setShiftMargin] = useState(0);
  const shiftTimerRef = useRef(0);

  // Layout shift on hover: 25% chance
  const handleMouseEnter = useCallback(() => {
    if (Math.random() < 0.25) {
      const shift = 10 + Math.random() * 30;
      setShiftMargin(shift);
      clearTimeout(shiftTimerRef.current);
      shiftTimerRef.current = window.setTimeout(() => {
        setShiftMargin(0);
      }, 2000);
    }
  }, []);

  return (
    <div
      onClick={onActivate}
      onMouseEnter={handleMouseEnter}
      role="button"
      tabIndex={0}
      aria-label={`Exhibit ${exhibitNumber}: ${title}. Volume: ${volume}%. ${isActive ? 'Active' : 'Click to activate'}`}
      onKeyDown={(e) => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        // only for the card itself, or you can't type a space inside its slider
        if (e.target === e.currentTarget) e.preventDefault();
        onActivate();
      }}
      className="cursor-pointer transition-all duration-200"
      style={{
        backgroundColor: 'var(--museum-card)',
        border: isActive
          ? `3px solid ${accent}`
          : '2px dashed var(--museum-border)',
        borderRadius: '0',
        boxShadow: isActive
          ? `6px 6px 0 ${accent}`
          : '3px 3px 0 rgba(0,0,0,0.2)',
        animation: isActive ? 'rainbow-border 2s linear infinite' : 'none',
        marginTop: `${shiftMargin}px`,
        transition: 'margin 0.3s ease, box-shadow 0.2s ease, border 0.2s ease',
      }}
    >
      <div className="p-6">
        {/* Exhibit number */}
        <p
          className="text-sm italic mb-4 font-bold"
          style={{
            fontFamily: "'Comic Neue', cursive",
            color: accent,
            textShadow: '1px 1px 0 rgba(0,0,0,0.2)',
          }}
        >
          {ROMAN_NUMERALS[exhibitNumber] || exhibitNumber}
        </p>

        {/* Slider interaction area */}
        <div className="min-h-[280px] flex items-center justify-center mb-4 relative overflow-hidden">
          {children}
        </div>

        {/* Title */}
        <h3
          className="text-xl font-bold mb-1"
          style={{
            fontFamily: "'Bungee Shade', 'Comic Neue', cursive",
            color: 'var(--museum-text)',
            fontSize: '1.1rem',
          }}
        >
          {title}
        </h3>

        {/* Accent line — gaudy */}
        <div
          className="w-12 h-1 mb-2"
          style={{
            background: `linear-gradient(90deg, ${accent}, transparent)`,
          }}
        />

        {/* Description */}
        <div className="flex items-end justify-between">
          <p
            className="text-sm leading-relaxed max-w-[80%]"
            style={{
              fontFamily: "'Comic Neue', cursive",
              color: 'var(--museum-text-muted)',
            }}
          >
            {description}
          </p>
          <VolumeDisplay volume={volume} />
        </div>
      </div>
    </div>
  );
}
