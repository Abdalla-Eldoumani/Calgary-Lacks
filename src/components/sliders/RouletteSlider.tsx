import { useRef, useState, useEffect, useCallback } from 'react';
import { SliderProps } from '../../types';
import { stepRouletteWheel } from '../../utils/physics';

const SEGMENTS = Array.from({ length: 21 }, (_, i) => i * 5); // 0, 5, 10... 100
const SEGMENT_ANGLE = (Math.PI * 2) / SEGMENTS.length;
const COLORS_A = ['#C41E3A', '#1A1A1A']; // casino red and black

function getSegmentAtPointer(angle: number): number {
  // Pointer is at top (3 o'clock minus 90deg = -PI/2)
  // Normalize angle so we can figure out which segment is under the pointer
  const pointerAngle = (-angle + Math.PI / 2 + Math.PI * 20) % (Math.PI * 2);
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

  // Draw segments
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

    // Label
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

  // Pointer triangle at top
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius - 12);
  ctx.lineTo(cx - 8, cy - radius - 24);
  ctx.lineTo(cx + 8, cy - radius - 24);
  ctx.closePath();
  ctx.fillStyle = '#B8860B';
  ctx.fill();
}

export function RouletteSlider({ onVolumeChange }: SliderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(0);
  const velocityRef = useRef(0);
  const rafRef = useRef(0);
  const lastTimeRef = useRef(0);
  const [spinning, setSpinning] = useState(false);
  const [landed, setLanded] = useState(false);
  const [result, setResult] = useState<number | null>(null);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas);
    if (!ctx) return;
    const size = canvas.getBoundingClientRect().width;
    drawWheel(ctx, size, angleRef.current);
  }, []);

  const animate = useCallback((timestamp: number) => {
    if (lastTimeRef.current === 0) lastTimeRef.current = timestamp;
    const dt = (timestamp - lastTimeRef.current) / 1000;
    lastTimeRef.current = timestamp;

    const { angle, velocity, stopped } = stepRouletteWheel(
      angleRef.current,
      velocityRef.current,
      dt,
      1.5 // friction
    );

    angleRef.current = angle;
    velocityRef.current = velocity;
    draw();

    if (stopped) {
      setSpinning(false);
      const landedValue = getSegmentAtPointer(angle);
      setResult(landedValue);
      setLanded(true);
      onVolumeChange(landedValue);

      // Troll: after 1.5s, the pointer "slips" to a worse adjacent segment
      setTimeout(() => {
        const slip = SEGMENT_ANGLE * 0.6;
        angleRef.current = angle + slip;
        const slippedValue = getSegmentAtPointer(angleRef.current);
        if (slippedValue !== landedValue) {
          setResult(slippedValue);
          onVolumeChange(slippedValue);
        }
        draw();
      }, 1500);
      return;
    }

    rafRef.current = requestAnimationFrame(animate);
  }, [draw, onVolumeChange]);

  const handleSpin = useCallback(() => {
    velocityRef.current = 8 + Math.random() * 7; // 8-15 rad/s
    lastTimeRef.current = 0;
    setSpinning(true);
    setLanded(false);
    setResult(null);
    rafRef.current = requestAnimationFrame(animate);
  }, [animate]);

  const handleDoubleOrNothing = useCallback(() => {
    handleSpin();
  }, [handleSpin]);

  // Initial draw
  useEffect(() => {
    draw();
  }, [draw]);

  // Cleanup
  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div
      className="w-full h-full flex flex-col items-center justify-center gap-3 p-4 rounded"
      style={{ backgroundColor: '#0B4D2C' }}
    >
      <canvas
        ref={canvasRef}
        className="w-48 h-48"
        style={{ width: '192px', height: '192px' }}
      />

      {result !== null && (
        <p className="font-bold text-lg" style={{ color: '#B8860B' }}>
          {result}%
        </p>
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
    </div>
  );
}
