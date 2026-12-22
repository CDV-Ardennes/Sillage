import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Colors, Spacing } from '@/constants/theme';

/** The logo of the publisher, on its white block at the bottom left of a hollow field. */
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
    alignSelf: 'flex-start',
    backgroundColor: Colors.white,
    // Over the edge of the field: side by side, a line of blue shows between them.
    marginLeft: -4,
    marginBottom: -4,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  logo: {
    width: 128,
    aspectRatio: 988 / 459,
  },
});
