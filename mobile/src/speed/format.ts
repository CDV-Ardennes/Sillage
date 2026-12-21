import { defaultLocale } from '@/i18n';

const knots = new Intl.NumberFormat(defaultLocale, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

/** Formats a speed in knots with one decimal, in French: `6,4`. `–,–` when unknown. */
export function formatKnots(speedKn: number | null): string {
  if (speedKn === null) {
    return '–,–';
  }

  return knots.format(speedKn);
}
