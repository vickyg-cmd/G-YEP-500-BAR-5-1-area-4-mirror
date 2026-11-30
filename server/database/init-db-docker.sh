#!/bin/bash
# Runs automatically when the postgres container starts for the first time.
# Creates the limited server user (area_server) inside the already-created database.
set -e

psql -v ON_ERROR_STOP=1 -v pw="$DB_PASSWORD" --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<-EOSQL
  CREATE USER area_server WITH PASSWORD :'pw';
  GRANT CONNECT ON DATABASE $POSTGRES_DB TO area_server;
  GRANT USAGE ON SCHEMA public TO area_server;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO area_server;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO area_server;
  GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO area_server;
  ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO area_server;
EOSQL
