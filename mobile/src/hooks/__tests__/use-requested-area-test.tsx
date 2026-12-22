import { act, fireEvent, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { renderRouter } from 'expo-router/testing-library';
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui';
import { Text } from 'react-native';

import { useRequestedArea } from '@/hooks/use-requested-area';

function Layout() {
  return (
    <Tabs>
      <TabSlot />
      <TabList>
        <TabTrigger name="index" href="/">
          <Text>{'map tab'}</Text>
        </TabTrigger>
        <TabTrigger name="records" href="/records">
          <Text>{'records tab'}</Text>
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function Records() {
  const [areaId, setAreaId] = useRequestedArea();

  return <Text onPress={() => setAreaId(null)}>{`area: ${areaId ?? 'everywhere'}`}</Text>;
}

async function openRecordsOf(area: string): Promise<void> {
  await act(async () => router.navigate({ pathname: '/records', params: { area } }));
}

describe('useRequestedArea', () => {
  it('takes the area of the map, each time that it is asked for', async () => {
    await renderRouter({ _layout: Layout, index: () => <Text>{'map'}</Text>, records: Records });

    await openRecordsOf('bairon');
    expect(screen.getByText('area: bairon')).toBeOnTheScreen();

    // The tab bar keeps the choice.
    await fireEvent.press(screen.getByText('map tab'));
    await fireEvent.press(screen.getByText('records tab'));
    expect(screen.getByText('area: bairon')).toBeOnTheScreen();

    // Another choice in the tab, then the same area on the map.
    await fireEvent.press(screen.getByText('area: bairon'));
    expect(screen.getByText('area: everywhere')).toBeOnTheScreen();
    await fireEvent.press(screen.getByText('map tab'));
    await openRecordsOf('bairon');
    expect(screen.getByText('area: bairon')).toBeOnTheScreen();
  });
});
