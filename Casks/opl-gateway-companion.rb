cask "opl-gateway-companion" do
  version "0.5.1"
  sha256 "8c1e279c0ff921bbad25e9f1fbfe41e6431ecfb2f5e2fc09e368ed5853f39c4e"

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
