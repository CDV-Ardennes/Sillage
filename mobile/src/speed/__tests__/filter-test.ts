import { MEDIAN_WINDOW, MS_TO_KN } from '@/constants/speed-filter';
import {
  filterFix,
  filterRecordedFix,
  filteredSpeedKn,
  initialFilterState,
  lastKeptAt,
  type FilterState,
  type Fix,
} from '@/speed/filter';

const T0 = 1_766_300_000_000;

/** A fix `second` seconds after T0. */
function fix(second: number, speed: number | null, accuracy: number | null = 5): Fix {
  return { speed, accuracy, timestamp: T0 + second * 1000 };
}

function knots(kn: number): number {
  return kn / MS_TO_KN;
}

/** Runs fixes through the filter, each processed 100 ms after its timestamp. Returns the displayed speeds. */
function run(fixes: Fix[], state: FilterState = initialFilterState) {
  const displayed: (number | null)[] = [];
  for (const f of fixes) {
    state = filterFix(state, f, f.timestamp + 100).state;
    displayed.push(filteredSpeedKn(state));
  }
  return { state, displayed };
}

describe('filterFix', () => {
  it('keeps a valid fix', () => {
    const { state, rejected } = filterFix(initialFilterState, fix(0, 3), T0);

    expect(rejected).toBeNull();
    expect(state.kept).toEqual([{ speed: 3, accuracy: 5, timestamp: T0 }]);
  });

  it.each([
    ['null speed', fix(0, null), 'no-speed'],
    ['negative speed', fix(0, -1), 'no-speed'],
    ['unknown accuracy', fix(0, 3, null), 'inaccurate'],
    ['accuracy above 20 m', fix(0, 3, 20.1), 'inaccurate'],
    ['speed above 70 kn', fix(0, knots(70.1)), 'too-fast'],
  ])('drops a fix with %s', (_, dropped, reason) => {
    const result = filterFix(initialFilterState, dropped, T0);

    expect(result.rejected).toBe(reason);
    expect(result.state).toBe(initialFilterState);
  });

  it('keeps the limit values', () => {
    expect(filterFix(initialFilterState, fix(0, knots(69.9), 20), T0 + 5000).rejected).toBeNull();
  });

  it('drops a fix older than 5 s', () => {
    expect(filterFix(initialFilterState, fix(0, 3), T0 + 5001).rejected).toBe('stale');
  });

  it.each([
    ['same', 0],
    ['earlier', -1],
  ])('drops a fix with a timestamp %s as the last kept one', (_, second) => {
    const { state } = run([fix(0, 3)]);

    expect(filterFix(state, fix(second, 3), T0 + 100).rejected).toBe('out-of-order');
  });

  it('drops a fix implying an acceleration above 3 m/s²', () => {
    const { state } = run([fix(0, 3)]);

    expect(filterFix(state, fix(1, 6.1), T0 + 1100).rejected).toBe('acceleration');
    expect(filterFix(state, fix(1, 0), T0 + 1100).rejected).toBeNull();
  });

  it('allows a larger speed change after a longer gap', () => {
    const { state } = run([fix(0, 3)]);

    expect(filterFix(state, fix(3, 11), T0 + 3100).rejected).toBeNull();
  });

  it(`keeps the last ${MEDIAN_WINDOW} fixes only`, () => {
    const { state } = run([1, 2, 3, 4, 5, 6, 7].map((s) => fix(s, s * 0.5)));

    expect(state.kept.map((k) => k.speed)).toEqual([1.5, 2, 2.5, 3, 3.5]);
    expect(lastKeptAt(state)).toBe(T0 + 7000);
  });
});

describe('filterRecordedFix', () => {
  const recorded = (second: number, speed: number, accuracy: number | null = null) => ({
    speed,
    accuracy,
    timestamp: T0 + second * 1000,
  });

  it('keeps a fix of any age, with or without an accuracy', () => {
    const first = filterRecordedFix(initialFilterState, recorded(0, 3));
    const second = filterRecordedFix(first.state, recorded(1, 4, 20));

    expect(second.rejected).toBeNull();
    expect(second.state.kept).toEqual([recorded(0, 3), recorded(1, 4, 20)]);
  });

  it('has the other rules of the measurement', () => {
    const { state } = filterRecordedFix(initialFilterState, recorded(0, 3));

    expect(filterRecordedFix(state, recorded(1, 3, 21)).rejected).toBe('inaccurate');
    expect(filterRecordedFix(state, recorded(1, knots(70.1))).rejected).toBe('too-fast');
    expect(filterRecordedFix(state, recorded(0, 3)).rejected).toBe('out-of-order');
    expect(filterRecordedFix(state, recorded(1, 6.1)).rejected).toBe('acceleration');
  });
});

describe('filteredSpeedKn', () => {
  it('is null before the first kept fix', () => {
    expect(filteredSpeedKn(initialFilterState)).toBeNull();
    expect(lastKeptAt(initialFilterState)).toBeNull();
  });

  it('is the median of the kept fixes, in knots', () => {
    expect(run([fix(0, 2), fix(1, 4), fix(2, 3)]).displayed.at(-1)).toBeCloseTo(3 * MS_TO_KN);
    expect(run([fix(0, 2), fix(1, 4)]).displayed.at(-1)).toBeCloseTo(3 * MS_TO_KN);
  });
});

describe('fixtures', () => {
  it('cold start: displays nothing until a good fix, then its speed', () => {
    const { displayed } = run([
      fix(0, null, 150),
      fix(1, 12, 80),
      fix(2, 0, 35),
      fix(3, knots(5), 21),
      fix(4, knots(5.2), 9),
      fix(5, knots(5.4), 6),
    ]);

    expect(displayed.slice(0, 4)).toEqual([null, null, null, null]);
    expect(displayed[4]).toBeCloseTo(5.2);
    expect(displayed[5]).toBeCloseTo(5.3);
  });

  it('spike: a single wrong fix does not reach the display', () => {
    const cruise = [0, 1, 2, 3, 4].map((s) => fix(s, knots(6.4)));
    const { displayed } = run([
      ...cruise,
      fix(5, knots(25)),
      fix(6, knots(6.5)),
      fix(7, knots(6.3)),
    ]);

    displayed.forEach((kn) => expect(kn).toBeCloseTo(6.4, 0));
  });

  it('spike within the acceleration limit: removed by the median', () => {
    const cruise = [0, 1, 2, 3, 4].map((s) => fix(s, knots(6.4)));
    const { displayed } = run([...cruise, fix(5, knots(11)), fix(6, knots(6.4))]);

    expect(displayed.at(-2)).toBeCloseTo(6.4);
    expect(displayed.at(-1)).toBeCloseTo(6.4);
  });

  it('stationary jitter: phone at rest shows about 0 kn', () => {
    const jitter = [0, 0.12, 0.05, 0.22, 0, 0.08, 0.25, 0.03, 0.15, 0, 0.1, 0.2];
    const { displayed } = run(jitter.map((speed, s) => fix(s, speed, 12)));

    displayed.forEach((kn) => expect(kn).toBeLessThan(0.5));
  });

  it('null speeds: skipped, the display keeps the last valid speed', () => {
    const { displayed } = run([fix(0, knots(4)), fix(1, null), fix(2, null), fix(3, knots(4.2))]);

    expect(displayed).toEqual([
      expect.closeTo(4),
      expect.closeTo(4),
      expect.closeTo(4),
      expect.closeTo(4.1),
    ]);
  });

  it('out-of-order timestamps: late fixes are dropped', () => {
    const { state } = run([fix(0, 2), fix(2, 2.5), fix(1, 9), fix(2, 9), fix(3, 2.6)]);

    expect(state.kept.map((k) => k.timestamp)).toEqual([T0, T0 + 2000, T0 + 3000]);
  });
});
