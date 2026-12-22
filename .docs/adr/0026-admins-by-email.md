# 0026. Admins by email

- Status: Accepted (amends 0014 and 0024)
- Date: 2026-12-22

## Context

The access to the admin was a column of the profile of a sailor (ADR 0024), and
`app:admin:grant` took a nickname. An admin had to log in to the mobile app and
choose a nickname first. Some admins only manage the club: they don't sail, and
don't use the app.

## Decision

- **The table `admin` holds the emails that open the admin.** It has no link with
  `app_user`: an admin needs no profile, and can get the access before their first
  login. Deleting a profile doesn't remove the access.
- **The section Administrateurs** of the admin adds and removes emails.
  `app:admin:grant <email>` adds the first one. The sailors no longer have a
  checkbox for the access.
- **The email comes from Coupée**: the firewall of the admin asks for the scope
  `email`, and the email identifies the person in the session. The login fails when
  `email_verified` isn't true, as in Bosco and Layline. Without this check, a person
  could sign up with the email of an admin.
- The emails are compared in lowercase.
- Admins can't remove their own access, so that there is always one left.
- The access is still read at each request.

This amends ADR 0014, where Sillage keeps no email: it keeps those of the admins.
The sailors are still known by their `sub` only.

## Alternatives

- An optional nickname on `app_user`: the API, the rankings and the mobile app would
  have to handle a profile without a nickname.
- A list of emails in an environment variable: each change needs a deployment.

## Consequences

- **The admins of ADR 0024 lose the access**, because Sillage doesn't know their
  email. After the deployment, run `app:admin:grant` once.
- An admin who changes their email in Coupée needs the access for the new one. A
  session that is already open keeps the former email until it ends.
- An email that Coupée frees can be taken by another person, who gets the access.
  Remove the access of a person who leaves.
- `app_user.is_admin` stays for one release, because the previous release reads it
  (ADR 0016). The next migration drops the column and the property `User::$isAdmin`.
