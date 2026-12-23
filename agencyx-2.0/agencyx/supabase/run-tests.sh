#!/usr/bin/env bash
# Testa migrations + RLS em um PostgreSQL local descartável (não toca no seu Supabase).
# Uso: ./run-tests.sh   (precisa de psql e de um Postgres acessível; ajuste PSQL se necessário)
set -euo pipefail
cd "$(dirname "$0")"
PSQL=${PSQL:-"psql -q -v ON_ERROR_STOP=1"}
DB=${TEST_DB:-agencyx_test}
$PSQL -d postgres -c "drop database if exists $DB" -c "create database $DB"
for f in tests/00_supabase_stub.sql migrations/*.sql tests/10_rls_tests.sql tests/20_products_tests.sql; do
  echo "== $f"; $PSQL -d "$DB" -f "$f"
done
