/** The times of the sailor on the courses, computed by the API (ADR 0025). The phone doesn't keep them. */
import { fetchCollection } from '@/api/client';

/** The time at a line between the first one and the last one. */
export type CourseSplit = {
  /** The number of an intermediate line, or the line of the turn of a round trip: `start` or `finish`. */
  line: string;
  /** In milliseconds since the start. */
  time: number;
};

/** The best time of one session on one course that it completed. */
export type CourseTime = {
  sessionId: string;
  courseId: string;
  courseName: string;
  /** In milliseconds. */
  time: number;
  /** In the order sailed. */
  splits: CourseSplit[];
};

/** A former API doesn't send the split times. */
type CourseTimePayload = Omit<CourseTime, 'splits'> & { splits?: CourseSplit[] };

export async function fetchCourseTimes(signal?: AbortSignal): Promise<CourseTime[]> {
  const times = await fetchCollection('/api/course_times', isCourseTime, signal);

  return times.map(({ splits = [], ...time }) => ({ ...time, splits }));
}

function isCourseTime(value: unknown): value is CourseTimePayload {
  return (
    typeof value === 'object' &&
    value !== null &&
    'sessionId' in value &&
    typeof value.sessionId === 'string' &&
    'courseId' in value &&
    typeof value.courseId === 'string' &&
    'courseName' in value &&
    typeof value.courseName === 'string' &&
    'time' in value &&
    typeof value.time === 'number' &&
    (!('splits' in value) || (Array.isArray(value.splits) && value.splits.every(isSplit)))
  );
}

function isSplit(value: unknown): value is CourseSplit {
  return (
    typeof value === 'object' &&
    value !== null &&
    'line' in value &&
    typeof value.line === 'string' &&
    'time' in value &&
    typeof value.time === 'number'
  );
}
