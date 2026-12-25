import { useRef, useState, useEffect, useCallback } from 'react';
import { SliderProps } from '../../types';
import { stepRouletteWheel } from '../../utils/physics';

const SEGMENTS = Array.from({ length: 21 }, (_, i) => i * 5); // 0, 5, 10... 100
const SEGMENT_ANGLE = (Math.PI * 2) / SEGMENTS.length;
const COLORS_A = ['#C41E3A', '#1A1A1A']; // casino red and black
const FRICTION = 1.5;

// the pointer is at the top of the wheel, a quarter turn back from where canvas angles start
function getSegmentAtPointer(angle: number): number {
  const pointerAngle = (-angle - Math.PI / 2 + Math.PI * 20) % (Math.PI * 2);
  const idx = Math.floor(pointerAngle / SEGMENT_ANGLE) % SEGMENTS.length;
  return SEGMENTS[idx];
}

function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.scale(dpr, dpr);
  return ctx;
}

function drawWheel(ctx: CanvasRenderingContext2D, size: number, angle: number) {
  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 8;

  ctx.clearRect(0, 0, size, size);

  for (let i = 0; i < SEGMENTS.length; i++) {
    const startAngle = angle + i * SEGMENT_ANGLE;
    const endAngle = startAngle + SEGMENT_ANGLE;

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, endAngle);
    ctx.closePath();
    ctx.fillStyle = COLORS_A[i % 2];
    ctx.fill();
    ctx.strokeStyle = '#B8860B';
    ctx.lineWidth = 1;
    ctx.stroke();

    const midAngle = startAngle + SEGMENT_ANGLE / 2;
    const labelR = radius * 0.7;
    const lx = cx + Math.cos(midAngle) * labelR;
    const ly = cy + Math.sin(midAngle) * labelR;

    ctx.save();
    ctx.translate(lx, ly);
    ctx.rotate(midAngle + Math.PI / 2);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px "DM Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${SEGMENTS[i]}`, 0, 0);
    ctx.restore();
  }

  // Center cap
  ctx.beginPath();
  ctx.arc(cx, cy, 14, 0, Math.PI * 2);
  ctx.fillStyle = '#B8860B';
  ctx.fill();
  ctx.strokeStyle = '#8B6914';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Outer ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.strokeStyle = '#B8860B';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Pointer triangle at top, over the rim
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius + 10);
  ctx.lineTo(cx - 9, cy - radius - 8);
  ctx.lineTo(cx + 9, cy - radius - 8);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.strokeStyle = '#1A1A1A';
  ctx.stroke();
}

export function RouletteSlider({ onVolumeChange }: SliderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const slipTimersRef = useRef<number[]>([]);
  const [spinning, setSpinning] = useState(false);
  const [landed, setLanded] = useState(false);
  const [result, setResult] = useState<number | null>(null);
  const [slipCount, setSlipCount] = useState(0);
  const [bust, setBust] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas);
    if (!ctx) return;
    const size = canvas.getBoundingClientRect().width;
    drawWheel(ctx, size, angleRef.current);
  }, []);

  const applySlips = useCallback((_baseAngle: number, landedValue: number) => {
    // Triple slip: at 1s, 2.5s, 4s
    const slipDelays = [1000, 2500, 4000];

    slipDelays.forEach((delay, i) => {
      const timer = window.setTimeout(() => {
        // If landed value > 40, always slip toward lower; otherwise random
        const direction = landedValue > 40 ? 1 : (Math.random() > 0.5 ? 1 : -1);
        const magnitude = SEGMENT_ANGLE * (0.4 + Math.random() * 0.4);
        angleRef.current += magnitude * direction;
        const slippedValue = getSegmentAtPointer(angleRef.current);
        setResult(slippedValue);
        onVolumeChange(slippedValue);
        setSlipCount(i + 1);
        draw();
      }, delay);
      slipTimersRef.current.push(timer);
    });
  }, [draw, onVolumeChange]);

  const animate = useCallback((timestamp: number) => {
    if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
    const dt = (timestamp - lastTimeRef.current) / 1000;
    lastTimeRef.current = timestamp;

    const { angle, velocity, stopped } = stepRouletteWheel(
      angleRef.current,
      velocityRef.current,
      dt,
      FRICTION
    );

    angleRef.current = angle;
    velocityRef.current = velocity;
    draw();

    if (stopped) {
      setSpinning(false);
      const landedValue = getSegmentAtPointer(angle);
      setResult(landedValue);
      setLanded(true);
      setSlipCount(0);
      onVolumeChange(landedValue);

      // Apply triple slips (rigged toward lower values). 0 and 5 stay put, or they'd slip round to 100
      if (landedValue > 5) applySlips(angle, landedValue);
      return;
    }

    rafRef.current = requestAnimationFrame(animate);
  }, [draw, onVolumeChange, applySlips]);

  const handleSpin = useCallback(() => {
    // Clear any pending slips
    slipTimersRef.current.forEach(t => clearTimeout(t));
    slipTimersRef.current = [];

    velocityRef.current = 8 + Math.random() * 7;
    lastTimeRef.current = 0;
    setSpinning(true);
    setLanded(false);
    setResult(null);
    setSlipCount(0);
    setBust(false);
    rafRef.current = requestAnimationFrame(animate);
  }, [animate]);

  // "Double or Nothing" is RIGGED to always land on 0 or 5
  const handleDoubleOrNothing = useCallback(() => {
    slipTimersRef.current.forEach(t => clearTimeout(t));
    slipTimersRef.current = [];

    // The speed that runs out five turns and a bit later, with 0 under the pointer
    const turn = Math.PI * 2;
    const toZero = -Math.PI / 2 - SEGMENT_ANGLE / 2 - angleRef.current;
    velocityRef.current = Math.sqrt(2 * FRICTION * (5 * turn + (toZero % turn + turn) % turn));
    lastTimeRef.current = 0;
    setSpinning(true);
    setLanded(false);
    setResult(null);
    setSlipCount(0);
    setBust(true);
    rafRef.current = requestAnimationFrame(animate);
  }, [animate]);

  // Initial draw
  useEffect(() => { draw(); }, [draw]);

  // Cleanup
  useEffect(() => {
    return () => {
      cancelAnimationFrame(rafRef.current);
      slipTimersRef.current.forEach(t => clearTimeout(t));
    };
  }, []);

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 rounded"
      style={{ backgroundColor: '#0B4D2C' }}
    >
      <canvas
        ref={canvasRef}
        aria-label="Roulette wheel for volume selection"
        className="w-48 h-48"
        style={{ width: '192px', height: '192px' }}
      />

      {result !== null && (
        <div className="text-center">
          <p className="font-bold text-lg" style={{
            color: bust && landed ? '#FF0000' : '#B8860B',
            textShadow: bust && landed ? '0 0 10px #FF0000' : 'none',
          }}>
            {bust && landed ? `BUST! ${result}%` : `${result}%`}
          </p>
          {slipCount > 0 && landed && (
            <p className="text-xs" style={{ color: '#FF6600' }}>
              (pointer slipped {slipCount}x)
            </p>
          )}
        </div>
      )}

      <div className="flex gap-2">
        <button
          onClick={handleSpin}
          disabled={spinning}
          className="px-5 py-2 font-bold text-sm rounded transition-all"
          style={{
            backgroundColor: spinning ? '#666' : '#C41E3A',
            color: '#fff',
            border: '2px solid #B8860B',
            cursor: spinning ? 'not-allowed' : 'pointer',
            opacity: spinning ? 0.7 : 1,
          }}
        >
          {spinning ? 'Spinning...' : 'SPIN'}
        </button>

        {landed && !spinning && (
          <button
            onClick={handleDoubleOrNothing}
            className="px-4 py-2 font-bold text-sm rounded"
            style={{
              backgroundColor: 'transparent',
              color: '#B8860B',
              border: '2px solid #B8860B',
              cursor: 'pointer',
            }}
          >
            Double or Nothing
          </button>
        )}
      </div>

      <p className="text-xs" style={{ color: 'rgba(255,255,255,0.3)', fontStyle: 'italic' }}>
        The house always wins
      </p>
    </div>
  );
}
