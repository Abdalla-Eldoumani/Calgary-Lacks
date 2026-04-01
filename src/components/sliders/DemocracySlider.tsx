import { useState, useCallback, useEffect, useRef } from 'react';
import { SliderProps, Voter, PersuasionStrategy } from '../../types';

const INITIAL_VOTERS: Voter[] = [
  { name: 'Margaret', opinion: 20, personality: 'stubborn', portrait: '👩‍🦳' },
  { name: 'Kyle', opinion: 50, personality: 'pushover', portrait: '😎' },
  { name: 'Contrarius', opinion: 80, personality: 'contrarian', portrait: '🙃' },
  { name: 'Dr. Feelings', opinion: 10, personality: 'emotional', portrait: '🥺' },
  { name: 'Prof. Logic', opinion: 60, personality: 'logical', portrait: '🤓' },
];

const INFLUENCE: Record<PersuasionStrategy, Record<string, number>> = {
  emotion:   { stubborn: 1, pushover: 15, contrarian: 0, emotional: 25, logical: -5 },
  bribe:     { stubborn: 2, pushover: 20, contrarian: 0, emotional: -5, logical: -10 },
  threaten:  { stubborn: 3, pushover: 25, contrarian: 0, emotional: -15, logical: -5 },
  logic:     { stubborn: 2, pushover: 10, contrarian: 0, emotional: -5, logical: 20 },
  blackmail: { stubborn: 5, pushover: 15, contrarian: 0, emotional: -10, logical: 5 },
};

const STRATEGY_LABELS: Record<PersuasionStrategy, string> = {
  emotion: 'Appeal to Emotion',
  logic: 'Logical Argument',
  bribe: 'Bribe',
  threaten: 'Threaten',
  blackmail: 'Blackmail',
};

const STRATEGY_COLORS: Record<PersuasionStrategy, string> = {
  emotion: '#E11D48', logic: '#2563EB', bribe: '#16A34A', threaten: '#DC2626', blackmail: '#7C3AED',
};

function median(arr: number[]): number {
  const sorted = [...arr].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)];
}

function clamp(v: number): number {
  return Math.max(0, Math.min(100, Math.round(v)));
}

export function DemocracySlider({ onVolumeChange }: SliderProps) {
  const [voters, setVoters] = useState<Voter[]>(INITIAL_VOTERS.map(v => ({ ...v })));
  const [selectedVoter, setSelectedVoter] = useState<number | null>(null);
  const [targetUp, setTargetUp] = useState(true);
  const [filibuster, setFilibuster] = useState<string | null>(null);
  const [filibusterTimer, setFilibusterTimer] = useState(0);
  const strategyCountRef = useRef(0);
  const fatigueCountRef = useRef<number[]>([0, 0, 0, 0, 0]);
  const [fatiguedVoters, setFatiguedVoters] = useState<boolean[]>([false, false, false, false, false]);
  const filibusterTimeoutRef = useRef(0);
  const filibusterIntervalRef = useRef(0);

  // Voter drift: opinions change randomly every 3 seconds
  useEffect(() => {
    const interval = window.setInterval(() => {
      setVoters(prev => {
        const next = prev.map(v => {
          let drift = (Math.random() - 0.5) * 10; // +/- 5
          if (v.personality === 'contrarian') {
            const currentMedian = median(prev.map(vo => vo.opinion));
            drift = currentMedian > 50 ? -Math.abs(drift) : Math.abs(drift);
          }
          return { ...v, opinion: clamp(v.opinion + drift) };
        });
        const vol = median(next.map(v => v.opinion));
        onVolumeChange(vol);
        return next;
      });
    }, 3000);
    return () => clearInterval(interval);
  }, [onVolumeChange]);

  const applyStrategy = useCallback((strategy: PersuasionStrategy) => {
    if (selectedVoter === null) return;
    if (filibuster) return;
    if (fatiguedVoters[selectedVoter]) return;

    strategyCountRef.current++;

    // Track fatigue for this voter
    fatigueCountRef.current[selectedVoter]++;
    if (fatigueCountRef.current[selectedVoter] >= 3) {
      // Voter becomes fatigued
      setFatiguedVoters(prev => {
        const next = [...prev];
        next[selectedVoter] = true;
        return next;
      });
      // Recover after 15 seconds
      const voterIdx = selectedVoter;
      setTimeout(() => {
        fatigueCountRef.current[voterIdx] = 0;
        setFatiguedVoters(prev => {
          const next = [...prev];
          next[voterIdx] = false;
          return next;
        });
      }, 15000);
    }

    setVoters(prev => {
      const next = prev.map((v, i) => {
        if (i !== selectedVoter) return v;

        let shift = INFLUENCE[strategy][v.personality] || 0;
        shift += (Math.random() - 0.5) * 6;

        if (v.personality === 'contrarian') {
          const majorityAvg = prev.reduce((sum, vo) => sum + vo.opinion, 0) / prev.length;
          const majorityDir = majorityAvg > 50 ? -1 : 1;
          shift = Math.abs(shift) * majorityDir * (targetUp ? -1 : 1);
        } else {
          shift = targetUp ? Math.abs(shift) : -Math.abs(shift);
        }

        return { ...v, opinion: clamp(v.opinion + shift) };
      });

      const vol = median(next.map(v => v.opinion));
      onVolumeChange(vol);
      return next;
    });

    // Filibuster every 5th strategy
    if (strategyCountRef.current % 5 === 0) {
      const filibusterVoter = voters[Math.floor(Math.random() * voters.length)].name;
      setFilibuster(filibusterVoter);
      setFilibusterTimer(8);

      filibusterIntervalRef.current = window.setInterval(() => {
        setFilibusterTimer(prev => {
          if (prev <= 1) {
            clearInterval(filibusterIntervalRef.current);
            setFilibuster(null);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
  }, [selectedVoter, targetUp, onVolumeChange, voters, filibuster, fatiguedVoters]);

  // Set initial volume
  useEffect(() => {
    onVolumeChange(median(INITIAL_VOTERS.map(v => v.opinion)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      clearInterval(filibusterIntervalRef.current);
      clearTimeout(filibusterTimeoutRef.current);
    };
  }, []);

  return (
    <div className="w-full h-full flex flex-col gap-3 p-3" style={{ minHeight: '280px' }}>
      {/* Filibuster overlay */}
      {filibuster && (
        <div className="text-center py-2 px-3 rounded" style={{
          backgroundColor: '#FEF3C7',
          border: '2px solid #F59E0B',
        }}>
          <p className="text-xs font-bold" style={{ color: '#92400E' }}>
            {filibuster} is filibustering! All actions blocked for {filibusterTimer}s
          </p>
          <p className="text-xs" style={{ color: '#B45309' }}>
            (Voter opinions continue to drift...)
          </p>
        </div>
      )}

      {/* Direction toggle */}
      <div className="flex justify-center gap-2">
        <button
          onClick={() => setTargetUp(true)}
          className="px-3 py-1 text-xs font-bold rounded"
          style={{
            backgroundColor: targetUp ? '#2563EB' : 'transparent',
            color: targetUp ? '#fff' : '#6B7280',
            border: `1px solid ${targetUp ? '#2563EB' : '#ccc'}`,
            cursor: 'pointer',
          }}
        >
          Volume UP
        </button>
        <button
          onClick={() => setTargetUp(false)}
          className="px-3 py-1 text-xs font-bold rounded"
          style={{
            backgroundColor: !targetUp ? '#DC2626' : 'transparent',
            color: !targetUp ? '#fff' : '#6B7280',
            border: `1px solid ${!targetUp ? '#DC2626' : '#ccc'}`,
            cursor: 'pointer',
          }}
        >
          Volume DOWN
        </button>
      </div>

      {/* Voters */}
      <div className="flex gap-1.5 justify-center flex-wrap">
        {voters.map((voter, i) => (
          <div
            key={voter.name}
            onClick={() => !fatiguedVoters[i] && setSelectedVoter(i)}
            className="flex flex-col items-center p-2 rounded cursor-pointer transition-all"
            style={{
              backgroundColor: fatiguedVoters[i]
                ? '#F3F4F6'
                : selectedVoter === i ? '#EFF6FF' : 'transparent',
              border: selectedVoter === i ? '2px solid #2563EB' : '2px solid transparent',
              opacity: fatiguedVoters[i] ? 0.4 : 1,
              minWidth: '60px',
            }}
          >
            <span className="text-xl">{voter.portrait}</span>
            <span className="text-xs font-semibold mt-0.5" style={{ color: 'var(--museum-text)' }}>
              {voter.name.split(' ').pop()}
            </span>
            {fatiguedVoters[i] && (
              <span className="text-xs" style={{ color: '#EF4444', fontSize: '9px' }}>FATIGUED</span>
            )}
            <div className="w-full h-1.5 rounded-full mt-1" style={{ backgroundColor: '#E5E7EB' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{
                  width: `${voter.opinion}%`,
                  backgroundColor: voter.opinion > 60 ? '#22C55E' : voter.opinion > 30 ? '#EAB308' : '#EF4444',
                }}
              />
            </div>
            <span className="text-xs font-mono mt-0.5" style={{ color: 'var(--museum-text-muted)' }}>
              {Math.round(voter.opinion)}%
            </span>
          </div>
        ))}
      </div>

      {/* Strategy buttons */}
      <div className="flex flex-wrap gap-1.5 justify-center">
        {(Object.keys(STRATEGY_LABELS) as PersuasionStrategy[]).map(strategy => (
          <button
            key={strategy}
            onClick={() => applyStrategy(strategy)}
            disabled={selectedVoter === null || !!filibuster || (selectedVoter !== null && fatiguedVoters[selectedVoter])}
            className="px-2.5 py-1 text-xs font-bold rounded transition-all"
            style={{
              backgroundColor: (selectedVoter !== null && !filibuster && !fatiguedVoters[selectedVoter!])
                ? STRATEGY_COLORS[strategy] : '#9CA3AF',
              color: '#fff',
              border: 'none',
              cursor: (selectedVoter !== null && !filibuster) ? 'pointer' : 'not-allowed',
              opacity: (selectedVoter !== null && !filibuster) ? 1 : 0.5,
            }}
          >
            {STRATEGY_LABELS[strategy]}
          </button>
        ))}
      </div>

      {selectedVoter === null && !filibuster && (
        <p className="text-xs text-center" style={{ color: 'var(--museum-text-muted)' }}>
          Select a voter to persuade (opinions drift every 3s)
        </p>
      )}
    </div>
  );
}
