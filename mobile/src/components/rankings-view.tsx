import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { AccountError } from '@/components/account-text';
import { BoatTypeChoice } from '@/components/boat-type-choice';
import { ChoiceGrid } from '@/components/choice-grid';
import { FieldButton } from '@/components/field-button';
import { RankingList } from '@/components/ranking-list';
import { ChoiceCells, ChoiceRow, ChoiceView } from '@/components/records-choices';
import { RowGroup } from '@/components/rows';
import { BEST_DISTANCES_M } from '@/constants/best-speed';
import { Colors, Lexend, Rounded, Spacing } from '@/constants/theme';
import {
  courseRankingPath,
  fetchCourseRanking,
  type CourseRankingEntry,
} from '@/courses/course-rankings';
import { fetchCourses } from '@/courses/courses';
import { useAnswer } from '@/hooks/use-answer';
import { useCollection } from '@/hooks/use-collection';
import type { RecordsChoice } from '@/hooks/use-requested-records';
import { useUnits } from '@/hooks/use-units';
import { fetchRanking, rankingPath, type RankingEntry } from '@/rankings/rankings';
import { fetchRecordAreas } from '@/record-areas/record-areas';
import {
  isRankedBoatType,
  RANKED_BOAT_TYPES,
  type BoatType,
  type RankedBoatType,
} from '@/sessions/boat-types';
import { getLastBoatType } from '@/sessions/storage';
import type { BestDistance } from '@/speed/best';
import { formatDay, formatDuration, formatSpeed } from '@/speed/format';

function ranked(boatType: BoatType | null): RankedBoatType | null {
  return boatType !== null && isRankedBoatType(boatType) ? boatType : null;
}

type RankingsViewProps = {
  isFocused?: boolean;
  /** What is above the choices, and scrolls with them. */
  header: ReactNode;
  /** Null: all the sailors. Otherwise the members of this club. */
  clubId?: string | null;
  /** The rankings are loaded again each time it changes. */
  version?: number;
  choice: RecordsChoice;
  onChange: (change: Partial<RecordsChoice>) => void;
};

/** The rankings with their choices, in the Records tab and on the page of a club. The two views share the boat type. */
export function RankingsView({
  isFocused = true,
  header,
  clubId = null,
  version = 0,
  choice,
  onChange,
}: RankingsViewProps) {
  const { t } = useTranslation();
  const [distance, setDistance] = useState<BestDistance>(100);
  const [isChoosing, setIsChoosing] = useState(false);
  const [chosen, setChosen] = useState<RankedBoatType | null>(null);
  const [lastUsed, setLastUsed] = useState<RankedBoatType | null>(() => ranked(getLastBoatType()));
  const [wasFocused, setWasFocused] = useState(isFocused);

  // A session may have started with another boat type while the tab was hidden.
  if (isFocused !== wasFocused) {
    setWasFocused(isFocused);
    setLastUsed(ranked(getLastBoatType()));
    setIsChoosing(false);
  }

  const boatType = chosen ?? lastUsed;
  if (isChoosing) {
    return (
      <ChoiceView title={t('speed.boatChoice.title')} onCancel={() => setIsChoosing(false)}>
        <BoatTypeChoice
          boatTypes={RANKED_BOAT_TYPES}
          selected={boatType}
          onSelect={(next) => {
            setChosen(next);
            setIsChoosing(false);
          }}
        />
      </ChoiceView>
    );
  }

  const top = (
    <>
      {header}
      <ChoiceCells
        label={t('records.screen.views')}
        options={[
          { value: 'speed', label: t('records.screen.speedView') },
          { value: 'course', label: t('records.screen.courseView') },
        ]}
        selected={choice.view}
        onSelect={(view) => onChange({ view })}
      />
    </>
  );
  const boatTypeRow = (
    <ChoiceRow
      name={t('records.screen.boatType')}
      value={boatType === null ? t('records.screen.choose') : t(`boatTypes.${boatType}`)}
      onPress={() => setIsChoosing(true)}
    />
  );
  const view = { isFocused, top, clubId, version, boatType, boatTypeRow };

  return choice.view === 'speed' ? (
    <SpeedRecords
      {...view}
      areaId={choice.areaId}
      onSelectArea={(areaId) => onChange({ areaId })}
      distance={distance}
      onSelectDistance={setDistance}
    />
  ) : (
    <CourseRecords
      {...view}
      courseId={choice.courseId}
      onSelectCourse={(courseId) => onChange({ courseId })}
    />
  );
}

type ViewProps = {
  isFocused: boolean;
  /** The header, and the choice of the view. */
  top: ReactNode;
  clubId: string | null;
  version: number;
  boatType: RankedBoatType | null;
  boatTypeRow: ReactNode;
};

type SpeedRecordsProps = ViewProps & {
  /** Null: everywhere. */
  areaId: string | null;
  onSelectArea: (areaId: string | null) => void;
  distance: BestDistance;
  onSelectDistance: (distance: BestDistance) => void;
};

function SpeedRecords({
  isFocused,
  top,
  clubId,
  version,
  boatType,
  boatTypeRow,
  areaId,
  onSelectArea,
  distance,
  onSelectDistance,
}: SpeedRecordsProps) {
  const { t } = useTranslation();
  const [isChoosing, setIsChoosing] = useChoosing(isFocused);
  const units = useUnits();
  const areas = useCollection(fetchRecordAreas, isFocused);
  const { status, answer, retry } = useAnswer(
    boatType === null ? null : rankingPath({ boatType, distance, areaId, clubId }),
    fetchRanking,
    isFocused,
    version,
  );

  if (isChoosing) {
    return (
      <ChoiceView title={t('records.screen.chooseArea')} onCancel={() => setIsChoosing(false)}>
        <ChoiceGrid<string | null>
          label={t('records.screen.area')}
          options={[
            { value: null, label: t('records.screen.everywhere') },
            ...areas.items.map(({ id, name }) => ({ value: id, label: name })),
          ]}
          selected={areaId}
          onSelect={(next) => {
            onSelectArea(next);
            setIsChoosing(false);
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

  const toLine = (entry: RankingEntry, isOwn: boolean) => {
    const { rank, nickname, speedKn, date } = entry;
    const club = clubId === null ? entry.club : null;
    const speed = formatSpeed(speedKn, units);
    const day = formatDay(date);

    return {
      rank,
      nickname,
      club,
      value: speed,
      details: [day],
      label: t(isOwn ? 'records.screen.ownLine' : 'records.screen.line', {
        rank: String(rank),
        nickname: withClub(nickname, club),
        speed,
        unit: t(`units.${units}.spokenSpeed`),
        date: day,
      }),
    };
  };
  const areaName =
    areaId === null
      ? t('records.screen.everywhere')
      : (areas.items.find(({ id }) => id === areaId)?.name ?? '…');

  return (
    <RankingList
      header={
        <>
          {top}
          <RowGroup ground="blue">
            {boatTypeRow}
            <ChoiceRow
              name={t('records.screen.area')}
              value={areaName}
              onPress={() => setIsChoosing(true)}
            />
          </RowGroup>
          <ChoiceCells
            label={t('records.screen.distances')}
            options={BEST_DISTANCES_M.map((meters) => ({
              value: meters,
              label: t(`speed.distances.${meters}`),
            }))}
            selected={distance}
            onSelect={onSelectDistance}
          />
          {/* The distance in words too: the color of its cell isn't enough. */}
          <Text
            style={styles.caption}
            accessibilityLabel={t('records.screen.caption', {
              distance: t(`speed.distances.${distance}`),
              unit: t(`units.${units}.spokenSpeed`),
            })}>
            {t('records.screen.caption', {
              distance: t(`speed.distances.${distance}`),
              unit: t(`units.${units}.speed`),
            })}
          </Text>
        </>
      }
      lines={(answer?.entries ?? []).map((entry) => toLine(entry, false))}
      ownLine={answer?.me ? toLine(answer.me, true) : null}
      message={
        status === 'error'
          ? { text: t('records.screen.error'), retry }
          : {
              text: t(
                status === 'idle'
                  ? 'records.screen.chooseBoatType'
                  : status === 'loading'
                    ? 'records.screen.loading'
                    : 'records.screen.empty',
              ),
            }
      }
    />
  );
}

type CourseRecordsProps = ViewProps & {
  /** Null: the first course. */
  courseId: string | null;
  onSelectCourse: (courseId: string) => void;
};

function CourseRecords({
  isFocused,
  top,
  clubId,
  version,
  boatType,
  boatTypeRow,
  courseId,
  onSelectCourse,
}: CourseRecordsProps) {
  const { t } = useTranslation();
  const [isChoosing, setIsChoosing] = useChoosing(isFocused);
  const courses = useCollection(fetchCourses, isFocused);
  // The course that was chosen may have been deleted since.
  const course = courses.items.find(({ id }) => id === courseId) ?? courses.items.at(0);
  const { status, answer, retry } = useAnswer(
    course === undefined || boatType === null
      ? null
      : courseRankingPath(course.id, boatType, clubId),
    fetchCourseRanking,
    isFocused,
    version,
  );

  if (isChoosing) {
    return (
      <ChoiceView title={t('records.screen.chooseCourse')} onCancel={() => setIsChoosing(false)}>
        <ChoiceGrid
          label={t('records.screen.course')}
          options={courses.items.map(({ id, name }) => ({ value: id, label: name }))}
          selected={course?.id}
          onSelect={(next) => {
            onSelectCourse(next);
            setIsChoosing(false);
          }}
        />
      </ChoiceView>
    );
  }

  const toLine = (entry: CourseRankingEntry, isOwn: boolean) => {
    const club = clubId === null ? entry.club : null;
    const time = formatDuration(entry.time);
    const day = formatDay(entry.date);
    // On the other courses, everyone sails the same way or both.
    const sailed = course?.direction === 'any' ? [t(`courses.sailed.${entry.direction}`)] : [];
    const label = t(isOwn ? 'records.screen.ownCourseLine' : 'records.screen.courseLine', {
      rank: String(entry.rank),
      nickname: withClub(entry.nickname, club),
      time,
      date: day,
    });

    return {
      rank: entry.rank,
      nickname: entry.nickname,
      club,
      value: time,
      details: [day, ...sailed],
      label: [label, ...sailed].join(', '),
    };
  };

  function message(): { text: string; retry?: () => void } {
    if (courses.status === 'error') {
      return { text: t('courses.error'), retry: courses.retry };
    }
    if (courses.status === 'loading') {
      return { text: t('records.screen.loadingCourses') };
    }
    if (course === undefined) {
      return { text: t('records.screen.noCourse') };
    }
    if (status === 'error') {
      return { text: t('records.screen.error'), retry };
    }
    if (status === 'idle') {
      return { text: t('records.screen.chooseBoatType') };
    }
    return {
      text: t(status === 'loading' ? 'records.screen.loading' : 'records.screen.emptyCourse'),
    };
  }

  return (
    <RankingList
      header={
        <>
          {top}
          <RowGroup ground="blue">
            {course !== undefined && (
              <ChoiceRow
                name={t('records.screen.course')}
                value={course.name}
                onPress={() => setIsChoosing(true)}
              />
            )}
            {boatTypeRow}
          </RowGroup>
          {course !== undefined && (
            <Text style={styles.caption}>
              {t('records.screen.courseCaption', {
                direction: t(`courses.directions.${course.direction}`),
              })}
            </Text>
          )}
        </>
      }
      lines={(answer?.entries ?? []).map((entry) => toLine(entry, false))}
      ownLine={answer?.me ? toLine(answer.me, true) : null}
      message={message()}
    />
  );
}

/** Whether a choice takes the screen. It closes when the tab is hidden. */
function useChoosing(isFocused: boolean): [boolean, (isChoosing: boolean) => void] {
  const [isChoosing, setIsChoosing] = useState(false);
  if (isChoosing && !isFocused) {
    setIsChoosing(false);
  }

  return [isChoosing, setIsChoosing];
}

/** For the screen readers. The page of a club doesn't repeat its name on each line. */
function withClub(nickname: string, club: string | null): string {
  return club === null ? nickname : `${nickname}, ${club}`;
}

const styles = StyleSheet.create({
  caption: {
    color: Colors.white,
    fontFamily: Lexend.medium,
    fontSize: 16,
    lineHeight: 24,
  },
  message: {
    ...Rounded.block,
    flexGrow: 1,
    gap: Spacing.four,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
});
