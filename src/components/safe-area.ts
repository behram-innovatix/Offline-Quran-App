import { useSafeAreaInsets } from 'react-native-safe-area-context';

/**
 * Bottom padding that clears the phone's system navigation bar (gesture bar or
 * 3-button bar). Android draws the app edge to edge, so content must add this inset.
 */
export function useBottomPad(extra = 0): number {
  return useSafeAreaInsets().bottom + extra;
}
