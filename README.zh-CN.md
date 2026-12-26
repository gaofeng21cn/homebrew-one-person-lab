<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/homebrew-opl-logo-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="assets/branding/homebrew-opl-logo.webp" />
    <img src="assets/branding/homebrew-opl-logo.webp" alt="One Person Lab Homebrew Tap 标志" width="132" decoding="async" />
  </picture>
</p>

<p align="center"><a href="./README.md">English</a> | <strong>中文</strong></p>

<h1 align="center">One Person Lab Homebrew Tap</h1>

从各上游主仓签发的正式发行版安装 **OPL Base**、**One Person Lab App** 以及独立的 OPL macOS 工具 Cask。本仓库是下游分发索引，职责边界详见 [分发架构说明](docs/distribution.md)。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/branding/homebrew-opl-overview-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="assets/branding/homebrew-opl-overview.webp" />
    <img src="assets/branding/homebrew-opl-overview.webp" alt="One Person Lab Homebrew Tap 分发总览" width="100%" decoding="async" loading="lazy" />
  </picture>
</p>

## 安装

```bash
brew tap gaofeng21cn/one-person-lab
brew install --cask one-person-lab
open -a "One Person Lab"
```

按需选择一种桌面应用载体：

| Cask | 安装方式与适用场景 |
| --- | --- |
| `one-person-lab` | 稳定版标准桌面应用，并自动依赖安装 `opl` Base Formula |
| `one-person-lab-full` | 内置完整 Base 运行时的首装一体包（Full DMG），无需额外安装第二个 Formula |

> **大包下载加速提示（`one-person-lab-full`，约 1 GB）**：Homebrew 默认使用单流 `curl` 拉取 GitHub Release，弱网下可能慢速或触发 `curl: (18) Transferred a partial file`。可直接前往 [medopl.com/#clients](https://medopl.com/#clients)（国内自动分流至 `dl.medopl.cn` 广州 200M 边缘镜像，海外走 `dl.medopl.com`，字节级 SHA-256 一致）下载，或先用 `aria2c` 多线程预拉取至 Homebrew 缓存后再执行安装（Homebrew 仍会强制校验 Cask SHA-256）：
>
> ```bash
> CACHE="$(brew --cache --cask gaofeng21cn/one-person-lab/one-person-lab-full)"
> # 国内直连可用：https://dl.medopl.cn/app-releases/v<version>/One-Person-Lab-Full-<version>-mac-arm64.dmg
> # 海外或兜底可用：https://dl.medopl.com/app-releases/v<version>/One-Person-Lab-Full-<version>-mac-arm64.dmg
> URL="https://dl.medopl.cn/app-releases/v<version>/One-Person-Lab-Full-<version>-mac-arm64.dmg"
> aria2c -c -x 8 -s 8 -d "$(dirname "$CACHE")" -o "$(basename "$CACHE")" "$URL"
> brew install --cask gaofeng21cn/one-person-lab/one-person-lab-full
> ```

若仅需无头（Headless）命令行与守护进程底座：

```bash
brew install opl
opl daemon start --json
opl doctor --json
```

`opl` Formula 仅安装 Framework CLI（`opl`）、后台守护进程（`opld`）及运行时生产依赖，不包含桌面端或 OPL 领域软件包；领域软件包请统一通过 `opl pack` 管理。

独立实用工具不依赖 `opl` Formula，可单独安装：

```bash
brew install --cask opl-fleet-bridge
open -a "OPL Fleet Bridge"
brew install --cask opl-netfleet
open -a "OPL NetFleet"
brew install --cask photo-steward
open -a "Photo Steward"
```

- **OPL Fleet Bridge**（需 macOS Sonoma 及以上）：将本机 AI 燃料监测、OPL Link、模型网关与多机舰队算力整合为单一菜单栏应用；原 `opl-fleet-agent`、`opl-fleet-host`、`opl-fleet-link` 与 `opl-gateway-companion` 等旧标识均自动平滑解析至 `opl-fleet-bridge`。
- **OPL NetFleet**（需 Apple Silicon）：跨平台声明式网络与业务卡片分流客户端。
- **Photo Steward**：受控的 iCloud Photos 至 NAS 照片镜像协调器。

## 更新

```bash
brew update
brew upgrade --cask one-person-lab
```

若安装了其他变体或独立工具，将命令中的 token 替换为对应名称即可。由 Homebrew 管理的 Base 始终沿用 Homebrew 通道升级，桌面应用不会重复创建第二套活跃 Framework 载体。

## 维护边界与许可

[分发架构说明](docs/distribution.md) 定义了上游发布输入、写入权限、自动校验与故障路由规则。本仓库遵循 [Apache-2.0](LICENSE) 许可证。
