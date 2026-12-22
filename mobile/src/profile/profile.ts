/** The profile of the sailor who is logged in: `/api/me`. */
import { ApiError, request } from '@/api/client';

export type Profile = {
  id: string;
  /** The only public identity of the sailor. */
  nickname: string;
};

const PATH = '/api/me';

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

export function isProfile(value: unknown): value is Profile {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'nickname' in value &&
    typeof value.nickname === 'string'
  );
}

function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

async function readProfile(response: Response): Promise<Profile> {
  const payload: unknown = await response.json();
  if (!isProfile(payload)) {
    throw new Error(`${PATH} answered an unexpected payload`);
  }

  return { id: payload.id, nickname: payload.nickname };
}
