import { Camera, GeoJSONSource, Layer, Map, UserLocation } from '@maplibre/maplibre-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FieldButton } from '@/components/field-button';
import { INITIAL_VIEW, MAP_STYLE_URL } from '@/constants/map';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import { fetchCourses, toCourseFeatures } from '@/courses/courses';
import { useCollection } from '@/hooks/use-collection';
import { useIsAppVisible } from '@/hooks/use-is-app-visible';
import { useLocationPermission } from '@/hooks/use-location-permission';
import {
  boundsOf,
  fetchRecordAreas,
  toFeatureCollection,
  type Bounds,
} from '@/record-areas/record-areas';

type BandProps = {
  /** The name of an area or of a course, larger than a message. */
  name?: string;
  text?: string;
  action?: { label: string; onPress: () => void };
};

/** The white block under the map. It is always there, so that the map doesn't move. */
function Band({ name, text, action }: BandProps) {
  const announcement = [name, text].filter((part) => part !== undefined).join(', ');

  // iOS has no live regions.
  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  }, [announcement]);

  return (
    <View style={styles.band}>
      <View accessibilityLiveRegion="polite">
        {name !== undefined && <Text style={styles.name}>{name}</Text>}
        {text !== undefined && <Text style={styles.message}>{text}</Text>}
      </View>
      {action !== undefined && <FieldButton {...action} />}
    </View>
  );
}

type MapScreenProps = {
  isFocused?: boolean;
  onShowRecords: (choice: { area: string } | { course: string }) => void;
};

/** What was touched: the band gives its name, and its outline or its lines are thicker. */
type Selection = { kind: 'area' | 'course'; id: string };

export function MapScreen({ isFocused = true, onShowRecords }: MapScreenProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isVisible = useIsAppVisible() && isFocused;
  const areas = useCollection(fetchRecordAreas, isFocused);
  const courses = useCollection(fetchCourses, isFocused);
  const isLocationGranted = useLocationPermission(isVisible);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);

  // Only the first areas move the map: a reload must not undo what the user did.
  if (bounds === null && areas.items.length > 0) {
    setBounds(boundsOf(areas.items));
  }

  const areaId = selection?.kind === 'area' ? selection.id : null;
  const courseId = selection?.kind === 'course' ? selection.id : null;
  const area = areas.items.find(({ id }) => id === areaId);
  const course = courses.items.find(({ id }) => id === courseId);

  function select(kind: Selection['kind'], id: unknown): void {
    setSelection(typeof id === 'string' ? { kind, id } : null);
  }

  function band(): BandProps {
    const label = t('map.screen.showRecords');
    if (area !== undefined) {
      return {
        name: area.name,
        action: { label, onPress: () => onShowRecords({ area: area.id }) },
      };
    }
    if (course !== undefined) {
      return {
        name: course.name,
        text: t(`courses.directions.${course.direction}`),
        action: { label, onPress: () => onShowRecords({ course: course.id }) },
      };
    }
    if (areas.status === 'error' || courses.status === 'error') {
      return {
        text: t(areas.status === 'error' ? 'map.screen.error' : 'courses.error'),
        action: {
          label: t('map.screen.retry'),
          onPress: () => {
            areas.retry();
            courses.retry();
          },
        },
      };
    }
    if (areas.status === 'loading' || courses.status === 'loading') {
      return { text: t('map.screen.loading') };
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
        onPress={() => setSelection(null)}>
        {/* Always mounted: iOS ignores the initial view of a camera that comes after the map. */}
        <Camera
          initialViewState={INITIAL_VIEW}
          {...(bounds !== null && { bounds, padding: BOUNDS_PADDING })}
        />
        <GeoJSONSource
          id="record-areas"
          data={toFeatureCollection(areas.items)}
          onPress={(event) => {
            // The press goes up to the map, which closes the area.
            event.stopPropagation();
            select('area', event.nativeEvent.features[0]?.properties?.id);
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
              'line-width': ['case', ['==', ['get', 'id'], areaId ?? ''], 6, 2],
            }}
          />
        </GeoJSONSource>
        {/* After the areas: a touch goes to the highest layer, so a line wins over the area under it. */}
        <GeoJSONSource
          id="courses"
          data={toCourseFeatures(courses.items, {
            start: t('courses.start'),
            finish: t('courses.finish'),
          })}
          onPress={(event) => {
            event.stopPropagation();
            select('course', event.nativeEvent.features[0]?.properties?.id);
          }}>
          <Layer
            id="courses-line"
            type="line"
            filter={['==', ['get', 'kind'], 'line']}
            paint={{
              'line-color': Colors.ink,
              'line-width': ['case', ['==', ['get', 'id'], courseId ?? ''], 8, 4],
            }}
          />
          <Layer
            id="courses-arrow"
            type="symbol"
            filter={['==', ['get', 'kind'], 'arrow']}
            layout={{
              'text-font': MAP_FONT,
              'text-field': '▲',
              'text-size': 28,
              'text-rotate': ['get', 'bearing'],
              'text-rotation-alignment': 'map',
              'text-anchor': 'bottom',
              'text-allow-overlap': true,
              'text-ignore-placement': true,
            }}
            paint={MAP_TEXT_COLORS}
          />
          <Layer
            id="courses-name"
            type="symbol"
            filter={['==', ['get', 'kind'], 'name']}
            layout={{
              'text-font': MAP_FONT,
              'text-field': ['get', 'name'],
              'text-size': 16,
              'text-anchor': 'bottom',
              'text-offset': [0, -0.4],
            }}
            paint={MAP_TEXT_COLORS}
          />
        </GeoJSONSource>
        {isVisible && isLocationGranted === true && <UserLocation accuracy />}
      </Map>
      <Band {...band()} />
    </View>
  );
}

/** Lexend isn't among the fonts of the map. */
const MAP_FONT = ['Noto Sans Bold'];
const MAP_TEXT_COLORS = {
  'text-color': Colors.ink,
  'text-halo-color': Colors.white,
  'text-halo-width': 2,
};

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
