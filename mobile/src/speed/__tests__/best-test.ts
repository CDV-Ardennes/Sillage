import { BEST_DISTANCES_M } from '@/constants/best-speed';
import { MS_TO_KN } from '@/constants/speed-filter';
import { addFix, initialBestState, noBestSpeeds, type BestSpeeds } from '@/speed/best';
import type { KeptFix } from '@/speed/filter';

import dinghy from './fixtures/dinghy.json';
import offshore from './fixtures/offshore.json';

const T0 = 1_766_300_000_000;

/** One fix per second, from `start` seconds after T0. */
function everySecond(speeds: readonly number[], start = 0): KeptFix[] {
  return speeds.map((speed, index) => ({ speed, timestamp: T0 + (start + index) * 1000 }));
}

function constant(speed: number, count: number): number[] {
  return Array.from({ length: count }, () => speed);
}

function finalState(fixes: readonly KeptFix[]) {
  return fixes.reduce(addFix, initialBestState);
}

function bestsOf(fixes: readonly KeptFix[]): BestSpeeds {
  return finalState(fixes).bests;
}

/** The definition of the issue, as written: every stretch without a gap, from every start. */
function reference(fixes: readonly KeptFix[]): BestSpeeds {
  const bests: Record<keyof BestSpeeds, number | null> = { ...noBestSpeeds };
  fixes.forEach((start, first) => {
    let meters = 0;
    for (let index = first + 1; index < fixes.length; index++) {
      const seconds = (fixes[index].timestamp - fixes[index - 1].timestamp) / 1000;
      if (seconds > 2) {
        break;
      }
      meters += ((fixes[index - 1].speed + fixes[index].speed) * seconds) / 2;
      const kn = (meters / (fixes[index].timestamp - start.timestamp)) * 1000 * MS_TO_KN;
      for (const distance of BEST_DISTANCES_M) {
        if (meters >= distance) {
          bests[distance] = Math.max(bests[distance] ?? 0, kn);
        }
      }
    }
  });

  return bests;
}

function expectToMatchReference(fixes: readonly KeptFix[]): void {
  const bests = bestsOf(fixes);
  const expected = reference(fixes);
  for (const distance of BEST_DISTANCES_M) {
    const kn = expected[distance];
    // Within 1e-6 kn: the calculation is exact, the issue accepts 0.1 kn.
    expect(bests[distance]).toEqual(kn === null ? null : expect.closeTo(kn, 6));
  }
}

describe('addFix', () => {
  it('has no best before a distance is covered', () => {
    expect(bestsOf([])).toEqual(noBestSpeeds);
    // 95 m, then 100 m at 5 m/s.
    expect(bestsOf(everySecond(constant(5, 20)))).toEqual(noBestSpeeds);
    expect(bestsOf(everySecond(constant(5, 21)))).toEqual({
      ...noBestSpeeds,
      100: expect.closeTo(5 * MS_TO_KN),
    });
  });

  it('gives a constant speed over every distance', () => {
    const kn = expect.closeTo(5 * MS_TO_KN);

    expect(bestsOf(everySecond(constant(5, 400)))).toEqual({
      100: kn,
      500: kn,
      1000: kn,
      1852: kn,
    });
  });

  it('needs 1852 m for 1 NM', () => {
    // 4 m/s: 1848 m, then 1852 m.
    expect(bestsOf(everySecond(constant(4, 463)))[1852]).toBeNull();
    expect(bestsOf(everySecond(constant(4, 464)))[1852]).toBeCloseTo(4 * MS_TO_KN);
  });

  it('spreads a single peak over the distance', () => {
    const bests = bestsOf(everySecond([...constant(5, 100), 8, ...constant(5, 100)]));

    // The peak adds 3 m: 103 m in 20 s, 503 m in 100 s.
    expect(bests[100]).toBeCloseTo((103 / 20) * MS_TO_KN);
    expect(bests[500]).toBeCloseTo((503 / 100) * MS_TO_KN);
  });

  it('counts a longer stretch when it is faster than the shortest one', () => {
    // Fast, slow, fast: about 150 m beat every stretch that stops at 100 m.
    const fixes = everySecond([...constant(10, 6), ...constant(5, 9), ...constant(10, 6)]);
    const whole = (50 + 7.5 + 40 + 7.5 + 50) / 20;

    expect(bestsOf(fixes)[100]).toBeCloseTo(whole * MS_TO_KN);
  });

  it('keeps the best when the speed drops', () => {
    const bests = bestsOf(everySecond([...constant(8, 30), ...constant(2, 300)]));

    expect(bests[100]).toBeCloseTo(8 * MS_TO_KN);
  });

  it('accepts a gap of 2 s but no run across a longer one', () => {
    const before = everySecond(constant(5, 12));

    expect(bestsOf([...before, ...everySecond(constant(5, 12), 13)])[100]).toBeCloseTo(
      5 * MS_TO_KN,
    );
    const after = everySecond(constant(5, 12), 13).map(({ speed, timestamp }) => ({
      speed,
      timestamp: timestamp + 1,
    }));
    expect(bestsOf([...before, ...after])).toEqual(noBestSpeeds);
  });

  it('keeps the bests after a gap', () => {
    const fixes = [...everySecond(constant(6, 30)), ...everySecond(constant(3, 60), 100)];

    expect(bestsOf(fixes)[100]).toBeCloseTo(6 * MS_TO_KN);
  });

  it('has no best at rest', () => {
    expect(bestsOf(everySecond(constant(0, 600)))).toEqual(noBestSpeeds);
  });

  it('forgets the points that are too far back', () => {
    // 10 m/s: at most 2 × 1852 m + 72 m, one point every 10 m.
    expect(finalState(everySecond(constant(10, 2000))).run.length).toBeLessThanOrEqual(378);
  });
});

/** Deterministic pseudo-random numbers in [0, 1) (mulberry32). */
function random(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let value = Math.imul(state ^ (state >>> 15), 1 | state);
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value;
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

/** A made-up session: runs of different speeds, gybes, noise, missed fixes and an irregular clock. */
function syntheticTrack(seed: number, gapRate: number): KeptFix[] {
  const next = random(seed);
  const fixes: KeptFix[] = [];
  let timestamp = T0;
  let target = 8;
  let speed = 0;
  for (let index = 0; index < 1800; index++) {
    if (index % 90 === 0) {
      target = 5 + next() * 12;
    }
    const gybing = index % 90 > 80;
    speed += ((gybing ? 2 : target) - speed) * 0.3;
    timestamp += next() < gapRate ? 3000 : 900 + Math.round(next() * 200);
    fixes.push({ speed: Math.max(0, speed + (next() - 0.5) * 1.5), timestamp });
  }

  return fixes;
}

describe('reference computation', () => {
  it.each([
    [1, 0],
    [2, 0],
    [3, 0.002],
    [4, 0.01],
  ])('matches on synthetic track %p with a gap rate of %p', (seed, gapRate) => {
    const fixes = syntheticTrack(seed, gapRate);

    expect(bestsOf(fixes)[100]).not.toBeNull();
    expectToMatchReference(fixes);
  });
});

type Track = typeof dinghy;

function originalFixes({ seconds, speeds }: Track): KeptFix[] {
  return seconds.map((second, index) => ({
    speed: speeds[index],
    timestamp: T0 + second * 1000,
  }));
}

/** One fix per second: the speed since the previous point, repeated over the interval. */
function resampled({ seconds, speeds }: Track): KeptFix[] {
  return everySecond(
    seconds.flatMap((second, index) =>
      constant(speeds[index], index === 0 ? 1 : second - seconds[index - 1]),
    ),
  );
}

describe('watch tracks', () => {
  it.each([
    ['dinghy', dinghy],
    ['offshore', offshore],
  ])('matches the reference on the %s track at one fix per second', (_, track) => {
    const fixes = resampled(track);

    expect(bestsOf(fixes)[1852]).not.toBeNull();
    expectToMatchReference(fixes);
  });

  it('gives no best with the original timing of the watch, mostly gaps of more than 2 s', () => {
    expect(bestsOf(originalFixes(dinghy))).toEqual(noBestSpeeds);
  });
});
