# Local Backup / Restore Drill — G6 Preparation

**Date:** 2026-12-27
**Scope:** Local verification of the backup/restore procedure in `docs/DEPLOYMENT.md` §4 using a
temporary SQLite database and the compiled application migration/seed modules. **Not a staging or
production drill:** no approved hosting environment, persistent disk, or real user data is involved
(ADR-007 remains an owner decision).
**Author:** Developer self-verification (automated local script, executed in this workspace).

## Procedure executed

1. Opened a fresh temporary SQLite file with the application's `openDatabase` (`foreign_keys = ON`,
   WAL mode).
2. Applied production `runMigrations` (`0001_create_events`, `0002_create_feedback`) and
   `runSeeds` (4 deterministic fictional events), then inserted one synthetic feedback row
   containing a marker comment.
3. Took a consistent online backup with SQLite's `db.backup()` API while the database was active.
4. Simulated a subsequent write (a second feedback row) that should be rolled back.
5. Closed the database, removed the database file plus `-wal`/`-shm`, copied the backup into place
   (service-stop + file-restore analogue), and reopened with `openDatabase`.
6. Verified integrity, foreign-key pragma, migration/seed/row counts, and exact preserved content.

## Observed result

```json
{
  "appliedMigrations": ["0001_create_events", "0002_create_feedback"],
  "seededEvents": 4,
  "counts": { "migrations": 2, "events": 4, "feedback": 1 },
  "integrity": "ok",
  "foreignKeys": 1,
  "restoredCommentMatches": true,
  "postBackupWriteDiscarded": true
}
```

**Outcome:** PASS for the local procedure. The pre-backup feedback row was preserved verbatim and
the post-backup write was discarded; `PRAGMA integrity_check` returned `ok` and `foreign_keys`
remained enabled.

## Remaining G6 items (not satisfied by this drill)

- Backup scheduling, off-site storage, access controls, and retention policy on the approved
  hosting platform (ADR-007, owner decision).
- Persistent-disk verification and backup/restore drill on the actual staging/production host.
- Reviewer access control (ADR-005, owner decision) and explicit `AUTHORIZED` release record.
