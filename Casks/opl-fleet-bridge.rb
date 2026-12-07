cask "opl-fleet-bridge" do
  version "1.0.1"
  sha256 "f0a1d74fe0b20e77580ab923b6c1f18fb8ca3536e12ab6b69d9cdd20e1dc3574"

  url "https://github.com/gaofeng21cn/opl-fleet-bridge/releases/download/v#{version}/OPL-Fleet-Bridge.dmg"
  name "OPL Fleet Bridge"
  desc "Unified menu bar companion for local AI fuel, OPL Link, Gateway, and Fleet compute"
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
