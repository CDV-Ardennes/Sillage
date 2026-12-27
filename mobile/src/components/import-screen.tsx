import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlockButton } from '@/components/block-button';
import { BoatTypeChoice } from '@/components/boat-type-choice';
import { CheckBox } from '@/components/check-box';
import { ChoiceRow, ChoiceView } from '@/components/records-choices';
import { RowGroup } from '@/components/rows';
import { ScreenHeader } from '@/components/screen-header';
import { TextButton } from '@/components/text-button';
import { Wake } from '@/components/wake';
import { Colors, Gutter, Lexend, MaxFieldWidth, Rounded, Spacing } from '@/constants/theme';
import type { ImportChoice, ImportState } from '@/hooks/use-session-import';
import { useUnits } from '@/hooks/use-units';
import type { RefusedFile } from '@/imports/import';
import { findBlock, type Block, type Candidate } from '@/imports/selection';
import { toSportName } from '@/imports/sports';
import { BOAT_TYPES, type BoatType } from '@/sessions/boat-types';
import type { SavedSession } from '@/sessions/types';
import { formatDateTime, formatDistance, formatDuration } from '@/speed/format';

/** What only the import from Garmin has (ADR 0028). */
export type GarminImport = {
  ignoredCount: number;
  /** The ignored activities are coming back. */
  isRestoring: boolean;
  onShowIgnored: () => void;
};

type ImportViewProps<Session extends Candidate> = {
  state: Exclude<ImportState<Session>, { step: 'none' }>;
  /** Those of the sailor on this phone. */
  saved: readonly SavedSession[];
  /** Nothing is imported during a measurement. */
  isMeasuring: boolean;
  onChange: (changes: Partial<ImportChoice<Session>>) => void;
  /** `sessions` are the ticked ones that can be imported. */
  onSave: (choice: ImportChoice<Session>, sessions: readonly Session[]) => void;
  onClose: () => void;
  /** Undefined for the files. */
  garmin?: GarminImport;
};

/** The import of the files of a watch, or of the activities of Garmin, in place of the Sessions screen (ADR 0027). */
export function ImportView<Session extends Candidate>({
  state,
  onClose,
  ...props
}: ImportViewProps<Session>) {
  const { t } = useTranslation();

  switch (state.step) {
    case 'reading':
    case 'saving':
      return (
        <ImportLayout title={t(`imports.${state.step}.title`)} onCancel={onClose}>
          <View style={styles.progress}>
            <Wake top="27%" />
            <Text style={styles.progressText}>
              {t(`imports.${state.step}.progress`, { number: state.done + 1, total: state.total })}
            </Text>
            {/* The sentence already says it to the screen readers. */}
            <View style={styles.track} aria-hidden importantForAccessibility="no-hide-descendants">
              <View style={[styles.bar, { width: `${(100 * state.done) / state.total}%` }]} />
            </View>
          </View>
        </ImportLayout>
      );
    case 'choosing':
      return <Choosing choice={state.choice} onCancel={onClose} {...props} />;
    case 'done':
      return (
        <ImportLayout
          title={t('imports.done.title')}
          action={<BlockButton label={t('imports.done.close')} tone="white" onPress={onClose} />}>
          <View style={styles.result}>
            <View style={styles.resultMark}>
              <Image
                source={require('@/assets/images/check.svg')}
                tintColor={Colors.blue}
                style={styles.resultCheck}
                accessible={false}
              />
            </View>
            <Text style={styles.resultCount}>
              {t('imports.done.count', { number: state.count })}
            </Text>
            <Text style={styles.detail}>{t('imports.done.next')}</Text>
          </View>
        </ImportLayout>
      );
  }
}

type ChoosingProps<Session extends Candidate> = Pick<
  ImportViewProps<Session>,
  'saved' | 'isMeasuring' | 'onChange' | 'onSave' | 'garmin'
> & {
  choice: ImportChoice<Session>;
  onCancel: () => void;
};

/** `all`, or the id of one session. */
type BoatTypeTarget = { id: string | 'all' };

function Choosing<Session extends Candidate>({
  choice,
  saved,
  isMeasuring,
  onChange,
  onSave,
  onCancel,
  garmin,
}: ChoosingProps<Session>) {
  const { t } = useTranslation();
  const [target, setTarget] = useState<BoatTypeTarget | null>(null);
  const { sessions, refused, ticked, boatType, ownBoatTypes, failedIds } = choice;
  const tickedSessions = sessions.filter(({ id }) => ticked.has(id));
  const toImport = tickedSessions.filter((session) => findBlock(session, saved) === null);
  // Without any tick, the action ignores the whole list.
  const isIgnoring = garmin !== undefined && tickedSessions.length === 0;
  const typeOf = (id: string) => ownBoatTypes.get(id) ?? boatType;

  if (target !== null) {
    const { id } = target;

    return (
      <ChoiceView title={t('imports.choosing.boatType')} onCancel={() => setTarget(null)}>
        <BoatTypeChoice
          boatTypes={BOAT_TYPES}
          selected={id === 'all' ? boatType : typeOf(id)}
          onSelect={(next) => {
            onChange(
              id === 'all'
                ? { boatType: next }
                : { ownBoatTypes: new Map(ownBoatTypes).set(id, next) },
            );
            setTarget(null);
          }}
        />
      </ChoiceView>
    );
  }

  const toggle = (id: string) => {
    const next = new Set(ticked);
    if (!next.delete(id)) {
      next.add(id);
    }
    onChange({ ticked: next });
  };

  return (
    <ImportLayout
      title={t(garmin === undefined ? 'imports.choosing.title' : 'garmin.choosing.title')}
      onCancel={onCancel}
      action={
        <BlockButton
          label={
            isIgnoring
              ? t('garmin.choosing.ignore', { number: sessions.length })
              : t('imports.choosing.import', { number: toImport.length })
          }
          tone="white"
          disabled={
            isMeasuring ||
            (isIgnoring ? sessions.length === 0 : toImport.length === 0) ||
            toImport.some(({ id }) => typeOf(id) === null)
          }
          onPress={() => onSave(choice, toImport)}
        />
      }>
      <FlatList<Session | RefusedFile>
        data={[...sessions, ...refused]}
        keyExtractor={(item, index) => ('id' in item ? item.id : String(index))}
        alwaysBounceVertical={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.caption}>
              {t(garmin === undefined ? 'imports.choosing.privacy' : 'garmin.choosing.caption')}
            </Text>
            {isMeasuring && (
              <Text style={styles.caption} role="alert">
                {t('imports.choosing.measuring')}
              </Text>
            )}
            {sessions.length > 0 && (
              <RowGroup ground="blue">
                <ChoiceRow
                  name={t('imports.choosing.boatType')}
                  value={t(boatType === null ? 'imports.choosing.choose' : `boatTypes.${boatType}`)}
                  onPress={() => setTarget({ id: 'all' })}
                />
              </RowGroup>
            )}
            {garmin !== undefined && garmin.ignoredCount > 0 && (
              <View style={styles.ignored}>
                <TextButton
                  label={t('garmin.sessions.showIgnored')}
                  disabled={garmin.isRestoring}
                  onPress={garmin.onShowIgnored}
                />
              </View>
            )}
          </View>
        }
        renderItem={({ item }) =>
          'id' in item ? (
            <SessionRow
              session={item}
              block={findBlock(item, saved, tickedSessions)}
              isTicked={ticked.has(item.id)}
              hasFailed={failedIds.has(item.id)}
              boatType={typeOf(item.id)}
              onToggle={() => toggle(item.id)}
              onChooseBoatType={() => setTarget({ id: item.id })}
            />
          ) : (
            <View style={styles.item}>
              <Text style={styles.fileName}>{item.name}</Text>
              <Text style={styles.reason}>{t(`imports.refusals.${item.reason}`)}</Text>
            </View>
          )
        }
      />
    </ImportLayout>
  );
}

type SessionRowProps = {
  session: Candidate;
  block: Block | null;
  isTicked: boolean;
  /** The phone couldn't save it. */
  hasFailed: boolean;
  boatType: BoatType | null;
  onToggle: () => void;
  onChooseBoatType: () => void;
};

function SessionRow({
  session: { startedAt, endedAt, sport, distance },
  block,
  isTicked,
  hasFailed,
  boatType,
  onToggle,
  onChooseBoatType,
}: SessionRowProps) {
  const { t } = useTranslation();
  const units = useUnits();
  const date = formatDateTime(startedAt);
  const sportName = t(`imports.sports.${toSportName(sport)}`);
  const duration = t('speed.screen.durationLabel', {
    duration: formatDuration(endedAt - startedAt),
  });
  const details =
    distance === null
      ? duration
      : t('imports.choosing.details', { duration, distance: formatDistance(distance, units) });
  const texts = (
    <View style={styles.texts}>
      <Text style={styles.date}>{date}</Text>
      <Text style={styles.sport}>{sportName}</Text>
      <Text style={styles.detail}>{details}</Text>
    </View>
  );

  if (block !== null) {
    return (
      <View style={styles.item}>
        {texts}
        <Text style={styles.reason}>{t(`imports.blocks.${block}`)}</Text>
      </View>
    );
  }

  const value = t(boatType === null ? 'imports.choosing.choose' : `boatTypes.${boatType}`);

  return (
    <View style={styles.item}>
      <Pressable
        role="checkbox"
        aria-checked={isTicked}
        aria-label={[date, sportName, details].join(', ')}
        onPress={onToggle}
        style={({ pressed }) => [styles.tick, pressed && styles.pressed]}>
        <CheckBox isTicked={isTicked} />
        {texts}
      </Pressable>
      {hasFailed && (
        <Text style={styles.reason} role="alert">
          {t('imports.choosing.failed')}
        </Text>
      )}
      {isTicked && (
        <View style={styles.boatType}>
          <TextButton
            label={t('imports.choosing.ownBoatType', { value })}
            // The list has the same button for each session.
            accessibilityLabel={t('imports.choosing.ownBoatTypeLabel', { date, value })}
            look="blue"
            onPress={onChooseBoatType}
          />
        </View>
      )}
    </View>
  );
}

type ImportLayoutProps = {
  title: string;
  onCancel?: () => void;
  action?: ReactNode;
  children: ReactNode;
};

function ImportLayout({ title, onCancel, action, children }: ImportLayoutProps) {
  const { t } = useTranslation();

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <View style={styles.column}>
        <ScreenHeader
          size="small"
          isLive
          action={onCancel && { label: t('imports.choosing.cancel'), onPress: onCancel }}>
          {title}
        </ScreenHeader>
        {children}
        {action}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.blue,
  },
  column: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxFieldWidth,
    gap: Spacing.three,
    paddingHorizontal: Gutter,
    paddingTop: Spacing.two,
    paddingBottom: Gutter,
  },
  progress: {
    ...Rounded.field,
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: Spacing.four,
    padding: Spacing.four,
    overflow: 'hidden',
    backgroundColor: Colors.blueDeep,
  },
  progressText: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 32,
    lineHeight: 41,
  },
  track: {
    height: 8,
    borderRadius: 4,
    overflow: 'hidden',
    backgroundColor: Colors.blueLine,
  },
  bar: {
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.white,
  },
  result: {
    ...Rounded.field,
    flexGrow: 1,
    gap: Spacing.three,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  resultMark: {
    ...Rounded.control,
    width: 60,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.blueSoft,
  },
  resultCheck: {
    width: 32,
    height: 32,
  },
  resultCount: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 26,
    lineHeight: 34,
  },
  // Up to the edges of the screen, so that the scroll indicator doesn't cover the sessions.
  list: {
    flex: 1,
    marginHorizontal: -Gutter,
  },
  listContent: {
    gap: Spacing.three,
    paddingHorizontal: Gutter,
  },
  listHeader: {
    gap: Spacing.three,
  },
  caption: {
    color: Colors.white,
    fontFamily: Lexend.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  item: {
    ...Rounded.block,
    paddingHorizontal: 20,
    paddingVertical: 14,
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  // Up to the edges of the block.
  tick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginHorizontal: -20,
    marginVertical: -14,
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  pressed: {
    backgroundColor: Colors.blueSoft,
  },
  texts: {
    flexShrink: 1,
  },
  date: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  sport: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
  },
  detail: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  fileName: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  reason: {
    paddingTop: Spacing.one,
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 16,
    lineHeight: 24,
  },
  ignored: {
    alignItems: 'flex-start',
  },
  // Under the texts, not under the checkbox.
  boatType: {
    alignItems: 'flex-start',
    paddingTop: Spacing.three,
    paddingLeft: 48,
  },
});
