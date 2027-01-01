#!/usr/bin/env node

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const frameworkRepo = 'https://github.com/gaofeng21cn/one-person-lab.git';
const formulaName = 'opl';
const internalNpmPackageName = 'opl-framework';
const semverPattern = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;
const shaPattern = /^[a-f0-9]{40}$/;
const sha256Pattern = /^[a-f0-9]{64}$/;
const digestPattern = /^sha256:[a-f0-9]{64}$/;

export function parseGhcrImage(image) {
  const match = image.match(
    /^ghcr\.io\/(?<repository>[a-z0-9._/-]+?)(?::(?<tag>[^/:@]+)|@(?<digest>sha256:[a-f0-9]{64}))$/,
  );
  if (!match?.groups) throw new Error(`Unsupported Framework artifact image: ${image}`);
  return {
    repository: match.groups.repository,
    reference: match.groups.tag || match.groups.digest,
    referenceKind: match.groups.tag ? 'tag' : 'digest',
  };
}

async function fetchOk(url, options = {}) {
  const response = await fetch(url, options);
  if (!response.ok) throw new Error(`Request failed (${response.status}): ${url}`);
  return response;
}

async function fetchJson(url, options = {}) {
  return (await fetchOk(url, options)).json();
}

function sha256Digest(bytes) {
  return `sha256:${crypto.createHash('sha256').update(bytes).digest('hex')}`;
}

async function registryAuthorization(repository) {
  const scope = `repository:${repository}:pull`;
  const tokenPayload = await fetchJson(
    `https://ghcr.io/token?service=ghcr.io&scope=${encodeURIComponent(scope)}`,
  );
  if (!tokenPayload.token) throw new Error(`GHCR did not issue a pull token for ${repository}.`);
  return `Bearer ${tokenPayload.token}`;
}

async function readOciManifest(repository, reference, authorization) {
  const response = await fetchOk(`https://ghcr.io/v2/${repository}/manifests/${reference}`, {
    headers: {
      Authorization: authorization,
      Accept: 'application/vnd.oci.image.manifest.v1+json',
    },
  });
  const bytes = Buffer.from(await response.arrayBuffer());
  const computedDigest = sha256Digest(bytes);
  const registryDigest = String(response.headers.get('docker-content-digest') ?? '').toLowerCase();
  if (!digestPattern.test(registryDigest) || registryDigest !== computedDigest) {
    throw new Error(`GHCR manifest ${repository}:${reference} did not return self-consistent digest evidence.`);
  }
  return { digest: registryDigest, payload: JSON.parse(bytes.toString('utf8')) };
}


export function formulaMetadataFromArtifact(manifest, artifactRef, artifactDigest) {
  const ref = parseGhcrImage(artifactRef);
  if (ref.repository !== 'gaofeng21cn/one-person-lab-framework'
    || ref.referenceKind !== 'digest' || ref.reference !== artifactDigest) throw new Error('Formula requires the canonical immutable Framework artifact.');
  const version = manifest.annotations?.['org.opencontainers.image.version'];
  const headSha = manifest.annotations?.['org.opencontainers.image.revision'];
  const source = manifest.annotations?.['org.opencontainers.image.source'];
  const layers = manifest.layers?.filter(x => x.mediaType === 'application/vnd.onepersonlab.framework.source.v1+gzip') ?? [];
  if (manifest.artifactType !== 'application/vnd.onepersonlab.framework.v1'
    || source !== frameworkRepo.replace(/\.git$/, '') || !semverPattern.test(version ?? '')
    || !shaPattern.test(headSha ?? '') || layers.length !== 1 || !digestPattern.test(layers[0].digest ?? '')) {
    throw new Error('Invalid Framework artifact identity or source archive.');
  }
  const rawSourceArchiveSha = manifest.annotations?.['org.opencontainers.image.source.archive.sha256'];
  let sourceArchiveSha256 = '';
  if (rawSourceArchiveSha !== undefined && rawSourceArchiveSha !== null && String(rawSourceArchiveSha).trim() !== '') {
    const normalized = String(rawSourceArchiveSha).trim().toLowerCase().replace(/^sha256:/, '');
    if (!sha256Pattern.test(normalized)) {
      throw new Error('Invalid OCI annotation org.opencontainers.image.source.archive.sha256.');
    }
    sourceArchiveSha256 = normalized;
  }
  return { formulaName, packageName: formulaName, version, headSha, packageSha256: layers[0].digest.slice(7),
    artifactRef, artifactDigest, archiveUrl: `https://github.com/gaofeng21cn/one-person-lab/archive/${headSha}.tar.gz`,
    ...(sourceArchiveSha256 ? { sourceArchiveSha256 } : {}) };
}

export async function readFrameworkArtifact(artifactRef) {
  const ref = parseGhcrImage(artifactRef);
  if (ref.repository !== 'gaofeng21cn/one-person-lab-framework'
    || (ref.referenceKind !== 'digest' && ref.reference !== 'latest-stable')) {
    throw new Error('Formula requires the canonical immutable Framework artifact.');
  }
  const auth = await registryAuthorization(ref.repository);
  const result = await readOciManifest(ref.repository, ref.reference, auth);
  if (ref.referenceKind === 'digest' && result.digest !== ref.reference) throw new Error('Framework artifact digest mismatch.');
  // Resolve the channel once; every generated field refers to those immutable bytes.
  const immutableRef = `ghcr.io/${ref.repository}@${result.digest}`;
  return formulaMetadataFromArtifact(result.payload, immutableRef, result.digest);
}

async function sha256OfResponse(response) {
  const hash = crypto.createHash('sha256');
  for await (const chunk of response.body) hash.update(chunk);
  return hash.digest('hex');
}

async function sha256OfUrl(url, fetchImpl = fetch) {
  const response = await fetchImpl(url);
  if (!response.ok) throw new Error(`Request failed (${response.status}): ${url}`);
  return sha256OfResponse(response);
}

export function prebuiltFrameworkReleaseArchiveUrl(version, tagPrefix = 'v') {
  if (!semverPattern.test(version ?? '')) {
    throw new Error(`Invalid Framework version for release archive: ${String(version)}`);
  }
  return `https://github.com/gaofeng21cn/one-person-lab/releases/download/${tagPrefix}${version}/one-person-lab-framework-${version}.tar.gz`;
}

export async function resolveTransportArchive(metadata, fetchImpl = fetch) {
  for (const tagPrefix of ['v', 'framework-v']) {
    const prebuiltUrl = prebuiltFrameworkReleaseArchiveUrl(metadata.version, tagPrefix);
    const prebuiltResponse = await fetchImpl(prebuiltUrl);
    if (prebuiltResponse.ok) {
      const prebuiltSha256 = await sha256OfResponse(prebuiltResponse);
      if (!metadata.packageSha256 || prebuiltSha256 !== metadata.packageSha256) {
        throw new Error(
          `Prebuilt Framework archive digest mismatch for ${prebuiltUrl}: expected ${metadata.packageSha256 || '(missing)'}, got ${prebuiltSha256}.`,
        );
      }
      return {
        archiveUrl: prebuiltUrl,
        transportSha256: prebuiltSha256,
        transportKind: 'prebuilt_framework_release_archive',
      };
    }
    if (prebuiltResponse.status !== 404) {
      throw new Error(`Request failed (${prebuiltResponse.status}): ${prebuiltUrl}`);
    }
  }
  const expectedSourceSha = String(metadata.sourceArchiveSha256 ?? '').trim().toLowerCase().replace(/^sha256:/, '');
  if (!sha256Pattern.test(expectedSourceSha)) {
    throw new Error(
      `Prebuilt Framework release archive missing (404) for ${metadata.version} and OCI manifest lacks a bound org.opencontainers.image.source.archive.sha256 digest.`,
    );
  }
  const sourceSha256 = await sha256OfUrl(metadata.archiveUrl, fetchImpl);
  if (sourceSha256 !== expectedSourceSha) {
    throw new Error(
      `Source archive digest mismatch for ${metadata.archiveUrl}: expected ${expectedSourceSha}, got ${sourceSha256}.`,
    );
  }
  return {
    archiveUrl: metadata.archiveUrl,
    transportSha256: sourceSha256,
    transportKind: 'github_source_archive',
  };
}

export function renderFormula(metadata) {
  // Homebrew infers the release version from a prebuilt URL, but not from a source commit SHA.
  const isPrebuiltReleaseUrl =
    metadata.archiveUrl === prebuiltFrameworkReleaseArchiveUrl(metadata.version, 'v')
    || metadata.archiveUrl === prebuiltFrameworkReleaseArchiveUrl(metadata.version, 'framework-v');
  const versionStanza = isPrebuiltReleaseUrl
    ? ''
    : `\n  version "${metadata.version}"`;
  return `class Opl < Formula
  desc "Headless OPL Framework and CLI"
  homepage "https://github.com/gaofeng21cn/one-person-lab"
  url "${metadata.archiveUrl}"${versionStanza}
  sha256 "${metadata.transportSha256}"
  license "Apache-2.0"

  depends_on "node@24"

  # OPL_HOMEBREW_FORMULA_BOUNDARY_START
  # release_truth_authority: opl_framework_package_manifest
  # framework_source_head: ${metadata.headSha}
  # framework_artifact_ref: ghcr.io/gaofeng21cn/one-person-lab-framework:${metadata.version}
  # framework_artifact_digest: ${metadata.artifactDigest}
  # framework_package_archive_sha256: ${metadata.packageSha256}
  # homebrew_transport_archive_sha256: ${metadata.transportSha256}
  # formula_identity: ${formulaName}
  # internal_npm_package: ${internalNpmPackageName}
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
`;
}

export function writeFileAtomically(filePath, content) {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  const temporaryPath = `${filePath}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(temporaryPath, content, 'utf8');
    fs.renameSync(temporaryPath, filePath);
  } finally {
    fs.rmSync(temporaryPath, { force: true });
  }
}

export const writeFormulaAtomically = writeFileAtomically;


async function main() {
  let values;
  try {
    ({ values } = parseArgs({
      args: process.argv.slice(2),
      options: {
        'artifact-ref': { type: 'string' },
        'formula-path': { type: 'string', default: 'Formula/opl.rb' },
      },
      allowPositionals: false,
      strict: true,
    }));
  } catch (error) {
    throw new Error(`Invalid option: ${error?.message ?? String(error)}`);
  }
  const options = {
    formulaPath: values['formula-path'] ?? 'Formula/opl.rb',
    artifactRef: values['artifact-ref'] ?? '',
  };
  if (path.basename(options.formulaPath) !== 'opl.rb') throw new Error('The only allowed Formula output is opl.rb.');
  const metadata = await readFrameworkArtifact(options.artifactRef);
  const resolved = await resolveTransportArchive(metadata);
  metadata.archiveUrl = resolved.archiveUrl;
  metadata.transportSha256 = resolved.transportSha256;
  metadata.transportKind = resolved.transportKind;
  writeFormulaAtomically(options.formulaPath, renderFormula(metadata));
  console.log(JSON.stringify(metadata));
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exit(1); });
}
