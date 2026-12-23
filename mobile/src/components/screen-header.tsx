import { StyleSheet, Text, View } from 'react-native';

import { TextButton } from '@/components/text-button';
import { Colors, Lexend, Spacing } from '@/constants/theme';

type ScreenHeaderProps = {
  title: string;
  /** « Annuler » or « Retour ». */
  action: { label: string; onPress: () => void };
};

/** The title of a screen on the blue ground, with the way out at its right. */
export function ScreenHeader({ title, action }: ScreenHeaderProps) {
  return (
    <View style={styles.header}>
      <Text style={styles.title} role="heading">
        {title}
      </Text>
      <TextButton {...action} />
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  title: {
    minHeight: 32,
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
});
