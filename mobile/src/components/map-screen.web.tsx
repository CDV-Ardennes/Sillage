import { StatusBar } from 'expo-status-bar';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors, Gutter, Lexend, MaxFieldWidth, Rounded, Spacing } from '@/constants/theme';

/** Web build: MapLibre React Native has no web version (ADR 0011). */
export function MapScreen({
  isFocused = true,
}: {
  isFocused?: boolean;
  onShowRecords: (choice: { area: string } | { course: string }) => void;
  onShowClub: (id: string) => void;
}) {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      {isFocused && <StatusBar style="light" />}
      <View style={styles.field}>
        <Text style={styles.message}>{t('map.screen.unsupported')}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    padding: Gutter,
    backgroundColor: Colors.blue,
  },
  field: {
    ...Rounded.field,
    flex: 1,
    justifyContent: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  message: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 22,
    lineHeight: 32,
  },
});
