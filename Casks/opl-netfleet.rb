cask "opl-netfleet" do
  version "0.9.70"
  sha256 "2e9a7f4726480b282b4da9745910d001317676acc856f7d5f40f1361a366f79a"

  url "https://github.com/gaofeng21cn/opl-netfleet/releases/download/v#{version}/OPL-NetFleet-macos-arm64.dmg"
  name "OPL NetFleet"
  desc "Unified proxy and service-card routing control plane"
  homepage "https://github.com/gaofeng21cn/opl-netfleet"

  livecheck do
    url "https://github.com/gaofeng21cn/opl-netfleet/releases/download/macos-stable/appcast.xml"
    strategy :sparkle, &:short_version
  end

  auto_updates true
  depends_on arch: :arm64
  depends_on macos: :ventura

  # release_truth_authority: opl-netfleet_release
  # downstream_mirror_only: true

  app "OPL NetFleet.app"
end
