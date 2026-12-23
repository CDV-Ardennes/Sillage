import i18n, { defaultLocale } from '@/i18n';
import type { Units } from '@/units/types';

/** One decimal, for the speeds and the distances. */
const oneDecimal = new Intl.NumberFormat(defaultLocale, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const METERS_PER_MILE = 1852;
/** Exact: a knot is one nautical mile per hour. */
const KMH_PER_KNOT = METERS_PER_MILE / 1000;

/** The widest speed in each unit (the filter stops at 70 kn). */
export const WIDEST_SPEED: Record<Units, string> = { nautical: '70,0', metric: '129,6' };

/** Formats a speed given in knots, with one decimal, in French: `6,4`. `–,–` when unknown. */
export function formatSpeed(speedKn: number | null, units: Units): string {
  if (speedKn === null) {
    return '–,–';
  }

  return oneDecimal.format(units === 'metric' ? speedKn * KMH_PER_KNOT : speedKn);
}

/** A best average speed: `—` for a distance that wasn't reached. */
export function formatBest(speedKn: number | null, units: Units): string {
  return speedKn === null ? '—' : formatSpeed(speedKn, units);
}

/** Formats a distance given in meters: `12,4 milles`, `0,8 mille`, or `23,0 km`. */
export function formatDistance(meters: number, units: Units): string {
  if (units === 'metric') {
    return i18n.t('distance.kilometers', { number: oneDecimal.format(meters / 1000) });
  }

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
