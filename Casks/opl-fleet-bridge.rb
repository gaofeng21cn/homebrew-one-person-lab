cask "opl-fleet-bridge" do
  version "1.0.15"
  sha256 "11e1440e82a0c475f02b9d639120b07efb57fe2f792f835e596a463ee6b80ab5"

  url "https://github.com/gaofeng21cn/opl-fleet-bridge/releases/download/v#{version}/OPL-Fleet-Bridge.dmg"
  name "OPL Fleet Bridge"
  desc "Unified menu bar companion for AI fuel, OPL Link, Gateway & Fleet compute"
  homepage "https://github.com/gaofeng21cn/opl-fleet-bridge"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true
  depends_on macos: :sonoma

  # release_truth_authority: opl-fleet-bridge_release
  # downstream_mirror_only: true

  app "OPL Fleet Bridge.app"

  zap trash: [
    "~/.local/state/opl-fleet",
    "~/Library/Application Support/OPL Fleet Agent",
    "~/Library/Application Support/OPL/config/opl-fleet-bridge",
    "~/Library/Application Support/OPL/data/opl-fleet-bridge",
    "~/Library/Application Support/OPL/state/opl-fleet-bridge",
    "~/Library/Caches/com.onepersonlab.opl-fleet-bridge",
    "~/Library/Caches/io.github.gaofeng21cn.opl-fleet-agent",
    "~/Library/Caches/io.github.gaofeng21cn.opl-fleet-bridge",
    "~/Library/Logs/OPL/opl-fleet-bridge",
    "~/Library/Preferences/com.onepersonlab.codex-model-manager.plist",
    "~/Library/Preferences/com.onepersonlab.link-host.plist",
    "~/Library/Preferences/io.github.gaofeng21cn.opl-fleet-agent.plist",
    "~/Library/Preferences/io.github.gaofeng21cn.opl-fleet-bridge.plist",
  ]
end
