cask "opl-fleet-link" do
  version "0.3.2"
  sha256 "48d03ebc45dd737fa4c4290f8d128ccbdce638ed1871527db2deed83e6b8e92c"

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
