cask "photo-steward" do
  version "0.7.0"
  sha256 "d7d9fabc1a0c15f93aab37d0e65c4636ef3fc7263612915de050188d4e03cf5e"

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
