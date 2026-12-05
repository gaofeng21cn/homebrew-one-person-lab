# One Person Lab Homebrew Tap

本仓是 OPL Base Formula、OPL App Casks 与六个独立工具 Cask 的下游分发索引，不拥有 Framework、App、独立工具或 Package release truth。

- 只允许 `Formula/opl.rb`、`Casks/one-person-lab*.rb`、`Casks/opl-gateway-companion.rb`、`Casks/opl-fleet-agent.rb`、`Casks/opl-fleet-host.rb`、`Casks/opl-netfleet.rb`、`Casks/opl-fleet-link.rb` 和 `Casks/photo-steward.rb`；不得新增 MAS、MAG、RCA、OMA、BookForge、ScholarSkills 或 Flow 的独立 Formula/Cask。
- Stable App Formula/Cask 及各独立工具 Cask 分别由各自 workflow 从 owner release inputs 生成；不要手工改写版本、URL、checksum 或发布 receipt。
- `cask_renames.json` 将 `opl-codex-model-manager`、`opl-codex-models` 迁移到 `opl-gateway-companion`，并将 `opl-gemini-companion` 迁移到 `opl-fleet-host`；不发布重复 Cask。
- OPL NetFleet 仅支持 Apple silicon，livecheck 读取 `macos-stable/appcast.xml`；未指定 `--release-tag` 时由 appcast 的 `sparkle:shortVersionString` 定位版本化 DMG。
- Nightly 同步只写 Nightly；Stable/Full 诊断不得变成旁路发布。
- 默认验证运行 `node test/downstream-boundary.test.mjs`、相关 distribution tests 和 `git diff --check`；正式发布还须通过 workflow 中的 `brew style/audit` 与远端 tag/main readback。
