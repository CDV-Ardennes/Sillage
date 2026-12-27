import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Colors, Rounded, Spacing } from '@/constants/theme';

/** The logo of the publisher, on its white block at the bottom left of a field without a measurement. */
export function PublisherLogo() {
  const { t } = useTranslation();

  return (
    <View style={styles.block}>
      <Image
        source={require('@/assets/images/cdv-voile-ardennes.png')}
        accessible
        accessibilityLabel={t('app.publisher')}
        contentFit="contain"
        style={styles.logo}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    ...Rounded.control,
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    margin: 20,
    paddingHorizontal: Spacing.three,
    paddingVertical: 10,
  },
  logo: {
    width: 120,
    aspectRatio: 988 / 459,
  },
});
