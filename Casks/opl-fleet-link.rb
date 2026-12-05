cask "opl-fleet-link" do
  version "0.2.5"
  sha256 "9c787237209238ef6646ddb2415c650bf949b7c4ee89bc1a1cee7ed4404ed553"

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
