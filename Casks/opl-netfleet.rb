cask "opl-netfleet" do
  version "1.1.1"
  sha256 "a0e88301c4d8c1b3db7ebff74a1e03f421a2f969c85e4c341d2589ac421fc6ec"

  url "https://github.com/gaofeng21cn/opl-netfleet/releases/download/v#{version}/OPL-NetFleet-macos-arm64.dmg"
  name "OPL NetFleet"
  desc "Unified proxy and service-card routing control plane"
  homepage "https://github.com/gaofeng21cn/opl-netfleet"

  livecheck do
    url "https://github.com/gaofeng21cn/opl-netfleet/releases/download/macos-stable/appcast.xml"
    strategy :sparkle, &:short_version
  end

  auto_updates true
  depends_on arch: :arm64
  depends_on macos: :ventura

  # release_truth_authority: opl-netfleet_release
  # downstream_mirror_only: true

  app "OPL NetFleet.app"

  zap trash: [
    "~/.cache/opl-netfleet",
    "~/Library/Application Support/OPL NetFleet",
    "~/Library/Application Support/OPL/config/opl-netfleet",
    "~/Library/Application Support/OPL/data/opl-netfleet",
    "~/Library/Application Support/OPL/state/opl-netfleet",
    "~/Library/Caches/com.onepersonlab.netfleet",
    "~/Library/Caches/com.onepersonlab.opl-netfleet",
    "~/Library/Logs/OPL NetFleet",
    "~/Library/Logs/OPL/opl-netfleet",
    "~/Library/Preferences/com.onepersonlab.netfleet.plist",
    "~/Library/Saved Application State/com.onepersonlab.netfleet.savedState",
  ]
end
