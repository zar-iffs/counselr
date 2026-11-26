#!/usr/bin/env bash
# Tests supabase/schema.sql on a throwaway Postgres (never a real Supabase project).
# Usage: DATABASE_URL=postgres://user:pass@localhost:5432/db scripts/test-database.sh
set -euo pipefail
: "${DATABASE_URL:?Set DATABASE_URL to a disposable Postgres database}"
cd "$(dirname "$0")/.."
run(){ psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -q "$@"; }
export PGOPTIONS="-c client_min_messages=warning"
run -f supabase/tests/supabase-stub.sql
run -f supabase/schema.sql
run -f supabase/schema.sql   # the schema must be safe to run again on an existing install
PGOPTIONS="-c client_min_messages=notice" run -o /dev/null -f supabase/tests/rls.test.sql 2>&1 | sed "s/^psql:[^ ]* NOTICE:  //"
echo "Database rule tests passed."
