-- Creates the limited database user the server connects with.
-- Run once as the PostgreSQL administrator before starting the server.
--
-- Usage:
--   psql -U postgres -f server/database/init-db-user.sql
--
-- Set the password via the DB_PASSWORD environment variable before running,
-- or replace :'DB_PASSWORD' with the actual password in a local copy.
-- Never commit a file with a real password.

CREATE USER area_server WITH PASSWORD :'DB_PASSWORD';

-- Allow the user to connect to the application database
GRANT CONNECT ON DATABASE area TO area_server;

-- Allow read and write on all current and future tables
GRANT USAGE ON SCHEMA public TO area_server;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO area_server;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO area_server;

-- Allow use of sequences (needed for auto-generated IDs)
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO area_server;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO area_server;

-- The user cannot create or drop tables, alter the schema, or access other databases.
