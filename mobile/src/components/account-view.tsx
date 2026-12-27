import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/screen-header';
import { Colors, Gutter, MaxFieldWidth, Rounded, Spacing } from '@/constants/theme';

type AccountViewProps = {
  /** A text, or an element with its own `heading`. */
  title: ReactNode;
  /** `deep` holds no message and no input. `sections` lets the children be white blocks, one per subject. */
  field: 'white' | 'deep' | 'sections';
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
      <KeyboardAvoidingView
        behavior="padding"
        style={[styles.column, action !== undefined && styles.columnWithAction]}>
        <ScrollView
          alwaysBounceVertical={false}
          keyboardShouldPersistTaps="handled"
          style={styles.scroll}
          contentContainerStyle={[styles.content, action === undefined && styles.contentAlone]}>
          {typeof title === 'string' ? (
            // A tab is a place, the other screens are steps.
            <ScreenHeader size={hasTabBar ? 'large' : 'small'}>{title}</ScreenHeader>
          ) : (
            title
          )}
          {field === 'sections' ? (
            children
          ) : (
            <View style={[styles.field, field === 'white' ? styles.white : styles.deep]}>
              {children}
            </View>
          )}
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
    paddingHorizontal: Gutter,
    paddingTop: Spacing.two,
    gap: Spacing.three,
  },
  columnWithAction: {
    paddingBottom: Gutter,
  },
  scroll: {
    marginHorizontal: -Gutter,
  },
  content: {
    flexGrow: 1,
    gap: Spacing.three,
    paddingHorizontal: Gutter,
  },
  // Without an action, the content scrolls up to the tab bar.
  contentAlone: {
    paddingBottom: Gutter,
  },
  field: {
    ...Rounded.field,
    flexGrow: 1,
    minHeight: 240,
    overflow: 'hidden',
  },
  deep: {
    justifyContent: 'space-between',
    backgroundColor: Colors.blueDeep,
  },
  white: {
    gap: 20,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
});
