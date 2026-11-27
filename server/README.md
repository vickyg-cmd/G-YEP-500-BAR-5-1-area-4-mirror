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
