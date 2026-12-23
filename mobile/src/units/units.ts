/**
 * The units chosen on this phone (ADR 0032), an external store so that every screen follows a change. Only the display
 * uses them: the speeds stay in knots and the distances in meters everywhere else.
 */
import KeyValueStore from 'expo-sqlite/kv-store';

import { DEFAULT_UNITS, UNITS, type Units } from '@/units/types';

export const isUnitsChoiceSupported = true;

const UNITS_KEY = 'units';

/** Null until the first read. */
let current: Units | null = null;
const listeners = new Set<() => void>();

function readUnits(): Units {
  try {
    const stored = KeyValueStore.getItemSync(UNITS_KEY);

    return UNITS.find((units) => units === stored) ?? DEFAULT_UNITS;
  } catch {
    return DEFAULT_UNITS;
  }
}

export function getUnits(): Units {
  current ??= readUnits();

  return current;
}

export function setUnits(units: Units): void {
  current = units;
  try {
    KeyValueStore.setItemSync(UNITS_KEY, units);
  } catch {
    // The choice still applies until the app is closed.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToUnits(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
