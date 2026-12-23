import { act, fireEvent, render, screen } from '@testing-library/react-native';
import * as Location from 'expo-location';
import type { Feature } from 'geojson';
import { Linking } from 'react-native';

import { MapScreen } from '@/components/map-screen';
import {
  bairon,
  classique,
  island,
  collection,
  goulet,
  mockApi,
  vieillesForges,
} from '@/record-areas/__tests__/api-mock';

jest.mock('expo-location', () => ({
  PermissionStatus: { UNDETERMINED: 'undetermined', GRANTED: 'granted', DENIED: 'denied' },
  getForegroundPermissionsAsync: jest.fn(),
  requestForegroundPermissionsAsync: jest.fn(),
}));

jest.mock(
  'react-native-safe-area-context',
  () => jest.requireActual('react-native-safe-area-context/jest/mock').default,
);

// The native map: views that keep their props.
jest.mock('@maplibre/maplibre-react-native', () => {
  const { View } = jest.requireActual('react-native');
  const { createElement } = jest.requireActual('react');
  const mockView = (testID: string) => {
    const MockView = (props: object) => createElement(View, { ...props, testID });
    return MockView;
  };
  return {
    Map: mockView('map'),
    Camera: mockView('camera'),
    GeoJSONSource: (props: { id: string }) => createElement(View, { ...props, testID: props.id }),
    Layer: () => null,
    UserLocation: mockView('user-location'),
  };
});

const HINT = 'Touchez une zone, une ligne de parcours ou un club pour voir son nom.';
const ERROR = 'Les zones de record ne sont pas disponibles.';
const DENIED = 'Autorisez l’accès à votre position pour la voir sur la carte.';

const onShowRecords = jest.fn();
const onShowClub = jest.fn();

function Screen({ isFocused = true }: { isFocused?: boolean }) {
  return <MapScreen isFocused={isFocused} onShowRecords={onShowRecords} onShowClub={onShowClub} />;
}

function permission(status: 'undetermined' | 'granted' | 'denied') {
  return {
    status: status as Location.PermissionStatus,
    granted: status === 'granted',
    canAskAgain: true,
    expires: 'never' as const,
  };
}

async function press(id: string, source = 'record-areas'): Promise<void> {
  await fireEvent(screen.getByTestId(source), 'press', {
    stopPropagation: jest.fn(),
    nativeEvent: { features: [{ properties: { id } }] },
  });
}

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com';
  jest.mocked(Location.getForegroundPermissionsAsync).mockReset();
  jest.mocked(Location.requestForegroundPermissionsAsync).mockReset();
  jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission('granted'));
});

afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});

describe('MapScreen', () => {
  it('shows every area and moves the map to them', async () => {
    mockApi(collection(bairon, vieillesForges));
    await render(<Screen />);

    expect(await screen.findByText(HINT)).toBeOnTheScreen();
    expect(screen.getByTestId('record-areas').props.data.features).toHaveLength(2);
    expect(screen.getByTestId('camera').props.bounds).toEqual([4.58, 49.52, 4.79, 49.87]);
  });

  it('shows the name of the area that is tapped, until the map is tapped', async () => {
    mockApi(collection(bairon, vieillesForges));
    await render(<Screen />);
    await screen.findByText(HINT);

    await press(vieillesForges.id);
    expect(screen.getByText('Lac des Vieilles-Forges')).toBeOnTheScreen();

    await press(bairon.id);
    expect(screen.getByText('Lac de Bairon')).toBeOnTheScreen();
    expect(screen.queryByText('Lac des Vieilles-Forges')).toBeNull();

    await fireEvent(screen.getByTestId('map'), 'press');
    expect(screen.getByText(HINT)).toBeOnTheScreen();
  });

  it('opens the records of the area that is tapped', async () => {
    mockApi(collection(bairon, vieillesForges));
    await render(<Screen />);
    await screen.findByText(HINT);
    expect(screen.queryByRole('button', { name: 'Voir les records' })).toBeNull();

    await press(bairon.id);
    await fireEvent.press(screen.getByRole('button', { name: 'Voir les records' }));

    expect(onShowRecords).toHaveBeenCalledWith({ area: bairon.id });
  });

  it('shows the lines of the courses, and opens the records of the one that is tapped', async () => {
    mockApi(collection(bairon), 200, { payload: collection(classique) });
    await render(<Screen />);
    await screen.findByText(HINT);
    const { features } = screen.getByTestId('courses').props.data;
    expect(features.map(({ properties }: Feature) => properties?.name ?? null)).toEqual([
      null,
      null,
      'Départ',
      'Arrivée',
    ]);

    await press(bairon.id);
    await press(classique.id, 'courses');
    expect(screen.queryByText('Lac de Bairon')).toBeNull();
    expect(screen.getByText('Classique du Lac')).toBeOnTheScreen();
    expect(screen.getByText('Sens libre')).toBeOnTheScreen();
    expect(screen.queryByText('Départ, Arrivée')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Voir les records' }));
    expect(onShowRecords).toHaveBeenCalledWith({ course: classique.id });

    await press(bairon.id);
    expect(screen.queryByText('Classique du Lac')).toBeNull();
  });

  it('gives the order of the lines of a course that has intermediate ones', async () => {
    mockApi(collection(bairon), 200, { payload: collection(island) });
    await render(<Screen />);
    await screen.findByText(HINT);

    await press(island.id, 'courses');

    expect(screen.getByText('Sens unique')).toBeOnTheScreen();
    expect(screen.getByText('Départ, 1, 2, Arrivée')).toBeOnTheScreen();
  });

  it('shows the clubs, and opens the page of the one that is tapped', async () => {
    mockApi(collection(bairon), 200, undefined, { payload: collection(goulet) });
    await render(<Screen />);
    await screen.findByText(HINT);
    expect(screen.getByTestId('clubs').props.data.features).toHaveLength(1);
    // The club of Brest doesn't zoom the map out.
    expect(screen.getByTestId('camera').props.bounds).toEqual([4.76, 49.52, 4.79, 49.54]);

    await press(goulet.id, 'clubs');
    expect(screen.getByText('Club du Goulet')).toBeOnTheScreen();
    expect(screen.getByText('Brest')).toBeOnTheScreen();
    expect(screen.queryByRole('button', { name: 'Voir les records' })).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Voir le club' }));
    expect(onShowClub).toHaveBeenCalledWith(goulet.id);
  });

  it('keeps the areas when the clubs are not available', async () => {
    mockApi(collection(bairon), 200, undefined, { payload: {}, status: 404 });
    await render(<Screen />);

    expect(await screen.findByText('Les clubs ne sont pas disponibles.')).toBeOnTheScreen();
    expect(screen.getByTestId('record-areas').props.data.features).toHaveLength(1);
  });

  it('keeps the areas when the courses are not available', async () => {
    mockApi(collection(bairon), 200, { payload: {}, status: 500 });
    await render(<Screen />);
    expect(await screen.findByText('Les parcours ne sont pas disponibles.')).toBeOnTheScreen();
    expect(screen.getByTestId('record-areas').props.data.features).toHaveLength(1);

    mockApi(collection(bairon), 200, { payload: collection(classique) });
    await fireEvent.press(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(HINT)).toBeOnTheScreen();
  });

  it('loads the areas again after a failure', async () => {
    mockApi({}, 500);
    await render(<Screen />);
    expect(await screen.findByText(ERROR)).toBeOnTheScreen();
    expect(screen.getByTestId('map')).toBeOnTheScreen();

    mockApi(collection(bairon));
    await fireEvent.press(screen.getByRole('button', { name: 'Réessayer' }));
    expect(await screen.findByText(HINT)).toBeOnTheScreen();
  });

  it('keeps the areas and the camera when a reload fails or changes them', async () => {
    mockApi(collection(bairon));
    await render(<Screen />);
    await screen.findByText(HINT);
    const { bounds } = screen.getByTestId('camera').props;

    mockApi({}, 500);
    await screen.rerender(<Screen isFocused={false} />);
    await screen.rerender(<Screen />);
    await act(async () => {});
    expect(screen.getByText(HINT)).toBeOnTheScreen();
    expect(screen.getByTestId('record-areas').props.data.features).toHaveLength(1);

    mockApi(collection(bairon, vieillesForges));
    await screen.rerender(<Screen isFocused={false} />);
    await screen.rerender(<Screen />);
    await act(async () => {});
    expect(screen.getByTestId('record-areas').props.data.features).toHaveLength(2);
    expect(screen.getByTestId('camera').props.bounds).toEqual(bounds);
  });

  it('asks for the location once, then shows the position', async () => {
    jest
      .mocked(Location.getForegroundPermissionsAsync)
      .mockResolvedValue(permission('undetermined'));
    jest
      .mocked(Location.requestForegroundPermissionsAsync)
      .mockResolvedValue(permission('granted'));
    mockApi(collection(bairon));
    await render(<Screen />);

    expect(await screen.findByTestId('user-location')).toBeOnTheScreen();
    expect(Location.requestForegroundPermissionsAsync).toHaveBeenCalledTimes(1);
  });

  it('keeps the map after a refusal, and does not ask again', async () => {
    jest.mocked(Location.getForegroundPermissionsAsync).mockResolvedValue(permission('denied'));
    mockApi(collection(bairon));
    await render(<Screen />);

    expect(await screen.findByText(DENIED)).toBeOnTheScreen();
    expect(screen.queryByTestId('user-location')).toBeNull();
    expect(Location.requestForegroundPermissionsAsync).not.toHaveBeenCalled();

    const openSettings = jest.spyOn(Linking, 'openSettings').mockResolvedValue();
    await fireEvent.press(screen.getByRole('button', { name: 'Ouvrir les réglages' }));
    expect(openSettings).toHaveBeenCalled();

    await press(bairon.id);
    expect(screen.getByText('Lac de Bairon')).toBeOnTheScreen();
  });

  it('does not use the location when another tab is shown', async () => {
    mockApi(collection(bairon));
    await render(<Screen />);
    expect(await screen.findByTestId('user-location')).toBeOnTheScreen();

    await screen.rerender(<Screen isFocused={false} />);
    expect(screen.queryByTestId('user-location')).toBeNull();
  });

  it('does nothing before the tab is shown', async () => {
    const fetch = mockApi(collection(bairon));
    await render(<Screen isFocused={false} />);

    expect(fetch).not.toHaveBeenCalled();
    expect(Location.getForegroundPermissionsAsync).not.toHaveBeenCalled();
  });
});
