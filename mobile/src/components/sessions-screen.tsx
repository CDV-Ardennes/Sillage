import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AccountError, AccountText } from '@/components/account-text';
import { BestSpeeds, BestSpeedsCaption } from '@/components/best-speeds';
import { FieldButton } from '@/components/field-button';
import { Figure } from '@/components/figure';
import { GarminLine, type GarminLineProps } from '@/components/garmin-line';
import { IconText } from '@/components/icon-text';
import { ImportView } from '@/components/import-screen';
import { ScreenHeader } from '@/components/screen-header';
import { TextButton } from '@/components/text-button';
import { Wake } from '@/components/wake';
import { Colors, Gutter, Lexend, MaxFieldWidth, Rounded, Spacing } from '@/constants/theme';
import { fetchCourseTimes, type CourseSplit, type CourseTime } from '@/courses/course-times';
import { syncGarmin } from '@/garmin/sync';
import { useAction } from '@/hooks/use-action';
import { useProfileId } from '@/hooks/use-auth';
import { useCollection } from '@/hooks/use-collection';
import { importableActivities, useGarmin } from '@/hooks/use-garmin';
import { useGarminImport } from '@/hooks/use-garmin-import';
import { useIsMeasuring } from '@/hooks/use-is-measuring';
import { useDeletedIds, useSavedSessions } from '@/hooks/use-saved-sessions';
import { useSessionImport } from '@/hooks/use-session-import';
import { canBeRanked, setSessionRanked } from '@/sessions/ranked';
import { deleteSession, isStorageSupported } from '@/sessions/storage';
import type { SavedSession, SavedSessions } from '@/sessions/types';
import { formatDateTime, formatDuration } from '@/speed/format';

type SessionItemProps = { session: SavedSession; courseTimes: readonly CourseTime[] };

function SessionItem({ session, courseTimes }: SessionItemProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const duration = formatDuration(Math.max(0, session.endedAt - session.startedAt));

  return (
    <View style={styles.item}>
      <View style={styles.itemHeader}>
        <Text style={styles.date}>{formatDateTime(session.startedAt)}</Text>
        <View style={styles.boat}>
          <Text style={styles.boatType}>{t(`boatTypes.${session.boatType}`)}</Text>
          <Figure
            text={duration}
            size={20 * fontScale}
            color={Colors.slate}
            accessibilityLabel={t('speed.screen.durationLabel', { duration })}
          />
        </View>
        <View style={styles.states}>
          {/* Without login, a session is never sent. */}
          {session.profileId !== null && (
            <IconText icon={session.isUploaded ? 'check' : 'clock'} look="detail">
              {t(
                !session.isUploaded
                  ? 'sessions.screen.waiting'
                  : session.isRanked
                    ? 'sessions.screen.uploaded'
                    : 'sessions.screen.takenOut',
              )}
            </IconText>
          )}
          {session.source === 'file' && (
            <Text style={styles.date}>{t('sessions.screen.imported')}</Text>
          )}
          {session.source === 'garmin' && (
            <Text style={styles.date}>
              {session.device === null
                ? t('sessions.screen.garmin')
                : t('sessions.screen.garminDevice', { device: session.device })}
            </Text>
          )}
        </View>
        {courseTimes.map(({ courseId, courseName, time, splits }) => (
          <CourseTimeRow
            key={courseId}
            course={courseName}
            time={formatDuration(time)}
            splits={splits}
          />
        ))}
        <View style={styles.actions}>
          {canBeRanked(session, courseTimes.length > 0) && <RankedButton session={session} />}
          <DeleteButton session={session} />
        </View>
      </View>
      <BestSpeeds bests={session.bests} size="small" />
    </View>
  );
}

type CourseTimeRowProps = { course: string; time: string; splits: readonly CourseSplit[] };

/** The time of the session on a course, then at each line on the way. It isn't yellow: it isn't a best speed. */
function CourseTimeRow({ course, time, splits }: CourseTimeRowProps) {
  const { t } = useTranslation();
  const { fontScale } = useWindowDimensions();
  const splitTexts = splits.map(({ line, time: splitTime }) =>
    t('sessions.screen.split', {
      line: line === 'start' || line === 'finish' ? t(`courses.${line}`) : line,
      time: formatDuration(splitTime),
    }),
  );
  const label = [t('sessions.screen.courseTime', { course, time }), ...splitTexts].join(', ');

  return (
    <View accessible accessibilityLabel={label} style={styles.courseTime}>
      <View style={styles.course}>
        <Text style={styles.courseName}>{course}</Text>
        <Figure text={time} size={20 * fontScale} color={Colors.ink} accessibilityLabel={label} />
      </View>
      {splitTexts.length > 0 && (
        <View style={styles.splits}>
          {splitTexts.map((text, index) => (
            // A round trip has the same line twice.
            <Text key={index} style={styles.split}>
              {text}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

/** Takes the session out of the rankings, or puts it back. It can be undone, so it asks for no confirmation. */
function RankedButton({ session: { id, startedAt, isRanked } }: { session: SavedSession }) {
  const { t } = useTranslation();
  const { running, error, run } = useAction(t('sessions.screen.rankedError'));
  const action = isRanked ? 'takeOut' : 'putBack';

  return (
    <View style={styles.ranked}>
      <TextButton
        label={t(running === null ? `sessions.screen.${action}` : 'sessions.screen.saving')}
        // The list has the same button for each session.
        accessibilityLabel={t(`sessions.screen.${action}Label`, {
          date: formatDateTime(startedAt),
        })}
        look="blue"
        disabled={running !== null}
        onPress={() => void run('rank', () => setSessionRanked(id, !isRanked))}
      />
      {error !== null && <AccountError>{error}</AccountError>}
    </View>
  );
}

/** Deletes the session, after a confirmation in place: it can't be undone (ADR 0020). */
function DeleteButton({ session: { id, startedAt } }: { session: SavedSession }) {
  const { t } = useTranslation();
  const [isConfirming, setIsConfirming] = useState(false);
  const { running, error, clearError, run } = useAction(t('sessions.screen.deleteError'));
  const date = formatDateTime(startedAt);

  if (!isConfirming) {
    return (
      <TextButton
        label={t('sessions.screen.delete')}
        // The list has the same button for each session.
        accessibilityLabel={t('sessions.screen.deleteLabel', { date })}
        look="blue"
        onPress={() => {
          clearError();
          setIsConfirming(true);
        }}
      />
    );
  }

  return (
    <View style={styles.confirmation}>
      {/* At the place of the button: a double tap deletes nothing. */}
      <AccountText isAnnounced isStrong>
        {t('sessions.screen.deleteWarning')}
      </AccountText>
      {error !== null && <AccountError>{error}</AccountError>}
      <FieldButton
        label={t('sessions.screen.confirmDelete')}
        tone="soft"
        accessibilityLabel={t('sessions.screen.confirmDeleteLabel', { date })}
        disabled={running !== null}
        onPress={() => void run('delete', async () => deleteSession(id))}
      />
      <FieldButton
        label={t('sessions.screen.cancelDelete')}
        disabled={running !== null}
        onPress={() => setIsConfirming(false)}
      />
    </View>
  );
}

function Message({ children }: { children: string }) {
  return (
    <View style={styles.message}>
      <Text style={styles.messageText}>{children}</Text>
    </View>
  );
}

function Empty({ canImport }: { canImport: boolean }) {
  const { t } = useTranslation();

  return (
    <View style={styles.empty}>
      <Wake top="58%" />
      <Text style={styles.emptyTitle}>{t('sessions.screen.empty')}</Text>
      <Text style={styles.emptyHint}>{t('sessions.screen.emptyHint')}</Text>
      {canImport && <Text style={styles.emptyHint}>{t('sessions.screen.importHint')}</Text>}
    </View>
  );
}

type SessionsViewProps = {
  saved: SavedSessions;
  isSupported: boolean;
  /** Of every session. */
  courseTimes?: readonly CourseTime[];
  /** The times couldn't be loaded: they need the network. */
  hasCourseTimesError?: boolean;
  /** Opens the import. Undefined when it isn't available: without login, during a measurement, and on web. */
  onImport?: () => void;
  /** The picker of the phone couldn't open. */
  hasImportError?: boolean;
  /** Undefined when the sailor isn't connected to Garmin. */
  garmin?: GarminLineProps;
};

/** What the Sessions screen shows for a given history. */
export function SessionsView({
  saved,
  isSupported,
  courseTimes = [],
  hasCourseTimesError = false,
  onImport,
  hasImportError = false,
  garmin,
}: SessionsViewProps) {
  const { t } = useTranslation();
  const sessions = isSupported && saved.status === 'ready' ? saved.sessions : [];

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.screen}>
      <FlatList
        data={sessions}
        keyExtractor={(session) => session.id}
        renderItem={({ item }) => (
          <SessionItem
            session={item}
            courseTimes={courseTimes.filter(({ sessionId }) => sessionId === item.id)}
          />
        )}
        alwaysBounceVertical={false}
        contentContainerStyle={styles.content}
        ListHeaderComponentStyle={styles.header}
        ListHeaderComponent={
          <>
            <ScreenHeader
              size="large"
              action={onImport && { label: t('sessions.screen.import'), onPress: onImport }}>
              {t('sessions.screen.title')}
            </ScreenHeader>
            {hasImportError && (
              <Text style={styles.caption} role="alert">
                {t('sessions.screen.importError')}
              </Text>
            )}
            {garmin !== undefined && <GarminLine {...garmin} />}
            {sessions.length > 0 && <BestSpeedsCaption style={styles.caption} />}
            {hasCourseTimesError && (
              <Text style={styles.caption}>{t('sessions.screen.courseTimesError')}</Text>
            )}
          </>
        }
        ListEmptyComponent={
          !isSupported ? (
            <Message>{t('sessions.screen.unsupported')}</Message>
          ) : saved.status === 'error' ? (
            <Message>{t('sessions.screen.error')}</Message>
          ) : (
            <Empty canImport={onImport !== undefined} />
          )
        }
      />
    </SafeAreaView>
  );
}

export function SessionsScreen({ isFocused = true }: { isFocused?: boolean }) {
  const saved = useSavedSessions();
  const deletedIds = useDeletedIds();
  const profileId = useProfileId();
  const isMeasuring = useIsMeasuring();
  const { state, open, change, save, close } = useSessionImport(profileId);
  const garmin = useGarmin();
  const garminImport = useGarminImport(profileId);
  const [isSyncAsked, setIsSyncAsked] = useState(false);
  const sessions = saved.status === 'ready' ? saved.sessions : [];
  const { offered, ignored } = importableActivities(garmin.activities, sessions, deletedIds);
  // Only the API computes the times. Each session that it receives can bring new ones.
  const uploadedCount = sessions.filter(({ isUploaded }) => isUploaded).length;
  const courseTimes = useCollection(
    fetchCourseTimes,
    isFocused && uploadedCount > 0,
    uploadedCount,
  );

  return (
    <>
      {isFocused && <StatusBar style="light" />}
      {garminImport.state.step !== 'none' ? (
        <ImportView
          state={garminImport.state}
          saved={sessions}
          isMeasuring={isMeasuring}
          onChange={garminImport.change}
          onSave={(choice, chosen) => void garminImport.save(choice, chosen)}
          onClose={garminImport.close}
          garmin={{
            ignoredCount: ignored.length,
            isRestoring: garminImport.isRestoring,
            onShowIgnored: () => void garminImport.showIgnored(),
          }}
        />
      ) : state.step === 'none' ? (
        <SessionsView
          saved={saved}
          isSupported={isStorageSupported}
          courseTimes={courseTimes.items}
          hasCourseTimesError={courseTimes.status === 'error'}
          onImport={
            isStorageSupported && profileId !== null && !isMeasuring && saved.status === 'ready'
              ? () => void open()
              : undefined
          }
          hasImportError={state.hasFailed}
          garmin={
            garmin.connection?.isConnected === true && saved.status === 'ready'
              ? {
                  status: garmin.status,
                  offeredCount: offered.length,
                  ignoredCount: ignored.length,
                  isMeasuring,
                  isRestoring: garminImport.isRestoring,
                  hasRestoreError: garminImport.state.hasFailed,
                  isAsked: isSyncAsked,
                  onOpen: garminImport.open,
                  onShowIgnored: () => void garminImport.showIgnored(),
                  onSync: () => {
                    setIsSyncAsked(true);
                    void syncGarmin();
                  },
                }
              : undefined
          }
        />
      ) : (
        <ImportView
          state={state}
          saved={sessions}
          isMeasuring={isMeasuring}
          onChange={change}
          onSave={(choice, chosen) => void save(choice, chosen)}
          onClose={close}
        />
      )}
    </>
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
    gap: Spacing.three,
    paddingHorizontal: Gutter,
    paddingTop: Spacing.two,
    paddingBottom: Gutter,
  },
  header: {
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
    overflow: 'hidden',
    backgroundColor: Colors.white,
  },
  itemHeader: {
    paddingHorizontal: 20,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  date: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 14,
    lineHeight: 20,
  },
  boat: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  boatType: {
    flexShrink: 1,
    color: Colors.ink,
    fontFamily: Lexend.bold,
    fontSize: 20,
    lineHeight: 28,
  },
  states: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: 14,
  },
  courseTime: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.whiteLine,
  },
  course: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: Spacing.three,
  },
  courseName: {
    flex: 1,
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 17,
    lineHeight: 25,
  },
  splits: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: Spacing.three,
  },
  split: {
    color: Colors.slate,
    fontFamily: Lexend.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.three,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.two,
  },
  ranked: {
    flexShrink: 1,
    alignItems: 'flex-start',
    gap: Spacing.three,
  },
  // Under « Retirer des records », over the whole width.
  confirmation: {
    width: '100%',
    gap: 12,
  },
  message: {
    ...Rounded.field,
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
  messageText: {
    color: Colors.ink,
    fontFamily: Lexend.semiBold,
    fontSize: 22,
    lineHeight: 32,
  },
  empty: {
    ...Rounded.field,
    flexGrow: 1,
    gap: 14,
    padding: Spacing.four,
    overflow: 'hidden',
    backgroundColor: Colors.blueDeep,
  },
  emptyTitle: {
    color: Colors.white,
    fontFamily: Lexend.bold,
    fontSize: 32,
    lineHeight: 41,
  },
  emptyHint: {
    color: Colors.white,
    fontFamily: Lexend.medium,
    fontSize: 17,
    lineHeight: 26,
  },
});
