import { StatusBar } from 'expo-status-bar';
import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, Text, View } from 'react-native';

import { AccountError, AccountText } from '@/components/account-text';
import { AccountView } from '@/components/account-view';
import { BoatTypeChoice } from '@/components/boat-type-choice';
import { ChoiceGrid } from '@/components/choice-grid';
import { FieldButton } from '@/components/field-button';
import { RankingList } from '@/components/ranking-list';
import { ChoiceCells, ChoiceRow, ChoiceView } from '@/components/records-choices';
import { BEST_DISTANCES_M } from '@/constants/best-speed';
import { Colors, Lexend, Spacing } from '@/constants/theme';
import {
  courseRankingPath,
  fetchCourseRanking,
  type CourseRankingEntry,
} from '@/courses/course-rankings';
import { fetchCourses } from '@/courses/courses';
import { useAnswer } from '@/hooks/use-answer';
import { useAuth } from '@/hooks/use-auth';
import { useCollection } from '@/hooks/use-collection';
import type { RecordsChoice } from '@/hooks/use-requested-records';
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
import { formatDay, formatDuration, formatKnots } from '@/speed/format';

type RecordsScreenProps = {
  isFocused?: boolean;
  choice: RecordsChoice;
  onChange: (change: Partial<RecordsChoice>) => void;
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

/** The two views share the boat type. */
function Records({ isFocused, choice, onChange }: Required<RecordsScreenProps>) {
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

  const title = (
    <>
      <Text style={styles.title} role="heading">
        {t('records.screen.title')}
      </Text>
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
  const view = { isFocused, title, boatType, boatTypeRow };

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
  /** The title of the screen, and the choice of the view. */
  title: ReactNode;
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
  title,
  boatType,
  boatTypeRow,
  areaId,
  onSelectArea,
  distance,
  onSelectDistance,
}: SpeedRecordsProps) {
  const { t } = useTranslation();
  const [isChoosing, setIsChoosing] = useChoosing(isFocused);
  const areas = useCollection(fetchRecordAreas, isFocused);
  const { status, answer, retry } = useAnswer(
    boatType === null ? null : rankingPath({ boatType, distance, areaId }),
    fetchRanking,
    isFocused,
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

  const toLine = ({ rank, nickname, speedKn, date }: RankingEntry, isOwn: boolean) => {
    const speed = formatKnots(speedKn);
    const day = formatDay(date);

    return {
      rank,
      nickname,
      value: speed,
      details: [day],
      label: t(isOwn ? 'records.screen.ownLine' : 'records.screen.line', {
        rank: String(rank),
        nickname,
        speed,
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
          {title}
          {boatTypeRow}
          <ChoiceRow
            name={t('records.screen.area')}
            value={areaName}
            onPress={() => setIsChoosing(true)}
          />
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
          <Text style={styles.caption}>
            {t('records.screen.caption', { distance: t(`speed.distances.${distance}`) })}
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
  title,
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
    course === undefined || boatType === null ? null : courseRankingPath(course.id, boatType),
    fetchCourseRanking,
    isFocused,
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
    const time = formatDuration(entry.time);
    const day = formatDay(entry.date);
    // On the other courses, everyone sails the same way or both.
    const sailed = course?.direction === 'any' ? [t(`courses.sailed.${entry.direction}`)] : [];
    const label = t(isOwn ? 'records.screen.ownCourseLine' : 'records.screen.courseLine', {
      rank: String(entry.rank),
      nickname: entry.nickname,
      time,
      date: day,
    });

    return {
      rank: entry.rank,
      nickname: entry.nickname,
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
          {title}
          {course !== undefined && (
            <ChoiceRow
              name={t('records.screen.course')}
              value={course.name}
              onPress={() => setIsChoosing(true)}
            />
          )}
          {boatTypeRow}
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

const styles = StyleSheet.create({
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
  message: {
    flexGrow: 1,
    gap: Spacing.four,
    padding: Spacing.four,
    backgroundColor: Colors.white,
  },
});
