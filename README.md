<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/homebrew-opl-logo-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="assets/branding/homebrew-opl-logo.webp" />
    <img src="assets/branding/homebrew-opl-logo.webp" alt="One Person Lab Homebrew Tap logo" width="132" decoding="async" />
  </picture>
</p>

<p align="center"><strong>English</strong> | <a href="./README.zh-CN.md">中文</a></p>

<h1 align="center">One Person Lab Homebrew Tap</h1>

Install OPL Base, One Person Lab App, and the independent OPL utility Casks
from their owner-published releases. This repository is a downstream index;
[distribution architecture](docs/distribution.md) owns the maintainer boundary.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/homebrew-opl-overview-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="assets/branding/homebrew-opl-overview.webp" />
    <img src="assets/branding/homebrew-opl-overview.webp" alt="One Person Lab Homebrew Tap distribution overview" width="100%" decoding="async" loading="lazy" />
  </picture>
</p>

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

> **Large download tip (`one-person-lab-full`, ~1 GB)**: Homebrew's single-stream `curl` may stall or fail with `curl: (18) Transferred a partial file` on large GitHub Release assets. You can download the identical SHA-256 DMG from [medopl.com/#clients](https://medopl.com/#clients) (automatically routed to `dl.medopl.cn` in mainland China and `dl.medopl.com` elsewhere), or pre-fetch it into Homebrew's cache with `aria2c` before installing (Homebrew still enforces the exact Cask SHA-256):
>
> ```bash
> CACHE="$(brew --cache --cask gaofeng21cn/one-person-lab/one-person-lab-full)"
> # Mainland China: https://dl.medopl.cn/app-releases/v<version>/One-Person-Lab-Full-<version>-mac-arm64.dmg
> # Global / fallback: https://dl.medopl.com/app-releases/v<version>/One-Person-Lab-Full-<version>-mac-arm64.dmg
> URL="https://dl.medopl.com/app-releases/v<version>/One-Person-Lab-Full-<version>-mac-arm64.dmg"
> aria2c -c -x 8 -s 8 -d "$(dirname "$CACHE")" -o "$(basename "$CACHE")" "$URL"
> brew install --cask gaofeng21cn/one-person-lab/one-person-lab-full
> ```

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
brew install --cask opl-fleet-bridge
open -a "OPL Fleet Bridge"
brew install --cask opl-netfleet
open -a "OPL NetFleet"
brew install --cask photo-steward
open -a "Photo Steward"
```

OPL Fleet Bridge requires macOS Sonoma or later. It brings local AI fuel, OPL
Link, Gateway, and Fleet compute into one menu bar app. Homebrew resolves the
former Fleet Agent, Fleet Host, Fleet Link, and Gateway Companion tokens and
their older aliases directly to `opl-fleet-bridge`.

When a One Person Lab release bundles Fleet Bridge, the App configures it on
first launch. Use the standalone Cask for an independent installation.
OPL NetFleet requires Apple silicon.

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
