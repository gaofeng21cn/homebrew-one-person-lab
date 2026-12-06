<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/homebrew-opl-logo-dark.png" />
    <source media="(prefers-color-scheme: light)" srcset="assets/branding/homebrew-opl-logo.png" />
    <img src="assets/branding/homebrew-opl-logo.png" alt="One Person Lab Homebrew Tap logo" width="132" />
  </picture>
</p>

# One Person Lab Homebrew Tap

Install OPL Base, One Person Lab App, and the independent OPL utility Casks
from their owner-published releases. This repository is a downstream index;
[distribution architecture](docs/distribution.md) owns the maintainer boundary.

## Install

```bash
brew tap gaofeng21cn/one-person-lab
brew install --cask one-person-lab
open -a "One Person Lab"
```

Choose one App variant:

| Cask | Installation |
| --- | --- |
| `one-person-lab` | Stable Standard App plus the `opl` Base Formula |
| `one-person-lab-full` | Explicit Stable first-install Full DMG with embedded Base; no second Formula |

For a headless Base installation:

```bash
brew install opl
opl daemon start --json
opl doctor --json
```

The Formula installs the Framework CLI (`opl`), daemon (`opld`), runtime, and
production dependencies, not the desktop App or OPL Packages. Verify readiness
and manage Packages through `opl pack`. App first launch uses the same Framework
reconcile contract; follow its setup or repair prompt when required.

Independent utilities do not depend on the `opl` Formula:

```bash
brew install --cask opl-fleet-agent
open -a "OPL Fleet Agent"
brew install --cask opl-gateway-companion
open -a "OPL Gateway Companion"
brew install --cask opl-fleet-host
open -a "OPL Fleet Host"
brew install --cask opl-netfleet
open -a "OPL NetFleet"
brew install --cask opl-fleet-link
open -a "OPL Fleet Link"
brew install --cask photo-steward
open -a "Photo Steward"
```

This tap currently offers Fleet Agent, Fleet Link, Fleet Host, and Gateway
Companion under their individual Cask tokens. The standalone Fleet Bridge DMG
is available from the [OPL Fleet Bridge releases](https://github.com/gaofeng21cn/opl-fleet-bridge/releases/latest).

OPL NetFleet requires Apple silicon. `opl-gemini-companion` migrates to
`opl-fleet-host`, the former Gateway Companion tokens migrate to
`opl-gateway-companion`, and `opl-link` migrates to `opl-fleet-link`. The `opl-fleet-link` Cask delivers the signed and notarized
computer-side companion (`OPL Fleet Link.app`) pairing with `opl-link` on mobile
and Web.

## Update

```bash
brew update
brew upgrade --cask one-person-lab
```

Use the installed cask token for another variant or utility. A Homebrew-owned
Base remains on the Homebrew update channel; the App must not create another
active Framework carrier.

## Maintain

[Distribution architecture](docs/distribution.md) explains release inputs,
writer ownership, validation, and failure routing. Update this README when
installation changes; update that document when distribution contracts change.
Keep retired procedures in Git history and repair links when retiring a page.
Neither document owns upstream release status or duplicates a version inventory.

## License

[Apache-2.0](LICENSE).
