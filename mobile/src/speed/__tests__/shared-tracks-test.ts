/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { BEST_DISTANCES_M } from '@/constants/best-speed';
import { addFix, initialBestState } from '@/speed/best';
import { bestSpeedsOf } from '@/speed/best-of-track';

type Track = { name: string; bests: (number | null)[]; points: [time: number, speed: number][] };

/** The API runs the same file: both must give the same bests, or the rankings are wrong (ADR 0023). */
const tracks: Track[] = JSON.parse(
  readFileSync(join(__dirname, '../../../../api/tests/Fixtures/best-speeds.json'), 'utf8'),
);

describe('tracks shared with the API', () => {
  it.each(tracks)('gives the same bests: $name', ({ bests: expected, points }) => {
    const track = points.map(([timestamp, speed]) => ({ timestamp, speed }));

    for (const bests of [track.reduce(addFix, initialBestState).bests, bestSpeedsOf(track)]) {
      expect(BEST_DISTANCES_M.map((distance) => bests[distance])).toEqual(
        expected.map((kn) => (kn === null ? null : expect.closeTo(kn, 2))),
      );
    }
  });
});
