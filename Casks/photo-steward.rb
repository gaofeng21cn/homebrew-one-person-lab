cask "photo-steward" do
  version "0.4.20"
  sha256 "22fd5857e531a7e66c7271adef64fc49647c01e077935ade09f87791391106b3"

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
