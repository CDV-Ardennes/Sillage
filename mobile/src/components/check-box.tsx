import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { Colors, Rounded } from '@/constants/theme';

/** The square of a choice on a white block. The row around it answers to the tap, and has the role. */
export function CheckBox({ isTicked }: { isTicked: boolean }) {
  return (
    <View style={[styles.box, isTicked && styles.boxTicked]}>
      {isTicked && (
        <Image
          source={require('@/assets/images/check.svg')}
          tintColor={Colors.white}
          style={styles.check}
          accessible={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    ...Rounded.box,
    borderWidth: 2,
    borderColor: Colors.slate,
  },
  boxTicked: {
    borderColor: Colors.blue,
    backgroundColor: Colors.blue,
  },
  check: {
    width: 24,
    height: 24,
  },
});
