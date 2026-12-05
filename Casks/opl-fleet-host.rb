cask "opl-fleet-host" do
  version "0.3.1"
  sha256 "b720ac6d9e9e8e3919c0852728665441b35a620f70b7f894d54aa4f2d59d6eeb"

  url "https://github.com/gaofeng21cn/opl-fleet-host/releases/download/v#{version}/OPL-Fleet-Host.dmg"
  name "OPL Fleet Host"
  desc "Menu bar bridge for Gemini desktop control and local coding CLIs"
  homepage "https://github.com/gaofeng21cn/opl-fleet-host"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true
  depends_on macos: :ventura

  # release_truth_authority: opl-fleet-host_release
  # downstream_mirror_only: true

  app "OPL Fleet Host.app"
end
