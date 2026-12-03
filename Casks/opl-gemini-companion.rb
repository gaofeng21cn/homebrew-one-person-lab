cask "opl-gemini-companion" do
  version "0.2.2"
  sha256 "7b88f92f3ea4622a9dc769cc360b1892e1f7ef2a78fdc0bc5909a9e4f10e39c0"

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
