# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

One Expo (React Native) app for iOS, Android and web. The interface looks the same everywhere: the recorded value covers both mobile systems, it doesn't ask for a different design per system. Speed tracking works on iOS and Android only; the web build says that the measurement needs the mobile app.

## Users

- **Club sailors** (primary). Members of the CDV Ardennes clubs, with mixed levels and mixed boats: windsurf, kite, foils, dinghies, sportsboats, offshore boats. They measure their speed and compare themselves with people they know.

They use the app in two moments that matter equally:

- **On the water**, with the phone mounted on a dinghy or a keelboat: the speed is read in one or two seconds, in the sun, with spray and wet hands.
- **Ashore**, after a session on a board or a kite: the phone was put away in a pouch, and the results are read after Arrêter.

## Product Purpose

Sillage measures the speed of sailors by GPS and ranks their best runs. Success means that a club sailor trusts the number on the screen, and finds their place among the sailors of their own water.

## Positioning

- **Record areas.** The rankings are tied to areas defined on the map: the best speed on your own lake or spot, not a worldwide list.
- **Free for the sailors and for the clubs of the FFVoile**, with no ads and no subscription. Another federation contacts the CDV: the service is possible for it, but not free.
- **Open source** (AGPL-3.0), published by CDV Voile Ardennes.

## Operating Context

- A session is started and stopped by the sailor. The phone can be locked or in the background while it measures.
- There is often no network on the water. Results must be readable offline, and sessions are sent later.
- GPS signal is lost or noisy at times. The app shows an unknown speed rather than a doubtful one.
- Accounts come from Coupée, the single sign-on of the CDV Ardennes.

## Capabilities and Constraints

Built today:

- Speed over ground during a session, in knots or in km/h, with one decimal (#1, ADR 0005).
- Best average speed over 100 m, 500 m, 1000 m and 1 NM, with the 100 m one shown during the session (#2, ADR 0007). The result and the history show the four.
- Units chosen in the Profil tab: knots and nautical miles, the default, or km/h and kilometers (#44, ADR 0032). The choice stays on the phone and changes the display only.
- Boat type asked at each start, stop confirmation, result of the session, and history kept on the phone (#5, ADR 0020).
- Sessions sent to the API under the profile of the sailor, without any action from them, as soon as there is network (#8, ADR 0020).
- Past sessions of a watch imported from FIT files or from the ZIP of Garmin Connect, without network, then sent and ranked like the others (#31, ADR 0027). The file stays on the phone, and the heart rate is never kept.
- New sessions of a Garmin watch, once the sailor has connected their Garmin account: they pick the ones to import, with a boat type for each (#9, ADR 0028). The API keeps the time, the position and the speed only, and deletes what isn't imported after 90 days.
- A notification when a new activity of Garmin can be imported (#60, ADR 0033), on Android, for the sailors who ask for it. A tap opens the Sessions tab.
- Rankings per boat type and distance, everywhere or in one record area, with the best speed of each sailor (#6, ADR 0023). A sailor can take a session out of them.
- A session deleted by the sailor, after a confirmation and even without network (#40, ADR 0020). It leaves the phone at once, then the API and the rankings.
- Record areas on a map, with the position of the user (#3, ADR 0003, 0005, 0011). The admins manage the areas (ADR 0024).
- Courses between a start line and a finish line, such as the « Classique du Lac », with up to 10 numbered lines on the way (#27, #35, ADR 0025). A session that crosses them in order is timed, and each course has a ranking per boat type. The split times are only for the sailor. The club draws the courses in the admin.
- Clubs, made by the admins with their place on the map and a logo (#28, ADR 0029). A sailor joins one club at most, without approval, and its page ranks its members only. The club is next to the nickname in the rankings.
- Login with Coupée and a unique nickname, with a Profil tab to change it, log out or delete the account (#4, ADR 0014). It is off in a build without API.
- Public legal pages in French: legal notice, terms of use and privacy policy, with the deletion of the account (#42, ADR 0030). The login and the Profil tab have links to them.
- Public landing page and contact form (#43, ADR 0030): what Sillage does, who it is free for, how to install the early version on Android, and how to add a club, an area or a course.
- API foundation (Symfony, API Platform, PostGIS), with the record areas as its first resource.

Challenges and cups are part of the vision. They are not specified yet.

Constraints:

- The interface is in French only, through translation keys, and addresses the user with *vous* (ADR 0004). Code and technical docs are in English.
- The nickname is the only public identity: the name and the email of a sailor are never shown. The other sailors see it in the rankings, with the club, a speed or a time on a course, and its day. There is no list of the members of a club.
- The rankings need a login.
- The location is used only during a session and while the Carte tab is on the screen (ADR 0005), with the "While in use" permission.
- Boat types and their French labels are listed in #5. Speeds are stored, sent and ranked in knots.

Undecided: the role of the web build beyond a secondary target, and how a record area is created and by whom.

## Brand Commitments

- Name: Sillage.
- The CDV Voile Ardennes logo appears in the app, as the publisher (`mobile/assets/images/cdv-voile-ardennes.png`, drawn from the SVG of the Bosco repository). It needs a white ground.
- The visual identity is the signal flags (ADR 0006, `DESIGN.md`).
- The logo of Sillage is a white square field with the wake of a boat cut out of it, on the blue of the app (`mobile/assets/images/logo.svg`, `DESIGN.md`). It is also the app icon.

## Evidence on Hand

- Captures of the app with made-up data: 6 screens for the landing page (`api/assets/site`), and 8 for Google Play (`.docs/design/google-play`). The lake, its outline and the course are real. The sailors, the clubs and the results are not.
- No real sessions, records, testimonials, usage numbers or press. Do not invent any.

## Product Principles

1. The number comes first: during a session, the speed is readable in one glance, in full sun.
2. Never show a doubtful speed. An unknown value is better than a wrong record.
3. Local before global: a sailor meets the people and the waters they know first.
4. Nothing depends on the network while sailing.
5. Free for every sailor and every club of the FFVoile, and discreet with their data.

## Accessibility & Inclusion

- WCAG 2.2 AA: contrast, screen reader labels, system text size.
- Outdoor use: readable in full sun, and usable with wet hands or gloves.
