#!/usr/bin/env bash
# Scan the resolved production and development graph, without uploading it.
set -euo pipefail
report=$(mktemp)
trap 'rm -f "$report"' EXIT

trivy fs --scanners vuln --include-dev-deps --offline-scan --skip-version-check \
  --list-all-pkgs --format json --output "$report" pnpm-lock.yaml

# A missing or unreadable lockfile must never count as a clean scan.
jq -e 'any(.Results[]; .Type == "pnpm" and (.Packages | length > 0))' "$report" >/dev/null || {
  echo "No pnpm package graph was scanned" >&2
  exit 1
}
jq -r '.Results[] | "Scanned \(.Packages | length) packages in \(.Target)",
  (.Vulnerabilities[]? | [.Severity, .PkgName, .InstalledVersion, .VulnerabilityID,
    (.FixedVersion // "no published fix")] | @tsv)' "$report"

jq -e 'all(.Results[].Vulnerabilities[]?; .Severity != "HIGH" and .Severity != "CRITICAL")' "$report" >/dev/null || {
  echo "High or critical vulnerabilities block publication" >&2
  exit 1
}
# These unmaintained or affected implementations must not return transitively.
jq -er '[.Results[].Packages[] | select(.Name == "request" or .Name == "elliptic" or .Name == "quill") | .Name] |
  if length > 0 then error("Review reintroduced dependencies: " + (unique | join(", "))) else true end' "$report" >/dev/null
