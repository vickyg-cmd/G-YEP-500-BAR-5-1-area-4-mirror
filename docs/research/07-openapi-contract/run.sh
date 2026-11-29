#!/bin/sh
# Experiment 07: hand-written OpenAPI decorators against the @nestjs/swagger CLI plugin (issue #76).
# Run from this folder, after `npm install` in server/: sh run.sh
# It works on a copy of server/ in a temporary folder and never changes server/.
set -eu
HERE=$(pwd)
SERVER=$(cd ../../../server && pwd)
WORK=$(mktemp -d)
trap 'kill $(cat "$WORK/pid" 2>/dev/null) 2>/dev/null || true; rm -rf "$WORK"' EXIT

copy_server() {
  rm -rf "$WORK/server"
  mkdir "$WORK/server"
  (cd "$SERVER" && tar cf - --exclude node_modules --exclude dist .) | (cd "$WORK/server" && tar xf -)
  ln -s "$SERVER/node_modules" "$WORK/server/node_modules"
}

# Builds with nest build (tsc and its plugins), starts the server, saves its description.
# $1: where to save it, $2: a free port for this variant.
fetch_built_description() {
  # tsconfig.json has "incremental": an unchanged file would not be compiled
  # again, so the plugin would not run on it. Every build starts from scratch.
  rm -rf "$WORK/server/dist" "$WORK/server"/*.tsbuildinfo
  (cd "$WORK/server" && npx nest build > /dev/null)
  # exec, so the saved process id is node's own and kill stops the server.
  (cd "$WORK/server" && PORT=$2 WEB_CLIENT_ADDRESS=http://localhost:5173 exec node dist/main.js) > "$WORK/log" 2>&1 &
  echo $! > "$WORK/pid"
  sleep 2
  curl -sf "localhost:$2/docs/openapi.json" > "$1" || { cat "$WORK/log"; exit 1; }
  kill "$(cat "$WORK/pid")"
  wait "$(cat "$WORK/pid")" 2>/dev/null || true
}

# Builds the description inside Vitest, the way the contract test sees it.
fetch_test_description() {
  cp "$HERE/describe.spec.ts" "$WORK/server/test/zz-describe.spec.ts"
  (cd "$WORK/server" && OUT="$1" npx vitest run test/zz-describe.spec.ts > /dev/null)
}

echo "A. Hand-written decorators (what server/ does)"
copy_server
fetch_built_description "$WORK/a.json" 8191

echo "B. Every @ApiProperty removed, CLI plugin on, nest build"
copy_server
node "$HERE/strip-api-property.mjs" "$WORK/server/src"
node -e '
  const fs = require("fs"); const file = process.argv[1];
  const config = JSON.parse(fs.readFileSync(file, "utf8"));
  config.compilerOptions = { ...config.compilerOptions,
    plugins: [{ name: "@nestjs/swagger", options: { classValidatorShim: true, introspectComments: true } }] };
  fs.writeFileSync(file, JSON.stringify(config, null, 2));' "$WORK/server/nest-cli.json"
fetch_built_description "$WORK/b.json" 8192

echo "B2. The same, with the plugin reading our body and response files, not only *.dto.ts"
node -e '
  const fs = require("fs"); const file = process.argv[1];
  const config = JSON.parse(fs.readFileSync(file, "utf8"));
  config.compilerOptions.plugins[0].options.dtoFileNameSuffix = [".dto.ts", "-bodies.ts", ".responses.ts", "error-response.ts"];
  fs.writeFileSync(file, JSON.stringify(config, null, 2));' "$WORK/server/nest-cli.json"
fetch_built_description "$WORK/b2.json" 8193

echo "C. The same code as B2, described inside Vitest (the contract test)"
fetch_test_description "$WORK/c.json"

echo
node "$HERE/compare.mjs" "$WORK/a.json" "$WORK/b.json" "$WORK/b2.json" "$WORK/c.json"
