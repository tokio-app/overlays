---
paths:
  - "scripts/release.js"
  - "scripts/release-notes/**"
  - ".github/workflows/**"
---

# Releases and the catalog

`README.md` has the release steps and every catalog field.

## The release

- One `v<version>` tag (root `package.json`) attaches only the overlays that are new or whose `info.yaml` version changed since the latest published release. Every release carries the full `overlays.json`, which points each overlay at the release holding its current zip.
- The base catalog is the latest release's `overlays.json`. Its URL needs no API call and has no rate limit. `latest` skips prereleases (`-` in the version).
- An entry is reused when the base has the same version, at its top level or in `versions`, from another release. A rerun of a release whose catalog is already published rebuilds what that release holds.
- Zips use a fixed date and sorted entries, so the same files give the same sha256, on Windows and Linux alike. `release:build` compares an unchanged version's zip with the catalog's hash to tell its build changed, so upgrading fflate or changing the zip options makes every overlay look changed.
- `--release` (the workflow) fails when nothing changed or the base can't be read. Without it, both are only logged, so CI passes with no overlays.
- GitHub allows 1,000 assets per release (a zip and a preview per overlay). `release:build` fails above that; release fewer overlays per tag.
- After a release that isn't a prerelease, the workflow sends a `repository_dispatch` (`release`) to `tokio-app/website`, which rebuilds its Overlays page. That needs the `WEBSITE_DISPATCH_TOKEN` secret (Contents read and write there); without it the step only warns.

## The catalog

- Tokio and the website depend on the asset names (`<id>.zip`, `<id>.png`, `overlays.json`) and on the catalog's fields (`CatalogSchema` in `scripts/release.js`).
- Adding a field is fine. Renaming or removing one needs a new `CATALOG_SCHEMA`, and Tokio and the website must handle both.
- `platforms` is optional, since catalogs published before it have none. A missing one means every platform.
- `versions` holds the versions that need a newer Tokio, newest first, each with its `tokio`. `loadBase` must parse it, or the next release drops them. `prune()` keeps a version only while every newer one needs a higher Tokio.
- `compareVersions` is a copy of Tokio's (`tokio/src/common/util/index.ts`), which picks the version a build runs. Keep the two identical.
- Tokio (`tokio/src/main/services/overlay/common/catalog.ts`) reads schema 1 and checks each zip's size and SHA-256. It downloads zips and previews only from `https://github.com/tokio-app/overlays/releases/download/`, and drops entries whose id isn't kebab-case or is taken (`AGENTS.md`, Overlays).
