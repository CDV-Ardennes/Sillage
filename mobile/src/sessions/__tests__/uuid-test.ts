import { uuidV5, uuidV7 } from '@/sessions/uuid';

jest.mock('expo-crypto', () => jest.requireActual('@/auth/__tests__/coupee-mock').mockCrypto);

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

describe('uuidV5', () => {
  it('makes the example of RFC 9562', async () => {
    const dns = '6ba7b810-9dad-11d1-80b4-00c04fd430c8';

    expect(await uuidV5(dns, 'www.example.com')).toBe('2ed6657d-e927-568b-95e1-2665a8aea6a2');
  });
});
