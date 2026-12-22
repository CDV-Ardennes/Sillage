import i18n, { defaultLocale } from '@/i18n';

/** One decimal, for the speeds and the distances. */
const oneDecimal = new Intl.NumberFormat(defaultLocale, {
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

  return oneDecimal.format(speedKn);
}

/** A best average speed: `—` for a distance that wasn't reached. */
export function formatBest(speedKn: number | null): string {
  return speedKn === null ? '—' : formatKnots(speedKn);
}

const METERS_PER_MILE = 1852;

/** Formats a distance in nautical miles: `12,4 milles`, `0,8 mille`. */
export function formatMiles(meters: number): string {
  // In French, the plural starts at 2.
  const isPlural = Math.round((meters / METERS_PER_MILE) * 10) >= 20;

  return i18n.t(isPlural ? 'distance.miles' : 'distance.mile', {
    number: oneDecimal.format(meters / METERS_PER_MILE),
  });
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

const day = new Intl.DateTimeFormat(defaultLocale, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/** Formats a day of the API (`2026-12-22`), without a time zone: `22 décembre 2026`. */
export function formatDay(date: string): string {
  const [year, month, dayOfMonth] = date.split('-').map(Number);

  return day.format(new Date(year, month - 1, dayOfMonth));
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
