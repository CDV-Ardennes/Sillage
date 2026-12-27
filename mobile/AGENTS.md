# AGENTS.md

This is the Sillage mobile app (sailing speed measurement): an Expo/React Native application. Prioritize mobile-first patterns, performance, and cross-platform compatibility. Read `../AGENTS.md` first for the project overview, the ADRs (`../.docs/adr/`) and the data model (`../.docs/mpd.mermaid`).

## Sillage specifics

- Stack: Expo SDK 58, React Native 0.88, React 19.3, TypeScript strict, npm (`package-lock.json`). Tabs: Vitesse (speed session), Sessions (history on the phone), Records (rankings), Carte (record areas and courses) and Profil (nickname, logout).
- Backend: the Symfony + API Platform app in `../api/` (JSON-LD/Hydra by default). Type API payloads explicitly; don't let `any` leak from network responses.
- `app.json` experiments: `typedRoutes` (route types generated in `.expo/types/`) and `reactCompiler` (don't add manual `useMemo`/`useCallback`/`memo` unless profiling shows a need).
- Web output is `server` mode.
- Path aliases: `@/*` → `src/*`, `@/assets/*` → `assets/*`.

### Architecture

- Root `src/app/_layout.tsx` wraps the app in the theme provider and the splash overlay, then renders a `Stack` inside `AuthGate`: the tabs (`src/app/(tabs)/`), and the pages of the clubs above them (ADR 0029).
- One look on iOS, Android and web (ADR 0006): `app-tabs.tsx` is a custom bar built with the headless `expo-router/ui` tabs, for every platform. `tab-swipe.tsx` draws the tabs and leads from one to the next with a swipe: a new tab goes in its `TAB_NAMES` and `TAB_PATHS` too, in the order of the bar. A screen that needs horizontal moves turns the swipe off, as the map does, and can wrap a part of it in `SwipeArea`. A route of `(tabs)` that isn't in its `TabList` can't be opened: a page that covers the tab bar goes in the `Stack`, next to `(tabs)`. Files are split by platform suffix only for behavior (`session.web.ts`, `splash-overlay.web.tsx`).
- Speed session (ADR 0005): `src/speed/session.ts` runs GPS updates through an `expo-location` background task defined at module top level and imported from `_layout.tsx`; `session.web.ts` is the no-op web version. `src/speed/filter.ts` is the pure fix filter, its thresholds live in `src/constants/speed-filter.ts`. `useSpeedSession()` exposes it to the UI. "While in use" location permission only.
- Best average speeds (ADR 0007): `src/speed/best.ts` is the pure calculation, fed by `session.ts` with the kept fixes before the median; its constants live in `src/constants/best-speed.ts`. The API has the same calculation in PHP: `../api/tests/Fixtures/best-speeds.json` checks both, and the calculation of the imports. At the stop they go to the result of the session, and are saved with it.
- Units (ADR 0032): `src/units/units.ts` is the store of the choice between knots and km/h, `units.web.ts` the web version without a choice. Read it with `useUnits()` and pass it to `formatSpeed()`, `formatBest()` and `formatDistance()`: only the display converts, everything else stays in knots and meters. The unit is `units.<units>.speed` on the screen, and `spokenSpeed` for the screen readers. A test that changes the units sets them back to `nautical`.
- Map (ADR 0005, 0011): `src/components/map-screen.tsx` shows the record areas (`src/record-areas/`), the lines of the courses (`src/courses/`) and the clubs (`src/clubs/`) with MapLibre. A touch goes to the highest layer, so the courses come after the areas, and the clubs come last. Only the areas move the camera; `map-screen.web.tsx` is a message and must not import MapLibre. The location is read only while the tab is on the screen.
- Saved sessions (ADR 0020): `src/sessions/storage.ts` is the store of the sessions in SQLite, `database.ts` opens it and holds its migrations (add a step, never change one), `storage.web.ts` is the no-op web version. `stopSession()` saves the session and publishes its result. Tests replace `expo-sqlite` with `src/sessions/__tests__/sqlite-mock.ts`, which runs the real SQL.
- Sessions sent to the API (ADR 0020): `src/sessions/upload.ts` sends the sessions that have no `uploaded_at`, one at a time. `startUploads()` runs from `_layout.tsx` and holds every trigger (stop, launch, login, network, return to the screen). Tests replace `expo-network` with `src/sessions/__tests__/network-mock.ts`.
- Deletion of a session (ADR 0020): `deleteSession()` of `storage.ts` removes it from the phone and keeps its id in `deleted_session`, until `upload.ts` has told the API. The deletions go before the sessions, never at the same time. An import can have the id of a deletion that waits: `getUnsentSessions()` and `markUploaded()` leave it out.
- Import of FIT files (ADR 0027): `src/imports/` reads the files of a watch (`files.ts`, `archive.ts`, `fit.ts`), makes the sessions (`found-session.ts`) and tells which ones can be ticked (`selection.ts`). `useSessionImport()` holds the steps, and `src/components/import-screen.tsx` takes the place of the Sessions screen. Its best speeds come from `src/speed/best-of-track.ts`, not from `best.ts`. Only `fit.ts` sees the heart rate: never let another field out of it. Tests make their FIT files with `src/imports/__tests__/files-mock.ts`.
- Import from Garmin (ADR 0028): `src/garmin/` has the login (`connection.ts`), the activities that the API received (`activities.ts`) and their store (`sync.ts`), started by `startGarminSync()` in `_layout.tsx`. `useGarminImport()` holds the steps and shares `ImportView`, `saveSessions()` and `measureTrack()` with the files. The session takes the id given by the API: never make another one. Tests use `src/garmin/__tests__/garmin-mock.ts`.
- Push notifications (ADR 0033): `src/push/device.ts` holds the choice of the sailor on this phone, and is all that `src/auth/session.ts` knows of them. `notifications.ts` follows Garmin (`startPush()` in `_layout.tsx`) and opens the Sessions tab after a tap (`NotificationTap`, under `AuthGate`). Both have a web version that does nothing. Nothing is asked of Google nor of Expo before the choice: `plugins/with-firebase-opt-in.js` keeps Firebase quiet at launch. Tests use `src/push/__tests__/notifications-mock.ts`. A test that loads `src/auth/session.ts` with `jest.isolateModules()` must mock `expo-notifications`, which would replace its `fetch`.
- Rankings (ADR 0023): `src/rankings/rankings.ts` reads them from the API, for the choices of `src/components/rankings-view.tsx`. The Carte tab opens them on an area with `/records?area=<id>`, or on a course with `/records?course=<id>` (`useRequestedRecords()`). `src/sessions/ranked.ts` takes a sent session out of them: the API first, then the column `ranked` of the phone.
- Courses (ADR 0025): `src/courses/` reads the courses, their rankings and the times of the sailor, with their split times. A former API has no `intermediateLines` and no `splits`: read them as empty. The API computes the times, and the phone doesn't store them: the Sessions tab needs the network to show them.
- Clubs (ADR 0029): `src/clubs/` reads the clubs, searches in them on the phone (`searchClubs()`) and opens their pages (`navigation.ts`). `changeClub()` and `quitClub()` of `src/auth/session.ts` change the club of the profile. `src/components/rankings-view.tsx` has the rankings with their choices, for the Records tab and for the page of a club (`clubId`). A former API or a stored profile has no `club`: read it as null.
- Loading from the API: `useCollection()` keeps what it has when a reload fails, `useAnswer()` never shows the answer for another choice.
- Login (ADR 0014): `src/auth/session.ts` is the store of the login and the profile, `tokens.ts` keeps the tokens, `coupee.ts` talks to Coupée. `AuthGate` shows the login, the nickname or the retry screen instead of the tabs. Only `invalid_grant` logs the sailor out, and nothing replaces the speed screen during a measurement, nor its result until the sailor closes it. Without `EXPO_PUBLIC_API_URL` and on web, there is no login. Tests use the fake servers of `src/auth/__tests__/coupee-mock.ts`.
- Legal pages (ADR 0030): the API serves them, and `src/legal/pages.ts` opens them in the browser. `src/components/legal-links.tsx` has the links of the login and of the Profil tab. When the app stores or sends other data, or calls another service, update the privacy policy (`../api/templates/legal/privacy.html.twig`).
- API requests: `src/api/client.ts`, with the base URL `EXPO_PUBLIC_API_URL` and the access token. Pass a type guard: a payload is `unknown` until it is checked. Tests replace `fetch` with `src/record-areas/__tests__/api-mock.ts`.
- MapLibre, background location, the push notifications and the return from Coupée need a development build (`npx expo run:android|ios`), not Expo Go.
- Route files stay thin so that their screen can be tested outside `src/app/`: `index.tsx` only passes the focus to `src/components/speed-screen.tsx`. `SpeedView` in that file draws any state of the session from its props. Tests mock `expo-location`/`expo-task-manager` with `src/speed/__tests__/location-mock.ts`.
- Theming (ADR 0006): read `../DESIGN.md` before any UI work. `src/constants/theme.ts` holds `Colors` (one daylight look, no dark version; each flag color has one job), `Lexend` (one family per weight, never `fontWeight`), `Rounded` (the corners), `Spacing`, `Gutter`, `MaxFieldWidth`. Values that change on screen use `Figure`: Lexend has no tabular figures.

### Translations

French is the reference language and the only enabled one (ADR 0004 in `../.docs/adr/`).

- Every text that a user reads is a key in `src/i18n/locales/fr.json`, nested by feature, then by screen. Read it with `const { t } = useTranslation()` and `t('feature.screen.key')`.
- Text with inline components (code, bold, links): `<Trans i18nKey="…" components={{ code: <Text style={styles.code} /> }} />` inside a `Text`, with `<code>…</code>` in the French message. Values: `{{name}}` in the message, `values={{ name }}` on `Trans` or `t('key', { name })`.
- Keys are typed (`src/i18n/i18next.d.ts`): an unknown key fails `npm run typecheck`. ESLint fails on literal text in JSX (`i18next/no-literal-string`); pass technical values that aren't UI text as expressions (`{'npm run reset-project'}`). The rule doesn't check props such as `title="…"`: translate them too.
- Address the user with _vous_ (« Choisissez votre pseudo »), never _tu_.
- French typography: no-break space (U+00A0) before `:` and inside « », narrow no-break space (U+202F) before `;`, `!` and `?`, typographic apostrophe (’).
- Format numbers, speeds and dates with `Intl` and the `fr-FR` locale, not by hand.
- Show the `violations[].message` of a `422` API response as it is (the API translates them). For other API errors, show a French text of the app.

## Quality tools: Expo standard

ESLint (`eslint-config-expo` flat config, `eslint.config.js`) with Prettier (`eslint-plugin-prettier`, `.prettierrc.json`), TypeScript compiler, expo-doctor, Jest (`jest-expo` preset) with React Native Testing Library.

```bash
npm run check          # format:check + lint + typecheck + test — must pass before a task is done
npm run lint           # expo lint, fails on warnings (npx expo lint --fix to autofix)
npm run typecheck      # expo customize tsconfig.json (generates typed routes) + tsc --noEmit
npm run format         # prettier --write .
npm run format:check   # prettier --check .
npm test               # jest (one file: npm test -- path/to/file; one test: npm test -- -t "name")
npm run test:ci        # jest --ci --coverage
npm run doctor         # expo-doctor: SDK/dependency/config issues — run after adding or upgrading packages
```

- Fix the code, don't silence the tools: no `eslint-disable`, `@ts-ignore`, `@ts-expect-error` or `any` without a comment explaining why.
- CI (`../.github/workflows/ci.yml`) runs format, lint, typecheck and expo-doctor in the `mobile-quality` job and Jest in the `mobile-tests` job.

### Tests

- Test files: `__tests__/<name>-test.ts(x)` next to the code they test (Jest `testMatch` in `package.json`).
- React Native Testing Library v14: `render` is async, always `await render(...)`. Query through `screen` (`getByText`, `getByRole`…) and use its built-in matchers (`toBeOnTheScreen`, `toHaveStyle`…).
- CSS imports are mapped to `jest/style-mock.js`. `jest/setup.ts` initializes i18n, so components render their French texts.
- Don't put tests in `src/app/`: every file there is a route.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint (see `npm run check` above)
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run `npm run check` before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

Sillage (ADR 0008): Expo project `cdv-ardennes/sillage`, Android only. On each push to `main` that changes the app, the `mobile-publish` job of GitHub Actions starts `.eas/workflows/publish-preview.yml` once the mobile checks pass: an over-the-air update when a `preview` build has the same native fingerprint, a new APK otherwise. The job waits for Expo and fails with it. The `mobile-release` job then puts a new APK in the GitHub release `preview`, the fixed download link of the testers. The runtime version follows the fingerprint: never set it by hand. `eas.json` isn't part of it: after a change of the build profile, start a build by hand (`EAS_NO_VCS=1 npx eas-cli build --platform android --profile preview`). EAS refuses the SHA-256 commit hashes of this repository: run the EAS commands that upload the project with `EAS_NO_VCS=1`.

Release on Google Play (ADR 0008): push a tag such as `1.2.3`, without a `v`, on a commit of `main`. The tag gives the version: never change `version` in `app.json` for a release. `../.github/workflows/release.yml` builds the AAB with the profile `production`, puts it in a GitHub release and submits it to the internal testing track.

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
