import { formatKnots } from '@/speed/format';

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
