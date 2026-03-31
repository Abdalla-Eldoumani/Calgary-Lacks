import { ReactNode } from 'react';
import { VolumeDisplay } from './VolumeDisplay';

// Roman numeral conversion for exhibit numbers
const ROMAN_NUMERALS = [
  '', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII',
  'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV',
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
  return (
    <div
      onClick={onActivate}
      className={`
        bg-[var(--museum-card)] cursor-pointer transition-all duration-200
        ${isActive
          ? 'border-2 border-[var(--museum-accent)] shadow-lg'
          : 'border border-[var(--museum-border)] hover:shadow-md'
        }
      `}
      style={{ borderRadius: '2px' }}
    >
      <div className="p-6">
        {/* Exhibit number */}
        <p
          className="text-sm italic mb-4"
          style={{
            fontFamily: "'Playfair Display', serif",
            color: 'var(--museum-gold)',
          }}
        >
          {ROMAN_NUMERALS[exhibitNumber] || exhibitNumber}
        </p>

        {/* Slider interaction area */}
        <div className="min-h-[280px] flex items-center justify-center mb-4 relative">
          {children}
        </div>

        {/* Title plaque */}
        <h3
          className="text-xl font-bold mb-1"
          style={{
            fontFamily: "'Playfair Display', serif",
            color: 'var(--museum-text)',
          }}
        >
          {title}
        </h3>

        {/* Accent line */}
        <div
          className="w-8 h-0.5 mb-2"
          style={{ backgroundColor: 'var(--museum-accent)' }}
        />

        {/* Description plaque */}
        <div className="flex items-end justify-between">
          <p
            className="text-sm leading-relaxed max-w-[80%]"
            style={{
              fontFamily: "'DM Sans', sans-serif",
              color: 'var(--museum-text-muted)',
            }}
          >
            {description}
          </p>

          {/* Volume readout */}
          <VolumeDisplay volume={volume} />
        </div>
      </div>
    </div>
  );
}
