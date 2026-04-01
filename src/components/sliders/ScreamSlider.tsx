import { useEffect, useState, useCallback, useRef } from 'react';
import { SliderProps } from '../../types';
import { useMicrophone } from '../../hooks/useMicrophone';

function getLevelText(level: number, threshold: number): string {
  if (level < threshold * 0.3) return "I can't hear you...";
  if (level < threshold * 0.6) return 'Speak up.';
  if (level < threshold * 0.8) return 'Getting there.';
  if (level < threshold) return `Need ${threshold}+. LOUDER!`;
  return "THAT'S THE SPIRIT";
}

export function ScreamSlider({ onVolumeChange, audioContext }: SliderProps) {
  const { start, stop, level, permissionState, error } = useMicrophone(audioContext ?? null);
  const [listening, setListening] = useState(false);
  const [calibrating, setCal] = useState(false);
  const [noiseComplaint, setNoiseComplaint] = useState(false);
  const [complaintCountdown, setComplaintCountdown] = useState(0);
  const [evicted, setEvicted] = useState(false);

  const thresholdRef = useRef(10);
  const [threshold, setThreshold] = useState(10);
  const complaintCountRef = useRef(0);
  const sustainedLoudRef = useRef(0);
  const lastMilestoneRef = useRef(0);
  const calRef = useRef(false);
  const complaintIntervalRef = useRef(0);
  const sustainCheckRef = useRef(0);

  const handleStart = useCallback(() => { start(); setListening(true); }, [start]);
  const handleStop = useCallback(() => { stop(); setListening(false); }, [stop]);

  useEffect(() => {
    if (!listening || permissionState !== 'granted' || calRef.current || noiseComplaint) return;

    // Only set volume if level exceeds threshold
    if (level >= thresholdRef.current) {
      let vol = evicted ? Math.min(30, level) : level;
      onVolumeChange(vol);

      // Escalate threshold after successful set
      thresholdRef.current = Math.min(95, thresholdRef.current + 10);
      setThreshold(thresholdRef.current);

      // Calibration at milestones (20, 40, 60, 80)
      const milestone = Math.floor(vol / 20) * 20;
      if (milestone > 0 && milestone > lastMilestoneRef.current && milestone <= 80) {
        lastMilestoneRef.current = milestone;
        calRef.current = true;
        setCal(true);
        setTimeout(() => {
          // Reset to previous milestone
          const resetTo = Math.max(0, milestone - 20);
          onVolumeChange(resetTo);
          setTimeout(() => {
            calRef.current = false;
            setCal(false);
          }, 2500);
        }, 500);
      }
    }
  }, [level, listening, permissionState, onVolumeChange, noiseComplaint, evicted]);

  // Sustained loudness tracking for noise complaints
  useEffect(() => {
    if (!listening) return;

    sustainCheckRef.current = window.setInterval(() => {
      if (level > 60) {
        sustainedLoudRef.current++;
      } else {
        sustainedLoudRef.current = 0;
      }

      // 3 consecutive seconds of loud = noise complaint
      if (sustainedLoudRef.current >= 3 && !noiseComplaint && !calRef.current) {
        sustainedLoudRef.current = 0;
        complaintCountRef.current++;

        if (complaintCountRef.current >= 3) {
          setEvicted(true);
        }

        setNoiseComplaint(true);
        setComplaintCountdown(10);
        onVolumeChange(0);

        complaintIntervalRef.current = window.setInterval(() => {
          setComplaintCountdown(prev => {
            if (prev <= 1) {
              clearInterval(complaintIntervalRef.current);
              setNoiseComplaint(false);
              return 0;
            }
            return prev - 1;
          });
        }, 1000);
      }
    }, 1000);

    return () => clearInterval(sustainCheckRef.current);
  }, [listening, level, noiseComplaint, onVolumeChange]);

  useEffect(() => {
    return () => {
      stop();
      clearInterval(complaintIntervalRef.current);
      clearInterval(sustainCheckRef.current);
    };
  }, [stop]);

  if (permissionState === 'denied') {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center gap-4 p-4 text-center">
        <p className="text-5xl">🤐</p>
        <p className="text-sm font-bold" style={{ color: '#FF0000' }}>{error}</p>
        <p className="text-xs" style={{ color: '#666' }}>Check browser settings to re-enable mic.</p>
      </div>
    );
  }

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-4 p-4"
      style={{
        background: `radial-gradient(circle, ${level > 50 ? '#FF000033' : '#33000011'}, transparent)`,
      }}
    >
      {/* Calibrating overlay */}
      {calibrating && (
        <div className="absolute inset-0 flex items-center justify-center z-10"
          style={{ backgroundColor: 'rgba(0,0,0,0.8)' }}
        >
          <div className="text-center">
            <p className="text-lg font-bold mb-2" style={{ color: '#FFFF00', fontFamily: "'Comic Neue', cursive" }}>
              Calibrating microphone...
            </p>
            <p className="text-sm" style={{ color: '#FF6600' }}>
              Volume reset to previous checkpoint. Try again.
            </p>
          </div>
        </div>
      )}

      {/* Noise complaint overlay */}
      {noiseComplaint && (
        <div className="absolute inset-0 flex items-center justify-center z-20"
          style={{ backgroundColor: 'rgba(0,0,0,0.9)' }}
        >
          <div className="text-center p-6" style={{ border: '3px solid #FF0000', backgroundColor: '#1a0000' }}>
            <p className="text-xl font-bold mb-2" style={{ color: '#FF0000' }}>
              🚨 NOISE COMPLAINT 🚨
            </p>
            <p className="text-sm mb-3" style={{ color: '#FF6600', fontFamily: "'Comic Neue', cursive" }}>
              Your neighbors have filed a complaint.
              <br />Quiet hours enforced.
            </p>
            <p className="text-3xl font-bold font-mono" style={{ color: '#FFFF00' }}>
              {complaintCountdown}s
            </p>
            <p className="text-xs mt-2" style={{ color: '#999' }}>
              Complaint #{complaintCountRef.current} of 3
              {complaintCountRef.current >= 3 && ' — EVICTION NOTICE SERVED'}
            </p>
          </div>
        </div>
      )}

      {/* Threshold display */}
      {listening && (
        <p className="text-xs font-mono" style={{ color: '#FF6600' }}>
          Min. input level: {threshold}
          {evicted && <span style={{ color: '#FF0000' }}> | EVICTED — Cap: 30%</span>}
        </p>
      )}

      {/* VU meter */}
      <div className="w-full max-w-xs">
        <div className="w-full h-10 overflow-hidden" style={{ border: '3px solid #FF0000', background: '#000' }}>
          <div
            className="h-full transition-all duration-75"
            style={{
              width: `${level}%`,
              background: level > 60
                ? 'repeating-linear-gradient(90deg, #FF0000 0px, #FF0000 6px, #FF6600 6px, #FF6600 12px)'
                : 'repeating-linear-gradient(90deg, #00FF00 0px, #00FF00 6px, #003300 6px, #003300 12px)',
              boxShadow: level > 60 ? '0 0 20px #FF0000' : 'none',
            }}
          />
        </div>
        {/* Threshold marker */}
        <div className="relative w-full h-1">
          <div
            className="absolute top-0 h-2"
            style={{
              left: `${threshold}%`,
              width: '2px',
              backgroundColor: '#FFFF00',
              transform: 'translateX(-50%)',
            }}
          />
        </div>
      </div>

      <p
        className="text-lg font-bold text-center"
        style={{
          color: level > 60 ? '#FF0000' : level > 30 ? '#FF6600' : '#00FF00',
          fontFamily: "'Comic Neue', cursive",
          textShadow: level > 60 ? '0 0 10px #FF0000' : 'none',
          animation: level > 70 ? 'subtle-drift 0.2s ease-in-out infinite' : 'none',
        }}
      >
        {listening ? getLevelText(level, threshold) : ''}
      </p>

      <p className="text-4xl">{listening ? '🎤' : '🎙️'}</p>

      {!listening ? (
        <button
          onClick={handleStart}
          className="px-6 py-2 font-bold text-sm"
          style={{ backgroundColor: '#FF0000', color: '#FFFF00', border: '2px solid #FFFF00', cursor: 'pointer' }}
        >
          START LISTENING
        </button>
      ) : (
        <button
          onClick={handleStop}
          className="px-6 py-2 font-bold text-sm"
          style={{ backgroundColor: '#333', color: '#fff', border: '2px solid #666', cursor: 'pointer' }}
        >
          Stop
        </button>
      )}
    </div>
  );
}
