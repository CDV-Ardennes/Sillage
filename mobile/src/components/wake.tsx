import { Image } from 'expo-image';
import { StyleSheet, type DimensionValue } from 'react-native';

type WakeProps = {
  /** Where the boat is, under the text of the field. */
  top: DimensionValue;
};

/** The two arms of the wake of the logo, tone on tone, behind the content of an empty field. */
export function Wake({ top }: WakeProps) {
  return (
    <Image
      source={require('@/assets/images/wake.svg')}
      contentFit="cover"
      contentPosition="top right"
      style={[styles.wake, { top }]}
      accessible={false}
    />
  );
}

const styles = StyleSheet.create({
  wake: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    left: 0,
  },
});
