class Opl < Formula
  desc "Headless OPL Framework and CLI"
  homepage "https://github.com/gaofeng21cn/one-person-lab"
  url "https://github.com/gaofeng21cn/one-person-lab/releases/download/framework-v0.3.30/one-person-lab-framework-0.3.30.tar.gz"
  sha256 "0de022e78479fea96360cdf8f806ac35815a2ff3d36c3e346c9c90be88fad400"
  license "Apache-2.0"

  depends_on "node@24"

  # OPL_HOMEBREW_FORMULA_BOUNDARY_START
  # release_truth_authority: opl_framework_package_manifest
  # framework_source_head: 766f569465013bde954f9ec682b800ae2cd21e61
  # framework_artifact_ref: ghcr.io/gaofeng21cn/one-person-lab-framework:0.3.30
  # framework_artifact_digest: sha256:0c3ca9721763160a8774535c74e6cbfe2c3713c993128f024ef09e66a166f6ff
  # framework_package_archive_sha256: 0de022e78479fea96360cdf8f806ac35815a2ff3d36c3e346c9c90be88fad400
  # homebrew_transport_archive_sha256: 0de022e78479fea96360cdf8f806ac35815a2ff3d36c3e346c9c90be88fad400
  # formula_identity: opl
  # internal_npm_package: opl-framework
  # internal_installation_implementation_only: true
  # carrier_scope: framework_cli_runtime_and_production_dependencies
  # app_payload_installed: false
  # opl_packages_payload_installed: false
  # package_specific_formula_allowed: false
  # package_specific_cask_allowed: false
  # opl_packages_lifecycle_owner: opl_cli
  # opl_packages_lifecycle_command: opl pack
  # user_state_initialized_during_brew_install: false
  # first_user_state_reconcile: opl doctor --json
  # OPL_HOMEBREW_FORMULA_BOUNDARY_END

  def install
    # Homebrew 5.1.3 does not expose formula_opt_bin to Formula instances.
    node_bin = HOMEBREW_PREFIX/"opt/node@24/bin"
    npm = node_bin/"npm"
    ENV["npm_config_cache"] = buildpath/".npm-cache"
    ENV["npm_config_update_notifier"] = "false"
    if (buildpath/"packages/daemon/dist/cli/bin-opl.js").exist?
      system npm, "ci", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"
    else
      system npm, "ci", "--ignore-scripts", "--no-audit", "--no-fund"
      system npm, "run", "build"
      system npm, "prune", "--omit=dev", "--ignore-scripts", "--no-audit", "--no-fund"
    end
    libexec.install Dir["*"]
    (bin/"opl").write_env_script libexec/"bin/opl", PATH: "#{node_bin}:$PATH"
    if (libexec/"packages/daemon/bin/opld").exist?
      (bin/"opld").write_env_script libexec/"packages/daemon/bin/opld", PATH: "#{node_bin}:$PATH"
    end
  end

  def caveats
    <<~EOS
      This Formula installs only the OPL Framework, CLI (opl), daemon (opld),
      and their production dependencies. It does not install the OPL App or OPL Packages.

      Verify environment readiness or manage packages via:
        opl doctor --json
        opl pack --help
    EOS
  end

  test do
    ENV["PATH"] = "/usr/bin:/bin"
    assert_match "OPL", shell_output("#{bin}/opl --help")
  end
end
