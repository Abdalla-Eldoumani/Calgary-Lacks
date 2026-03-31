import { useState, useCallback, useRef } from 'react';
import { SliderProps } from '../../types';

const BASE_STEPS = Array.from({ length: 21 }, (_, i) => i * 5);

function randomChars(count: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  return Array.from({ length: count }, () => chars[Math.floor(Math.random() * chars.length)]).join(' ');
}

function shuffleSmallEnd(steps: number[]): number[] {
  const big = steps.slice(0, 10);
  const small = steps.slice(10);
  for (let i = small.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [small[i], small[j]] = [small[j], small[i]];
  }
  return [...big, ...small];
}

export function EyeChartSlider({ onVolumeChange }: SliderProps) {
  const [examActive, setExamActive] = useState(false);
  const [examChars, setExamChars] = useState('');
  const [examSize, setExamSize] = useState(10);
  const [examInput, setExamInput] = useState('');
  const [examFails, setExamFails] = useState(0);
  const [examMessage, setExamMessage] = useState('');
  const [lastClicked, setLastClicked] = useState<number | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  // Troll: the small numbers shuffle on hover
  const [steps, setSteps] = useState(BASE_STEPS);
  const shuffleTimerRef = useRef(0);
  const shuffleCountRef = useRef(0);

  const handleClick = useCallback((value: number) => {
    setLastClicked(value);
    setConfirmed(false);

    // For tiny values (small text = high volume), trigger eye exam on "misclick"
    // Simulate misclick chance based on text size
    const fontSize = Math.max(2, 48 - value * 0.46);
    const misclickChance = fontSize < 8 ? 0.7 : fontSize < 14 ? 0.3 : 0;

    if (Math.random() < misclickChance && !examActive) {
      const size = Math.max(6, Math.round(fontSize * 0.8));
      const chars = randomChars(5);
      setExamChars(chars);
      setExamSize(size);
      setExamInput('');
      setExamMessage('');
      setExamActive(true);
    } else {
      onVolumeChange(value);
      setConfirmed(true);
      setTimeout(() => setConfirmed(false), 600);
    }
  }, [examActive, onVolumeChange]);

  const handleExamSubmit = useCallback(() => {
    const expected = examChars.replace(/ /g, '');
    const given = examInput.toUpperCase().replace(/\s/g, '');

    if (given === expected) {
      setExamActive(false);
      setExamMessage('');
      if (lastClicked !== null) {
        onVolumeChange(lastClicked);
        setConfirmed(true);
        setTimeout(() => setConfirmed(false), 600);
      }
    } else {
      const fails = examFails + 1;
      setExamFails(fails);
      if (fails >= 2) {
        setExamMessage('We recommend consulting an optometrist.');
        setTimeout(() => {
          setExamActive(false);
          setExamMessage('');
          setExamFails(0);
        }, 2000);
      } else {
        setExamMessage('Prescription updated. Please try again.');
        // Regenerate with even smaller text
        const newSize = Math.max(5, examSize - 2);
        setExamSize(newSize);
        setExamChars(randomChars(6));
        setExamInput('');
      }
    }
  }, [examChars, examInput, examFails, examSize, lastClicked, onVolumeChange]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-start p-4 relative"
      style={{ backgroundColor: '#fff', minHeight: '280px' }}
    >
      {/* Eye chart — small values shuffle when you scroll near them */}
      <div
        className="overflow-y-auto w-full flex flex-col items-center gap-0"
        style={{ maxHeight: '270px' }}
        onScroll={() => {
          if (shuffleCountRef.current < 5) {
            clearTimeout(shuffleTimerRef.current);
            shuffleTimerRef.current = window.setTimeout(() => {
              setSteps(shuffleSmallEnd(BASE_STEPS));
              shuffleCountRef.current++;
            }, 300);
          }
        }}
      >
        {steps.map(v => {
          const fontSize = Math.max(2, 48 - v * 0.46);
          return (
            <button
              key={v}
              onClick={() => handleClick(v)}
              className="hover:text-red-600 transition-colors cursor-pointer block"
              style={{
                fontSize: `${fontSize}px`,
                fontFamily: "'Times New Roman', serif",
                fontWeight: 'bold',
                lineHeight: 1.3,
                color: lastClicked === v && confirmed ? '#22C55E' : '#000',
                background: 'none',
                border: 'none',
                padding: '0 4px',
              }}
            >
              {v}
            </button>
          );
        })}
      </div>

      {/* Eye exam modal */}
      {examActive && (
        <div className="absolute inset-0 flex items-center justify-center z-10"
          style={{ backgroundColor: 'rgba(255,255,255,0.95)' }}
        >
          <div className="p-5 rounded shadow-lg text-center max-w-xs"
            style={{ border: '1px solid #ccc', backgroundColor: '#fff' }}
          >
            <p className="text-sm font-medium mb-3" style={{ color: '#333' }}>
              Please identify the following characters:
            </p>
            <p className="font-bold mb-3 tracking-widest" style={{
              fontSize: `${examSize}px`,
              fontFamily: "'Times New Roman', serif",
              color: '#000',
            }}>
              {examChars}
            </p>
            <input
              type="text"
              value={examInput}
              onChange={e => setExamInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleExamSubmit()}
              className="w-full px-2 py-1 mb-2 text-center font-mono rounded"
              style={{ border: '1px solid #ccc', fontSize: '14px' }}
              placeholder="Type the characters"
              autoFocus
            />
            <button
              onClick={handleExamSubmit}
              className="px-4 py-1 text-sm rounded"
              style={{ backgroundColor: '#333', color: '#fff', border: 'none', cursor: 'pointer' }}
            >
              Submit
            </button>
            {examMessage && (
              <p className="text-xs mt-2" style={{ color: '#EF4444' }}>{examMessage}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
