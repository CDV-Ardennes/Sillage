/**
 * Web build: no speed is shown, so there is no choice. Same API as `units.ts`, without loading SQLite.
 */
import { DEFAULT_UNITS, type Units } from '@/units/types';

export const isUnitsChoiceSupported = false;

export function getUnits(): Units {
  return DEFAULT_UNITS;
}

export function setUnits(): void {}

export function subscribeToUnits(): () => void {
  return () => {};
}
