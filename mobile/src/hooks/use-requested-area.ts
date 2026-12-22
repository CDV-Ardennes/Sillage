import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

/**
 * The area of the Records tab. The Carte tab asks for one with the parameter `area` of the route. The parameter is
 * then removed, so that asking for the same area works again after another choice. A state holds the choice, because a
 * press on the tab bar also drops the parameters.
 */
export function useRequestedArea(): [string | null, (areaId: string | null) => void] {
  const { area } = useLocalSearchParams<{ area?: string }>();
  const [requested, setRequested] = useState<string | undefined>(undefined);
  const [areaId, setAreaId] = useState<string | null>(null);

  if (area !== requested) {
    setRequested(area);
    if (area !== undefined) {
      setAreaId(area);
    }
  }

  useEffect(() => {
    if (area !== undefined) {
      router.setParams({ area: undefined });
    }
  }, [area]);

  return [areaId, setAreaId];
}
