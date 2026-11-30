-- Creates the limited database user the server connects with.
-- Run once as the PostgreSQL administrator, AFTER creating the database:
--
--   psql -U postgres -c "CREATE DATABASE area;"
--   psql -U postgres -v DB_PASSWORD=<password> -d area -f server/database/init-db-user.sql
--
-- The -v flag passes the password as a psql variable so it never appears
-- in the shell history. Never commit a file with a real password.

CREATE USER area_server WITH PASSWORD :'DB_PASSWORD';

-- Allow the user to connect and read/write data, but not change the schema.
GRANT CONNECT ON DATABASE area TO area_server;
GRANT USAGE ON SCHEMA public TO area_server;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO area_server;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO area_server;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO area_server;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO area_server;

-- area_server cannot CREATE or DROP tables. Migrations run as the schema owner.
