cask "photo-steward" do
  version "0.8.1"
  sha256 "b29b37c2c2bca4640bf92108e756126a0773264d7911a670d661334bde0fe8c7"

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

  zap trash: [
    "~/Library/Application Support/OPL/config/photo-steward",
    "~/Library/Application Support/OPL/data/photo-steward",
    "~/Library/Application Support/OPL/state/photo-steward",
    "~/Library/Application Support/Photo Steward",
    "~/Library/Caches/com.onepersonlab.photo-steward",
    "~/Library/Caches/com.photosteward.photo-center",
    "~/Library/Logs/OPL/photo-steward",
    "~/Library/Logs/Photo Steward",
    "~/Library/Preferences/com.photosteward.photo-center.plist",
    "~/Library/Saved Application State/com.photosteward.photo-center.savedState",
  ]
end
