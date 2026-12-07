# Distribution Architecture

This document owns the Tap's maintainer contract. User installation belongs to
[README](../README.md); upstream source, artifacts, releases, and runtime state
remain with their product owners.

## Product Boundaries

The only Formula is `Formula/opl.rb`. It builds the `opl` CLI, `opld` daemon, and
production dependencies on Node 24 directly from the pinned
OPL Framework GitHub source archive rather than npm, matching its digest-verified
Framework OCI artifact provenance. Formula installation does not initialize a
workspace or run Package lifecycle operations.

Standard (`one-person-lab`), Nightly (`one-person-lab-nightly`), and the independent
utility Casks declare `auto_updates true` for Sparkle 2 Ed25519
in-app updates. Standard and eligible Nightly App casks depend on Formula `opl`,
whereas `one-person-lab-full` embeds the Base runtime inside the App bundle without
depending on Formula `opl`. App first launch performs Framework reconciliation. Direct
DMG installation may use an App-managed Framework root when no system Formula
exists, but only one compatible carrier may be active. Homebrew does not version
or mutate Package payloads carried inside Full; installed Package lifecycle remains
Framework-owned.

The three independent utility Casks are `opl-fleet-bridge`, `opl-netfleet`, and
`photo-steward`. Each owner publishes its signed, notarized DMG, checksum,
version, and metadata; the Tap verifies those exact bytes. OPL NetFleet is
Apple-silicon-only and tracks the `macos-stable` appcast. None of these Casks
depends on Formula `opl`.

Homebrew resolves the retired Fleet components and their earlier tokens directly
to `opl-fleet-bridge` through [`cask_renames.json`](../cask_renames.json).
When a Standard or Full release bundles Fleet Bridge, the App configures it on
first launch. The standalone Cask mirrors the separate Fleet Bridge DMG.

The Tap does not publish Package-specific Formulae or Casks. Allowed product
identities and dependencies are enforced by the actual distribution scripts,
casks, workflows, and boundary tests.

## Writer Ownership

| Surface | Writer | Inputs |
| --- | --- | --- |
| Framework Formula | `sync-framework-artifact.yml` | Immutable Framework OCI artifact digest |
| Standard cask | App protected Homebrew follower | Published Standard App artifact and exact Cask CAS |
| Full cask | App protected `append_full` publisher | Qualified Full DMG and embedded Base bytes |
| Nightly cask | App protected `release-nightly-followups.yml` | Eligible immutable App Nightly prerelease |
| OPL Fleet Bridge cask | `sync-dmg-cask-release.yml` (`opl-fleet-bridge`) | Published Fleet Bridge DMG and its GitHub asset digest |
| OPL NetFleet cask | `sync-dmg-cask-release.yml` (`opl-netfleet`) | `macos-stable` appcast version and exact versioned release |
| Photo Steward cask | `sync-dmg-cask-release.yml` (`photo-steward`) | Exact Photo Steward release |

Tap workflows serialize writes with `opl-homebrew-tap-write`. Framework Formula
and App Casks advance independently; neither requires the other to advance. Full is an
App-owned additive publication; this repository validates and indexes it,
without another Full publisher. Nightly cask recovery and writes belong to the App
protected `release-nightly-followups.yml` path, so the Tap never has a second Nightly
writer to overwrite.

## Immutable Evidence

Formula generation reads the independent Framework OCI artifact by digest. Its
version, source commit and source layer identify Framework alone. The generator
hashes the pinned GitHub source archive used by Homebrew and builds the CLI from
that source. App and Package versions are not inputs. App Casks use the App
owner's publication follower independently.

Casks mirror exact owner-published asset names, URLs, and digests. Product
versioning belongs to those releases; the Tap does not rewrite versions or
manufacture assets to match a local naming convention. App release numbers use
`YY.M.D`; Nightly uses `YY.M.D-nightly` with same-day `.r1` through `.r9`
rebuilds. For OPL NetFleet, a sync without `--release-tag` reads the
`macos-stable` appcast, resolves `sparkle:shortVersionString` to the versioned
`vX.Y.Z` release, and verifies that release's DMG and checksum. For Fleet Bridge,
the sync verifies the downloaded DMG against the SHA-256 in GitHub asset
metadata. CI run identity
belongs to release evidence.

## Validation And Failure Routing

Run the source boundary and affected distribution tests before committing:

```bash
node test/downstream-boundary.test.mjs
node test/stable-distribution.test.mjs
node test/dmg-cask-sync.test.mjs
git diff --check
```

Formal publication additionally runs the workflow's Homebrew style/audit and
remote commit/tag readback. Local tests alone do not prove an upstream release,
installed App, successful publication, or current remote cask.

Formula version, source head, or archive checksum failures route to Framework.
App tag, asset, digest, promotion, and notarization failures route to App.
OPL Fleet Bridge, OPL NetFleet, and Photo Steward failures route to their respective release
owners. Preserve that ownership when diagnosing transport failures; do not add
Tap-local readiness or release-currentness state.

## Document Lifecycle

Maintain this contract in place alongside the affected workflow or generator.
Keep user commands in the README and implementation details here. Transfer
unique active constraints before removing a superseded section; Git history
retains completed migrations. Validate mechanics and actual implementation,
not prescribed prose, headings, or Markdown snapshots.
