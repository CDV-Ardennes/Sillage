# 0017. No database backup for now

- Status: Accepted (amends 0016), amended by 0021
- Date: 2026-12-22

## Context

ADR 0016 sends a dump of the database to Scaleway each night. The bucket and its
key don't exist yet, and the deploy job refuses to start without the key.

## Decision

Production starts without backups. The CronJob `backup`, the Secret
`sillage-backup` and the secrets `S3_*` are removed from the chart and the CI. The
rest of ADR 0016 doesn't change.

## Consequences

- **The disk of one node holds the only copy of the data.** When it dies, or after
  a bad migration or a deletion by mistake, the nicknames and every later data are
  lost. The accounts are safe: they are in Coupée.
- The backups must be back before sailors record data that they want to keep. The
  design of ADR 0016 stays valid: create the bucket and the key, add the secrets
  `S3_*` to the environment `prod`, then revert the commit of this ADR.
