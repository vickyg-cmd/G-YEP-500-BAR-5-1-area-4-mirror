-- Gives the limited user the server connects with (area_server) its rights on
-- ONE database, the one psql is connected to, and creates the user if needed.
-- Run it once for each database, as the PostgreSQL administrator:
--
--   psql -U postgres -v DB_PASSWORD=<password> -d area -f server/database/init-db-user.sql
--   psql -U postgres -v DB_PASSWORD=<password> -d area_test -f server/database/init-db-user.sql
--
-- Running it again changes nothing: an existing user keeps its password.
-- Docker Compose runs it by itself (init-db-docker.sh).
--
-- Never commit a file with a real password.

SELECT 'CREATE USER area_server WITH PASSWORD ' || quote_literal(:'DB_PASSWORD')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'area_server') \gexec

-- Allow the user to connect and read/write data, but not change the schema.
GRANT CONNECT ON DATABASE :"DBNAME" TO area_server;
GRANT USAGE ON SCHEMA public TO area_server;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO area_server;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO area_server;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO area_server;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO area_server;

-- area_server cannot CREATE or DROP tables. Migrations run as the schema owner.
