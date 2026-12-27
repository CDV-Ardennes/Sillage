/** Web build: no notification. Same API as `notifications.ts`. */
export function startPush(): () => void {
  return () => {};
}

export function useNotificationTap(): void {}
