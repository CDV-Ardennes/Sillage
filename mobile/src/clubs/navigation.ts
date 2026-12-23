import { router } from 'expo-router';

/** To the screen that opened the page. There is none when a link opened the app on it. */
export function goBack(): void {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace('/profile');
  }
}

export function openClub(id: string): void {
  router.push({ pathname: '/clubs/[id]', params: { id } });
}
