import { uuidV7 } from '@/sessions/uuid';

const zeros = new Uint8Array(10);
const ones = new Uint8Array(10).fill(255);

describe('uuidV7', () => {
  it('makes the example of RFC 9562', () => {
    const random = Uint8Array.from([0x0c, 0xc3, 0x18, 0xc4, 0xdc, 0x0c, 0x0c, 0x07, 0x39, 0x8f]);

    expect(uuidV7(0x017f22e279b0, random)).toBe('017f22e2-79b0-7cc3-98c4-dc0c0c07398f');
  });

  it.each([
    ['zeros', zeros, '00000000-0001-7000-8000-000000000000'],
    ['ones', ones, '00000000-0001-7fff-bfff-ffffffffffff'],
  ])('sets the version and the variant over %s', (_, random, expected) => {
    expect(uuidV7(1, random)).toBe(expected);
  });

  it('sorts by time', () => {
    expect(uuidV7(1_766_300_000_000, ones) < uuidV7(1_766_300_000_001, zeros)).toBe(true);
  });
});
