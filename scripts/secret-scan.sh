#!/bin/sh
# Looks for secrets in the Git history of the current branch, with gitleaks.
# Usage: ./scripts/secret-scan.sh [path of a repository]
# Exit code 0: nothing found. 1: a possible secret, or the scan could not run.
set -eu

repository=$(cd "${1:-$(dirname "$0")/..}" && pwd)

# The version is fixed, so everyone and the CI get the same result.
# The scanner has no network and can only read the repository.
# --redact keeps a found secret out of the output, and so out of the CI logs.
status=0
output=$(docker run --rm --network none -v "$repository:/repo:ro" \
  ghcr.io/gitleaks/gitleaks:v8.28.0 \
  git /repo --log-opts=HEAD --redact --no-banner 2>&1) || status=$?
printf '%s\n' "$output"

# When gitleaks cannot read the history (for example a folder Docker cannot
# see), it prints an error, then "0 commits scanned" and "no leaks found", and
# exits 0. Nothing was checked, so the scan fails.
if printf '%s\n' "$output" | grep -q '[^0-9]0 commits scanned'; then
  echo "secret-scan: no commit was read, so nothing was checked" >&2
  exit 1
fi
exit "$status"
