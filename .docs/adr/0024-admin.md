# 0024. Admin

- Date: 2026-12-23

## Context

The club manages the record areas, the courses, the clubs and the sailors from a browser (#26). Some admins only manage
the club: they don't sail, and don't use the app.

## Decision

### The tool

- **EasyAdmin 5**, in the Symfony app of the API, at `/admin`. Its sections are Zones, Parcours (ADR 0025), Clubs
  (ADR 0029), Marins and Administrateurs.
- The entities keep their private setters. The forms write through the methods of the entities, with the option `setter`
  of Symfony. The request of EasyAdmin that writes one property without the form then can't change anything.

### The access

- **The table `admin` holds the emails that open the admin.** It has no link with `app_user`: an admin needs no profile,
  and can get the access before their first login. Deleting a profile doesn't remove the access.
- **The section Administrateurs** adds and removes emails. `app:admin:grant <email>` adds the first one.
- **The email comes from Coupée**: the firewall of the admin asks for the scope `email`. The login fails when
  `email_verified` isn't true. Without this check, a person could sign up with the email of an admin. The emails are
  compared in lowercase.
- **Admins can't remove their own access**, so that there is always one left.
- **A second firewall**, with a session and `oidc_login`, for `/admin` and `/oidc`. It uses the confidential client
  `sillage` of Coupée. The redirect URI is `/oidc/check`, as in Bosco and Layline.
- **Every account of Coupée can log in, and only the admins see the pages.** The others see a refusal page, with a logout
  that also ends the session of Coupée.
- The access is read at each request. When it changes, Symfony ends the session.
- **The firewall of `/api` has its own user provider**, `oidc`. When an application has a single provider, Symfony gives it
  to every firewall. The API would then look for an admin behind each access token.
- **Dev login**: `/admin/_dev/connexion/{email}` logs an admin in without Coupée. The route exists in the dev environment
  only.
- The sessions are files in the container: a deployment logs the admins out.

### The outline of an area

- The form has a map and a text in GeoJSON. The text is what the form sends. The map reads it, and writes in it when the
  user changes the outline.
- **MapLibre GL JS and Terra Draw**, with the background of the mobile app (ADR 0011).
- **AssetMapper** delivers them: `importmap.php` pins the versions, and the build of the image downloads them. No Node is
  needed. MapLibre is a raw file and not the build of jsDelivr, because its worker is a second file with its own URL.
- The server checks the outline: one polygon, no hole, closed, on the globe, and valid for PostGIS (`ST_IsValid`), which
  refuses the sides that cross.
- Saving a new area or a new outline computes the best speeds of the sessions in it, in the same transaction. A change of
  name doesn't.

## Alternatives

- The access as a column of `app_user`: an admin would have to log in to the mobile app and choose a nickname first.
- A list of emails in an environment variable: each change needs a deployment.
- Compute the best speeds after the response: there is no worker (ADR 0016), and the rankings would be wrong in the meantime.

## Consequences

- `OIDC_CLIENT_SECRET` is a secret of the environment `prod`.
- An admin who changes their email in Coupée needs the access for the new one. A session that is already open keeps the
  former email until it ends.
- An email that Coupée frees can be taken by another person, who gets the access. Remove the access of a person who leaves.
- Sillage keeps the email of the admins. The sailors are only known by their `sub` (ADR 0014).
- `app_user.is_admin` isn't used anymore. The previous release still reads it, so the next one drops it
  (ADR 0016), with `App\Doctrine\UnusedIsAdminColumn`, which keeps it in the schema until then.
- Saving an outline takes up to 0.3 s for each long session that crosses the area. With hundreds of sessions, the browser
  waits for minutes. A session that arrives meanwhile can miss the area: `app:area-bests:compute` adds it.
- A sailor whose profile is deleted can create a new one.
- There is no database backup (ADR 0016): a deletion can't be undone.
- The forms of EasyAdmin 5.12 don't load the AssetMapper entries of a field. The CRUD controllers add the entry of the map
  themselves.
- Removing a point with a long press needs the event `contextmenu`, which Safari on iOS probably doesn't send (not tested).
  The text in GeoJSON is the other way.
