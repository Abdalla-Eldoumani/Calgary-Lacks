import { SliderConfig } from '../types';
import { MazeSlider } from './sliders/MazeSlider';
import { PhysicsKnobSlider } from './sliders/PhysicsKnobSlider';
import { DemocracySlider } from './sliders/DemocracySlider';
import { ScreamSlider } from './sliders/ScreamSlider';
import { TypingTestSlider } from './sliders/TypingTestSlider';
import { RhythmSlider } from './sliders/RhythmSlider';
import { GitWorkflowSlider } from './sliders/GitWorkflowSlider';
import { TOSSlider } from './sliders/TOSSlider';
import { EyeChartSlider } from './sliders/EyeChartSlider';
import { RouletteSlider } from './sliders/RouletteSlider';
import { PatienceSlider } from './sliders/PatienceSlider';
import { CaptchaSlider } from './sliders/CaptchaSlider';
import { AuctionSlider } from './sliders/AuctionSlider';
import { EmotionalSupportSlider } from './sliders/EmotionalSupportSlider';

/**
 * The exhibition catalog. Order here = display order in the gallery.
 * Descriptions are written in deadpan museum-plaque voice.
 */
export const SLIDER_REGISTRY: SliderConfig[] = [
  {
    id: 'maze',
    exhibitNumber: 1,
    title: 'The Maze',
    description: 'Navigate the labyrinth to adjust your volume. Touching a wall resets all progress.',
    component: MazeSlider,
  },
  {
    id: 'physics-knob',
    exhibitNumber: 2,
    title: 'The Physics Knob',
    description: 'A rotary knob with realistic momentum. Fine control is not a design goal.',
    component: PhysicsKnobSlider,
  },
  {
    id: 'democracy',
    exhibitNumber: 3,
    title: 'The Democracy',
    description: 'Five citizens must reach consensus on your preferred volume level.',
    component: DemocracySlider,
  },
  {
    id: 'scream',
    exhibitNumber: 4,
    title: 'The Scream',
    description: 'Speak your desired volume into existence. Louder input yields louder output.',
    component: ScreamSlider,
  },
  {
    id: 'typing-test',
    exhibitNumber: 5,
    title: 'The Typing Test',
    description: 'Type your desired percentage. Keys have been rearranged for your inconvenience.',
    component: TypingTestSlider,
  },
  {
    id: 'rhythm',
    exhibitNumber: 6,
    title: 'The Rhythm Game',
    description: 'Hit the beat to raise the volume. Miss and it drops. The song plays at current volume.',
    component: RhythmSlider,
  },
  {
    id: 'git-workflow',
    exhibitNumber: 7,
    title: 'The Git Workflow',
    description: 'All volume changes require a pull request, code review, and passing CI.',
    component: GitWorkflowSlider,
  },
  {
    id: 'tos',
    exhibitNumber: 8,
    title: 'The Terms of Service',
    description: 'Please read and accept the Volume Adjustment Terms of Service to proceed.',
    component: TOSSlider,
  },
  {
    id: 'eye-chart',
    exhibitNumber: 9,
    title: 'The Eye Chart',
    description: 'Select your desired volume. Higher values may require excellent vision.',
    component: EyeChartSlider,
  },
  {
    id: 'roulette',
    exhibitNumber: 10,
    title: 'The Roulette',
    description: 'Spin the wheel. Accept your fate.',
    component: RouletteSlider,
  },
  {
    id: 'patience',
    exhibitNumber: 11,
    title: 'The Patience',
    description: 'A perfectly normal volume slider. Nothing is wrong with it.',
    component: PatienceSlider,
  },
  {
    id: 'captcha',
    exhibitNumber: 12,
    title: 'The Captcha',
    description: 'Verify that you are human before adjusting volume. Results may vary.',
    component: CaptchaSlider,
  },
  {
    id: 'auction',
    exhibitNumber: 13,
    title: 'The Auction',
    description: 'Bid against other participants for your preferred volume level. Budget is limited.',
    component: AuctionSlider,
  },
  {
    id: 'emotional-support',
    exhibitNumber: 14,
    title: 'The Emotional Support Slider',
    description: 'This slider cares about you. Perhaps too much.',
    component: EmotionalSupportSlider,
  },
];
