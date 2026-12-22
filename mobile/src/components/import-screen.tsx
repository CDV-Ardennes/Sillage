import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BlockButton } from '@/components/block-button';
import { BoatTypeChoice } from '@/components/boat-type-choice';
import { ChoiceRow, ChoiceView } from '@/components/records-choices';
import { TextButton } from '@/components/text-button';
import { Colors, Lexend, MaxFieldWidth, Spacing } from '@/constants/theme';
import type { ImportChoice, ImportState } from '@/hooks/use-session-import';
import type { FoundSession } from '@/imports/found-session';
import type { RefusedFile } from '@/imports/import';
import { findBlock, type Block } from '@/imports/selection';
import { toSportName } from '@/imports/sports';
import { BOAT_TYPES, type BoatType } from '@/sessions/boat-types';
import type { SavedSession } from '@/sessions/types';
import { formatDateTime, formatDuration, formatMiles } from '@/speed/format';

type ImportViewProps = {
  state: Exclude<ImportState, { step: 'none' }>;
  /** Those of the sailor on this phone. */
  saved: readonly SavedSession[];
  /** Nothing is imported during a measurement. */
  isMeasuring: boolean;
  onChange: (changes: Partial<ImportChoice>) => void;
  onSave: (choice: ImportChoice, sessions: readonly FoundSession[]) => void;
  onClose: () => void;
};

/** The import of the files of a watch, in place of the Sessions screen (ADR 0027). */
export function ImportView({ state, onClose, ...props }: ImportViewProps) {
  const { t } = useTranslation();

  switch (state.step) {
    case 'reading':
    case 'saving':
      return (
        <ImportLayout title={t(`imports.${state.step}.title`)} onCancel={onClose}>
          <View style={styles.progress}>
            <Text style={styles.progressText}>
              {t(`imports.${state.step}.progress`, { number: state.done + 1, total: state.total })}
            </Text>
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
            <Text style={styles.resultCount}>
              {t('imports.done.count', { number: state.count })}
            </Text>
            <Text style={styles.detail}>{t('imports.done.next')}</Text>
          </View>
        </ImportLayout>
      );
  }
}

type ChoosingProps = Pick<ImportViewProps, 'saved' | 'isMeasuring' | 'onChange' | 'onSave'> & {
  choice: ImportChoice;
  onCancel: () => void;
};

/** `all`, or the id of one session. */
type BoatTypeTarget = { id: string | 'all' };

function Choosing({ choice, saved, isMeasuring, onChange, onSave, onCancel }: ChoosingProps) {
  const { t } = useTranslation();
  const [target, setTarget] = useState<BoatTypeTarget | null>(null);
  const { sessions, refused, ticked, boatType, ownBoatTypes, failedIds } = choice;
  const tickedSessions = sessions.filter(({ id }) => ticked.has(id));
  const toImport = tickedSessions.filter((session) => findBlock(session, saved) === null);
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
      title={t('imports.choosing.title')}
      onCancel={onCancel}
      action={
        <BlockButton
          label={t('imports.choosing.import', { number: toImport.length })}
          tone="white"
          disabled={
            isMeasuring || toImport.length === 0 || toImport.some(({ id }) => typeOf(id) === null)
          }
          onPress={() => onSave(choice, toImport)}
        />
      }>
      <FlatList<FoundSession | RefusedFile>
        data={[...sessions, ...refused]}
        keyExtractor={(item, index) => ('id' in item ? item.id : String(index))}
        alwaysBounceVertical={false}
        style={styles.list}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Text style={styles.caption}>{t('imports.choosing.privacy')}</Text>
            {isMeasuring && (
              <Text style={styles.caption} role="alert">
                {t('imports.choosing.measuring')}
              </Text>
            )}
            {sessions.length > 0 && (
              <ChoiceRow
                name={t('imports.choosing.boatType')}
                value={t(boatType === null ? 'imports.choosing.choose' : `boatTypes.${boatType}`)}
                onPress={() => setTarget({ id: 'all' })}
              />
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
  session: FoundSession;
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
  const date = formatDateTime(startedAt);
  const sportName = t(`imports.sports.${toSportName(sport)}`);
  const duration = t('speed.screen.durationLabel', {
    duration: formatDuration(endedAt - startedAt),
  });
  const details =
    distance === null
      ? duration
      : t('imports.choosing.details', { duration, distance: formatMiles(distance) });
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
        <View style={[styles.box, isTicked && styles.boxTicked]}>
          {isTicked && (
            <Image
              source={require('@/assets/images/check.svg')}
              tintColor={Colors.white}
              style={styles.check}
              accessible={false}
            />
          )}
        </View>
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
            tone="ink"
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
        <View style={styles.header}>
          <Text style={styles.title} role="heading" accessibilityLiveRegion="polite">
            {title}
          </Text>
          {onCancel !== undefined && (
            <TextButton label={t('imports.choosing.cancel')} onPress={onCancel} />
          )}
        </View>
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
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.two,
    paddingBottom: Spacing.four,
  },
  header: {
    minHeight: 32,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  title: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 20,
    lineHeight: 28,
  },
  progress: {
    flexGrow: 1,
    padding: Spacing.four,
    borderWidth: 4,
    borderColor: Colors.white,
  },
  progressText: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 36,
    lineHeight: 45,
  },
  result: {
    flexGrow: 1,
    gap: Spacing.three,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  resultCount: {
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 28,
    lineHeight: 36,
  },
  // Up to the edges of the screen, so that the scroll indicator doesn't cover the sessions.
  list: {
    flex: 1,
    marginHorizontal: -Spacing.four,
  },
  listContent: {
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
  },
  listHeader: {
    gap: Spacing.three,
  },
  caption: {
    color: Colors.white,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  item: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    backgroundColor: Colors.white,
  },
  // Up to the edges of the block.
  tick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    marginHorizontal: -Spacing.three,
    marginTop: -Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
  pressed: {
    backgroundColor: Colors.whitePressed,
  },
  box: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: Colors.ink,
  },
  boxTicked: {
    backgroundColor: Colors.ink,
  },
  check: {
    width: 24,
    height: 24,
  },
  texts: {
    flexShrink: 1,
  },
  date: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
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
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 18,
    lineHeight: 26,
  },
  fileName: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  reason: {
    paddingTop: Spacing.one,
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 18,
    lineHeight: 26,
  },
  boatType: {
    alignItems: 'flex-start',
    paddingVertical: Spacing.two,
  },
});
