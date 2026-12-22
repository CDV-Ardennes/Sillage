import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

/** The choices of the Records tab that the Carte tab can ask for. */
export type RecordsChoice = {
  view: 'speed' | 'course';
  /** Null: everywhere. */
  areaId: string | null;
  /** Null: no choice yet. */
  courseId: string | null;
};

/**
 * The Carte tab asks for the records of an area or of a course with the parameter `area` or `course` of the route. The
 * parameter is then removed, so that asking for the same one works again after another choice. A state holds the choice,
 * because a press on the tab bar also drops the parameters.
 */
export function useRequestedRecords(): [RecordsChoice, (change: Partial<RecordsChoice>) => void] {
  const { area, course } = useLocalSearchParams<{ area?: string; course?: string }>();
  const [requested, setRequested] = useState<{ area?: string; course?: string }>({});
  const [choice, setChoice] = useState<RecordsChoice>({
    view: 'speed',
    areaId: null,
    courseId: null,
  });
  const change = (next: Partial<RecordsChoice>) =>
    setChoice((previous) => ({ ...previous, ...next }));

  if (area !== requested.area || course !== requested.course) {
    setRequested({ area, course });
    if (area !== undefined) {
      change({ view: 'speed', areaId: area });
    } else if (course !== undefined) {
      change({ view: 'course', courseId: course });
    }
  }

  useEffect(() => {
    if (area !== undefined || course !== undefined) {
      router.setParams({ area: undefined, course: undefined });
    }
  }, [area, course]);

  return [choice, change];
}
