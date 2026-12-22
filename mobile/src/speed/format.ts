import { defaultLocale } from '@/i18n';

const knots = new Intl.NumberFormat(defaultLocale, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** The widest speed (the filter stops at 70 kn). */
export const WIDEST_SPEED = '70,0';

/** Formats a speed in knots with one decimal, in French: `6,4`. `–,–` when unknown. */
export function formatKnots(speedKn: number | null): string {
  if (speedKn === null) {
    return '–,–';
  }

  return knots.format(speedKn);
}

/** A best average speed: `—` for a distance that wasn't reached. */
export function formatBest(speedKn: number | null): string {
  return speedKn === null ? '—' : formatKnots(speedKn);
}

const dateTime = new Intl.DateTimeFormat(defaultLocale, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/** Formats a time (milliseconds since epoch) in the time zone of the phone: `22 décembre 2026 à 14:05`. */
export function formatDateTime(timestamp: number): string {
  return dateTime.format(timestamp);
}

/** Formats a duration: `42:18`, then `1:02:09` from one hour. */
export function formatDuration(milliseconds: number): string {
  const seconds = Math.floor(milliseconds / 1000);
  const twoDigits = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor(seconds / 60) % 60;

  return hours === 0
    ? `${minutes}:${twoDigits(seconds % 60)}`
    : `${hours}:${twoDigits(minutes)}:${twoDigits(seconds % 60)}`;
}
