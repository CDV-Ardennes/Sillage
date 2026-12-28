# 0030. Public pages: landing page, contact form, legal pages

- Date: 2026-12-28

## Context

A sailor must be able to learn what Sillage does and to install it, and a club to know that it is
free and how to be added (#43). A sailor must also be able to read who publishes Sillage, the rules
of use and what happens to their data, before they log in and at any time after (#42). Google Play
asks for a web link that explains how to delete an account. The API already serves pages for the
admin.

## Decision

### The pages

- **The API project serves them**, outside `/api` and `/admin`: `/`, `/contact`, `/contact/merci`,
  `/mentions-legales`, `/conditions-utilisation` and `/confidentialite`. They are controllers and Twig
  templates, not resources (ADR 0002). They share a layout (`templates/site/_layout.html.twig`), a
  style sheet and the font Lexend, which Sillage serves itself.
- **The addresses of the legal pages don't change**, because the installed apps and Google Play have
  them. The deletion of the account is at `/confidentialite#supprimer-votre-compte`.
- **No cookie, no script, nothing from another site.** A `Content-Security-Policy` header makes the
  browser refuse them (`App\Site\PublicPage`), so the pages don't extend `base.html.twig`. **hCaptcha is
  the only exception, on `/contact` only.** The JSON-LD of the landing page is in a `<script>` tag, but it
  is data: the browser doesn't run it.
- **The texts of the legal pages are written in the templates**, not in translation keys. This is an
  exception to ADR 0004: they are long, in French only, and read as a whole. The other pages use keys.
- **The app opens the legal pages in the browser** (`expo-web-browser`): the login screen has the
  terms and the privacy policy, the Profil tab has the three. A text can then change without an
  update of the app.
- **No checkbox at the login.** A sentence says that logging in accepts the terms.

### The landing page

- It only presents what exists. Its captures come from the real screens of the app, with made-up data.
- **Free for the sailors and for the clubs of the FFVoile.** Another federation contacts the CDV: the
  page gives no price.
- The buttons open the app on Google Play. The page always says that the app is for Android, and
  shows the App Store as planned, without link. It doesn't detect the device, because it is cached and
  has no script. The test app (ADR 0008) isn't on the page.

### Search engines and AI assistants

- **Every robot can read the pages**, those that train an AI included: the pages have no personal data
  of a sailor, and Sillage wants to be cited. `/robots.txt` says so, and gives the address of the sitemap.
- `/sitemap.xml` lists the pages to find in a search engine. `/llms.txt` sums up Sillage in Markdown, with the
  texts of the landing page.
- The landing page describes the app, its publisher and the site in JSON-LD (schema.org). It only says
  what is true, and has no rating.
- **The API, its documentation, the admin and `/contact/merci` aren't indexed**: they send
  `X-Robots-Tag: noindex`. `/robots.txt` doesn't block them, because a robot must read an answer to see its
  `noindex`.

### The 404 page

- **A browser gets a page in French for any unknown address**, with the way back to the landing page (#67). It
  follows the rules of the other pages: no cookie, no script, nothing from another site.
- `App\Site\NotFoundListener` shows it, not a template `error404.html.twig`: Symfony gives such a template no
  `Content-Security-Policy`, and never shows it in dev. An unknown address in dev shows this page too, and the
  message of the error is in the logs.
- **The API doesn't change**: a request that asks for JSON gets its error in JSON.
- It isn't cached, and search engines don't keep it: a page added later at this address appears at once.
- The other errors (403, 500) keep the page of Symfony.

### The contact form

The solution is the one of Bosco (its ADR 0031): `meteo-concept/hcaptcha-bundle`, `symfony/mailer` with
Brevo, and `symfony/rate-limiter`.

- The query parameter `sujet` selects the subject. A club gives its name and its town. An area or a
  course gives the water and its limits or its lines.
- **It is the only public way to write to the CDV.** No page gives an email address, and only the legal notice has
  the phone number, because the law asks for it (LCEN, article 1-1). Google Play asks for an address of its own.
- **Sillage keeps nothing.** The message is an email to `CONTACT_EMAIL`, with the visitor in `Reply-To`.
  Nothing goes in the database, and a failure logs the class of the error only, because its text can
  contain an address.
- The email is sent during the request, because there is no worker (ADR 0016).
- **3 submissions per 15 minutes for each IP address**, valid or not, so that the calls to hCaptcha are
  limited too. The addresses are kept in memory (APCu).
- **The visitor keeps their text** when a field is wrong, over the limit, and when Brevo or hCaptcha
  fails. The bundle doesn't catch a failure of the network: `App\Contact\HCaptchaVerifier` does.
- **hCaptcha loads with the page, without asking for consent**, as in Bosco. A text under the fields
  names it, with links to its privacy policy and its terms. hCaptcha says that its cookies are strictly
  necessary. No decision of the CNIL about it was found.

## Alternatives

- The legal texts in the app: readable without network, but an old app would show an old text, and
  Google Play needs a web page anyway.
- The legal pages of Coupée: Sillage has other data and other rules.
- hCaptcha loaded after a click, as a consent: safer if the CNIL asks for one, but one more step.

## Consequences

- **The privacy policy must follow the code.** A change to the stored data, to a service that
  receives data or to a retention updates it in the same change, with its date.
- The policy gives no duration for the emails that Brevo keeps: it links to the policy of Brevo.
- **The landing page must follow the app.** When the app is on the App Store, its badge gets a link.
- **The logs must stay at Oracle, for 12 months at most**, because the policy says so. The
  configuration of the cluster can send them to Grafana Cloud (Alloy): it must be off, or the
  policy must name Grafana Labs, its retention and the transfer.
- Sillage stores no email of the sailors. For a deletion asked with the form, a volunteer first
  writes to the address of the Coupée account, because anyone can type an address in the form. Then they compare
  the identifier of the account in Coupée with `app_user.coupee_subject` by hand.
- `MAILER_DSN`, `HCAPTCHA_SITE_KEY` and `HCAPTCHA_SECRET` are secrets of the organisation, shared with
  Bosco. Brevo must have verified the sender (`MAILER_FROM`), and the site key must accept
  `sillage.cdv-ardennes.fr`.
- When hCaptcha is down, or without JavaScript, nobody can send the form. Only the post and the phone number of the
  legal notice are left.
- Visitors behind the same IP address share the limit. A deployment resets it.
- The legal pages need the network. A build without API has no login, and shows no link.
- Nobody is asked to accept again when a text changes.
