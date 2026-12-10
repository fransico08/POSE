#!/usr/bin/env bash
set -euo pipefail

BACKUP_FILE="/data-package/release/POSE_CRM_DB_v2_FINAL.backup"
VERIFY_V2_SQL="/data-package/verify_v2.sql"
FOUNDATION_VERIFY_SQL="/verify-foundation-v2.sql"
EXPECTED_SHA256="${EXPECTED_SHA256:-37994087124A2E38707B3C29853D58B9C0A0BCED959F7DC1875FD921340E48A6}"

for required in "$BACKUP_FILE" "$VERIFY_V2_SQL" "$FOUNDATION_VERIFY_SQL"; do
  if [ ! -f "$required" ]; then
    echo "ERROR: Missing required file: $required" >&2
    exit 1
  fi
done

actual_sha256="$(sha256sum "$BACKUP_FILE" | awk '{print toupper($1)}')"
expected_upper="$(printf '%s' "$EXPECTED_SHA256" | tr '[:lower:]' '[:upper:]')"
if [ "$actual_sha256" != "$expected_upper" ]; then
  echo "ERROR: SHA-256 mismatch for $BACKUP_FILE" >&2
  echo "  expected: $expected_upper" >&2
  echo "  actual:   $actual_sha256" >&2
  exit 1
fi
echo "SHA-256 verified: $actual_sha256"

# Refuse to overwrite if database already contains organization data.
org_table="$(psql -v ON_ERROR_STOP=1 -Atqc "SELECT to_regclass('public.organizations') IS NOT NULL;")"
if [ "$org_table" = "t" ]; then
  org_count="$(psql -v ON_ERROR_STOP=1 -Atqc "SELECT count(*) FROM public.organizations;")"
  if [ "$org_count" -gt 0 ]; then
    echo "ERROR: Database '$PGDATABASE' already has data (organizations=$org_count). Refusing to overwrite." >&2
    echo "Hint: Run 'docker compose -f deploy/docker-compose.yml --env-file deploy/.env down -v' to reset the volume first." >&2
    exit 1
  fi
  echo "Schema exists with 0 organizations (likely initialized by Flyway on empty DB); resetting empty public schema before restore..."
  psql -v ON_ERROR_STOP=1 -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"
fi

echo "Restoring POSE_CRM_DB_v2_FINAL.backup into $PGDATABASE..."
pg_restore --no-owner --no-privileges --exit-on-error -d "$PGDATABASE" "$BACKUP_FILE"

echo "Running verify_v2.sql..."
(cd /data-package && psql -v ON_ERROR_STOP=1 -f "$VERIFY_V2_SQL")

echo "Running verify-foundation-v2.sql..."
psql -v ON_ERROR_STOP=1 -f "$FOUNDATION_VERIFY_SQL"

echo "Seed V2 complete. Restart backend so Flyway baselines V1 and applies V2..V18."
