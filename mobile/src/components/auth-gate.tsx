import { useEffect, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { restoreAuth } from '@/auth/session';
import { LoginScreen } from '@/components/login-screen';
import { NicknameScreen } from '@/components/nickname-screen';
import { ProfileUnavailableScreen } from '@/components/profile-unavailable-screen';
import { Colors } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

/** Nothing of the app is reachable before the login and the nickname (ADR 0014). */
export function AuthGate({ children }: { children: ReactNode }) {
  const { status } = useAuth();

  useEffect(() => {
    void restoreAuth();
  }, []);

  switch (status) {
    case 'restoring':
      return <View style={styles.ground} />;
    case 'loggedOut':
      return <LoginScreen />;
    case 'needsNickname':
      return <NicknameScreen />;
    case 'unavailable':
      return <ProfileUnavailableScreen />;
    case 'disabled':
    case 'loggedIn':
      return children;
  }
}

const styles = StyleSheet.create({
  ground: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
});
