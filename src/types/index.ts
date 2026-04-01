import { ComponentType } from 'react';

/**
 * Every slider component receives these props.
 * volume: current value 0-100
 * onVolumeChange: call this to update volume (will be clamped by SliderCard)
 */
export interface SliderProps {
  volume: number;
  onVolumeChange: (volume: number) => void;
  audioContext?: AudioContext | null;
}

/**
 * Registry entry for a slider. Used by Gallery to render the exhibit grid.
 */
export interface SliderConfig {
  id: string;
  exhibitNumber: number;
  title: string;
  description: string;
  component: ComponentType<SliderProps>;
}

/**
 * Democracy slider voter. Each voter has a personality that affects
 * how they respond to different persuasion strategies.
 */
export interface Voter {
  name: string;
  opinion: number; // 0-100, their current preferred volume
  personality: VoterPersonality;
  portrait: string; // emoji, because why not
}

export type VoterPersonality =
  | 'stubborn'      // barely moves regardless of strategy
  | 'pushover'      // moves a lot on any strategy
  | 'contrarian'    // moves opposite to majority
  | 'emotional'     // only responds to emotional appeals
  | 'logical';      // only responds to logical arguments

/**
 * Persuasion strategies for the Democracy slider.
 */
export type PersuasionStrategy =
  | 'emotion'
  | 'bribe'
  | 'threaten'
  | 'logic'
  | 'blackmail';

/**
 * Auction slider bot bidder.
 */
export interface AuctionBot {
  name: string;
  budget: number;
  aggression: number; // 0-1, how likely to outbid
  currentBid: number;
}

/**
 * Git workflow stages.
 */
export type GitStage =
  | 'write-commit'
  | 'submit-pr'
  | 'review'
  | 'address-comments'
  | 'ci-running'
  | 'merge'
  | 'deployed';

/**
 * Maze cell for the maze generator.
 */
export interface MazeCell {
  row: number;
  col: number;
  walls: {
    top: boolean;
    right: boolean;
    bottom: boolean;
    left: boolean;
  };
  visited: boolean;
}

/**
 * Physics state for the rotational knob.
 */
export interface KnobPhysics {
  angle: number;          // current angle in radians
  angularVelocity: number; // radians per second
  friction: number;        // deceleration rate
  lastTimestamp: number;   // for delta time calculation
}

/**
 * Rhythm game arrow direction.
 */
export type ArrowDirection = 'up' | 'down' | 'left' | 'right';

export interface FallingArrow {
  id: number;
  direction: ArrowDirection;
  y: number;          // current y position (0 = top, 1 = target line)
  speed: number;      // units per second
  hit: boolean;       // already scored
  missed: boolean;    // passed the target without being hit
  isTrap?: boolean;   // trap arrows penalize hits instead of rewarding them
}
