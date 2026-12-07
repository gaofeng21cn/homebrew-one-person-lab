cask "opl-fleet-bridge" do
  version "1.0.7"
  sha256 "aeddfba46928af02d826c886115238a36f0c2643b234d22f2f30dfb2154ab3e9"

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
end
