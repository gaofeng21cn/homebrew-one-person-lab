cask "opl-fleet-link" do
  version "0.3.0"
  sha256 "975b6aae07dc8a596c7d6c6c208bcc5db296d9c5d7787b254c46249ed1ea5033"

  url "https://github.com/gaofeng21cn/opl-fleet-link/releases/download/v#{version}/OPL-Fleet-Link.dmg"
  name "OPL Fleet Link"
  desc "Menu bar companion for mobile encrypted access to local AI sessions"
  homepage "https://github.com/gaofeng21cn/opl-fleet-link"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true
  depends_on macos: :ventura

  # release_truth_authority: opl-fleet-link_release
  # downstream_mirror_only: true

  app "OPL Fleet Link.app"
end
