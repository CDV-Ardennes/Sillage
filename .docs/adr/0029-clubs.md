# 0029. Clubs

- Status: Accepted (amends 0006, 0014, 0023, 0024 and 0025)
- Date: 2026-12-23

## Context

The rankings compare all the sailors, everywhere or in one area (ADR 0023). A
sailor also wants to compare themselves with the members of their own club (#28).

## Decision

### A club

- A club has a name, a town, a point on the map and an optional logo. Only the
  admins create, change and delete the clubs.
- **One club per sailor**: `app_user.club_id`, nullable. There is no table of the
  memberships, and no history of them.
- **Free membership**: any sailor joins any club, without approval.
- Deleting a club sets the column to null (`ON DELETE SET NULL`). The sailors and
  their sessions stay.

### The resources

- `GET /api/clubs` gives every club, without pages: the phone searches in this list
  and draws it on the map. `GET /api/clubs/{id}` adds the address of the logo and the
  number of members.
- **`PUT /api/me/club`** with `{"club": "<id>"}` joins a club, which replaces the
  former one, and answers the profile. **`DELETE /api/me/club`** leaves it. Both can be
  sent twice. `PATCH /api/me` still changes the nickname only.
- `/api/me` has the identifier and the name of the club.
- **An unknown club in the `PUT` is a `422`**, with a text that the app shows as it
  is: an admin can delete a club while a sailor looks at it.

### The rankings

- `/api/rankings` and `/api/course_rankings` have an optional filter `club`. It is
  applied before the ranks are given: they are the ranks inside the club, and `me` is
  null for a sailor who isn't a member.
- **The current members count, with all their sessions**, also those recorded before
  they joined. Nothing is stored, so a sailor who leaves is out at once.
- **What the others see**: each line also has the name of the club. There is no list of
  the members: the club page only gives their number.

### The logo

- **The image is in the database**, in its own table `club_logo`. Production has no
  volume for files, and a logo is 1 MB at most.
- **A logo never changes**: another image is another row, with another identifier, and
  the former row is deleted. `club.logo_id` has the identifier, so reading a club
  gives the address without reading the image.
- **`GET /logos/{id}` is public**, outside `/api`. A logo isn't personal data. The
  caches keep it for one year, because the address changes with the logo.
- PNG, JPEG and WebP only. SVG is refused, because it can contain scripts. The server
  reads the type in the content of the file, not in its name.

### The admin

- The section « Clubs » has the map of ADR 0024, with one point. The section « Marins »
  shows the club of each sailor, and changes or removes it.

### The app

- **A stack is above the tabs**: the search (`/clubs`) and the page of a club
  (`/clubs/<id>`) cover the tab bar. The Profil and Carte tabs open them, and going back
  returns to the tab that opened them. The stack has no animation, as the rest of the
  app (ADR 0006).
- The page of a club has the rankings of the Records tab, with the same choices.
- A profile or a ranking line without the field `club` is read as « no club ». The copy
  of the profile that a former version left on the phone still opens the app.

## Alternatives

- A club page inside each tab, as the import of files: the back button of Android would
  leave the tab, and the map would lose its position.
- One row per club in `club_logo`, with a date in the address: reading a club would need
  a second query that leaves the image out.
- Files in an object storage: one more service to run for a few images.

## Consequences

- Anyone can join a club without being a real member. An admin can remove them, but
  nothing stops them from joining again.
- When a sailor changes club, their past results go with them.
- The phone learns that an admin changed the club of its sailor at the next launch.
- The logos count in the size of the database, which has no backup (ADR 0017).
