cask "opl-gemini-companion" do
  version "0.2.0"
  sha256 "c34dc7d8163338a529178d22138a870f87b9aafd1c5e599c3c4b94b4db42f629"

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
