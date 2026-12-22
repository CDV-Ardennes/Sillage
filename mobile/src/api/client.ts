/** Reads of the Sillage API (JSON-LD with Hydra). */

/** What the API sends is not trusted: `isMember` checks each member before the app uses it. */
export async function fetchCollection<T>(
  path: string,
  isMember: (value: unknown) => value is T,
  signal?: AbortSignal,
): Promise<T[]> {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL;
  if (!baseUrl) {
    throw new Error('EXPO_PUBLIC_API_URL is not set');
  }

  const response = await fetch(`${baseUrl.replace(/\/+$/, '')}${path}`, {
    headers: { Accept: 'application/ld+json' },
    signal,
  });
  if (!response.ok) {
    throw new Error(`GET ${path} answered ${response.status}`);
  }

  const payload: unknown = await response.json();
  if (!isCollection(payload) || !payload.member.every(isMember)) {
    throw new Error(`GET ${path} answered an unexpected payload`);
  }

  return payload.member;
}

function isCollection(value: unknown): value is { member: unknown[] } {
  return (
    typeof value === 'object' && value !== null && 'member' in value && Array.isArray(value.member)
  );
}
