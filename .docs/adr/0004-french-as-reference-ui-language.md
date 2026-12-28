# 0004. French as the reference UI language

- Date: 2026-12-23

## Context

Sillage is for French sailors and clubs. Every text that a user reads must be
in French. Other languages may come later. The code, the comments and the
documentation stay in English, as in the other projects of the CDV Ardennes.

## Decision

- French (`fr`) is the reference language of the UI, and the only enabled
  locale. Every text that a user reads goes through a translation key, never
  as a literal in the code.
- Mobile app: `i18next` and `react-i18next`.
  - The translations are in `mobile/src/i18n/locales/fr.json`, with nested
    keys grouped by feature, then by screen (`explore.routing.title`).
  - `src/i18n/index.ts` creates the instance. The root layout imports it, and
    the Jest setup too.
  - Components call `t()` from `useTranslation()`. Text with inline components
    uses `<Trans>` with named components (`<code>…</code>` in the message).
  - TypeScript checks the keys: `src/i18n/i18next.d.ts` types the resources
    with `fr.json`, so an unknown key fails `tsc`.
  - ESLint fails on literal text in JSX (`i18next/no-literal-string`). Code
    snippets and technical values are passed as expressions (`{'npm run'}`).
  - The device locale is not detected: there is only one language. The iOS
    development region is `fr` (`app.json`), and the web root HTML has
    `lang="fr"`.
- API: `symfony/translation`. `default_locale` is `fr`, the only enabled
  locale, and the responses carry `Content-Language: fr`.
  - `translations/messages.fr.yaml`: the texts that the API sends, with dotted
    keys grouped by feature.
  - `translations/validators.fr.yaml`: the violation messages of the custom
    constraints. As in the Symfony translations, the key is the English
    message. Symfony provides the French messages of its own constraints.
  - The violations of a `422` response are in French, and the mobile app shows
    them as they are. The other API errors (`title`, `detail`) stay technical:
    the mobile app shows its own French text for them, from the status code or
    the error type.
- The UI addresses the user with *vous* (« Choisissez votre pseudo »), never
  with *tu*.
- A sailor is *voileux* in the UI and on the public pages, never *marin*, which
  makes people think of the navy. The legal pages say *utilisateur*.
- **Exception: the legal pages** (ADR 0030). Their texts are written in the
  templates, because they are long and read as a whole.
- French typography: a no-break space (U+00A0) before `:` and inside « », a
  narrow no-break space (U+202F) before `;`, `!` and `?`, and the typographic
  apostrophe (’).

## Consequences

- Each new text of the UI needs a key in `fr.json` (mobile) or in a
  `translations/*.fr.yaml` file (API).
- Adding a language later needs: its translation files, the locale in
  `enabled_locales` and `supportedLngs`, locale detection on the device
  (`expo-localization`) and `Accept-Language` on the API.
- Domain values (enum cases, statuses) have no French text in the code. Their
  label is a key, built where the value is shown.
