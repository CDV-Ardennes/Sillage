import * as Location from 'expo-location';
import { useEffect, useState } from 'react';

async function askOnce(): Promise<boolean> {
  const current = await Location.getForegroundPermissionsAsync();
  if (current.status !== Location.PermissionStatus.UNDETERMINED) {
    return current.granted;
  }
  return (await Location.requestForegroundPermissionsAsync()).granted;
}

/**
 * The "while in use" location permission, null until it is known. Reads it each time `active` becomes
 * true, so that a change in the settings is seen. Asks the user only when they never answered.
 */
export function useLocationPermission(active: boolean): boolean | null {
  const [granted, setGranted] = useState<boolean | null>(null);

  useEffect(() => {
    if (!active) {
      return;
    }
    let cancelled = false;
    askOnce()
      .catch(() => false)
      .then((answer) => {
        if (!cancelled) {
          setGranted(answer);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [active]);

  return granted;
}
