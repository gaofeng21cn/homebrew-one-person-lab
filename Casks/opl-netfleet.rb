cask "opl-netfleet" do
  version "1.0.2"
  sha256 "ec91a8b634745f85843a727e6c0aad71fbff94bb2bfd51c1976a333695f20fb8"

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
