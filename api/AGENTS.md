# AGENTS.md

This is the Sillage API, a Symfony application. `composer.json` gives the
versions of Symfony and PHP. `symfony.lock` lists the recipes that ran. Check
both before you assume that a package is installed.

## Project

Sillage measures the speed of sailors from GPS tracks, and ranks them in
challenges and cups. This API stores the data and serves the mobile app
(`../mobile/`). Read `../AGENTS.md` for the rules shared by the two apps.

Stack: PHP 8.5 in Docker and in the CI (`composer.json` allows >= 8.4),
Symfony 8.2, API Platform 5, Doctrine ORM 3, PostgreSQL 18 with PostGIS.

## Architecture decisions

The ADRs in `../.docs/adr/` are the reference for how this project is built.
`../.docs/adr/README.md` lists them and gives their format. Read the ADRs that
apply before you change the structure or add infrastructure. Don't copy their
content into this file.

- `../AGENTS.md` says when to edit an ADR and when to write a new one.
- Bosco (`../../bosco`) uses the same environment. When an ADR leaves a detail
  open, look at how Bosco does it before you invent a new pattern.

Key ADRs:

- `0001-api-docker-compose-and-makefile.md`: the Docker and Makefile
  environment.
- `0002-api-platform-and-doctrine-orm.md`: resources (one DTO per operation, never
  an entity), entities, migrations and where each one goes.
- `0003-postgresql-with-postgis.md`: the database, the PostGIS columns in Doctrine,
  GeoJSON in the resources, and the record areas.
- `0014-authentication-with-coupee.md`: the access tokens of Coupée, and the
  profile of the sailor (`/api/me`).
- `0020-life-of-a-session.md`: the sessions, from the phone to the API, the storage of
  their points, and their deletion.
- `0023-rankings.md`: the rankings, the best speeds in each area (`src/Speed`), and
  the command `app:area-bests:compute`.
- `0024-admin.md`: the admin (EasyAdmin), its login, and the map of the outlines.
  It also says who can open it.
- `0025-courses.md`: the courses, the definition of a run (`src/Course`), and the command
  `app:course-times:compute`.
- `0029-clubs.md`: the clubs, the membership (`/api/me/club`), the filter `club` of the rankings, and the
  public address of the logos (`/logos/{id}`).
- `0028-import-from-garmin.md`: the connection to Garmin and its notifications (`src/Garmin`), and
  the nightly command `app:garmin:maintain`. Its documentation is confidential: only cite public sources.
- `0033-push-notifications.md`: the notifications of the new activities of Garmin (`src/Push`), sent with Expo after the
  answer to Garmin, and the phones to notify (`/api/push_devices/{id}`). Never log a token.
- `0016-deployment-on-kubernetes.md`: production and the rules of the migrations.
  There is no database backup for now.
- `0004-french-as-reference-ui-language.md`: French texts through translation
  keys, and the French typography.
- `0030-public-pages.md`: the landing page (`templates/site`), the contact form (`src/Contact`), and the legal
  pages (`templates/legal`), with their texts in the templates.

## Running the app

- The app runs in Docker Compose, driven by the `Makefile` (ADR 0001). Use the
  `make` targets, not the Symfony CLI. `make help` lists them.

  ```sh
  make run          # first run: TLS certificate, images, vendor/, containers, database
  make up           # start the containers; make down stops them
  make reset        # rebuild the dev database with its fixtures; make reset-test for the test database
  make cli          # shell in the PHP container
  make logs         # follow the logs
  ```

- The API answers on https://localhost/api (OpenAPI documentation on
  `/api/docs`). Ports are Make variables: `make up HTTP_PORT=8080
  HTTPS_PORT=8443 DATABASE_PORT=5433` when another project uses the defaults.
- When no target exists, run the command in the container:

  ```sh
  docker compose exec -T php bin/phpunit tests/Functional/EntrypointTest.php
  docker compose exec -T php bin/phpunit --filter testEntrypointAnswersInJsonLd
  docker compose exec php bin/console <command>
  ```

- The admin is on https://localhost/admin. `/admin/_dev/connexion/camille@example.com`
  logs in the admin of the fixtures, without Coupée. Another email shows the refusal page.
  The login with Coupée needs `OIDC_CLIENT_SECRET` in `.env.local`.
- Xdebug is off. Start the containers with `XDEBUG_MODE=debug make up` to use
  it. PCOV gives the coverage: `docker compose exec -T php bin/phpunit
  --coverage-text`.
- Schema changes go through
  `bin/console doctrine:migrations:diff --no-interaction`, then
  `doctrine:migrations:migrate`. Read the generated migration: remove what
  belongs to PostGIS, and give it a description. MakerBundle isn't installed.
- The new code must start on the old schema: production migrates once it is ready. A
  migration doesn't have to work with the code of the previous release, as long as
  Sillage isn't live: make the change in one release (ADR 0016).
- There's no need to clear the cache in dev: the kernel rebuilds what changed,
  and the FrankenPHP worker restarts when a file changes.
- When something fails, read `make logs` before changing code. Monolog and the
  profiler aren't installed. The logger of Symfony only writes errors, not
  warnings. Garmin has its own logger, which also writes them (ADR 0028).

## Production

https://sillage.cdv-ardennes.fr runs on the Kubernetes cluster of the club (ADR 0016).
The Helm chart is in `.infra/helm/sillage`. A merge on `main` that changes `api/`
deploys it. A new environment variable needs its value in
`templates/configmap.yaml`, or, for a secret, in the environment `prod` of GitHub
(or in the organisation) and in the job `api-deploy` of `../.github/workflows/ci.yml`. A new top-level
directory that production needs goes in `.dockerignore`, which ignores everything by
default.

## Planning a task

- Ask every question that the task needs before you write the plan.
- Make no architecture choice by yourself. Ask the user about each one: a new
  dependency, the shape of a resource, the authentication, a PostGIS type
  library, whether to write an ADR...
- When the task is done, stop the containers (`make down`) and check that
  `docker compose ps` lists none.

## API

- Expose resources with API Platform attributes (`#[ApiResource]`, operations,
  filters, state providers and processors), not with controllers (ADR 0002).
- Never expose an entity on API Platform (ADR 0002). A resource is a DTO in
  `src/ApiResource`, mapped with ObjectMapper: `stateOptions: new
  Options(entityClass: ...)` and `#[Map(source: ...)]`.
- One DTO serves a single operation. Two operations need two classes, with the
  same `shortName`, even when their fields are the same. A `GetCollection` sets
  `itemUriTemplate`, so that its members get the `@id` of the `Get` operation.
  When another class has the same URI and comes before in alphabetical order, give the name
  of the `Get` operation instead of the URI (`SpeedSessionListItem`).
  Example: `RecordAreaListItem` and `RecordAreaDetail`.
- Entities go in `src/Entity`, repositories in `src/Repository`, migrations in
  `src/Migrations`.
- Every resource needs an access token of Coupée (ADR 0014). `App\State\CurrentUser`
  gives the profile of the person who sends the request. A response never
  contains the `sub`, the name or the email of a sailor.
- A sailor only reads their own data: `App\Doctrine\OwnSpeedSessionsExtension` filters the
  queries of Doctrine, so the session of another one is a `404` (ADR 0020). The
  rankings are the exception: they give the nickname, the speed or the time, and the day
  of the others (ADR 0023), with the direction sailed on a course (ADR 0025),
  and the name of the club (ADR 0029).
- Validate input with Validator constraints on the resource. A DTO only
  has the fields of its operation: serialization groups aren't needed.
- The mobile app consumes this API. A change to a resource, a field or an
  operation is a contract change: check the mobile code that uses it, and
  update it in the same change.

## Admin

The admin is in `src/Controller/Admin` (ADR 0024). Its labels are translation keys
under `admin.`.

- Entities have no public setter. A form field writes with the option `setter`, which
  calls a method of the entity. The constraints of the forms are on the entities.
- A rule on what an admin can do is a voter (`App\Security\AdminVoter`), given to
  `setPermission()`. `displayIf()` only hides a button.
- A section extends `BatchDeletionCrudController`, and gives the text of its confirmation to
  `askConfirmationOnBatchActions()`. `deleteEntity()` runs for each item of the selection.
- EasyAdmin shows the flash messages as HTML: escape what a person typed.
- The JavaScript is in `assets/`, delivered by AssetMapper. `importmap.php` pins the
  packages: `bin/console importmap:require`, and `--no-esm` for MapLibre. There is no
  Node. Try a change of the map in a browser: no test runs the JavaScript. The zones,
  the courses and the clubs share `assets/admin/map-editor.js`.
- An entry of AssetMapper goes in `configureAssets()` of the CRUD controller: the forms
  of EasyAdmin don't load the entry of a field.

## Translations

French is the reference language and the only enabled locale (ADR 0004).

- A text that the API sends to a user goes through the translator, with a key
  in `translations/messages.fr.yaml` (dotted keys grouped by feature).
- A custom constraint needs the French translation of its message in
  `translations/validators.fr.yaml`. The key is the English message. Symfony
  already translates its own constraints.
- Error titles and details of API Platform stay technical and in English: the
  mobile app shows its own French text for them. Only the violation messages
  reach the user as they are.
- `bin/console lint:translations` (in `make lint`) checks the files, and
  `bin/console debug:translation fr --only-missing` lists the missing keys.

## Data model

`../.docs/mpd.mermaid` is the physical data model (MPD): a Mermaid `erDiagram`
of the database tables. Update it in the same change as every migration that
creates, alters or drops a table, a column or a foreign key.

- Use the table and column names of the database, not the PHP names.
- Give each column its SQL type (PostGIS types included, such as
  `geography(Point,4326)`), and mark `PK`, `FK` and `UK`.
- Write each relation with its cardinality and the foreign key column as label.
- Leave out the technical tables (`doctrine_migration_versions`, the PostGIS
  tables).

## Public pages

The landing page, the contact form and the legal pages (ADR 0030) share `templates/site/_layout.html.twig` and
`assets/site/page.css`. `App\Site\PublicPage` renders them with their `Content-Security-Policy`.

- They set no cookie, run no script and load nothing from another site. hCaptcha is the only exception, on
  `/contact` only. The JSON-LD of the landing page is data, not a script that runs.
- A new page goes in the sitemap (`SearchEngineController`), or in the exclusions of `SearchEngineTest`, with a header
  `X-Robots-Tag: noindex` if a robot can find it.
- `App\Site\NotFoundListener` shows the 404 page to a browser, in dev too: read `make logs` for the message of the error.
- The landing page only presents what exists: update it with the features of the app.
- Nothing of a contact message goes in the database or in the logs.
- `.env` has the test keys of hCaptcha, and sends no email.

`templates/legal/privacy.html.twig` tells the sailors what Sillage does with their data
(ADR 0030). Everything in it must stay true:

- Update it in the same change as what it describes: the personal data that is stored, what the
  other sailors see, a service that receives data (the app included), a retention, a cookie.
- Change the date at the top of a legal page with its text.
- The addresses of the legal pages don't change.

## Quality tools

[Mago](https://mago.carthage.software/) is the formatter, linter and static
analyzer (`carthage-software/mago`, configured in `mago.toml`, integrations:
symfony, doctrine, phpunit). Run the checks with `make` (in the container) or
with the Composer scripts:

```sh
make fmt              # composer fmt: format the code
make lint             # composer lint + lint:container + lint:yaml + doctrine:schema:validate
make analyze          # composer analyze: static analysis
make test             # PHPUnit
make qa               # composer check + doctrine:schema:validate: every check of the CI
```

- `make qa` must pass with zero issues before a task is done. Mago fails on
  warnings (`minimum-fail-level = "warning"` in `mago.toml`).
- Fix the code, don't silence the tool. Don't add `@mago-expect` pragmas, a
  baseline, excluded paths or disabled rules without a reason written next to
  it. A project-wide relaxation needs an ADR.
- `vendor/bin/mago lint --fix` applies the safe fixes.
- Type everything: native types first, then PHPDoc generics and array shapes
  (`list<T>`, `array{key: type}`) where native types aren't precise enough.
  Avoid `mixed`.
- Every PHP file starts with `declare(strict_types=1);`.
- `config/reference.php`, `config/bundles.php` and `config/preload.php` are
  managed by Symfony and excluded from Mago.
- The CI (`../.github/workflows/ci.yml`) runs the same checks in separate jobs:
  `api-quality` (Mago, Symfony linters, mapping), `api-tests` (PHPUnit
  with a PostGIS service), `api-docker` (builds the dev and prod
  images, on ARM64) and `api-helm` (checks the chart).

## Tests

- `tests/Unit/`: plain `TestCase` tests, no kernel, no database.
- `tests/Functional/`: `KernelTestCase` for services, and
  `ApiPlatform\Test\ApiTestCase` (`api-platform/test`) for HTTP requests to
  the API, with `assertJsonContains()` and `assertMatchesResourceItemJsonSchema()`.
  Don't use `ApiPlatform\Symfony\Bundle\Test\ApiTestCase`: it is deprecated.
- Mark each test class `final`, and use `#[CoversClass]` (or `#[CoversNothing]`
  for an HTTP test). Call assertions with `static::` (Mago `assertion-style`
  rule).
- Tests that use the database need `make reset-test` first. The test database
  is `app_test`.
- `tests/Fixtures/best-speeds.json` is also read by the tests of the mobile app: run
  them after a change (ADR 0023).
- These helpers replace a lot of setup code:
  - `FakeOidcProvider::accessToken('subject')` for the `auth_bearer` option of a
    request. `ProfileTestCase` sends requests to `/api/me`;
  - `AdminTestCase` opens the admin, in a transaction that is rolled back.
    `FakeOidcProvider::logIn()` goes through the whole login with Coupée;
  - `GarminTestCase` connects sailors to `FakeGarmin` and sends its notifications. `FakeWeb` gives each
    HTTP request of the API to the fake of Coupée, of Garmin, of hCaptcha or of Expo;
  - `PushTestCase` also registers phones, with `FakeExpo`;
  - `ContactTestCase` sends the contact form. `PublicPageTestCase` checks that a page loads nothing from another site;
  - `#[UseRecord]` to record HTTP exchanges once and replay them, instead of
    calling real APIs;
  - `ClockSensitiveTrait::mockTime()` to control the time.

## Installing packages

Before writing infrastructure code or adding a third-party library, check
whether a Symfony component or an API Platform feature does the job: Lock,
Cache, HttpClient, Messenger, Scheduler, RateLimiter, Workflow, API Platform
filters and state providers... Usually there is one. Install packages in the
container: `docker compose exec php composer require <package>`.

## Configuration

- Since Symfony 8.2, each component is configured at its own root key:
  `messenger:`, `cache:`, `mailer:`, `validation:`... not under `framework:` as
  in older versions.
- `config/reference.php` describes every option of the installed bundles, and
  `config/schema.json` is their JSON schema, which editors use and `lint:yaml`
  checks when `opis/json-schema` is installed. Both are regenerated when the
  container is rebuilt in debug mode. Read them instead of guessing an option.
- Prefer attributes to configuration files: `#[ApiResource]`, `#[IsGranted]`,
  `#[AsCommand]`, `#[AsEventListener]`, `#[AsMessageHandler]`, `#[Autowire]`,
  `#[Target]`... Services are autowired and autoconfigured, so a service
  definition in YAML is the last resort.
- `.env` is committed and contains default values only. Compose sets the
  values of the containers (`compose.yaml`). Secrets go in `.env.local`, which
  is ignored by git, or in the vault (`bin/console secrets:set`).

## Writing

These rules apply to comments, commit messages, docs and anything written for
the team:

- Write plain, factual English, because many readers aren't native speakers.
  Write one idea per sentence and use verbs in their everyday sense. Repeat the
  noun instead of using a pronoun that makes the reader look back.
- State facts, not how good they are. Avoid words like "robust", "seamless",
  "powerful" or "simply", exclamation marks and emoji.
- Start with what changes for the reader, then explain why. Don't repeat what
  the code or the diff already shows.
- Use commas, colons and parentheses, not em-dashes.
- A commit message says what changed in one line, plus a sentence or two when
  the reason isn't obvious.

## Code

- Write a comment only for what the code can't say, such as a reason, a
  reference to a spec or a non-obvious constraint. Don't narrate the code.
- Don't set an option to its default value. `config/reference.php` shows the
  defaults.
- Fix a bug by writing a test that reproduces it first.
- Keep the diff to what the task needs: no unrelated renames, reformatting or
  refactoring.

## When a package gets in the way

These rules apply to bugs, missing features, slow code paths and APIs that make
the app write boilerplate, in Symfony or in any other package:

- Before you write a workaround, check that the problem is real. Reproduce it in
  a few lines, compare the installed version with the latest release, and
  search the issues and pull requests of the project.
- For a performance issue, measure it first, with the profiler or a benchmark,
  and keep the numbers.
- Keep the workaround small. Link the workaround to the upstream issue or pull
  request in a comment, so that it can be removed after the fix is released.
- Offer to report it upstream. Draft the issue with the reproduction or the
  numbers, or a pull request with a test when the fix is clear. Ask before
  posting anything, since it is published under the name of the person you
  work for.
- Report security issues privately, as the security policy of the project says,
  never in a public issue. For Symfony, see
  https://symfony.com/doc/current/contributing/code/security.html.

## Look it up

Symfony's APIs change between versions, and what you remember may be outdated.
The application can tell what exists (run the commands in the container,
`docker compose exec php bin/console ...`):

- `bin/console debug:autowiring <keyword>`: the services you can type-hint;
- `bin/console debug:autoconfiguration <keyword>`: the attributes and interfaces
  that make a class a command, a listener, a voter, a message handler...;
- `bin/console debug:config <root key>`: the configuration as resolved;
- `bin/console debug:router`, `debug:container --env-vars`, `debug:messenger`,
  `debug:event-dispatcher`...;
- `bin/console lint:container`, `lint:yaml config/`, `lint:twig templates/`: to
  catch errors before running;
- `vendor/symfony/<package>/CHANGELOG.md`: what each version added, deprecated
  or removed. Read the sections of the recent versions before you use a
  component;
- the source and the docblocks in `vendor/`;
- https://symfony.com/doc/current/, switched to the version of `composer.json`
  when it differs.
