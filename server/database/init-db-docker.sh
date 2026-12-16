#!/bin/bash
# Runs automatically when the postgres container starts for the first time.
# Creates the test database, and the limited server user (area_server) with its
# rights on both databases. It can run again, for a volume made before this:
#
#   docker compose up -d db
#   docker compose exec db bash /docker-entrypoint-initdb.d/01-init-db-user.sh
set -e

psql -v ON_ERROR_STOP=1 -v name="$TEST_DB_NAME" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-'EOSQL'
  SELECT format('CREATE DATABASE %I', :'name')
  WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = :'name') \gexec
EOSQL

for database in "$POSTGRES_DB" "$TEST_DB_NAME"; do
  psql -v ON_ERROR_STOP=1 -v DB_PASSWORD="$DB_PASSWORD" --username "$POSTGRES_USER" --dbname "$database" -f /area/init-db-user.sql
done
