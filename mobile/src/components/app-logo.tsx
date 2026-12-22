import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { Colors, Lexend, Spacing } from '@/constants/theme';

/** The logo and the name of the app, on the blue ground. It is the title of its screen. */
export function AppLogo() {
  const { t } = useTranslation();

  return (
    <View style={styles.row}>
      <Image source={require('@/assets/images/logo.svg')} style={styles.logo} />
      <Text style={styles.name} role="heading">
        {t('app.name')}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.three,
  },
  logo: {
    width: 56,
    height: 56,
  },
  name: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 44,
    lineHeight: 54,
  },
});
