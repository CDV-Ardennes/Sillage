# 0016. Deployment on Kubernetes with Helm

- Date: 2026-12-23

## Context

The club has a Kubernetes cluster, provisioned by
[CDV-Ardennes/kubernetes-cluster](https://github.com/CDV-Ardennes/kubernetes-cluster): Oracle Cloud OKE
with 2 ARM64 workers, Traefik behind the Gateway API, a wildcard certificate `*.cdv-ardennes.fr`, and the
CloudNativePG operator. Bosco and Layline already run on it, with a Helm chart in their repository.

## Decision

The API runs at https://sillage.cdv-ardennes.fr. What this ADR doesn't say follows the ADR 0028 of Bosco.

### The chart

- The chart is in `api/.infra/helm/sillage`, release and namespace `sillage`. Its only value is `image.tag`.
- One replica of the web server, and no worker. The push notifications leave after the answer to the request
  (ADR 0033), and a CronJob runs the daily job of Garmin (ADR 0028).
- `GET /healthz` is the readiness probe. It answers 200, or 503 when the database doesn't answer. It is a
  controller, not a resource (ADR 0002): it isn't part of the API, and needs no token.
- TLS ends at Traefik. FrankenPHP serves plain HTTP and trusts `X-Forwarded-Proto` from the private networks.

### The database

- A CloudNativePG `Cluster` `sillage-db`: one instance, 2 GiB, with the image
  `ghcr.io/cloudnative-pg/postgis`, in the versions of ADR 0003. `helm uninstall` keeps it.
- The owner `app` isn't a superuser and can't create an extension. The bootstrap of the cluster creates
  `postgis`, and the first migration finds it. An extension added later must be created by hand by a
  superuser, before the migration that uses it.
- **No backup for now.** The club accepts to start without them.

### The migrations

- A Helm hook migrates once the new pods are ready. When it fails, the release rolls back and the schema
  doesn't change.
- **The new code must start on the old schema**, because the migration only runs once the new pods are ready.
- **Sillage isn't live yet: a change of the schema is made in one release**, even when the previous one can't
  work with it. A few seconds of errors during a deployment are accepted, and a rollback can need a fix of the
  schema by hand.
- **Once Sillage is live, each migration must work with the code of the previous release.** For example, rename a
  column in two releases: add the new one, then drop the old one later. The user says when Sillage is live: edit
  this ADR then.

### The CI

- The API jobs build, check and boot the ARM64 image on an ARM runner, on pull requests too. A push to `main`
  publishes it as `ghcr.io/cdv-ardennes/sillage`.
- The job `api-deploy` runs on `main`, when `api/` or the workflow changed since the last successful run.
  There is no approval step.
- A run on `main` is never cancelled, because a cancelled `helm upgrade` blocks the next deploys.
- The repository is public: GitHub Free gives the secrets of the organisation, the protected environment
  `prod` and the ARM runners to public repositories only. The image is public too, so the cluster needs no
  pull secret.

### The secrets

The deployment stops when one is missing.

- Environment `prod`: `APP_SECRET`, `OIDC_CLIENT_SECRET` (ADR 0024) and `GARMIN_*` (ADR 0028).
- Organisation: `OKE_KUBECONFIG` and `OCI_*`, written by `kubernetes-cluster`, and `MAILER_DSN` and
  `HCAPTCHA_*`, shared with Bosco (ADR 0030).

## Consequences

- A merge on `main` reaches production once the checks pass. There is no staging.
- **The disk of one node holds the only copy of the database.** When it dies, or after a bad migration or a
  deletion by mistake, the data is lost. The accounts are safe: they are in Coupée. Each phone keeps its own
  sessions, but nothing sends them again (ADR 0020).
- A design for the backups is ready: a CronJob sends a `pg_dump` to Scaleway Object Storage each night, and
  keeps 30 days. It needs the bucket, its key and the secrets `S3_*`. The pull request #19 removed it: take the
  files from there. The dump must exclude the extension PostGIS, because `app` can't write its tables. To
  restore it into an empty database that has PostGIS:
  `pg_restore --dbname="$DATABASE_URI" --no-owner --single-transaction --exit-on-error sillage-….dump`
- The cluster has no monitoring yet: nobody is told when a job fails. To check: `kubectl -n sillage get jobs`.
- To roll back by hand: `helm rollback sillage -n sillage`. The schema stays as it is.
- A merge waits for the previous run on `main`, which can include a build of the app on Expo.
