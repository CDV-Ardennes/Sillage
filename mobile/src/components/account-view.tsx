import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';

type AccountViewProps = {
  /** A text, or an element with its own `heading`. */
  title: ReactNode;
  /** `hollow` holds no message and no input. */
  field: 'white' | 'hollow';
  /** On the blue ground under the field. It scrolls with it. */
  note?: ReactNode;
  /** The main action, always in reach under the field. */
  action?: ReactNode;
  /** The tab bar is under the screen: it already keeps the bottom inset. */
  hasTabBar?: boolean;
  /** False when another tab is shown. */
  isFocused?: boolean;
  children: ReactNode;
};

/** The screens of the account: the same column as the speed screen, with one field and one main action. */
export function AccountView({
  title,
  field,
  note,
  action,
  hasTabBar = false,
  isFocused = true,
  children,
}: AccountViewProps) {
  const edges: Edge[] = hasTabBar ? ['top', 'left', 'right'] : ['top', 'left', 'right', 'bottom'];

  return (
    <SafeAreaView edges={edges} style={styles.screen}>
      {isFocused && <StatusBar style="light" />}
      <KeyboardAvoidingView behavior="padding" style={styles.column}>
        <ScrollView
          alwaysBounceVertical={false}
          keyboardShouldPersistTaps="handled"
          style={styles.scroll}
          contentContainerStyle={styles.content}>
          {typeof title === 'string' ? (
            <Text style={styles.title} role="heading">
              {title}
            </Text>
          ) : (
            title
          )}
          <View style={[styles.field, field === 'white' ? styles.white : styles.hollow]}>
            {children}
          </View>
          {note}
        </ScrollView>
        {action}
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  column: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  scroll: {
    marginHorizontal: -Spacing.four,
  },
  content: {
    flexGrow: 1,
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
  },
  title: {
    minHeight: 32,
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
  field: {
    flexGrow: 1,
    minHeight: 240,
  },
  hollow: {
    justifyContent: 'space-between',
    borderWidth: 4,
    borderColor: Colors.white,
  },
  white: {
    gap: Spacing.four,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
});
