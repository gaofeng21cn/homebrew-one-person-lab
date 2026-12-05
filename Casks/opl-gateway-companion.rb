cask "opl-gateway-companion" do
  version "0.5.6"
  sha256 "b90c5774c735f0b900fa12f3f3526f2a7c0dd45a460182b14b9bb5542b99adf4"

  url "https://github.com/gaofeng21cn/opl-gateway-companion/releases/download/v#{version}/OPL-Gateway-Companion.dmg"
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

  app "OPL Gateway Companion.app"

  uninstall launchctl: "com.onepersonlab.codex-model-manager.sync"
end
