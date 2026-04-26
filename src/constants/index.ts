/**
 * KF Stock Design System - Central Export
 * Export tất cả design constants
 */

// Colors
export { Primary, Accent, Semantic, Neutral, Stock, Brand } from './colors';

// Spacing
export { Spacing, ComponentSpacing } from './spacing';

// Typography
export { 
  FontSizes, 
  FontWeights, 
  LineHeights, 
  Typography,
} from './fonts';

// Shadows
export { Shadows } from './shadows';

// Border Radius
export { BorderRadius } from './borderRadius';

// App Theme tokens (dark / light)
export { darkColors, lightColors, Gradients, AvatarGradients } from './appTheme';
export type { AppColors } from './appTheme';

// App constants
export const APP_NAME = 'KF Stock';

// Timing constants
export {
  RECONNECT_DELAY_MS,
  SCROLL_TO_END_DELAY_MS,
  SIGNALR_CONNECT_DELAY_MS,
  SEARCH_DEBOUNCE_MS,
} from './timing';

