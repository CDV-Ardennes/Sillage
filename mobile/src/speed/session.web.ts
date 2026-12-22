/**
 * Web build: no speed measurement (no background location). Same API as `session.ts`.
 */
import { idleSession, type SessionState } from './types';

export const isSessionSupported = false;

export function isMeasuring(): boolean {
  return false;
}

export function getSessionSnapshot(): SessionState {
  return idleSession;
}

export function subscribeToSession(): () => void {
  return () => {};
}

export async function startSession(): Promise<void> {}

export async function stopSession(): Promise<void> {}

export function dismissResult(): void {}
