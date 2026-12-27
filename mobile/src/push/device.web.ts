/** Web build: no login, so no notification. Same API as `device.ts`, without loading `expo-notifications`. */
export function isPushSupported(): boolean {
  return false;
}

export function isPushOn(): boolean {
  return false;
}

export function subscribeToPush(): () => void {
  return () => {};
}

export async function canOfferPush(): Promise<boolean> {
  return false;
}

export async function turnPushOn(): Promise<boolean> {
  return false;
}

export async function turnPushOff(): Promise<void> {}

export function finishEnding(): void {}

export async function checkPush(): Promise<void> {}

export async function tellLogout(): Promise<void> {}

export function forgetPush(): void {}
