import { useRef, useState, useEffect, useCallback } from 'react';
import { SliderProps } from '../../types';
import { createKnobPhysics, stepKnobPhysics, knobAngleToVolume } from '../../utils/physics';

const MIN_ANGLE = 0;
const MAX_ANGLE = Math.PI * 1.5; // 270 degrees
const KNOB_SIZE = 160;

const TROLL_MESSAGES = [
  'Oops, butter fingers',
  'Knob loosening...',
  'Recalibrating gyroscope...',
  'Greasing bearings...',
  'Input lag detected (this is a feature)',
  'Are you sure you meant to go there?',
  'Sensitivity recalibrated',
  'Direction inverted for your convenience',
  'Knob firmware updating...',
  'Please hold still...',
];

function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = KNOB_SIZE * dpr;
  canvas.height = KNOB_SIZE * dpr;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.scale(dpr, dpr);
  return ctx;
}

function drawKnob(ctx: CanvasRenderingContext2D, angle: number, jitter: number) {
  const cx = KNOB_SIZE / 2;
  const cy = KNOB_SIZE / 2;
  const radius = 58;

  ctx.clearRect(0, 0, KNOB_SIZE, KNOB_SIZE);

  // Outer ring shadow
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1a1a';
  ctx.fill();

  // Knob body - metallic gradient with color jitter
  const rShift = Math.floor(jitter * 30);
  const gradient = ctx.createRadialGradient(cx - 10, cy - 10, 10, cx, cy, radius);
  gradient.addColorStop(0, `rgb(${136 + rShift}, ${136 - rShift}, ${136})`);
  gradient.addColorStop(0.4, `rgb(${102 - rShift}, ${102 + rShift}, ${102})`);
  gradient.addColorStop(0.8, '#444');
  gradient.addColorStop(1, '#333');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Knurled edge
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (radius - 2), cy + Math.sin(a) * (radius - 2));
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Tick marks — deliberately mislabeled
  const tickR = radius + 14;
  const mislabel = [0, 50, 25, 100, 75]; // wrong order
  for (let idx = 0; idx < 5; idx++) {
    const pct = idx * 25;
    const tickAngle = MIN_ANGLE + (pct / 100) * (MAX_ANGLE - MIN_ANGLE);
    const displayAngle = tickAngle + Math.PI * 0.75;
    const tx = cx + Math.cos(displayAngle) * tickR;
    const ty = cy + Math.sin(displayAngle) * tickR;
    ctx.fillStyle = '#888';
    ctx.font = '10px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${mislabel[idx]}`, tx, ty);

    const innerR = radius + 3;
    const outerR = radius + 7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(displayAngle) * innerR, cy + Math.sin(displayAngle) * innerR);
    ctx.lineTo(cx + Math.cos(displayAngle) * outerR, cy + Math.sin(displayAngle) * outerR);
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Indicator line
  const displayAngle = angle + Math.PI * 0.75;
  const lineStart = 12;
  const lineEnd = radius - 6;
  ctx.beginPath();
  ctx.moveTo(cx + Math.cos(displayAngle) * lineStart, cy + Math.sin(displayAngle) * lineStart);
  ctx.lineTo(cx + Math.cos(displayAngle) * lineEnd, cy + Math.sin(displayAngle) * lineEnd);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.stroke();

  // Indicator dot — occasionally disappears
  if (Math.random() > 0.15) {
    ctx.beginPath();
    ctx.arc(
      cx + Math.cos(displayAngle) * lineEnd,
      cy + Math.sin(displayAngle) * lineEnd,
      4, 0, Math.PI * 2
    );
    ctx.fillStyle = '#EF4444';
    ctx.fill();
  }
}

export function PhysicsKnobSlider({ onVolumeChange }: SliderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef(createKnobPhysics());
  const rafRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastMouseAngleRef = useRef(0);
  const lastMouseTimeRef = useRef(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [statusMsg, setStatusMsg] = useState('Click and drag to flick');

  // Cursed refs
  const directionMultiplierRef = useRef(1);
  const sensitivityRef = useRef(1);
  const queueTimersRef = useRef<number[]>([]);
  const jitterRef = useRef(0);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas);
    if (!ctx) return;
    jitterRef.current = Math.random();
    drawKnob(ctx, physicsRef.current.angle, jitterRef.current);
  }, []);

  const animate = useCallback((timestamp: number) => {
    const state = stepKnobPhysics(physicsRef.current, timestamp, MIN_ANGLE, MAX_ANGLE);
    physicsRef.current = state;

    const vol = knobAngleToVolume(state.angle, MIN_ANGLE, MAX_ANGLE);
    onVolumeChange(vol);
    draw();

    if (state.angularVelocity !== 0 || isDraggingRef.current) {
      rafRef.current = requestAnimationFrame(animate);
    } else {
      setIsSpinning(false);
    }
  }, [draw, onVolumeChange]);

  const getAngleFromMouse = useCallback((e: MouseEvent | React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return 0;
    const rect = canvas.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(e.clientY - cy, e.clientX - cx) - Math.PI * 0.75;
  }, []);

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    isDraggingRef.current = true;
    lastMouseAngleRef.current = getAngleFromMouse(e);
    lastMouseTimeRef.current = performance.now();
    physicsRef.current.angularVelocity = 0;
    cancelAnimationFrame(rafRef.current);
  }, [getAngleFromMouse]);

  // Random direction reversal every 3s
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (Math.random() < 0.3) {
        directionMultiplierRef.current *= -1;
        setStatusMsg(TROLL_MESSAGES[Math.floor(Math.random() * TROLL_MESSAGES.length)]);
      }
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Random sensitivity chaos every 2s
  useEffect(() => {
    const interval = window.setInterval(() => {
      sensitivityRef.current = 0.2 + Math.random() * 3.8; // 0.2x to 4.0x
      if (Math.random() < 0.3) {
        setStatusMsg(TROLL_MESSAGES[Math.floor(Math.random() * TROLL_MESSAGES.length)]);
      }
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const processQueuedMove = (mouseAngle: number, time: number) => {
      if (!isDraggingRef.current) return;

      let delta = mouseAngle - lastMouseAngleRef.current;

      // Handle wrapping
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;

      // Apply direction reversal and sensitivity chaos
      delta *= directionMultiplierRef.current * sensitivityRef.current;

      physicsRef.current.angle = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE,
        physicsRef.current.angle + delta
      ));

      const dt = (time - lastMouseTimeRef.current) / 1000;
      if (dt > 0) {
        physicsRef.current.angularVelocity = delta / dt;
      }

      lastMouseAngleRef.current = mouseAngle;
      lastMouseTimeRef.current = time;

      const vol = knobAngleToVolume(physicsRef.current.angle, MIN_ANGLE, MAX_ANGLE);
      onVolumeChange(vol);
      draw();
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const mouseAngle = getAngleFromMouse(e);
      const time = performance.now();

      // Input lag: queue with 200-500ms random delay
      const delay = 200 + Math.random() * 300;
      const timer = window.setTimeout(() => {
        processQueuedMove(mouseAngle, time);
      }, delay);
      queueTimersRef.current.push(timer);

      // Keep queue bounded
      if (queueTimersRef.current.length > 10) {
        const old = queueTimersRef.current.shift();
        if (old) clearTimeout(old);
      }
    };

    const handleMouseUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;

      // Clear pending queue
      queueTimersRef.current.forEach(t => clearTimeout(t));
      queueTimersRef.current = [];

      // Greasy slip: multiply velocity by 2-5x and add random offset
      const slipMultiplier = 2 + Math.random() * 3;
      const randomOffset = (Math.random() - 0.5) * 2;
      physicsRef.current.angularVelocity =
        physicsRef.current.angularVelocity * slipMultiplier + randomOffset;

      physicsRef.current.lastTimestamp = 0;
      setIsSpinning(true);
      setStatusMsg(TROLL_MESSAGES[Math.floor(Math.random() * TROLL_MESSAGES.length)]);
      rafRef.current = requestAnimationFrame(animate);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      queueTimersRef.current.forEach(t => clearTimeout(t));
    };
  }, [getAngleFromMouse, draw, onVolumeChange, animate]);

  // Initial draw
  useEffect(() => { draw(); }, [draw]);

  // Cleanup
  useEffect(() => {
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3 p-4">
      <canvas
        ref={canvasRef}
        role="slider"
        aria-label="Rotational volume knob"
        aria-valuemin={0}
        aria-valuemax={100}
        className="cursor-grab active:cursor-grabbing"
        style={{ width: `${KNOB_SIZE}px`, height: `${KNOB_SIZE}px` }}
        onMouseDown={handleMouseDown}
        tabIndex={0}
      />
      <p className="text-xs text-center" style={{
        color: 'var(--museum-text-muted)',
        fontFamily: "'Comic Neue', cursive",
        transition: 'opacity 0.3s',
      }}>
        {isSpinning ? 'Wheeeee... (trying to stop)' : statusMsg}
      </p>
    </div>
  );
}
