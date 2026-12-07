cask "opl-netfleet" do
  version "0.9.75"
  sha256 "d923be4287dc9690d2fd8da83aedcabeba68c1a54fc19080d7ca5507af7f46ae"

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
