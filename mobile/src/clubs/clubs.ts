/** The sailing clubs of the API (ADR 0029). A sailor joins one of them at most. */
import type { FeatureCollection, Point } from 'geojson';

import { fetchCollection, getApiUrl, request } from '@/api/client';
import { isPosition } from '@/api/geojson';

export type Club = {
  id: string;
  name: string;
  town: string;
  location: Point;
};

export type ClubDetail = {
  id: string;
  name: string;
  town: string;
  /** The address of the image, which needs no token and changes with the logo. */
  logoUrl: string | null;
  members: number;
};

type ClubPayload = Omit<ClubDetail, 'logoUrl'> & { logo: string | null };

export function fetchClubs(signal?: AbortSignal): Promise<Club[]> {
  return fetchCollection('/api/clubs', isClub, signal);
}

export function clubPath(id: string): string {
  return `/api/clubs/${encodeURIComponent(id)}`;
}

/** `path` comes from `clubPath`. */
export async function fetchClub(path: string, signal?: AbortSignal): Promise<ClubDetail> {
  const response = await request('GET', path, { signal });
  const payload: unknown = await response.json();
  if (!isClubPayload(payload)) {
    throw new Error(`GET ${path} answered an unexpected payload`);
  }
  const { id, name, town, logo, members } = payload;

  return { id, name, town, logoUrl: logo === null ? null : `${getApiUrl()}${logo}`, members };
}

/** The clubs whose name or town has every word of the text, in alphabetical order. Without text: all of them. */
export function searchClubs(clubs: readonly Club[], text: string): Club[] {
  const words = simplify(text).split(' ');

  return clubs
    .filter(({ name, town }) => {
      const searched = simplify(`${name} ${town}`);

      return words.every((word) => searched.includes(word));
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export function toClubFeatures(clubs: readonly Club[]): FeatureCollection<Point, { id: string }> {
  return {
    type: 'FeatureCollection',
    features: clubs.map(({ id, location }) => ({
      type: 'Feature',
      geometry: location,
      properties: { id },
    })),
  };
}

/** Without accents, capitals or punctuation: « Mézières » and « mezieres » are the same. */
function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function isClub(value: unknown): value is Club {
  return hasIdentity(value) && 'location' in value && isPoint(value.location);
}

function isClubPayload(value: unknown): value is ClubPayload {
  return (
    hasIdentity(value) &&
    'logo' in value &&
    (value.logo === null || typeof value.logo === 'string') &&
    'members' in value &&
    typeof value.members === 'number'
  );
}

function hasIdentity(value: unknown): value is { id: string; name: string; town: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'id' in value &&
    typeof value.id === 'string' &&
    'name' in value &&
    typeof value.name === 'string' &&
    'town' in value &&
    typeof value.town === 'string'
  );
}

function isPoint(value: unknown): value is Point {
  return (
    typeof value === 'object' &&
    value !== null &&
    'type' in value &&
    value.type === 'Point' &&
    'coordinates' in value &&
    isPosition(value.coordinates)
  );
}
