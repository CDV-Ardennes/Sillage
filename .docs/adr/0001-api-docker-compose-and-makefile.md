# 0001. API environment: Docker Compose and Makefile

- Status: Accepted
- Date: 2026-12-21

## Context

Developers and agents need the same API environment, with one command to start
it and one command per check. Bosco, another project of the CDV Ardennes, has a
setup that does this.

## Decision

The API (`api/`) uses the setup of Bosco:

- `Dockerfile`: FrankenPHP image (PHP 8.5, Debian trixie) with three stages.
  `app_base` holds the PHP extensions, the configuration and the user.
  `app_dev` adds Xdebug and PCOV, and the code is mounted. `app_prod` contains
  the code and the dependencies without the dev packages. The `www-data` user
  takes the host user id (`EXTERNAL_USER_ID`), so files written in the
  container belong to the developer.
- `compose.yaml` (project name `sillage`): `php` (FrankenPHP web server, worker
  mode) and `database` (ADR 0003). `compose.override.yaml` adds the dev
  settings: target `app_dev`, source mounted in `/app`, worker restart on file
  change, Xdebug (off unless `XDEBUG_MODE` is set), published database port.
- `.infra/docker/`: Caddyfile, PHP ini files, entrypoint and local TLS
  certificate (made with `mkcert`, not versioned). The entrypoint waits for the
  database. It runs the migrations only when `APP_ENV=dev`.
- `Makefile`: the only entry point. Every target runs inside the containers
  through `docker compose exec`. Ports are Make variables
  (`make up HTTP_PORT=8080`). `make help` lists the targets.
- `composer reset` and `composer reset-test` rebuild a database: drop the
  schema, forget the executed migrations, migrate.

Not included: a Mercure hub. It will be added with its own ADR when a real-time
feature needs it.

## Consequences

- Nobody needs PHP or PostgreSQL on the host. The Symfony CLI is not used.
- Commands documented for the API use `make` targets, or
  `docker compose exec php ...` when no target exists.
- `.configured` marks a done first run. `make clean` removes it with all the
  data.
- The CI builds both images (`api-docker` job). It runs the quality checks and
  the tests with `setup-php` and a PostGIS service, not with Compose.
- The production deployment (migrations, secrets, hosting) is not decided yet.
