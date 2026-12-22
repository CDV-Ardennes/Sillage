import { Image, type ImageSource } from 'expo-image';
import { TabList, TabSlot, TabTrigger, Tabs, type TabTriggerSlotProps } from 'expo-router/ui';
import type { ComponentProps } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Lexend, Spacing } from '@/constants/theme';

/** The same tab bar on iOS, Android and web (ADR 0006). */
export default function AppTabs() {
  const { t } = useTranslation();

  return (
    <Tabs style={styles.tabs}>
      <TabSlot style={styles.slot} />
      <TabList role="tablist" style={styles.list}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton label={t('tabs.speed')} icon={require('@/assets/images/tabIcons/speed.svg')} />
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
        tintColor={isFocused ? Colors.blue : Colors.ink}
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
  tabs: {
    flex: 1,
  },
  slot: {
    flex: 1,
  },
  list: {
    flexDirection: 'row',
    backgroundColor: Colors.white,
  },
  tab: {
    flex: 1,
    minHeight: 64,
    alignItems: 'center',
    gap: Spacing.half,
  },
  tabPressed: {
    backgroundColor: Colors.whitePressed,
  },
  marker: {
    alignSelf: 'stretch',
    height: 8,
    borderTopWidth: 2,
    borderTopColor: Colors.blue,
    marginBottom: Spacing.one,
  },
  markerFocused: {
    backgroundColor: Colors.blue,
  },
  icon: {
    width: 24,
    height: 24,
  },
  label: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  labelFocused: {
    color: Colors.blue,
    fontFamily: Lexend.bold,
  },
});
