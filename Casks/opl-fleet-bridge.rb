cask "opl-fleet-bridge" do
  version "1.0.14"
  sha256 "07a72cf2f0d5c257189fa0635f72c45e7d143c5c2a70808788a08d7b742a4aaa"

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
