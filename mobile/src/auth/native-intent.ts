import { REDIRECT_URI } from '@/constants/auth';
import { GARMIN_RETURN_URL } from '@/constants/garmin';

/** Each one with its query. The scheme can come back with a slash after the host. */
function isReturnFromBrowser(path: string): boolean {
  return [REDIRECT_URI, GARMIN_RETURN_URL].some(
    (url) => path === url || path.startsWith(`${url}?`) || path.startsWith(`${url}/?`),
  );
}

/**
 * The return of Coupée, or of Garmin (ADR 0028), to the app is not a route: the code that opened the browser reads it.
 * Android also gives it to Expo Router, which would show an unknown page. Null keeps the current screen.
 */
export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): string | null {
  if (isReturnFromBrowser(path)) {
    return initial ? '/' : null;
  }

  return path;
}
