/** Constants of the push notifications (`src/push/`). See ADR 0033. */

/** The Android channel of the notifications, which the API names in each of them. Never change it. */
export const PUSH_CHANNEL = 'garmin-activities';

/** A logout doesn't wait longer for the API. */
export const PUSH_LOGOUT_TIMEOUT_MS = 5000;
