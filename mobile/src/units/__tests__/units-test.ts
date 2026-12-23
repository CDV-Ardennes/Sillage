import KeyValueStore from 'expo-sqlite/kv-store';

import { resetSqlite, setKeyValue } from '@/sessions/__tests__/sqlite-mock';

jest.mock(
  'expo-sqlite/kv-store',
  () => jest.requireActual('@/sessions/__tests__/sqlite-mock').mockKeyValueStore,
);

type Store = typeof import('@/units/units');

/** Loads the store again, as a new launch of the app does. */
function launch(): Store {
  let store: Store | undefined;
  jest.isolateModules(() => {
    // The modules around it stay the same, so the phone keeps its values.
    jest.doMock('expo-sqlite/kv-store', () => ({ __esModule: true, default: KeyValueStore }));
    store = jest.requireActual<Store>('@/units/units');
  });
  if (store === undefined) {
    throw new Error('The store is not loaded.');
  }

  return store;
}

beforeEach(resetSqlite);
afterEach(() => jest.restoreAllMocks());

describe('the units', () => {
  it('are knots and nautical miles on a new phone', () => {
    expect(launch().getUnits()).toBe('nautical');
  });

  it('are knots and nautical miles for an unknown value', () => {
    setKeyValue('units', 'mph');

    expect(launch().getUnits()).toBe('nautical');
  });

  it('are kept after a restart', () => {
    launch().setUnits('metric');

    expect(launch().getUnits()).toBe('metric');
  });

  it('tell the screens about a change', () => {
    const store = launch();
    const listener = jest.fn();
    const unsubscribe = store.subscribeToUnits(listener);

    store.setUnits('metric');
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.setUnits('nautical');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('still change when the phone cannot read or write them', () => {
    const fail = () => {
      throw new Error('disk full');
    };
    jest.spyOn(KeyValueStore, 'getItemSync').mockImplementation(fail);
    jest.spyOn(KeyValueStore, 'setItemSync').mockImplementation(fail);
    const store = launch();
    expect(store.getUnits()).toBe('nautical');

    store.setUnits('metric');
    expect(store.getUnits()).toBe('metric');
  });
});
