/** The legal pages, served by the API (ADR 0030). Without API there is no login, and nothing shows their links. */
import { openBrowserAsync } from 'expo-web-browser';

import { getApiUrl } from '@/api/client';

const PATHS = {
  notice: '/mentions-legales',
  terms: '/conditions-utilisation',
  privacy: '/confidentialite',
} as const;

export type LegalPage = keyof typeof PATHS;

/** Opens the page in the browser. Throws when the phone has none. */
export async function openLegalPage(page: LegalPage): Promise<void> {
  const baseUrl = getApiUrl();
  if (baseUrl === null) {
    throw new Error('EXPO_PUBLIC_API_URL is not set');
  }
  await openBrowserAsync(`${baseUrl}${PATHS[page]}`);
}
