cask "opl-fleet-host" do
  version "0.3.0"
  sha256 "95ffa176f89f4e44a12827bb882ad5be5669714dbe13799a6f8aec06dd57975c"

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
