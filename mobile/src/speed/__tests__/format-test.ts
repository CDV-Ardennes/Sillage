import {
  formatBest,
  formatDateTime,
  formatDistance,
  formatDuration,
  formatSpeed,
} from '@/speed/format';

describe('formatSpeed', () => {
  it.each([
    [6.4, '6,4'],
    [6.44, '6,4'],
    [6.46, '6,5'],
    [0, '0,0'],
    [32.1, '32,1'],
  ])('formats %p kn as %p', (speed, text) => {
    expect(formatSpeed(speed, 'nautical')).toBe(text);
  });

  it.each([
    [10, '18,5'],
    [70, '129,6'],
    // From the unrounded speed: 6,4 kn would be 11,9 km/h.
    [6.44, '11,9'],
    [6.36, '11,8'],
    [0, '0,0'],
  ])('formats %p kn as %p km/h', (speed, text) => {
    expect(formatSpeed(speed, 'metric')).toBe(text);
  });

  it('shows a placeholder for an unknown speed', () => {
    expect(formatSpeed(null, 'nautical')).toBe('–,–');
    expect(formatSpeed(null, 'metric')).toBe('–,–');
  });
});

describe('formatDistance', () => {
  it.each([
    [22_964.8, '12,4 milles'],
    [3704, '2,0 milles'],
    [3500, '1,9 mille'],
    [0, '0,0 mille'],
  ])('formats %p m as %p', (meters, text) => {
    expect(formatDistance(meters, 'nautical')).toBe(text);
  });

  it.each([
    [22_964.8, '23,0\u00a0km'],
    [1852, '1,9\u00a0km'],
    [0, '0,0\u00a0km'],
  ])('formats %p m as %p', (meters, text) => {
    expect(formatDistance(meters, 'metric')).toBe(text);
  });
});

describe('formatBest', () => {
  it('shows a dash for a distance that was not reached', () => {
    expect(formatBest(null, 'nautical')).toBe('—');
    expect(formatBest(null, 'metric')).toBe('—');
    expect(formatBest(6.46, 'nautical')).toBe('6,5');
    expect(formatBest(6.46, 'metric')).toBe('12,0');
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
