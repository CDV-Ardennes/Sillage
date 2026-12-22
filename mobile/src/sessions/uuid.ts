/** The UUIDs of RFC 9562 that `expo-crypto` doesn't make: it only makes v4. */
import { CryptoDigestAlgorithm, digest } from 'expo-crypto';

/** Random bytes that `uuidV7` needs. */
export const UUID_RANDOM_BYTES = 10;

function format(bytes: ArrayLike<number>): string {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');

  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-');
}

/** The time first, so that the sessions sort by age. `timestamp` is in milliseconds since epoch. */
export function uuidV7(timestamp: number, random: Uint8Array): string {
  const time = Math.floor(timestamp).toString(16).padStart(12, '0');
  const bytes = Array.from(random.subarray(0, UUID_RANDOM_BYTES));
  bytes[0] = (bytes[0] & 0x0f) | 0x70; // version 7
  bytes[2] = (bytes[2] & 0x3f) | 0x80; // variant of the RFC

  return format([...parse(time), ...bytes]);
}

function parse(hex: string): number[] {
  return (hex.match(/../g) ?? []).map((byte) => parseInt(byte, 16));
}

/** Always the same UUID for the same name in the same namespace, which is a UUID. */
export async function uuidV5(namespace: string, name: string): Promise<string> {
  const data = Uint8Array.from([
    ...parse(namespace.replaceAll('-', '')),
    ...new TextEncoder().encode(name),
  ]);
  const bytes = new Uint8Array(await digest(CryptoDigestAlgorithm.SHA1, data)).slice(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50; // version 5
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant of the RFC

  return format(bytes);
}
