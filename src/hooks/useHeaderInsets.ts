import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Extra breathing room below the status bar, applied consistently across all screen headers. */
const HEADER_EXTRA_TOP = 10;

/**
 * Returns the correct paddingTop for screen headers.
 * Change HEADER_EXTRA_TOP once to affect every screen.
 */
export function useHeaderInsets(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.top, 12) + HEADER_EXTRA_TOP;
}
