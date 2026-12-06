cask "opl-fleet-link" do
  version "0.3.4"
  sha256 "a797d6fe80547a88a403ab4f206754f2d34f496ebbcef1366521dd9bb67281bd"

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
