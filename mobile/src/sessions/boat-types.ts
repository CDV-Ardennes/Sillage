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

/** « Autre » mixes boats that can't be compared: it has no ranking (ADR 0023). */
export type RankedBoatType = Exclude<BoatType, 'other'>;

export function isRankedBoatType(boatType: BoatType): boatType is RankedBoatType {
  return boatType !== 'other';
}

export const RANKED_BOAT_TYPES: readonly RankedBoatType[] = BOAT_TYPES.filter(isRankedBoatType);

export function isBoatType(value: unknown): value is BoatType {
  return BOAT_TYPES.some((boatType) => boatType === value);
}
