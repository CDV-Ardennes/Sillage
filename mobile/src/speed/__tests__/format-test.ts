import {
  formatBest,
  formatDateTime,
  formatDuration,
  formatKnots,
  formatMiles,
} from '@/speed/format';

describe('formatKnots', () => {
  it.each([
    [6.4, '6,4'],
    [6.44, '6,4'],
    [6.46, '6,5'],
    [0, '0,0'],
    [32.1, '32,1'],
  ])('formats %p kn as %p', (speed, text) => {
    expect(formatKnots(speed)).toBe(text);
  });

  it('shows a placeholder for an unknown speed', () => {
    expect(formatKnots(null)).toBe('–,–');
  });
});

describe('formatMiles', () => {
  it.each([
    [22_964.8, '12,4 milles'],
    [3704, '2,0 milles'],
    [3500, '1,9 mille'],
    [0, '0,0 mille'],
  ])('formats %p m as %p', (meters, text) => {
    expect(formatMiles(meters)).toBe(text);
  });
});

describe('formatBest', () => {
  it('shows a dash for a distance that was not reached', () => {
    expect(formatBest(null)).toBe('—');
    expect(formatBest(6.46)).toBe('6,5');
  });
});

describe('formatDateTime', () => {
  it('gives the date and the time of the phone', () => {
    const text = formatDateTime(new Date(2026, 11, 22, 14, 5).getTime());

    expect(text).toMatch(/^22 décembre 2026\D+14:05$/);
  });
});

describe('formatDuration', () => {
  it.each([
    [0, '0:00'],
    [5999, '0:05'],
    [2538000, '42:18'],
    [3729000, '1:02:09'],
  ])('formats %p ms as %p', (milliseconds, text) => {
    expect(formatDuration(milliseconds)).toBe(text);
  });
});
