import { Colors } from '@/constants/theme';

/** The colors of the app. There is one look, so they never change (ADR 0006). */
export function useTheme() {
  return Colors;
}
