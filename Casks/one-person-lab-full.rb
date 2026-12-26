cask "one-person-lab-full" do
  version "1.0.10"
  sha256 "c35b256db56f5331748ea884a08076e517d15cc2b2373249b69399e7b36e67fc"

  url "https://github.com/gaofeng21cn/one-person-lab-app/releases/download/v#{version}/One-Person-Lab-Full-#{version}-mac-arm64.dmg"
  name "One Person Lab Full"
  desc "Complete first-install package for One Person Lab"
  homepage "https://github.com/gaofeng21cn/one-person-lab-app"

  livecheck do
    skip "Stable casks pair display tags with monotonic updater versions"
  end

  conflicts_with cask: ["one-person-lab", "one-person-lab-nightly"]
  depends_on arch: :arm64
  depends_on macos: :ventura

  # OPL_HOMEBREW_BOUNDARY_START
  # channel: stable
  # package_kind: app_full_first_install
  # version: 1.0.10
  # display_version: 1.0.10
  # updater_version: 1.0.10
  # manifest: https://github.com/gaofeng21cn/one-person-lab-app/releases/download/v1.0.10/opl-release-manifest.json
  # checksum: sha256:c35b256db56f5331748ea884a08076e517d15cc2b2373249b69399e7b36e67fc
  # downstream_mirror_only: true
  # release_truth_authority: app_release
  # failure_feedback_owner: app_release_operator
  # full_first_install_allowed: true
  # stable_promotion_from_nightly_allowed: false
  # publishes_or_pushes_remote: false
  # cohort: full_first_install_homebrew_distribution
  # standard_updater_visible: false
  # bundled_full_runtime_payload_allowed: true
  # formula_dependency_required: false
  # framework_carrier: full_dmg_embedded_opl_base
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

  caveats <<~EOS
    This cask installs the complete first-install package (~1 GB).
    After launch, One Person Lab manages runtime, Packages, and Agent
    exposure through the App/CLI; Full assets stay outside standard
    updater metadata.

    If single-stream Homebrew downloads stall or drop (curl error 18),
    grab the identical SHA-256 DMG from https://medopl.com/#clients
    (dl.medopl.cn in mainland China / dl.medopl.com globally) or pre-fetch
    into Homebrew cache with aria2c -c -x 8 -s 8. See tap README:
      https://github.com/gaofeng21cn/homebrew-one-person-lab#readme
  EOS
end
