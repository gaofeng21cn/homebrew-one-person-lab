cask "opl-fleet-host" do
  version "0.3.7"
  sha256 "5a5d8467d6c9eeafb51faa48a551ff119237de9b831fa1644b318cc5411887d8"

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
