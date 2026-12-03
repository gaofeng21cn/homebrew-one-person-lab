cask "opl-gateway-companion" do
  version "0.4.10"
  sha256 "a87686d193e983da5d25f351989dd0c41214c3fc0278ae0d4fc674300d472a68"

  url "https://github.com/gaofeng21cn/opl-gateway-companion/releases/download/v#{version}/Codex-Models.dmg"
  name "OPL Gateway Companion"
  desc "Manage API keys, model catalogs, and local AI agents"
  homepage "https://github.com/gaofeng21cn/opl-gateway-companion"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true
  depends_on macos: :sonoma

  # release_truth_authority: opl-gateway-companion_release
  # downstream_mirror_only: true
  # user_model_data_preserved_on_uninstall: true

  app "CodexModelManager.app"

  uninstall launchctl: "com.onepersonlab.codex-model-manager.sync"
end
