# Server

NestJS application server. The web client goes in `web/` and the mobile client in `mobile/`, next to this folder.

## Run

Copy `../.env.example` to `../.env`, then from `server/`:

```sh
npm install
npm run build
node --env-file=../.env dist/main.js
curl localhost:8080/ping    # {"status":"ok"}
```

## Accounts

| Route | Needs a session | Answers |
|---|---|---|
| `POST /auth/register` `{ "email", "password" }` | no | `201 { id, email }`, or `400` (email already used, invalid email, password shorter than 8 or longer than 128 characters, unknown field) |
| `POST /auth/login` `{ "email", "password" }` | no | `200 { token, expiresAt }`, or `401 Invalid email or password` |
| `GET /auth/me` | yes | `200 { id, email }` |
| `POST /auth/logout` | yes | `204`: this token stops working, the other devices stay logged in |

A session is sent as `Authorization: Bearer <token>` and lasts 7 days. Every route needs one unless it is marked `@PublicRoute()`, so a new route is protected by default. Passwords are hashed with argon2id ([research 01](../docs/research/01-password-hashing.md)), and only the SHA-256 of each token is stored ([research 02](../docs/research/02-session-token.md)).

Users and sessions are kept in memory until the database (#56) is merged: they are lost when the server stops.

```sh
curl -i -X POST localhost:8080/auth/register -H 'Content-Type: application/json' \
  -d '{"email":"ana@example.com","password":"correct horse battery staple"}'
TOKEN=$(curl -s -X POST localhost:8080/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"ana@example.com","password":"correct horse battery staple"}' | node -p 'JSON.parse(require("fs").readFileSync(0)).token')
curl -i localhost:8080/auth/me                                   # 401
curl -i localhost:8080/auth/me -H "Authorization: Bearer $TOKEN"  # 200
```

## Check

```sh
npm run lint
npm test
npm run build
```

## Docker

```sh
docker build -t area-server .
docker run --rm -p 8080:8080 -e PORT=8080 -e WEB_CLIENT_ADDRESS=http://localhost:5173 area-server
```
