cask "opl-gateway-companion" do
  version "0.5.0"
  sha256 "feb2d460578264914eb269fd8b9af01401b1b02fb8141316a746a3d8b4acaf7c"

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
