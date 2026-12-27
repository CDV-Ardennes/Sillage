import { Camera, GeoJSONSource, Layer, Map, UserLocation } from '@maplibre/maplibre-react-native';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, Linking, Platform, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fetchClubs, toClubFeatures } from '@/clubs/clubs';
import { FieldButton } from '@/components/field-button';
import { SwipeArea } from '@/components/tab-swipe';
import { INITIAL_VIEW, MAP_STYLE_URL } from '@/constants/map';
import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';
import { fetchCourses, lineNamesOf, toCourseFeatures } from '@/courses/courses';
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
  /** The name of an area, of a course or of a club, larger than a message. */
  name?: string;
  text?: string;
  /** Under the text: the lines of a course, in order. */
  detail?: string;
  action?: { label: string; onPress: () => void };
};

/** The white block over the bottom of the map. It is always there, so that the map doesn't move. */
function Band({ name, text, detail, action }: BandProps) {
  const announcement = [name, text, detail].filter((part) => part !== undefined).join(', ');

  // iOS has no live regions.
  useEffect(() => {
    if (Platform.OS === 'ios') {
      AccessibilityInfo.announceForAccessibility(announcement);
    }
  }, [announcement]);

  return (
    // The map keeps its own moves: only the band leads to the next tab.
    <SwipeArea>
      <View style={styles.band}>
        <View accessibilityLiveRegion="polite">
          {name !== undefined && <Text style={styles.name}>{name}</Text>}
          {text !== undefined && <Text style={styles.message}>{text}</Text>}
          {detail !== undefined && <Text style={styles.message}>{detail}</Text>}
        </View>
        {action !== undefined && <FieldButton {...action} />}
      </View>
    </SwipeArea>
  );
}

type MapScreenProps = {
  isFocused?: boolean;
  onShowRecords: (choice: { area: string } | { course: string }) => void;
  onShowClub: (id: string) => void;
};

/** What was touched: the band gives its name, and it is thicker on the map. */
type Selection = { kind: 'area' | 'course' | 'club'; id: string };

export function MapScreen({ isFocused = true, onShowRecords, onShowClub }: MapScreenProps) {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const isVisible = useIsAppVisible() && isFocused;
  const areas = useCollection(fetchRecordAreas, isFocused);
  const courses = useCollection(fetchCourses, isFocused);
  const clubs = useCollection(fetchClubs, isFocused);
  const isLocationGranted = useLocationPermission(isVisible);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [bounds, setBounds] = useState<Bounds | null>(null);

  // Only the first areas move the map: a reload must not undo what the user did, and a club can be far away.
  if (bounds === null && areas.items.length > 0) {
    setBounds(boundsOf(areas.items));
  }

  const lineNames = { start: t('courses.start'), finish: t('courses.finish') };
  const areaId = selection?.kind === 'area' ? selection.id : null;
  const courseId = selection?.kind === 'course' ? selection.id : null;
  const clubId = selection?.kind === 'club' ? selection.id : null;
  const area = areas.items.find(({ id }) => id === areaId);
  const course = courses.items.find(({ id }) => id === courseId);
  const club = clubs.items.find(({ id }) => id === clubId);

  function select(kind: Selection['kind'], id: unknown): void {
    setSelection(typeof id === 'string' ? { kind, id } : null);
  }

  function failureText(): string | null {
    if (areas.status === 'error') {
      return t('map.screen.error');
    }
    if (courses.status === 'error') {
      return t('courses.error');
    }
    return clubs.status === 'error' ? t('clubs.error') : null;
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
        // Without intermediate lines, there is no order to know.
        ...(course.intermediateLines.length > 0 && {
          detail: lineNamesOf(course, lineNames).join(', '),
        }),
        action: { label, onPress: () => onShowRecords({ course: course.id }) },
      };
    }
    if (club !== undefined) {
      return {
        name: club.name,
        text: club.town,
        action: { label: t('map.screen.showClub'), onPress: () => onShowClub(club.id) },
      };
    }
    const failure = failureText();
    if (failure !== null) {
      return {
        text: failure,
        action: {
          label: t('map.screen.retry'),
          onPress: () => {
            areas.retry();
            courses.retry();
            clubs.retry();
          },
        },
      };
    }
    if ([areas, courses, clubs].some(({ status }) => status === 'loading')) {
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
        attributionPosition={{ bottom: ORNAMENT_BOTTOM, right: Spacing.two }}
        logoPosition={{ bottom: ORNAMENT_BOTTOM, left: Spacing.two }}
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
            paint={{
              'fill-color': Colors.blue,
              'fill-opacity': ['case', ['==', ['get', 'id'], areaId ?? ''], 0.35, 0.22],
            }}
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
          data={toCourseFeatures(courses.items, lineNames)}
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
              // The start and the finish stand out: an intermediate line is half as wide.
              'line-width': [
                '*',
                ['case', ['==', ['get', 'id'], courseId ?? ''], 2, 1],
                ['case', ['get', 'isIntermediate'], 2, 4],
              ],
            }}
          />
          <Layer
            id="courses-arrow"
            type="symbol"
            filter={['==', ['get', 'kind'], 'arrow']}
            layout={{
              'text-font': MAP_FONT,
              'text-field': '▲',
              'text-size': ['case', ['get', 'isIntermediate'], 20, 28],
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
              'text-size': ['case', ['get', 'isIntermediate'], 14, 16],
              'text-anchor': 'bottom',
              'text-offset': [0, -0.4],
            }}
            paint={MAP_TEXT_COLORS}
          />
        </GeoJSONSource>
        {/* The last one: a club on the shore stays in reach next to an area. */}
        <GeoJSONSource
          id="clubs"
          data={toClubFeatures(clubs.items)}
          onPress={(event) => {
            event.stopPropagation();
            select('club', event.nativeEvent.features[0]?.properties?.id);
          }}>
          <Layer
            id="clubs-point"
            type="circle"
            paint={{
              'circle-color': Colors.ink,
              'circle-radius': ['case', ['==', ['get', 'id'], clubId ?? ''], 12, 8],
              'circle-stroke-color': Colors.white,
              'circle-stroke-width': 3,
            }}
          />
        </GeoJSONSource>
        {isVisible && isLocationGranted === true && <UserLocation accuracy />}
      </Map>
      <Band {...band()} />
    </View>
  );
}

/** The round corners of the band are over the map. */
const BAND_OVERLAP = Rounded.field.borderRadius;
const ORNAMENT_BOTTOM = BAND_OVERLAP + Spacing.two;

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
  bottom: Spacing.five + BAND_OVERLAP,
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
    minHeight: 92,
    justifyContent: 'center',
    gap: 14,
    marginTop: -BAND_OVERLAP,
    paddingHorizontal: Spacing.four,
    paddingVertical: 20,
    borderTopLeftRadius: BAND_OVERLAP,
    borderTopRightRadius: BAND_OVERLAP,
    borderCurve: 'continuous',
    backgroundColor: Colors.white,
  },
  name: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 26,
    lineHeight: 34,
  },
  message: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 16,
    lineHeight: 25,
  },
});
