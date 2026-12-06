cask "photo-steward" do
  version "0.4.21"
  sha256 "345998a7b138e160d31ca769931b1dac48ee9226d67f47d40c10f2a30315b1e6"

  url "https://github.com/gaofeng21cn/photo-steward/releases/download/v#{version}/Photo-Steward.dmg"
  name "Photo Steward"
  desc "Guarded iCloud Photos mirroring and review console"
  homepage "https://github.com/gaofeng21cn/photo-steward"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true
  depends_on macos: :ventura

  # release_truth_authority: photo-steward_release
  # downstream_mirror_only: true

  app "Photo Steward.app"
end
