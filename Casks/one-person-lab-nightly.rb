cask "one-person-lab-nightly" do
  version "26.12.591-nightly.3,26.12.5-nightly.r2"
  sha256 "80a18d01f7c2fb71832b3d8cddd6a65f2824afeae7422d8ee6f069c7ad360135"

  url "https://github.com/gaofeng21cn/one-person-lab-app/releases/download/v#{version.csv.second}/One-Person-Lab-#{version.csv.second}-mac-arm64.dmg"
  name "One Person Lab"
  desc "AI-first desktop research and agent orchestration app"
  homepage "https://github.com/gaofeng21cn/one-person-lab-app"

  livecheck do
    skip "Nightly casks track prerelease cohorts through App release automation"
  end

  auto_updates true
  conflicts_with cask: ["one-person-lab", "one-person-lab-full"]
  depends_on arch: :arm64
  depends_on formula: "opl"
  depends_on macos: :ventura

  # OPL_HOMEBREW_BOUNDARY_START
  # channel: nightly
  # package_kind: app_standard
  # version: 26.12.5-nightly.r2
  # display_version: 26.12.5-nightly.r2
  # updater_version: 26.12.591-nightly.3
  # manifest: https://github.com/gaofeng21cn/one-person-lab-app/releases/download/v26.12.5-nightly.r2/opl-app-component-manifest.json
  # checksum: sha256:80a18d01f7c2fb71832b3d8cddd6a65f2824afeae7422d8ee6f069c7ad360135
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
end
