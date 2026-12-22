import { Lexend_600SemiBold } from '@expo-google-fonts/lexend/600SemiBold';
import { Lexend_700Bold } from '@expo-google-fonts/lexend/700Bold';
import { useFonts } from 'expo-font';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import '@/i18n';

import AppTabs from '@/components/app-tabs';
import { AuthGate } from '@/components/auth-gate';
import { SplashOverlay } from '@/components/splash-overlay';
import { startGarminSync } from '@/garmin/sync';
import { startUploads } from '@/sessions/upload';
// Defines the speed tracking task at launch (expo-task-manager requirement).
import '@/speed/session';

SplashScreen.preventAutoHideAsync();

export default function TabLayout() {
  const [fontsLoaded, fontsError] = useFonts({ Lexend_600SemiBold, Lexend_700Bold });

  useEffect(() => startUploads(), []);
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
        <AppTabs />
      </AuthGate>
    </ThemeProvider>
  );
}
