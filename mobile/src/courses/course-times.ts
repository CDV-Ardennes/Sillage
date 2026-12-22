/** The times of the sailor on the courses, computed by the API (ADR 0025). The phone doesn't keep them. */
import { fetchCollection } from '@/api/client';

/** The best time of one session on one course that it completed. */
export type CourseTime = {
  sessionId: string;
  courseId: string;
  courseName: string;
  /** In milliseconds. */
  time: number;
};

export function fetchCourseTimes(signal?: AbortSignal): Promise<CourseTime[]> {
  return fetchCollection('/api/course_times', isCourseTime, signal);
}

function isCourseTime(value: unknown): value is CourseTime {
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
    typeof value.time === 'number'
  );
}
