import { Camera, GeoJSONSource, Layer, Map, UserLocation } from '@maplibre/maplibre-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FieldButton } from '@/components/field-button';
import { INITIAL_VIEW, MAP_STYLE_URL } from '@/constants/map';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { useIsAppVisible } from '@/hooks/use-is-app-visible';
import { useLocationPermission } from '@/hooks/use-location-permission';
import { useRecordAreas } from '@/hooks/use-record-areas';
import { boundsOf, toFeatureCollection, type Bounds } from '@/record-areas/record-areas';

type BandProps = {
  text: string;
  /** The name of an area, larger than a message. */
  isName?: boolean;
  action?: { label: string; onPress: () => void };
};

/** The white block under the map. It is always there, so that the map doesn't move. */
function Band({ text, isName = false, action }: BandProps) {
  // iOS has no live regions.
  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(text);
    }
  }, [text]);

  return (
    <View style={styles.band}>
      <Text style={isName ? styles.name : styles.message} accessibilityLiveRegion="polite">
        {text}
      </Text>
      {action !== undefined && <FieldButton {...action} />}
    </View>
  );
}

type MapScreenProps = {
  isFocused?: boolean;
  onShowRecords: (areaId: string) => void;
};

export function MapScreen({ isFocused = true, onShowRecords }: MapScreenProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isVisible = useIsAppVisible() && isFocused;
  const { areas, status, retry } = useRecordAreas(isFocused);
  const isLocationGranted = useLocationPermission(isVisible);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);

  // Only the first areas move the map: a reload must not undo what the user did.
  if (bounds === null && areas.length > 0) {
    setBounds(boundsOf(areas));
  }

  const selected = areas.find(({ id }) => id === selectedId);

  function band(): BandProps {
    if (selected !== undefined) {
      return {
        text: selected.name,
        isName: true,
        action: {
          label: t('map.screen.showRecords'),
          onPress: () => onShowRecords(selected.id),
        },
      };
    }
    if (status === 'loading') {
      return { text: t('map.screen.loading') };
    }
    if (status === 'error') {
      return {
        text: t('map.screen.error'),
        action: { label: t('map.screen.retry'), onPress: retry },
      };
    }
    if (isLocationGranted === false) {
      return {
        text: t('map.screen.denied'),
        action: {
          label: t('map.screen.openSettings'),
          onPress: () => void Linking.openSettings(),
        },
      };
    }
    return { text: t('map.screen.hint') };
  }

  return (
    <View style={styles.screen}>
      <Map
        mapStyle={MAP_STYLE_URL}
        style={styles.map}
        compassPosition={{ top: insets.top + Spacing.two, right: Spacing.two }}
        touchPitch={false}
        onPress={() => setSelectedId(null)}>
        {/* Always mounted: iOS ignores the initial view of a camera that comes after the map. */}
        <Camera
          initialViewState={INITIAL_VIEW}
          {...(bounds !== null && { bounds, padding: BOUNDS_PADDING })}
        />
        <GeoJSONSource
          id="record-areas"
          data={toFeatureCollection(areas)}
          onPress={(event) => {
            // The press goes up to the map, which closes the area.
            event.stopPropagation();
            const id: unknown = event.nativeEvent.features[0]?.properties?.id;
            setSelectedId(typeof id === 'string' ? id : null);
          }}>
          <Layer
            id="record-areas-fill"
            type="fill"
            paint={{ 'fill-color': Colors.blue, 'fill-opacity': 0.35 }}
          />
          <Layer
            id="record-areas-line"
            type="line"
            paint={{
              'line-color': Colors.blue,
              'line-width': ['case', ['==', ['get', 'id'], selectedId ?? ''], 6, 2],
            }}
          />
        </GeoJSONSource>
        {isVisible && isLocationGranted === true && <UserLocation accuracy />}
      </Map>
      <Band {...band()} />
    </View>
  );
}

const BOUNDS_PADDING = {
  top: Spacing.six,
  right: Spacing.five,
  bottom: Spacing.five,
  left: Spacing.five,
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.white,
  },
  map: {
    flex: 1,
  },
  band: {
    minHeight: 84,
    justifyContent: 'center',
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    backgroundColor: Colors.white,
  },
  name: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 28,
    lineHeight: 36,
  },
  message: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
});
