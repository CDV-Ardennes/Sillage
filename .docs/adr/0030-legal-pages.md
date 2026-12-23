# 0030. Public legal pages

- Status: Accepted (amends 0004)
- Date: 2026-12-23

## Context

A sailor must be able to read who publishes Sillage, the rules of use and what happens to
their data, before they log in and at any time after (#42). Google Play also asks for a web
link that explains how to delete an account. The app has no web site yet, but the API already
serves pages for the admin.

## Decision

- **Three public pages, served by the API project** outside `/api` and `/admin`:
  `/mentions-legales`, `/conditions-utilisation` and `/confidentialite`. They are a controller
  and Twig templates (`templates/legal`), not resources (ADR 0002).
- **The addresses don't change**, because the installed apps and Google Play have them. The
  deletion of the account is at `/confidentialite#supprimer-votre-compte`.
- **The texts are written in the templates**, not in translation keys. This is an exception to
  ADR 0004: they are long, in French only, and read as a whole. The links of the app use keys.
- **No cookie, no script, nothing from another site.** A `Content-Security-Policy` header makes
  the browser refuse them, so the pages don't extend `base.html.twig` and use the font of the
  system.
- **The app opens the pages in the browser** (`expo-web-browser`): the login screen has the
  terms and the privacy policy, the Profil tab has the three. A text can then change without an
  update of the app.
- **No checkbox at the login.** A sentence says that logging in accepts the terms.

## Alternatives

- The texts in the app: readable without network, but an old app would show an old text, and
  Google Play needs a web page anyway.
- The pages of Coupée: Sillage has other data and other rules.

## Consequences

- **The privacy policy must follow the code.** A change to the stored data, to a service that
  receives data or to a retention updates it in the same change, with its date.
- **The logs must stay at Oracle, for 12 months at most**, because the policy says so. The
  configuration of the cluster can send them to Grafana Cloud (Alloy): it must be off, or the
  policy must name Grafana Labs, its retention and the transfer.
- Sillage stores no email of the sailors. For a deletion asked by email, a volunteer compares
  the identifier of the account in Coupée with `app_user.coupee_subject` by hand.
- The pages need the network. A build without API has no login, and shows no link.
- Nobody is asked to accept again when a text changes.
