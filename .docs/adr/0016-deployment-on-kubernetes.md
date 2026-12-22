# 0016. Deployment on Kubernetes with Helm

- Status: Accepted, backups suspended by 0017, amended by 0028
- Date: 2026-12-22

## Context

The mobile app needs an API for the login and the record areas (ADR 0010, 0014).
The club has a Kubernetes cluster, provisioned by
[CDV-Ardennes/kubernetes-cluster](https://github.com/CDV-Ardennes/kubernetes-cluster):
Oracle Cloud OKE with 2 ARM64 workers, Traefik behind the Gateway API, a wildcard
certificate `*.cdv-ardennes.fr`, and the CloudNativePG operator. Bosco and
Layline already run on it, with a Helm chart in their repository.

## Decision

The API runs at https://sillage.cdv-ardennes.fr. What this ADR doesn't say
follows the ADR 0028 of Bosco.

### The chart

- The chart is in `api/.infra/helm/sillage`, release and namespace `sillage`. Its
  only value is `image.tag`.
- One replica of the web server. There is no worker, because the API has no
  asynchronous work yet.
- `GET /healthz` is the readiness probe. It answers 200, or 503 when the database
  doesn't answer. It is a controller, not a resource (ADR 0002): it isn't part of
  the API, and needs no token.
- TLS ends at Traefik. FrankenPHP serves plain HTTP and trusts
  `X-Forwarded-Proto` from the private networks.

### The database

- A CloudNativePG `Cluster` `sillage-db`: one instance, 2 GiB, with the image
  `ghcr.io/cloudnative-pg/postgis`, in the versions of ADR 0003. `helm uninstall`
  keeps it.
- The owner `app` isn't a superuser and can't create an extension. The bootstrap
  of the cluster creates `postgis`, and the first migration finds it. An
  extension added later must be created by hand by a superuser, before the
  migration that uses it.

### The migrations

- A Helm hook migrates once the new pods are ready. When it fails, the release
  rolls back and the schema doesn't change.
- **Each migration must work with the code of the previous release**, and the new
  code must start on the old schema. For example, rename a column in two
  releases: add the new one, then drop the old one later.
- A migration adds the two record areas of the Ardennes. This replaces the
  "production has no area" consequence of ADR 0010. In dev and test, the fixtures
  replace them.

### The backups

- The CronJob `backup` runs each night at 3:00 (Paris). It sends a `pg_dump` to the
  bucket `sillage-backups` of Scaleway Object Storage, then deletes the dumps older
  than 30 days. When the upload fails, it deletes nothing.
- The dump excludes the extension PostGIS: `app` can't write its tables, so a dump
  that contains them can't be restored.

Restore a dump into an empty database that has PostGIS:

```sh
pg_restore --dbname="$DATABASE_URI" --no-owner --single-transaction --exit-on-error sillage-….dump
```

### The CI

- The API jobs build, check and boot the ARM64 image on an ARM runner, on pull
  requests too. A push to `main` publishes it as `ghcr.io/cdv-ardennes/sillage`.
- The job `api-deploy` runs on `main`, when `api/` or the workflow changed since the
  last successful run. There is no approval step.
- A run on `main` is never cancelled, because a cancelled `helm upgrade` blocks the
  next deploys.
- The repository is public: GitHub Free gives the secrets of the organisation, the
  protected environment `prod` and the ARM runners to public repositories only. The
  image is public too, so the cluster needs no pull secret.

### The secrets

- Environment `prod`: `APP_SECRET`, `S3_ACCESS_KEY` and `S3_SECRET_KEY` (the key of
  the backups).
- Organisation: `OKE_KUBECONFIG` and `OCI_*`, written by `kubernetes-cluster`.

## Consequences

- A merge on `main` reaches production once the checks pass. There is no staging.
- The disk of one node holds the only copy of the database: when it dies, up to 24
  hours of data are lost.
- Nobody is told when a backup fails: the cluster has no monitoring yet. To check:
  `kubectl -n sillage get jobs`.
- To roll back by hand: `helm rollback sillage -n sillage`. The schema stays as it is.
- A merge waits for the previous run on `main`, which can include a build of the
  app on Expo.
