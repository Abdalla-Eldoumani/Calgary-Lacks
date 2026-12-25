import { useState, useCallback, useRef, useEffect } from 'react';
import { SliderProps, GitStage } from '../../types';

const REVIEW_COMMENTS = [
  'Please add unit tests for this volume change.',
  "This doesn't follow our volume style guide.",
  'Have you considered the accessibility implications of this volume?',
  'Can we get a design review on this volume level?',
  "This commit message doesn't follow Conventional Commits.",
  "LGTM but let's wait for @VolumeArchitect to approve.",
  'Nit: can you use a constant instead of a magic number for the volume?',
  'This PR has merge conflicts with main. Someone else changed the volume.',
  'Could you add a migration plan for existing volume users?',
  'The volume change exceeds our per-PR diff threshold. Please split into smaller PRs.',
];

function pickComments(): string[] {
  const shuffled = [...REVIEW_COMMENTS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 1 + Math.floor(Math.random() * 2));
}

function parseVolume(msg: string): number | null {
  const match = msg.match(/\d+/);
  if (!match) return null;
  const num = parseInt(match[0], 10);
  if (num < 0 || num > 100) return null;
  return num;
}

interface LogEntry {
  text: string;
  color: string;
}

export function GitWorkflowSlider({ onVolumeChange }: SliderProps) {
  const [stage, setStage] = useState<GitStage>('write-commit');
  const [commitMsg, setCommitMsg] = useState('');
  const [targetVolume, setTargetVolume] = useState<number | null>(null);
  const [logEntries, setLog] = useState<LogEntry[]>([
    { text: '$ git checkout -b feature/volume-change', color: '#22C55E' },
  ]);
  const [, setComments] = useState<string[]>([]);
  const [ciStep, setCiStep] = useState(0);
  const timerRef = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);

  const addLog = useCallback((text: string, color = '#9CA3AF') => {
    setLog(prev => [...prev, { text, color }]);
  }, []);

  // scroll the log only; scrollIntoView would pull the whole page here
  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [logEntries]);

  // Cleanup
  useEffect(() => {
    return () => clearTimeout(timerRef.current);
  }, []);

  const handleSubmitCommit = useCallback(() => {
    if (!commitMsg.trim()) return;
    const vol = parseVolume(commitMsg);
    if (vol === null) {
      addLog('error: commit message must contain a volume number (0-100)', '#EF4444');
      return;
    }
    setTargetVolume(vol);
    addLog(`$ git commit -m "${commitMsg}"`, '#22C55E');
    addLog(`[feature/volume-change abc1234] ${commitMsg}`, '#9CA3AF');
    setStage('submit-pr');
    addLog('$ gh pr create --title "Volume change"', '#22C55E');
    addLog('Creating pull request...', '#EAB308');

    timerRef.current = window.setTimeout(() => {
      addLog('Pull request #42 created.', '#22C55E');
      const revComments = pickComments();
      setComments(revComments);
      addLog('', '#9CA3AF');
      addLog('--- Code Review ---', '#EAB308');
      revComments.forEach(c => addLog(`  @reviewer: ${c}`, '#F97316'));
      setStage('review');
    }, 2000);
  }, [commitMsg, addLog]);

  const handleAddressComments = useCallback(() => {
    addLog('$ git push origin feature/volume-change', '#22C55E');
    addLog('Pushing changes...', '#EAB308');
    setStage('address-comments');

    timerRef.current = window.setTimeout(() => {
      addLog('Changes pushed. CI triggered.', '#9CA3AF');
      setStage('ci-running');
      setCiStep(0);

      const ciSteps = [
        { text: '  lint...        ✓', delay: 1000 },
        { text: '  test...        ✓', delay: 2000 },
        { text: '  build...       ✓', delay: 1000 },
        { text: '  volume-regression-test...', delay: 2000 },
      ];

      let cumDelay = 500;
      ciSteps.forEach((step, i) => {
        cumDelay += step.delay;
        timerRef.current = window.setTimeout(() => {
          setCiStep(i + 1);
          if (i === ciSteps.length - 1) {
            // Small chance of CI failure
            if (Math.random() < 0.4) {
              addLog('  volume-regression-test... ✗', '#EF4444');
              addLog('CI failed! Please fix and resubmit.', '#EF4444');
              const newComments = pickComments();
              setComments(newComments);
              newComments.forEach(c => addLog(`  @reviewer: ${c}`, '#F97316'));
              setStage('review');
            } else {
              addLog('  volume-regression-test... ✓', '#22C55E');
              addLog('All checks passed.', '#22C55E');
              setStage('merge');
              addLog('$ gh pr merge --squash', '#22C55E');
              addLog('Merging to main...', '#EAB308');
              timerRef.current = window.setTimeout(() => {
                addLog('Merged.', '#22C55E');
                addLog('Deploying to production...', '#EAB308');
                timerRef.current = window.setTimeout(() => {
                  // Troll: 40% chance session expires after all that work
                  if (Math.random() < 0.4) {
                    addLog('', '#9CA3AF');
                    addLog('ERROR: Your session has expired.', '#EF4444');
                    addLog('Please log in again to complete deployment.', '#EF4444');
                    addLog('Volume change has been discarded.', '#EF4444');
                    setStage('deployed');
                  } else {
                    addLog(`Deployed. Volume is now ${targetVolume}%.`, '#22C55E');
                    if (targetVolume !== null) onVolumeChange(targetVolume);
                    setStage('deployed');
                  }
                }, 1500);
              }, 1000);
            }
          } else {
            addLog(step.text, '#22C55E');
          }
        }, cumDelay);
      });
    }, 1500);
  }, [addLog, targetVolume, onVolumeChange]);

  const handleNewPR = useCallback(() => {
    setStage('write-commit');
    setCommitMsg('');
    setTargetVolume(null);
    setComments([]);
    setCiStep(0);
    setLog([{ text: '$ git checkout -b feature/volume-change-v2', color: '#22C55E' }]);
  }, []);

  const waiting = stage === 'submit-pr' || stage === 'address-comments' || stage === 'merge';

  return (
    <div
      className="w-full h-full flex flex-col gap-2 p-3 rounded font-mono text-xs"
      style={{ backgroundColor: '#0a0a0a', color: '#d4d4d4', minHeight: '280px' }}
    >
      {/* Terminal log */}
      <div
        ref={logRef}
        className="flex-1 overflow-y-auto pr-1"
        style={{ maxHeight: '180px', minHeight: '100px' }}
      >
        {logEntries.map((entry, i) => (
          <p key={i} style={{ color: entry.color, whiteSpace: 'pre-wrap', lineHeight: 1.4 }}>
            {entry.text || '\u00A0'}
          </p>
        ))}
        {waiting && (
          <span className="text-amber-400 animate-pulse">▋</span>
        )}
      </div>

      {/* Input area */}
      {stage === 'write-commit' && (
        <div>
          <p className="text-green-400 mb-1">Enter commit message (include target volume):</p>
          <div className="flex gap-1">
            <span className="text-green-400">$</span>
            <input
              type="text"
              value={commitMsg}
              onChange={e => setCommitMsg(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSubmitCommit()}
              placeholder='fix(audio): set volume to 50'
              className="flex-1 bg-transparent outline-none text-green-300"
              style={{ border: 'none', fontFamily: 'inherit', fontSize: 'inherit' }}
            />
          </div>
        </div>
      )}

      {stage === 'review' && (
        <button
          onClick={handleAddressComments}
          className="px-3 py-1 rounded text-xs self-start"
          style={{ backgroundColor: '#166534', color: '#fff', border: 'none', cursor: 'pointer' }}
        >
          Address Comments & Push
        </button>
      )}

      {stage === 'ci-running' && (
        <p className="text-amber-400 text-xs">CI running... step {ciStep}/4</p>
      )}

      {stage === 'deployed' && (
        <button
          onClick={handleNewPR}
          className="px-3 py-1 rounded text-xs self-start"
          style={{ backgroundColor: '#333', color: '#fff', border: 'none', cursor: 'pointer' }}
        >
          New PR
        </button>
      )}
    </div>
  );
}
