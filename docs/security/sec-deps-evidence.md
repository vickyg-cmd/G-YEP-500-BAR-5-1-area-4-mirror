# SEC-DEPS — Dependency scanning evidence

Feature issue: #136. Owner: vickyg-cmd.

## What we scan and how

Trivy runs on every pull request and every push to `main`. It scans three codebases separately: `server` (NestJS / Node.js), `web` (React / Node.js) and `mobile` (React Native / Node.js).

Configuration in `.github/workflows/ci.yml`, job `scan`:

| Setting | Value | Meaning |
|---|---|---|
| `scanners` | `vuln` | Known CVEs only, no misconfigurations or secrets |
| `pkg-types` | `library` | Shipped dependencies only, not build tools |
| `severity` | `CRITICAL,HIGH` | Threshold that blocks a contribution |
| `exit-code` | `1` | The job fails if any finding meets the threshold. It does not block the merge today because `main` has no required status check; the check name to require is `Dependency scan (Trivy)` |

Build-time tools and development dependencies are excluded (`pkg-types: library`) because they are not shipped with the product. This avoids false positives like the 90 findings Trivy reported on Android build tools during the Stack C spike — none of them reached the app.

## How a newly published vulnerability reaches us

1. A CVE is published and added to a vulnerability database (NVD, GitHub Advisory).
2. Trivy pulls the latest database on each CI run; there is no local cache between runs.
3. The next pull request to any of the three codebases triggers the scan.
4. If the CVE matches a library we ship at CRITICAL or HIGH severity, the job fails and the PR is blocked.
5. The team is notified through the failed check on the PR.

There is no scheduled scan outside of pull requests and pushes to `main`. A vulnerability published between two contributions would be caught on the next PR. For a tighter window, a nightly scheduled workflow could be added.

## Latest scan reports

Trivy writes its output to `trivy-server.txt`, `trivy-web.txt` and `trivy-mobile.txt` and uploads them as a single artifact named `trivy-reports` on every CI run (including failed ones). To read the latest report:

1. Go to the repository on GitHub → **Actions** → **CI** → latest run.
2. Scroll to **Artifacts** at the bottom of the run page.
3. Download `trivy-reports` and open the three `.txt` files.

## Demonstrating that the threshold blocks a contribution

To trigger a failure live during the defence:

1. Create a branch and add a known-vulnerable version of a package, for example:
   ```
   cd server && npm install lodash@4.17.4
   ```
   `lodash@4.17.4` has CVE-2021-23337 (HIGH — command injection).
2. Open a pull request. The `Dependency scan (Trivy)` job fails on the server scan.
3. Remove the package and push again. The job passes.

## Current accepted findings

None. The three scans pass clean at CRITICAL and HIGH severity as of 13/12/2026.

Findings accepted in the future must be added to `.trivyignore` following the process documented in that file. Each entry requires a second team member's approval.

## Accepted findings log

| CVE | Library | Severity | Accepted on | Expires | Reason |
|---|---|---|---|---|---|
| — | — | — | — | — | No accepted findings yet |
