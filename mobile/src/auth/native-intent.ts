import { REDIRECT_URI } from '@/constants/auth';

/**
 * The return of Coupée to the app is not a route: `expo-auth-session` reads it. Android also gives it to Expo Router,
 * which would show an unknown page. Null keeps the current screen.
 */
export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): string | null {
  if (path === REDIRECT_URI || path.startsWith(`${REDIRECT_URI}?`)) {
    return initial ? '/' : null;
  }

  return path;
}
