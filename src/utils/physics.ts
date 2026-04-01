import { KnobPhysics } from '../types';

/**
 * Create initial physics state for the rotational knob.
 */
export function createKnobPhysics(): KnobPhysics {
  return {
    angle: 0,
    angularVelocity: 0,
    friction: 1.0, // radians/sec² deceleration — deliberately slippery
    lastTimestamp: 0,
  };
}

/**
 * Step the knob physics forward by one frame.
 * Frame-rate independent: uses actual elapsed time, not fixed timestep.
 * Returns new state (doesn't mutate input).
 *
 * minAngle/maxAngle define the volume range (e.g., 0 to 2π for full rotation).
 * Bounces off limits with energy loss.
 */
export function stepKnobPhysics(
  state: KnobPhysics,
  timestamp: number,
  minAngle: number,
  maxAngle: number
): KnobPhysics {
  const dt = state.lastTimestamp === 0
    ? 1 / 60 // assume 60fps for first frame
    : (timestamp - state.lastTimestamp) / 1000;

  // Cap dt to prevent physics explosion if tab was backgrounded
  const clampedDt = Math.min(dt, 0.1);

  let { angle, angularVelocity } = state;
  const { friction } = state;

  // Apply friction (always opposes motion)
  if (angularVelocity > 0) {
    angularVelocity = Math.max(0, angularVelocity - friction * clampedDt);
  } else if (angularVelocity < 0) {
    angularVelocity = Math.min(0, angularVelocity + friction * clampedDt);
  }

  // Update position
  angle += angularVelocity * clampedDt;

  // Bounce off limits (retain 90% energy — bounces wildly)
  if (angle < minAngle) {
    angle = minAngle;
    angularVelocity = Math.abs(angularVelocity) * 0.9;
  } else if (angle > maxAngle) {
    angle = maxAngle;
    angularVelocity = -Math.abs(angularVelocity) * 0.9;
  }

  // Only kill truly tiny velocities — oscillate longer
  if (Math.abs(angularVelocity) < 0.002) {
    angularVelocity = 0;
  }

  return {
    angle,
    angularVelocity,
    friction,
    lastTimestamp: timestamp,
  };
}

/**
 * Map knob angle to volume percentage.
 */
export function knobAngleToVolume(
  angle: number,
  minAngle: number,
  maxAngle: number
): number {
  const range = maxAngle - minAngle;
  if (range === 0) return 0;
  return Math.round(((angle - minAngle) / range) * 100);
}

/**
 * Roulette wheel spin physics. Simpler than knob — just linear deceleration
 * of angular velocity until it stops.
 *
 * Returns { angle, velocity, stopped }
 */
export function stepRouletteWheel(
  angle: number,
  velocity: number,
  dt: number,
  friction: number
): { angle: number; velocity: number; stopped: boolean } {
  if (velocity <= 0) {
    return { angle, velocity: 0, stopped: true };
  }

  const newVelocity = Math.max(0, velocity - friction * dt);
  const newAngle = (angle + newVelocity * dt) % (Math.PI * 2);

  return {
    angle: newAngle,
    velocity: newVelocity,
    stopped: newVelocity === 0,
  };
}
