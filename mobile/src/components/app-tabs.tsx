import { Image, type ImageSource } from 'expo-image';
import { usePathname } from 'expo-router';
import { TabList, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SwipeTabSlot } from '@/components/tab-swipe';
import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';

/** The same tab bar on iOS, Android and web (ADR 0006). A swipe on a screen leads to the next tab too. */
export default function AppTabs() {
  const { t } = useTranslation();
  // The band of the map is white too: the bar has no corners there, only a line.
  const isUnderMap = usePathname() === '/map';

  return (
    <GestureHandlerRootView style={styles.root}>
      <Tabs style={styles.tabs}>
        <SwipeTabSlot />
        <TabList role="tablist" style={[styles.list, isUnderMap && styles.listUnderMap]}>
          <TabTrigger name="index" href="/" asChild>
            <TabButton
              label={t('tabs.speed')}
              icon={require('@/assets/images/tabIcons/speed.svg')}
            />
          </TabTrigger>
          <TabTrigger name="sessions" href="/sessions" asChild>
            <TabButton
              label={t('tabs.sessions')}
              icon={require('@/assets/images/tabIcons/sessions.svg')}
            />
          </TabTrigger>
          <TabTrigger name="records" href="/records" asChild>
            <TabButton
              label={t('tabs.records')}
              icon={require('@/assets/images/tabIcons/records.svg')}
            />
          </TabTrigger>
          <TabTrigger name="map" href="/map" asChild>
            <TabButton label={t('tabs.map')} icon={require('@/assets/images/tabIcons/map.svg')} />
          </TabTrigger>
          <TabTrigger name="profile" href="/profile" asChild>
            <TabButton
              label={t('tabs.profile')}
              icon={require('@/assets/images/tabIcons/profile.svg')}
            />
          </TabTrigger>
        </TabList>
      </Tabs>
    </GestureHandlerRootView>
  );
}

type TabButtonProps = Omit<TabTriggerSlotProps, 'ref' | 'children'> &
  Pick<ComponentProps<typeof Pressable>, 'ref'> & { label: string; icon: ImageSource | number };

function TabButton({ label, icon, isFocused = false, ...props }: TabButtonProps) {
  const insets = useSafeAreaInsets();

  return (
    <Pressable
      {...props}
      accessibilityRole="tab"
      accessibilityState={{ selected: isFocused }}
      style={({ pressed }) => [
        styles.tab,
        { paddingBottom: insets.bottom + Spacing.two },
        pressed && styles.tabPressed,
      ]}>
      <View style={[styles.marker, isFocused && styles.markerFocused]} />
      <Image
        source={icon}
        tintColor={isFocused ? Colors.blue : Colors.slate}
        style={styles.icon}
        accessible={false}
      />
      {/* Five tabs on a small phone leave 72 px each: a large text shrinks instead of being cut. */}
      <Text
        maxFontSizeMultiplier={2}
        numberOfLines={1}
        adjustsFontSizeToFit
        style={[styles.label, isFocused && styles.labelFocused]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  // Blue shows behind the corners of the bar.
  tabs: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  list: {
    flexDirection: 'row',
    paddingHorizontal: Spacing.one,
    borderTopLeftRadius: Rounded.block.borderRadius,
    borderTopRightRadius: Rounded.block.borderRadius,
    borderCurve: 'continuous',
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  listUnderMap: {
    borderTopWidth: 1,
    borderTopColor: Colors.whiteLine,
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  tab: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    gap: Spacing.half,
  },
  tabPressed: {
    backgroundColor: Colors.blueSoft,
  },
  marker: {
    width: 36,
    height: 5,
    borderBottomLeftRadius: 5,
    borderBottomRightRadius: 5,
    marginBottom: Spacing.two,
  },
  // The tab looks open to the blue of the screen.
  markerFocused: {
    backgroundColor: Colors.blue,
  },
  icon: {
    width: 24,
    height: 24,
  },
  label: {
    color: Colors.slate,
    fontFamily: Lexend.semiBold,
    fontSize: 13,
    lineHeight: 20,
  },
  labelFocused: {
    color: Colors.blue,
    fontFamily: Lexend.bold,
  },
});
