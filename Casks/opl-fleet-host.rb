cask "opl-fleet-host" do
  version "0.3.6"
  sha256 "64aef2013166ca7bafe44baea6594aaa82cb5f0363bd1bbefd65b174d6cf7a87"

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
