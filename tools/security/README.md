# Daisly dependency checks

Run `pnpm install --frozen-lockfile` using the package manager and Node version in
package.json, then `pnpm run test:dependencies`. The tests use local fixtures,
a simulated Telegram endpoint and a DOM environment. No live accounts are needed.

Run `bash tools/security/scan.sh` from the repository root with jq and Trivy
installed. The workflow pins the scanner and verifies its checksum. Trivy
downloads the vulnerability database and checks pnpm-lock.yaml locally,
including development dependencies. The report lists all severities. High and
critical findings, a failed scan, an empty graph, or reintroducing request,
elliptic or quill block publication. Fix the introducing package, regenerate
the lockfile and rerun the checks before publishing.

The default branch schedules checks for both main and coolify/images every
Monday at 05:17 UTC. Dependabot proposes weekly npm and GitHub Actions updates
for both branches. Review major updates separately. A merge to coolify/images
also starts the staging image workflow.

## Compatibility notes

- Polotno imports Quill by name. Its scoped alias resolves to quill-next.
  Verify formatted text and HTML export when changing this alias.
- The Solana Torus adapter declares crypto-browserify but does not import it.
  The scoped removal and the WalletConnect and Torus updates keep elliptic
  out of the graph. Recheck adapter imports when upgrading the wallet packages.
- The Telegram client uses fetch and explicit InputFile streams. Keep local
  path validation before opening files and leave remote URLs to Telegram.
- Keep the existing DOM adapter and URL decoder patches until the consumers
  support the updated interfaces. Exercise a repeated frozen install when
  updating pnpm. Drop overrides when the upstream ranges allow safe versions.
