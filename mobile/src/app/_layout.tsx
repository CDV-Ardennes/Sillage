import { Lexend_500Medium } from '@expo-google-fonts/lexend/500Medium';
import { Lexend_600SemiBold } from '@expo-google-fonts/lexend/600SemiBold';
import { Lexend_700Bold } from '@expo-google-fonts/lexend/700Bold';
import { useFonts } from 'expo-font';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import '@/i18n';

import { AuthGate } from '@/components/auth-gate';
import { NotificationTap } from '@/components/notification-tap';
import { SplashOverlay } from '@/components/splash-overlay';
import { Colors } from '@/constants/theme';
import { startGarminSync } from '@/garmin/sync';
import { startPush } from '@/push/notifications';
import { startUploads } from '@/sessions/upload';
// Defines the speed tracking task at launch (expo-task-manager requirement).
import '@/speed/session';

SplashScreen.preventAutoHideAsync();

/** The tabs, and the pages of the clubs above them (ADR 0029). */
export default function RootLayout() {
  const [fontsLoaded, fontsError] = useFonts({
    Lexend_500Medium,
    Lexend_600SemiBold,
    Lexend_700Bold,
  });

  useEffect(() => startUploads(), []);
  // Before the first reading of Garmin, which it follows.
  useEffect(() => startPush(), []);
  useEffect(() => startGarminSync(), []);

  // The splash screen stays until the overlay is laid out. Without the fonts, the system font is used.
  if (!fontsLoaded && fontsError === null) {
    return null;
  }

  return (
    <ThemeProvider value={DefaultTheme}>
      <StatusBar style="dark" />
      <SplashOverlay />
      <AuthGate>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'none',
            contentStyle: { backgroundColor: Colors.blue },
          }}
        />
        <NotificationTap />
      </AuthGate>
    </ThemeProvider>
  );
}
