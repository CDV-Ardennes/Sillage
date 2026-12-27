import { useNotificationTap } from '@/push/notifications';

/** Shows nothing. It is next to the navigator, so that a tap on a notification can open a screen (ADR 0033). */
export function NotificationTap() {
  useNotificationTap();

  return null;
}
