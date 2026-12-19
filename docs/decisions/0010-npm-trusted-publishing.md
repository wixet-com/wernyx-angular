# 0010 — Publish Angular packages from GitHub Actions

- **Status:** Accepted
- **Date:** 2026-12-19
- **Affected:** `.github/workflows/ci.yml`, [release instructions](../development.md#release-to-npm)

## Context

The four Angular packages are public on npm and share one release version. Wernyx-starter installs exact versions, so a release must have a version a consumer can choose and a changelog entry it can review.

## Decision

Publish stable versions from `main` after the library checks and reference frontend checks pass. Use the version in the root manifest and require every package manifest to match it. Check npm before publishing so retries can finish a partial release. Authenticate via an npm Trusted Publisher scoped to this repository's CI workflow.

Git tags would add a separate action to release a version that is already declared in the manifests. Using a version generated from every commit would make regular pushes into public releases. An npm token stored in GitHub would require managing its lifetime and access separately.

## Consequences

The release author chooses the version and updates the changelog. Each package needs a one-time npm Trusted Publisher setup. The four registry writes happen separately, so a retry may be needed after a partial release.
