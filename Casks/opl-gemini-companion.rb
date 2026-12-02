cask "opl-gemini-companion" do
  version "0.2.1"
  sha256 "b9649f00cf0b68093251d71a0337a15530a01f912a88e13251c254897ffcdf8e"

  url "https://github.com/gaofeng21cn/opl-gemini-companion/releases/download/v#{version}/OPL-Gemini-Companion.dmg"
  name "Gemini Companion"
  desc "Menu bar bridge for Gemini desktop control and local coding CLIs"
  homepage "https://github.com/gaofeng21cn/opl-gemini-companion"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true
  depends_on macos: :ventura

  # release_truth_authority: opl-gemini-companion_release
  # downstream_mirror_only: true

  app "Gemini Companion.app"
end
