import { formatDuration, formatKnots } from '@/speed/format';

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
