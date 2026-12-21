cask "opl-fleet-bridge" do
  version "1.2.8"
  sha256 "1df827d9b0798bd4e530a7446741b93b02430553f46e0ef71eacdf77602d9b31"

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
    "~/Library/Application Support/CodexModelManager",
    "~/Library/Application Support/OPL Fleet Agent",
    "~/Library/Application Support/OPL/config/opl-fleet-bridge",
    "~/Library/Application Support/OPL/data/opl-fleet-bridge",
    "~/Library/Application Support/OPL/state/opl-fleet-bridge",
    "~/Library/Caches/com.onepersonlab.opl-fleet-bridge",
    "~/Library/Caches/io.github.gaofeng21cn.opl-fleet-agent",
    "~/Library/Caches/io.github.gaofeng21cn.opl-fleet-bridge",
    "~/Library/LaunchAgents/com.onepersonlab.codex-model-manager.sync.plist",
    "~/Library/LaunchAgents/io.github.gaofeng21cn.opl-fleet-bridge.guardian.plist",
    "~/Library/Logs/OPL/opl-fleet-bridge",
    "~/Library/Preferences/com.onepersonlab.codex-model-manager.plist",
    "~/Library/Preferences/com.onepersonlab.link-host.plist",
    "~/Library/Preferences/io.github.gaofeng21cn.opl-fleet-agent.plist",
    "~/Library/Preferences/io.github.gaofeng21cn.opl-fleet-bridge.plist",
  ]
end
