/** Constants of the import of FIT files (`src/imports/`). See ADR 0027. */

/**
 * Namespace of the UUID v5 of the imported sessions. Never change it: the same file would get another id, and would be
 * imported twice.
 */
export const IMPORT_NAMESPACE = '0b02991b-ae7f-4245-84fe-7916bf8a7939';

/** A longer session is refused by the API (`App\Validator\Fixes`). */
export const MAX_POINTS = 100_000;

/** A day of a watch is about 3 MB. A larger file would fill the memory of the phone. */
export const MAX_FILE_BYTES = 50_000_000;
