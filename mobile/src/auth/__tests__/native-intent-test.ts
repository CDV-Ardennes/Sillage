import { redirectSystemPath } from '@/auth/native-intent';

describe('redirectSystemPath', () => {
  it('keeps the current screen when Coupée comes back to the app', () => {
    const path = 'fr.cdvardennes.sillage://auth?state=x&code=y';

    expect(redirectSystemPath({ path, initial: false })).toBeNull();
    expect(redirectSystemPath({ path, initial: true })).toBe('/');
  });

  it('keeps the current screen when Garmin comes back to the app', () => {
    for (const path of [
      'sillage://garmin?code=x&state=y',
      'sillage://garmin/?code=x&state=y',
      'sillage://garmin?error=refused',
    ]) {
      expect(redirectSystemPath({ path, initial: false })).toBeNull();
      expect(redirectSystemPath({ path, initial: true })).toBe('/');
    }
  });

  it('leaves the other links', () => {
    expect(redirectSystemPath({ path: 'sillage://map', initial: false })).toBe('sillage://map');
  });
});
