# 0024. Admin

- Status: Accepted (amends 0010, 0014 and 0023), access superseded by 0026, amended by 0029
- Date: 2026-12-22

## Context

The club can only change a record area with a migration, and a sailor with a query
in the production database. It needs to manage both from a browser (#26). Coupée
already has a confidential client for it, `sillage` (ADR 0014).

## Decision

### The tool

- **EasyAdmin 5**, in the Symfony app of the API, at `/admin`. It has two sections:
  Zones (the record areas) and Marins (the sailors).
- The entities keep their private setters. The forms write through the methods of
  the entities, with the option `setter` of Symfony. The request of EasyAdmin that
  writes one property without the form then can't change anything.

### The access

- **Column `is_admin` on `app_user`**, false by default. The API never returns or
  accepts it. `app:admin:grant <nickname>` gives the access to the first admin.
- **A second firewall**, with a session and `oidc_login`, for `/admin` and `/oidc`.
  The redirect URI is `/oidc/check`, as in Bosco and Layline.
- **Every account of Coupée can log in, and only the admins see the pages.** The
  others see a refusal page, with a logout that also ends the session of Coupée. A
  person without a profile isn't a special case.
- The access is read at each request. When it changes, Symfony ends the session.
- **The firewall of `/api` has its own user provider**, `oidc`. When an application
  has a single provider, Symfony gives it to every firewall. The API would then
  look for an admin behind each access token.
- Admins can't remove their own access or delete their own profile.
- **Dev login**: `/admin/_dev/connexion/{nickname}` logs a sailor in without Coupée,
  as in Bosco. The route exists in the dev environment only.
- The sessions are files in the container: a deployment logs the admins out.

### The outline of an area

- The form has a map and a text in GeoJSON. The text is what the form sends. The
  map reads it, and writes in it when the user changes the outline.
- **MapLibre GL JS and Terra Draw**, with the background of the mobile app
  (ADR 0011).
- **AssetMapper** delivers them: `importmap.php` pins the versions, and the build of
  the image downloads them. No Node is needed. MapLibre is a raw file and not the
  build of jsDelivr, because its worker is a second file with its own URL.
- The server checks the outline: one polygon, no hole, closed, on the globe, and
  valid for PostGIS (`ST_IsValid`), which refuses the sides that cross.

### The best speeds

- Saving a new area or a new outline computes the best speeds of the sessions in it,
  in the same transaction. A change of name doesn't.

## Alternatives

- `User` as the user of Symfony: a person without a profile would then have no user,
  and would need another refusal page and another logout.
- Compute the best speeds after the response: there is no worker (ADR 0016), and the
  rankings would be wrong in the meantime.

## Consequences

- `OIDC_CLIENT_SECRET` is a secret of the environment `prod`.
- `app:area-bests:compute` isn't needed after a change in the admin. One case is
  left: a session that arrives while an area is being saved can miss it. The command
  adds it.
- Saving an outline takes up to 0.3 s for each long session that crosses the area.
  With hundreds of sessions, the browser waits for minutes.
- A sailor whose profile is deleted can create a new one.
- There is no database backup (ADR 0017): a deletion can't be undone.
- The forms of EasyAdmin 5.12 don't load the AssetMapper entries of a field.
  `RecordAreaCrudController` adds the entry of the map itself.
- Removing a point with a long press needs the event `contextmenu`, which Safari on iOS
  probably doesn't send (not tested). The text in GeoJSON is the other way.
