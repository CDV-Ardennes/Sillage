import { act, screen } from '@testing-library/react-native';
import { router, Stack, useIsFocused } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { Text } from 'react-native';

import { goBack, openClub } from '@/clubs/navigation';

function TabsLayout() {
  return (
    <Tabs>
      <TabSlot />
      <TabList>
        <TabTrigger name="index" href="/">
          <Text>{'speed tab'}</Text>
        </TabTrigger>
        <TabTrigger name="map" href="/map">
          <Text>{'map tab'}</Text>
        </TabTrigger>
        <TabTrigger name="profile" href="/profile">
          <Text>{'profile tab'}</Text>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function MapTab() {
  return (
    <Text testID="map">{useIsFocused() ? 'the map is focused' : 'the map is not focused'}</Text>
  );
}

const routes = {
  _layout: () => <Stack screenOptions={{ headerShown: false }} />,
  '(tabs)/_layout': TabsLayout,
  '(tabs)/index': () => <Text>{'speed'}</Text>,
  '(tabs)/map': MapTab,
  '(tabs)/profile': () => <Text>{'profile'}</Text>,
  'clubs/index': () => <Text>{'search'}</Text>,
  'clubs/[id]': () => <Text>{'club'}</Text>,
};

describe('the pages of the clubs, above the tabs', () => {
  it('go back to the tab that opened them, which was not focused in the meantime', async () => {
    await renderRouter(routes, { initialUrl: '/' });
    await act(async () => router.navigate('/map'));
    expect(screen.getByText('the map is focused')).toBeOnTheScreen();

    await act(async () => openClub('019c'));
    expect(screen).toHavePathname('/clubs/019c');
    // The map stops the location, and keeps its position.
    expect(screen.getByTestId('map', { includeHiddenElements: true })).toHaveTextContent(
      'the map is not focused',
    );

    await act(async () => goBack());
    expect(screen).toHavePathname('/map');
    expect(screen.getByText('the map is focused')).toBeOnTheScreen();
  });

  it('go back to the profile when a link opened the app', async () => {
    await renderRouter(routes, { initialUrl: '/clubs/019c' });

    await act(async () => goBack());

    expect(screen).toHavePathname('/profile');
  });
});
