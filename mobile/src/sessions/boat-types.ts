/** The kinds of boat of a session, in the order of the list. The codes are stored: don't rename them. */
export const BOAT_TYPES = [
  'windsurf',
  'windfoil',
  'kitesurf',
  'kitefoil',
  'wingfoil',
  'dinghy_single',
  'dinghy_double',
  'catamaran',
  'sportsboat',
  'offshore',
  'other',
] as const;

export type BoatType = (typeof BOAT_TYPES)[number];

export function isBoatType(value: unknown): value is BoatType {
  return BOAT_TYPES.some((boatType) => boatType === value);
}
