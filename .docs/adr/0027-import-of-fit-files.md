# 0027. Import of FIT files

- Status: Accepted (amends 0020 and 0021), amended by 0028
- Date: 2026-12-22

## Context

Sailors have past sessions in their watch, such as those of last season (#31). The
watches of Garmin and of other brands write FIT files, with the recorded speed. The
GPX and TCX exports often lack it (ADR 0007). An imported session must behave like
the sessions of the phone: best speeds, sending, rankings.

## Decision

### Reading the files

- **Everything happens on the phone.** The file is never sent. The app keeps the time,
  the position, the speed and the GPS accuracy of the points. The heart rate and the
  rest are dropped when the file is read. The picker makes a temporary copy, which is
  deleted once it is read.
- **`fit-file-parser`** (MIT) decodes the files. The SDK of Garmin has its own licence,
  which isn't checked against the AGPL. **`fflate`** (MIT) opens the ZIP archives of
  « Exporter l'original ». `expo-document-picker` and `expo-file-system` give the files.
- The content tells what a file is, not its name: the phones don't know `.fit`. A FIT
  file that isn't an activity, such as a planned route, has no session.
- **One file at a time, with a pause between two**, so that the app still answers.
- At most 50 MB for a file, and 100,000 points for a session, the limit of the API
  (ADR 0022).

### The points and the best speeds

- **The filter of ADR 0005**, with two differences: a recorded point has no age, and its
  accuracy can be unknown, because many watches don't write it. The phone still drops a
  measured point without accuracy. The column `accuracy` of the phone becomes nullable,
  as it already is in the API.
- **The definition of ADR 0007**, with the linear calculation of the API
  (`src/speed/best-of-track.ts`, from `api/src/Speed/Run.php`). The calculation of the
  measurement tests each point against the earlier ones: on a day with the boat mostly
  at rest, it takes more than 10 s on a computer. The tests compare both.
- The session starts at its first point kept and ends at the last one.

### The identity of a session

- **The id is a UUID v5** of the sailor, the serial number of the watch and the creation
  time of the file. Without creation time, the time of the first point replaces it. The
  same file gives the same id on every phone, so the API saves it once.
- **The sailor is part of it**: the API refuses the id of another sailor's session, and
  two crew members can import the same file.
- **The name of the watch isn't part of it.** The parser turns the codes of the brands
  into names, and an update can change them. The ids would then change.
- The namespace in `src/constants/imports.ts` never changes, for the same reason.
- A session can't be imported when it overlaps another one of the sailor on the phone.

### The API

- **`source`**, `phone` or `file`, in the upload and in the column of the same name. It
  is `phone` by default, so the apps already installed still work. The sailor reads it
  in their own sessions. The rankings don't give it.
- **The first version wins** (ADR 0021). After sending, the phone takes the boat type and
  the place in the rankings from the answer: another phone can have sent the same file
  before.

### Trust

- **An import counts in the rankings at once**, like a measurement. The API already
  trusts the best speeds of the app (ADR 0021).

## Alternatives

- The small FIT reader of the tests, completed: no dependency, but the club would
  maintain it for every brand.
- Read the files on the API: the heart rate would leave the phone, and the import would
  need the network.
- A validation by the club before the rankings: more work for the club, and a sailor can
  already take a session out.

## Consequences

- `expo-document-picker` is native code: testers install a new APK.
- The parser reads a whole file in one block, so the app doesn't answer during that
  time. On a computer, 5 h at one point per second take about 60 ms without a compiler.
  It hasn't been measured on a phone.
- A FIT file can be changed on a computer: a false record is possible. The sailor can
  take the session out.
- An old session can take the first place on the day of its import.
- The boat type can't be corrected after the import.
- The history doesn't come back from the API to a new phone (ADR 0021). A file that
  overlaps a session of the former phone can then be imported, and the API has both.
- The full archive of a Garmin account isn't read: its FIT files are in other archives.
- The import from Garmin (#9) can reuse the filter, the calculation and `source`.
