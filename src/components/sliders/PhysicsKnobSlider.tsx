import { useRef, useState, useEffect, useCallback } from 'react';
import { SliderProps } from '../../types';
import { createKnobPhysics, stepKnobPhysics, knobAngleToVolume } from '../../utils/physics';

const MIN_ANGLE = 0;
const MAX_ANGLE = Math.PI * 1.5; // 270 degrees
const KNOB_SIZE = 160;

function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = KNOB_SIZE * dpr;
  canvas.height = KNOB_SIZE * dpr;
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.scale(dpr, dpr);
  return ctx;
}

function drawKnob(ctx: CanvasRenderingContext2D, angle: number) {
  const cx = KNOB_SIZE / 2;
  const cy = KNOB_SIZE / 2;
  const radius = 58;

  ctx.clearRect(0, 0, KNOB_SIZE, KNOB_SIZE);

  // Outer ring shadow
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
  ctx.fillStyle = '#1a1a1a';
  ctx.fill();

  // Knob body - metallic gradient
  const gradient = ctx.createRadialGradient(cx - 10, cy - 10, 10, cx, cy, radius);
  gradient.addColorStop(0, '#888');
  gradient.addColorStop(0.4, '#666');
  gradient.addColorStop(0.8, '#444');
  gradient.addColorStop(1, '#333');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = gradient;
  ctx.fill();

  // Knurled edge - tiny lines around the perimeter
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (radius - 2), cy + Math.sin(a) * (radius - 2));
    ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  // Tick marks at 0, 25, 50, 75, 100
  const tickR = radius + 14;
  for (let pct = 0; pct <= 100; pct += 25) {
    const tickAngle = MIN_ANGLE + (pct / 100) * (MAX_ANGLE - MIN_ANGLE);
    // Start angle at 7 o'clock (225 degrees = 5π/4)
    const displayAngle = tickAngle + Math.PI * 0.75;
    const tx = cx + Math.cos(displayAngle) * tickR;
    const ty = cy + Math.sin(displayAngle) * tickR;
    ctx.fillStyle = '#888';
    ctx.font = '10px "DM Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${pct}`, tx, ty);

    // Small tick line
    const innerR = radius + 3;
    const outerR = radius + 7;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(displayAngle) * innerR, cy + Math.sin(displayAngle) * innerR);
    ctx.lineTo(cx + Math.cos(displayAngle) * outerR, cy + Math.sin(displayAngle) * outerR);
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  // Indicator line (rotates with angle)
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

  // Indicator dot at end
  ctx.beginPath();
  ctx.arc(
    cx + Math.cos(displayAngle) * lineEnd,
    cy + Math.sin(displayAngle) * lineEnd,
    4, 0, Math.PI * 2
  );
  ctx.fillStyle = '#EF4444';
  ctx.fill();
}

export function PhysicsKnobSlider({ onVolumeChange }: SliderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const physicsRef = useRef(createKnobPhysics());
  const rafRef = useRef(0);
  const isDraggingRef = useRef(false);
  const lastMouseAngleRef = useRef(0);
  const lastMouseTimeRef = useRef(0);
  const [isSpinning, setIsSpinning] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = setupCanvas(canvas);
    if (!ctx) return;
    drawKnob(ctx, physicsRef.current.angle);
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

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDraggingRef.current) return;
      const mouseAngle = getAngleFromMouse(e);
      let delta = mouseAngle - lastMouseAngleRef.current;

      // Handle wrapping
      if (delta > Math.PI) delta -= Math.PI * 2;
      if (delta < -Math.PI) delta += Math.PI * 2;

      physicsRef.current.angle = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE,
        physicsRef.current.angle + delta
      ));

      const now = performance.now();
      const dt = (now - lastMouseTimeRef.current) / 1000;
      if (dt > 0) {
        physicsRef.current.angularVelocity = delta / dt;
      }

      lastMouseAngleRef.current = mouseAngle;
      lastMouseTimeRef.current = now;

      const vol = knobAngleToVolume(physicsRef.current.angle, MIN_ANGLE, MAX_ANGLE);
      onVolumeChange(vol);
      draw();
    };

    const handleMouseUp = () => {
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;

      // Let physics take over with current velocity
      if (Math.abs(physicsRef.current.angularVelocity) > 0.1) {
        physicsRef.current.lastTimestamp = 0;
        setIsSpinning(true);
        rafRef.current = requestAnimationFrame(animate);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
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
        className="cursor-grab active:cursor-grabbing"
        style={{ width: `${KNOB_SIZE}px`, height: `${KNOB_SIZE}px` }}
        onMouseDown={handleMouseDown}
      />
      <p className="text-xs" style={{ color: 'var(--museum-text-muted)' }}>
        {isSpinning ? 'Wheeeee...' : 'Click and drag to flick'}
      </p>
    </div>
  );
}
