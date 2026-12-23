cask "one-person-lab" do
  version "1.0.10"
  sha256 "9ff49fe3ea23f2c4df9b60c32a20c5d984b35bb6acd11bd1ee1db5356258ea50"

  url "https://github.com/gaofeng21cn/one-person-lab-app/releases/download/v#{version}/One-Person-Lab-#{version}-mac-arm64.dmg"
  name "One Person Lab"
  desc "AI-first desktop research and agent orchestration app"
  homepage "https://github.com/gaofeng21cn/one-person-lab-app"

  livecheck do
    skip "Stable casks pair display tags with monotonic updater versions"
  end

  auto_updates true
  conflicts_with cask: ["one-person-lab-full", "one-person-lab-nightly"]
  depends_on arch: :arm64
  depends_on formula: "opl"
  depends_on macos: :ventura

  # OPL_HOMEBREW_BOUNDARY_START
  # channel: stable
  # package_kind: app_standard
  # version: 1.0.10
  # display_version: 1.0.10
  # updater_version: 1.0.10
  # manifest: https://github.com/gaofeng21cn/one-person-lab-app/releases/download/v1.0.10/opl-app-component-manifest.json
  # checksum: sha256:9ff49fe3ea23f2c4df9b60c32a20c5d984b35bb6acd11bd1ee1db5356258ea50
  # downstream_mirror_only: true
  # release_truth_authority: app_release
  # failure_feedback_owner: app_release_operator
  # full_first_install_allowed: false
  # stable_promotion_from_nightly_allowed: false
  # publishes_or_pushes_remote: false
  # cohort: standard_desktop_homebrew_distribution
  # standard_updater_visible: true
  # bundled_full_runtime_payload_allowed: false
  # formula_dependency_required: true
  # framework_carrier: homebrew_formula_opl
  # active_framework_count_target: 1
  # homebrew_allowed_software_objects: opl_base,opl_app
  # opl_packages_lifecycle_owned_by_homebrew: false
  # opl_packages_lifecycle_owner: one-person-lab
  # opl_packages_lifecycle_command: opl pack
  # package_specific_formula_allowed: false
  # package_specific_cask_allowed: false
  # forbidden_package_formulae: mas,mag,rca,oma,obf,mas-scholar-skills,opl-flow
  # forbidden_package_casks: mas,mag,rca,oma,obf,mas-scholar-skills,opl-flow
  # must_not_define_release_currentness: true
  # must_not_write_user_codex_state: true
  # must_not_define_agent_semantics: true
  # OPL_HOMEBREW_BOUNDARY_END

  app "One Person Lab.app"

  zap trash: [
    "~/Library/Application Support/One Person Lab",
    "~/Library/Application Support/OPL",
    "~/Library/Caches/cn.onepersonlab.opl",
    "~/Library/Caches/cn.onepersonlab.opl.ShipIt",
    "~/Library/Caches/com.onepersonlab.opl",
    "~/Library/Logs/One Person Lab",
    "~/Library/Logs/OPL",
    "~/Library/Preferences/cn.onepersonlab.opl.plist",
    "~/Library/Saved Application State/cn.onepersonlab.opl.savedState",
  ]
end
