import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccountError, AccountText } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { BoatTypeChoice } from '@/components/boat-type-choice';
import { ChoiceGrid } from '@/components/choice-grid';
import { FieldButton } from '@/components/field-button';
import { Figure, figureWidth } from '@/components/figure';
import { TextButton } from '@/components/text-button';
import { BEST_DISTANCES_M } from '@/constants/best-speed';
import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';
import { useRanking } from '@/hooks/use-ranking';
import { useRecordAreas } from '@/hooks/use-record-areas';
import type { RankingEntry } from '@/rankings/rankings';
import {
  isRankedBoatType,
  RANKED_BOAT_TYPES,
  type BoatType,
  type RankedBoatType,
} from '@/sessions/boat-types';
import { getLastBoatType } from '@/sessions/storage';
import type { BestDistance } from '@/speed/best';
import { formatDay, formatKnots } from '@/speed/format';

type RecordsScreenProps = {
  isFocused?: boolean;
  /** Null: everywhere. */
  areaId: string | null;
  onSelectArea: (areaId: string | null) => void;
};

export function RecordsScreen({ isFocused = true, ...props }: RecordsScreenProps) {
  const { t } = useTranslation();
  const { status } = useAuth();

  // The web version, or a build without API.
  if (status !== 'loggedIn') {
    return (
      <AccountView title={t('records.screen.title')} field="white" hasTabBar isFocused={isFocused}>
        <AccountText>{t('records.screen.disabled')}</AccountText>
      </AccountView>
    );
  }

  return (
    <>
      {isFocused && <StatusBar style="light" />}
      <Records isFocused={isFocused} {...props} />
    </>
  );
}

function ranked(boatType: BoatType | null): RankedBoatType | null {
  return boatType !== null && isRankedBoatType(boatType) ? boatType : null;
}

function Records({ isFocused, areaId, onSelectArea }: Required<RecordsScreenProps>) {
  const { t } = useTranslation();
  const [open, setOpen] = useState<'boatType' | 'area' | null>(null);
  const [distance, setDistance] = useState<BestDistance>(100);
  const [chosen, setChosen] = useState<RankedBoatType | null>(null);
  const [lastUsed, setLastUsed] = useState<RankedBoatType | null>(() => ranked(getLastBoatType()));
  const [wasFocused, setWasFocused] = useState(isFocused);
  const areas = useRecordAreas(isFocused);

  // A session may have started with another boat type while the tab was hidden.
  if (isFocused !== wasFocused) {
    setWasFocused(isFocused);
    setLastUsed(ranked(getLastBoatType()));
    setOpen(null);
  }

  const boatType = chosen ?? lastUsed;
  const { status, ranking, retry } = useRanking(
    boatType === null ? null : { boatType, distance, areaId },
    isFocused,
  );

  if (open === 'boatType') {
    return (
      <ChoiceView title={t('speed.boatChoice.title')} onCancel={() => setOpen(null)}>
        <BoatTypeChoice
          boatTypes={RANKED_BOAT_TYPES}
          selected={boatType}
          onSelect={(next) => {
            setChosen(next);
            setOpen(null);
          }}
        />
      </ChoiceView>
    );
  }

  if (open === 'area') {
    return (
      <ChoiceView title={t('records.screen.chooseArea')} onCancel={() => setOpen(null)}>
        <ChoiceGrid<string | null>
          label={t('records.screen.area')}
          options={[
            { value: null, label: t('records.screen.everywhere') },
            ...areas.areas.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          selected={areaId}
          onSelect={(next) => {
            onSelectArea(next);
            setOpen(null);
          }}
        />
        {areas.status === 'error' && (
          <View style={styles.message}>
            <AccountError>{t('map.screen.error')}</AccountError>
            <FieldButton label={t('records.screen.retry')} onPress={areas.retry} />
          </View>
        )}
      </ChoiceView>
    );
  }

  const areaName =
    areaId === null
      ? t('records.screen.everywhere')
      : (areas.areas.find(({ id }) => id === areaId)?.name ?? '…');
  const entries = ranking?.entries ?? [];
  const me = ranking?.me ?? null;

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <FlatList
        data={entries}
        keyExtractor={({ rank }) => String(rank)}
        renderItem={({ item }) => <Line entry={item} isOwn={item.rank === me?.rank} />}
        alwaysBounceVertical={false}
        contentContainerStyle={styles.content}
        ListHeaderComponentStyle={styles.header}
        ListHeaderComponent={
          <>
            <Text style={styles.title} role="heading">
              {t('records.screen.title')}
            </Text>
            <ChoiceRow
              name={t('records.screen.boatType')}
              value={boatType === null ? t('records.screen.choose') : t(`boatTypes.${boatType}`)}
              onPress={() => setOpen('boatType')}
            />
            <ChoiceRow
              name={t('records.screen.area')}
              value={areaName}
              onPress={() => setOpen('area')}
            />
            <DistanceChoice selected={distance} onSelect={setDistance} />
            {/* The distance in words too: the color of its cell isn't enough. */}
            <Text style={styles.caption}>
              {t('records.screen.caption', { distance: t(`speed.distances.${distance}`) })}
            </Text>
          </>
        }
        ListEmptyComponent={
          <View style={styles.message}>
            {status === 'error' ? (
              <>
                <AccountError>{t('records.screen.error')}</AccountError>
                <FieldButton label={t('records.screen.retry')} onPress={retry} />
              </>
            ) : (
              <AccountText>
                {t(
                  status === 'idle'
                    ? 'records.screen.chooseBoatType'
                    : status === 'loading'
                      ? 'records.screen.loading'
                      : 'records.screen.empty',
                )}
              </AccountText>
            )}
          </View>
        }
      />
      {me !== null && me.rank > entries.length && (
        <View style={styles.pinned}>
          <View style={styles.pinnedLine}>
            <Line entry={me} isOwn />
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

type ChoiceViewProps = { title: string; onCancel: () => void; children: ReactNode };

/** A choice takes the whole screen, and a tap on a cell closes it. */
function ChoiceView({ title, onCancel, children }: ChoiceViewProps) {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={styles.choice}>
        <View style={styles.choiceHeader}>
          <Text style={styles.title} role="heading">
            {title}
          </Text>
          <TextButton label={t('records.screen.cancel')} onPress={onCancel} />
        </View>
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

type ChoiceRowProps = { name: string; value: string; onPress: () => void };

function ChoiceRow({ name, value, onPress }: ChoiceRowProps) {
  const { t } = useTranslation();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('records.screen.choiceLabel', { name, value })}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <Text style={styles.rowName}>{name}</Text>
      <Text style={styles.rowValue}>{value}</Text>
      <Image
        source={require('@/assets/images/chevron.svg')}
        tintColor={Colors.ink}
        style={styles.chevron}
        accessible={false}
      />
    </Pressable>
  );
}

type DistanceChoiceProps = {
  selected: BestDistance;
  onSelect: (distance: BestDistance) => void;
};

function DistanceChoice({ selected, onSelect }: DistanceChoiceProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();

  return (
    <View role="radiogroup" aria-label={t('records.screen.distances')} style={styles.distances}>
      {BEST_DISTANCES_M.map((distance) => {
        const isSelected = distance === selected;

        return (
          <Pressable
            key={distance}
            role="radio"
            aria-checked={isSelected}
            onPress={() => onSelect(distance)}
            style={({ pressed }) => [
              styles.distance,
              // Two by two when the text is too large for one row.
              fontScale > 1.2 && styles.distanceWide,
              pressed && styles.pressed,
              isSelected && styles.distanceSelected,
            ]}>
            <Text style={[styles.distanceLabel, isSelected && styles.onInk]}>
              {t(`speed.distances.${distance}`)}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const RANK_SIZE = 20;
const SPEED_SIZE = 28;

/** One sailor. The sailor of this phone has an ink block, and « Vous ». */
function Line({ entry, isOwn }: { entry: RankingEntry; isOwn: boolean }) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const rank = String(entry.rank);
  const speed = formatKnots(entry.speedKn);
  const date = formatDay(entry.date);
  const color = isOwn ? Colors.white : Colors.ink;
  const label = t(isOwn ? 'records.screen.ownLine' : 'records.screen.line', {
    rank,
    nickname: entry.nickname,
    speed,
    date,
  });

  return (
    <View accessible accessibilityLabel={label} style={[styles.line, isOwn && styles.lineOwn]}>
      <View style={{ minWidth: figureWidth('100', RANK_SIZE * fontScale) }}>
        <Figure text={rank} size={RANK_SIZE * fontScale} color={color} accessibilityLabel={rank} />
      </View>
      <View style={styles.sailor}>
        <Text style={[styles.nickname, isOwn && styles.onInk]}>{entry.nickname}</Text>
        <View style={styles.details}>
          <Text style={[styles.date, isOwn && styles.onInk]}>{date}</Text>
          {isOwn && <Text style={[styles.date, styles.onInk]}>{t('records.screen.you')}</Text>}
        </View>
      </View>
      <Figure text={speed} size={SPEED_SIZE * fontScale} color={color} accessibilityLabel={speed} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  content: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.one,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  header: {
    gap: Spacing.two,
    paddingBottom: Spacing.one,
  },
  title: {
    minHeight: 32,
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
  caption: {
    paddingTop: Spacing.two,
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  choice: {
    flexGrow: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.four,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  choiceHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.white,
  },
  pressed: {
    backgroundColor: Colors.whitePressed,
  },
  rowName: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  rowValue: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
    textAlign: 'right',
  },
  chevron: {
    width: 24,
    height: 24,
  },
  distances: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  distance: {
    flexGrow: 1,
    flexBasis: 0,
    minHeight: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: Colors.white,
    backgroundColor: Colors.white,
  },
  distanceWide: {
    flexBasis: '40%',
  },
  distanceSelected: {
    backgroundColor: Colors.ink,
  },
  distanceLabel: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
  },
  onInk: {
    color: Colors.white,
  },
  message: {
    flexGrow: 1,
    gap: Spacing.four,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  line: {
    flexDirection: 'row',
    alignItems: 'center',
    columnGap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.white,
  },
  lineOwn: {
    backgroundColor: Colors.ink,
  },
  sailor: {
    flex: 1,
  },
  nickname: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 18,
    lineHeight: 26,
  },
  date: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  details: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
  },
  // The white edge of a block on the blue ground: the line doesn't look like one of the list.
  pinned: {
    paddingHorizontal: Spacing.four,
    borderTopWidth: 4,
    borderTopColor: Colors.white,
    backgroundColor: Colors.ink,
  },
  pinnedLine: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth - 2 * Spacing.four,
  },
});
