/**
 * Fake of the Garmin part of the API (ADR 0028). It answers before the servers of `coupee-mock`: call `mockGarmin()` after
 * `resetServers()`.
 */
import type { TrackPoint } from '@/sessions/types';

export type FakeActivity = {
  id: string;
  sport: string;
  device: string | null;
  distance: number | null;
  ignored: boolean;
  points: TrackPoint[];
};

/** The state of the API. A test changes it, `mockGarmin` restores it. */
export const garmin = {
  connected: true,
  activitiesShared: true,
  activities: [] as FakeActivity[],
  /** Answers with this status to the requests that contain the text. */
  failures: new Map<string, number>(),
  /** `METHOD path`, without `/api/garmin`. */
  requests: [] as string[],
  /** The body of the end of the login. */
  login: null as unknown,
};

const PREFIX = '/api/garmin/';

function toItem({ points, ...activity }: FakeActivity) {
  return {
    ...activity,
    startedAt: new Date(points[0].timestamp).toISOString(),
    endedAt: new Date(points[points.length - 1].timestamp).toISOString(),
  };
}

function answer(method: string, path: string, body: string | null): unknown {
  if (path === 'connection') {
    if (method === 'POST') {
      return { url: 'https://connect.garmin.com/oauth2Confirm?state=garmin-state' };
    }
    if (method === 'PUT') {
      garmin.login = JSON.parse(body ?? '{}');
      garmin.connected = true;
    } else if (method === 'DELETE') {
      garmin.connected = false;
      garmin.activities = [];
    }

    return {
      connected: garmin.connected,
      activitiesShared: garmin.connected && garmin.activitiesShared,
    };
  }
  if (path === 'activities') {
    return { member: garmin.activities.map(toItem) };
  }
  const activity = garmin.activities.find(({ id }) => path === `activities/${id}`);
  if (activity === undefined) {
    return null;
  }
  if (method === 'PATCH') {
    activity.ignored = JSON.parse(body ?? '{}').ignored;
  }

  return {
    ...toItem(activity),
    fixes: activity.points.map(({ timestamp, ...point }) => ({ time: timestamp, ...point })),
  };
}

export function mockGarmin(): void {
  Object.assign(garmin, {
    connected: true,
    activitiesShared: true,
    activities: [],
    failures: new Map(),
    requests: [],
    login: null,
  });
  const spy = jest.spyOn(globalThis, 'fetch');
  const others = spy.getMockImplementation() ?? globalThis.fetch;
  spy.mockImplementation(async (input, init) => {
    const url = String(input);
    const start = url.indexOf(PREFIX);
    if (start === -1) {
      return others(input, init);
    }
    const method = init?.method ?? 'GET';
    const path = url.slice(start + PREFIX.length);
    const request = `${method} ${path}`;
    garmin.requests.push(request);
    const failure = [...garmin.failures].find(([text]) => request.includes(text));
    const payload =
      failure === undefined
        ? answer(method, path, typeof init?.body === 'string' ? init.body : null)
        : {};

    return new Response(JSON.stringify(payload), {
      status: failure?.[1] ?? (payload === null ? 404 : 200),
    });
  });
}
