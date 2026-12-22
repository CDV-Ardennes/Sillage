/** UUID v7 (RFC 9562): the time first, so that the sessions sort by age. `expo-crypto` only makes v4. */

/** Random bytes that `uuidV7` needs. */
export const UUID_RANDOM_BYTES = 10;

/** `timestamp` is in milliseconds since epoch. */
export function uuidV7(timestamp: number, random: Uint8Array): string {
  const time = Math.floor(timestamp).toString(16).padStart(12, '0');
  const bytes = Array.from(random.subarray(0, UUID_RANDOM_BYTES));
  bytes[0] = (bytes[0] & 0x0f) | 0x70; // version 7
  bytes[2] = (bytes[2] & 0x3f) | 0x80; // variant of the RFC
  const rest = bytes.map((byte) => byte.toString(16).padStart(2, '0')).join('');

  return [time.slice(0, 8), time.slice(8), rest.slice(0, 4), rest.slice(4, 8), rest.slice(8)].join(
    '-',
  );
}
