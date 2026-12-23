/** The profile of the sailor who is logged in: `/api/me`. */
import { ApiError, request } from '@/api/client';

/** The club in the profile (ADR 0029). */
export type ProfileClub = { id: string; name: string };

export type Profile = {
  id: string;
  /** The only public identity of the sailor. */
  nickname: string;
  club: ProfileClub | null;
};

/** The copy of a former version of the app, or a former API, has no `club`. */
type ProfilePayload = Omit<Profile, 'club'> & { club?: ProfileClub | null };

const PATH = '/api/me';
const CLUB_PATH = '/api/me/club';

/** Null when the sailor has not chosen a nickname yet. */
export async function fetchProfile(): Promise<Profile | null> {
  try {
    return await readProfile(await request('GET', PATH));
  } catch (error) {
    if (isNotFound(error)) {
      return null;
    }
    throw error;
  }
}

export async function createProfile(nickname: string): Promise<Profile> {
  return readProfile(await request('POST', PATH, { body: { nickname } }));
}

export async function renameProfile(nickname: string): Promise<Profile> {
  return readProfile(await request('PATCH', PATH, { body: { nickname } }));
}

/** The former club is replaced. */
export async function joinClub(id: string): Promise<Profile> {
  return readProfile(await request('PUT', CLUB_PATH, { body: { club: id } }));
}

export async function leaveClub(): Promise<void> {
  await request('DELETE', CLUB_PATH);
}

/** A profile that is already deleted is not an error. */
export async function deleteProfile(): Promise<void> {
  try {
    await request('DELETE', PATH);
  } catch (error) {
    if (!isNotFound(error)) {
      throw error;
    }
  }
}

/** Null when the value isn't a profile. */
export function toProfile(value: unknown): Profile | null {
  if (!isProfilePayload(value)) {
    return null;
  }
  const { id, nickname, club = null } = value;

  return { id, nickname, club: club === null ? null : { id: club.id, name: club.name } };
}

function isProfilePayload(value: unknown): value is ProfilePayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'nickname' in value &&
    typeof value.nickname === 'string' &&
    (!('club' in value) || value.club === null || isProfileClub(value.club))
  );
}

function isProfileClub(value: unknown): value is ProfileClub {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string'
  );
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

async function readProfile(response: Response): Promise<Profile> {
  const profile = toProfile(await response.json());
  if (profile === null) {
    throw new Error(`${PATH} answered an unexpected payload`);
  }

  return profile;
}
