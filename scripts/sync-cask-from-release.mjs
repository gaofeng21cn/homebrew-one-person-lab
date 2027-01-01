#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs as parseNodeArgs } from 'node:util';
import { DEFAULT_APP_REPO, renderAppHomebrewCask } from './homebrew-cask-renderer.mjs';

export { DEFAULT_APP_REPO };

const sha256HexPattern = /^[a-f0-9]{64}$/i;
const sha256PrefixedPattern = /^sha256:(?<hash>[a-f0-9]{64})$/i;
const optionalPrefixSha256Pattern = /^(?:sha256:)?(?<hash>[a-f0-9]{64})$/i;
const stableVersionPattern = /^(?:(?:[1-9]|1[0-9])\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?:-r[1-9][0-9]*)?|(?:2[6-9]|[3-9][0-9])\.(?:[1-9]|1[0-2])\.(?:[1-9]|[12][0-9]|3[01]))$/;
const nightlyVersionPattern = /^[0-9]{2}\.(?:[1-9]|1[0-2])\.(?:[1-9]|[12][0-9]|3[01])-nightly(?:\.r[1-9])?$/;
const appReleaseFailurePattern = /No published nightly release found|Latest stable release|Missing release asset|must expose a sha256 digest|Draft releases|Stable cask updates must (?:read|use)|Nightly cask updates must (?:read|use)/;

function channelCaskFilename(channel) {
  if (channel === 'nightly') return 'one-person-lab-nightly.rb';
  if (channel === 'full') return 'one-person-lab-full.rb';
  return 'one-person-lab.rb';
}

function buildFailureRoute(appRepo = DEFAULT_APP_REPO) {
  return [
    'Homebrew tap is a downstream App release mirror only.',
    `Route this failure to the App release operator/authority for ${appRepo}; fix or republish the App release, then rerun tap sync.`,
    'The tap must not define release truth/currentness or invent tap-local status semantics.',
  ].join('\n');
}

function usage() {
  return [
    'Usage: sync-cask-from-release.mjs --channel <stable|nightly|full> [options]',
    '',
    'Options:',
    '  --channel <stable|nightly|full>   Target App Cask channel (required)',
    '  --release-tag <tag>               App release tag (e.g. v26.12.2 or v26.12.2-nightly)',
    '  --version <ver>                   Display version (alternative/check against --release-tag)',
    '  --updater-version <ver>           Monotonic updater version (defaults to display version)',
    '  --checksum-sha256 <sha256>        Explicit DMG SHA-256 hex digest (skips gh if paired with --manifest-url)',
    '  --manifest-url <url>              Explicit release manifest URL',
    '  --download-url <url>              Explicit DMG download URL',
    '  --dmg-asset-name <name>           Explicit DMG filename',
    '  --app-repo <owner/repo>           App GitHub repository (default: gaofeng21cn/one-person-lab-app)',
    '  --tap-root <dir>                  Homebrew tap checkout root (default: .)',
    '  --cask-path <path>                Target Cask output path (must match channel filename)',
    '  --with-opl-formula                Add depends_on formula: "opl" (requires Formula/opl.rb)',
    '  --allow-missing-nightly           Exit 0 with no_op JSON when no Nightly prerelease exists',
    '  --allow-unverified-local-test     Local test opt-in: allow direct metadata bypass or legacy policy fallback',
    '  --dry-run                         Validate and render without writing the Cask file',
    '  --help                            Show this usage message',
  ].join('\n');
}

export function parseArgs(argv) {
  let values;
  try {
    ({ values } = parseNodeArgs({
      args: argv,
      options: {
        channel: { type: 'string' },
        'release-tag': { type: 'string' },
        version: { type: 'string' },
        'updater-version': { type: 'string' },
        'checksum-sha256': { type: 'string' },
        'manifest-url': { type: 'string' },
        'download-url': { type: 'string' },
        'dmg-asset-name': { type: 'string' },
        'app-repo': { type: 'string' },
        'tap-root': { type: 'string' },
        'cask-path': { type: 'string' },
        'with-opl-formula': { type: 'boolean', default: false },
        'allow-missing-nightly': { type: 'boolean', default: false },
        'allow-unverified-local-test': { type: 'boolean', default: false },
        'dry-run': { type: 'boolean', default: false },
        help: { type: 'boolean', default: false },
      },
      allowPositionals: false,
      strict: true,
    }));
  } catch (error) {
    if (error?.code === 'ERR_PARSE_ARGS_UNKNOWN_OPTION') {
      const flag = error.message.match(/'([^']+)'/)?.[1] ?? '';
      throw new Error(`Unknown option: ${flag}`);
    }
    throw error;
  }

  if (values.help) {
    return { help: true };
  }

  const requireFlagValue = (flagName, raw) => {
    if (raw !== undefined && (!raw || raw.startsWith('--'))) {
      throw new Error(`--${flagName} requires a value.`);
    }
    return raw ?? '';
  };

  const parsed = {
    help: false,
    channel: requireFlagValue('channel', values.channel),
    releaseTag: requireFlagValue('release-tag', values['release-tag']),
    version: requireFlagValue('version', values.version),
    updaterVersion: requireFlagValue('updater-version', values['updater-version']),
    checksumSha256: requireFlagValue('checksum-sha256', values['checksum-sha256']),
    manifestUrl: requireFlagValue('manifest-url', values['manifest-url']),
    downloadUrl: requireFlagValue('download-url', values['download-url']),
    dmgAssetName: requireFlagValue('dmg-asset-name', values['dmg-asset-name']),
    appRepo: requireFlagValue('app-repo', values['app-repo']) || DEFAULT_APP_REPO,
    tapRoot: requireFlagValue('tap-root', values['tap-root']) || '.',
    caskPath: requireFlagValue('cask-path', values['cask-path']),
    dependsOnOplFormula: values['with-opl-formula'] === true,
    allowMissingNightly: values['allow-missing-nightly'] === true,
    allowUnverifiedLocalTest: values['allow-unverified-local-test'] === true,
    dryRun: values['dry-run'] === true,
  };

  if (!['stable', 'nightly', 'full'].includes(parsed.channel)) {
    throw new Error('--channel must be stable, nightly, or full.');
  }
  if (parsed.channel === 'full' && parsed.dependsOnOplFormula) {
    throw new Error('Full casks consume the App-owned embedded Base and must not depend on Formula opl.');
  }
  if (parsed.allowMissingNightly && (parsed.channel !== 'nightly' || parsed.releaseTag || parsed.version)) {
    throw new Error('--allow-missing-nightly is valid only for automatic Nightly discovery.');
  }
  if (parsed.version && parsed.releaseTag && `v${parsed.version}` !== parsed.releaseTag) {
    throw new Error(`--version (${parsed.version}) does not match --release-tag (${parsed.releaseTag}).`);
  }
  if (parsed.checksumSha256) {
    const match = parsed.checksumSha256.trim().match(optionalPrefixSha256Pattern);
    if (!match?.groups?.hash || !sha256HexPattern.test(match.groups.hash)) {
      throw new Error('--checksum-sha256 must be a 64-character SHA-256 hex digest.');
    }
    parsed.checksumSha256 = match.groups.hash.toLowerCase();
  }
  if ((parsed.downloadUrl || parsed.manifestUrl) && !(parsed.checksumSha256 || parsed.releaseTag || parsed.version)) {
    throw new Error('Explicit manifest or download URLs require --version or --release-tag.');
  }

  const expectedFilename = channelCaskFilename(parsed.channel);
  if (parsed.caskPath && path.basename(parsed.caskPath) !== expectedFilename) {
    throw new Error(`Channel ${parsed.channel} may only write ${expectedFilename}.`);
  }

  return parsed;
}

function ghJson(args) {
  if (
    process.env.OPL_APP_RELEASE_VIEW_JSON?.trim()
    && args[0] === 'release'
    && args[1] === 'view'
  ) {
    return JSON.parse(process.env.OPL_APP_RELEASE_VIEW_JSON);
  }
  return JSON.parse(execFileSync('gh', args, { encoding: 'utf8' }));
}

function versionFromTag(tag) {
  return tag.replace(/^v/, '');
}

function latestNightlyTag({ allowMissingNightly, appRepo }) {
  const releases = ghJson([
    'release',
    'list',
    '--repo',
    appRepo,
    '--limit',
    '30',
    '--json',
    'tagName,isDraft,isPrerelease,publishedAt',
  ]);
  const release = releases.find((candidate) => (
    candidate.isPrerelease
    && !candidate.isDraft
    && nightlyVersionPattern.test(versionFromTag(candidate.tagName))
  ));
  if (release) return release.tagName;
  if (allowMissingNightly) return null;
  throw new Error('No published nightly release found with YY.M.D-nightly or YY.M.D-nightly.r1 through .r9.');
}

function resolveTag(options) {
  if (options.releaseTag) return options.releaseTag;
  if (options.version) return `v${options.version}`;
  if (options.channel === 'stable' || options.channel === 'full') {
    const release = ghJson([
      'release',
      'view',
      '--repo',
      options.appRepo,
      '--json',
      'tagName,isDraft,isPrerelease',
    ]);
    if (release.isDraft || release.isPrerelease) {
      throw new Error('Latest stable release must be published and non-prerelease.');
    }
    return release.tagName;
  }
  return latestNightlyTag(options);
}

function assetByName(assets, name) {
  const asset = assets.find((candidate) => candidate?.name === name);
  if (!asset) throw new Error(`Missing release asset: ${name}`);
  return asset;
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function standardDmgAsset(assets, { channel, version }) {
  const expectedName = `One-Person-Lab-${version}-mac-arm64.dmg`;
  const exact = assets.find((candidate) => candidate?.name === expectedName);
  if (exact) return exact;
  if (channel !== 'nightly') return assetByName(assets, expectedName);

  const migratedLegacyPattern = new RegExp(
    `^One-Person-Lab-${escapeRegExp(version)}\\.[1-9][0-9]*\\.[1-9][0-9]*-mac-arm64\\.dmg$`,
  );
  const migratedLegacyAssets = assets.filter((candidate) => migratedLegacyPattern.test(candidate?.name ?? ''));
  if (migratedLegacyAssets.length === 1) return migratedLegacyAssets[0];
  if (migratedLegacyAssets.length > 1) {
    throw new Error(`Missing release asset: ${expectedName}; multiple legacy Nightly DMGs matched the canonical release.`);
  }
  return assetByName(assets, expectedName);
}

function digestOf(asset) {
  const match = String(asset.digest || '').trim().match(sha256PrefixedPattern);
  if (!match?.groups?.hash) {
    throw new Error(`Release asset ${asset.name} must expose a sha256 digest.`);
  }
  return match.groups.hash.toLowerCase();
}

function normalizeSha256Hex(raw) {
  const match = String(raw ?? '').trim().match(optionalPrefixSha256Pattern);
  return match?.groups?.hash ? match.groups.hash.toLowerCase() : '';
}

function downloadAndVerifyJsonAsset({ appRepo, tag, asset, destDir }) {
  execFileSync('gh', [
    'release',
    'download',
    tag,
    '--repo',
    appRepo,
    '--pattern',
    asset.name,
    '--dir',
    destDir,
    '--clobber',
  ], { stdio: 'pipe' });
  const filePath = path.join(destDir, asset.name);
  const bytes = fs.readFileSync(filePath);
  const actualSha = crypto.createHash('sha256').update(bytes).digest('hex');
  if (asset.digest) {
    const expectedSha = digestOf(asset);
    if (actualSha !== expectedSha) {
      throw new Error(`Release asset ${asset.name} bytes do not match its GitHub SHA-256 digest.`);
    }
  }
  let json;
  try {
    json = JSON.parse(bytes.toString('utf8'));
  } catch (error) {
    throw new Error(`Release asset ${asset.name} is not valid JSON: ${error?.message ?? String(error)}`);
  }
  if (!json || typeof json !== 'object' || Array.isArray(json)) {
    throw new Error(`Release asset ${asset.name} must contain a JSON object.`);
  }
  return { sha256: actualSha, data: json };
}

function manifestBindsDmg(manifest, dmgName, dmgDigest) {
  const candidates = [];
  if (Array.isArray(manifest.payload_assets)) candidates.push(...manifest.payload_assets);
  if (Array.isArray(manifest.assets)) candidates.push(...manifest.assets);
  if (Array.isArray(manifest.files)) candidates.push(...manifest.files);
  for (const entry of candidates) {
    if (entry?.name === dmgName) {
      const d = normalizeSha256Hex(entry.digest || entry.sha256);
      if (d) return d === dmgDigest;
    }
  }
  for (const obj of [manifest.dmg, manifest.artifact, manifest.package, manifest.primary_asset]) {
    if (obj && typeof obj === 'object' && (!obj.name || obj.name === dmgName)) {
      const d = normalizeSha256Hex(obj.digest || obj.sha256);
      if (d) return d === dmgDigest;
    }
  }
  if (!manifest.name || manifest.name === dmgName) {
    const d = normalizeSha256Hex(manifest.dmg_sha256 || manifest.artifact_sha256 || manifest.sha256 || manifest.digest);
    if (d) return d === dmgDigest;
  }
  return false;
}

function requireStandardTrustAssets({
  assets,
  channel,
  appRepo,
  tag,
  version,
  dmgAsset,
  dmgDigest,
  allowUnverifiedLocalTest = false,
}) {
  if (channel === 'nightly') return;

  const attestationAsset = assets.find((candidate) => candidate?.name === 'opl-release-attestation.json');
  const gatekeeper = assets.find((candidate) => candidate?.name === 'standard-gatekeeper-launch-policy.json');
  const notarization = assets.find((candidate) => candidate?.name === 'standard-apple-notarization-receipt.json');
  const legacyPolicy = assets.find((candidate) => candidate?.name === 'standard-local-authorization-policy.json');

  if (attestationAsset) {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-cask-trust-'));
    try {
      const { data: att } = downloadAndVerifyJsonAsset({ appRepo, tag, asset: attestationAsset, destDir: tempDir });
      if (att.schema !== 'opl_app_release_attestation.v1') {
        throw new Error(`Invalid opl-release-attestation.json schema: ${String(att.schema ?? '')}.`);
      }
      if (att.status !== 'passed') {
        throw new Error(`Release attestation status is not passed (got ${String(att.status ?? '')}).`);
      }
      if (att.release?.tag !== tag || att.release?.version !== version) {
        throw new Error(
          `Release attestation identity mismatch: expected (${tag}, ${version}), got (${String(att.release?.tag ?? '')}, ${String(att.release?.version ?? '')}).`,
        );
      }
      if (att.release?.repository && att.release.repository !== appRepo) {
        throw new Error(
          `Release attestation repository mismatch: expected ${appRepo}, got ${String(att.release.repository)}.`,
        );
      }
      const payloadAssets = att.publication_record?.publication_intent?.payload_assets;
      if (!Array.isArray(payloadAssets)) {
        throw new Error('Release attestation is missing publication_record.publication_intent.payload_assets.');
      }
      const sealedDmg = payloadAssets.find((item) => item?.name === dmgAsset.name);
      if (sealedDmg) {
        const sealedDigest = normalizeSha256Hex(sealedDmg.digest || sealedDmg.sha256);
        if (sealedDigest !== dmgDigest) {
          throw new Error(`Release attestation DMG digest mismatch for ${dmgAsset.name}.`);
        }
        return;
      }
      if (channel === 'full') {
        const manifestAsset = assets.find((candidate) => candidate?.name === 'opl-release-manifest.json');
        if (!manifestAsset) {
          throw new Error('Full cask requires opl-release-manifest.json bound to the Full DMG digest.');
        }
        const { data: manifest } = downloadAndVerifyJsonAsset({ appRepo, tag, asset: manifestAsset, destDir: tempDir });
        if (manifest.status !== undefined && manifest.status !== 'passed') {
          throw new Error(`opl-release-manifest.json status is not passed (got ${String(manifest.status)}).`);
        }
        if (manifest.version !== undefined && manifest.version !== version) {
          throw new Error(`opl-release-manifest.json version mismatch: expected ${version}, got ${String(manifest.version)}.`);
        }
        if (!manifestBindsDmg(manifest, dmgAsset.name, dmgDigest)) {
          throw new Error(`opl-release-manifest.json does not bind ${dmgAsset.name} to digest sha256:${dmgDigest}.`);
        }
        return;
      }
      throw new Error(`Release attestation does not seal ${dmgAsset.name}.`);
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }

  if (gatekeeper && notarization) {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-cask-trust-'));
    try {
      const { sha256: receiptSha, data: receipt } = downloadAndVerifyJsonAsset({
        appRepo,
        tag,
        asset: notarization,
        destDir: tempDir,
      });
      const { data: policy } = downloadAndVerifyJsonAsset({
        appRepo,
        tag,
        asset: gatekeeper,
        destDir: tempDir,
      });
      const receiptStatus = receipt.status !== undefined ? String(receipt.status).toLowerCase() : '';
      if (receiptStatus && !['passed', 'accepted', 'approved', 'verified'].includes(receiptStatus)) {
        throw new Error(`Apple notarization receipt status is not accepted (got ${String(receipt.status)}).`);
      }
      if (receipt.version !== undefined && receipt.version !== version) {
        throw new Error(`Apple notarization receipt version mismatch: expected ${version}, got ${String(receipt.version)}.`);
      }
      const boundDmgDigest = normalizeSha256Hex(
        receipt.dmg_sha256 || receipt.artifact_sha256 || receipt.sha256 || receipt.digest,
      );
      if (boundDmgDigest) {
        if (channel === 'full') {
          const standardName = `One-Person-Lab-${version}-mac-arm64.dmg`;
          const standardAsset = assets.find((candidate) => candidate?.name === standardName);
          const allowedDigests = new Set([dmgDigest]);
          if (standardAsset?.digest) {
            allowedDigests.add(digestOf(standardAsset));
          }
          if (!allowedDigests.has(boundDmgDigest)) {
            throw new Error(`Apple notarization receipt DMG digest mismatch for ${dmgAsset.name}.`);
          }
        } else if (boundDmgDigest !== dmgDigest) {
          throw new Error(`Apple notarization receipt DMG digest mismatch for ${dmgAsset.name}.`);
        }
      }
      if (channel === 'full') {
        const manifestAsset = assets.find((candidate) => candidate?.name === 'opl-release-manifest.json');
        if (!manifestAsset) {
          throw new Error('Full cask requires opl-release-manifest.json bound to the Full DMG digest.');
        }
        const { data: manifest } = downloadAndVerifyJsonAsset({ appRepo, tag, asset: manifestAsset, destDir: tempDir });
        if (manifest.status !== undefined && manifest.status !== 'passed') {
          throw new Error(`opl-release-manifest.json status is not passed (got ${String(manifest.status)}).`);
        }
        if (manifest.version !== undefined && manifest.version !== version) {
          throw new Error(`opl-release-manifest.json version mismatch: expected ${version}, got ${String(manifest.version)}.`);
        }
        if (!manifestBindsDmg(manifest, dmgAsset.name, dmgDigest)) {
          throw new Error(`opl-release-manifest.json does not bind ${dmgAsset.name} to digest sha256:${dmgDigest}.`);
        }
      }
      const boundReceiptSha = normalizeSha256Hex(policy.notarization_receipt_sha256);
      if (boundReceiptSha && boundReceiptSha !== receiptSha) {
        throw new Error('Gatekeeper launch policy notarization_receipt_sha256 mismatch.');
      }
      return;
    } finally {
      fs.rmSync(tempDir, { recursive: true, force: true });
    }
  }

  if (legacyPolicy && allowUnverifiedLocalTest) {
    return;
  }

  const missing = [
    gatekeeper ? null : 'standard-gatekeeper-launch-policy.json',
    notarization ? null : 'standard-apple-notarization-receipt.json',
  ].filter(Boolean);
  throw new Error(
    `Missing verified release trust assets: opl-release-attestation.json and split trust assets (${missing.join(', ')}) are absent; legacy fallback standard-local-authorization-policy.json requires --allow-unverified-local-test.`,
  );
}

export function validateRenderedCask({ channel, content, usesCsvVersion = false }) {
  const isFull = channel === 'full';
  const versionToken = usesCsvVersion ? '#{version.csv.second}' : '#{version}';
  if (isFull) {
    for (const required of [
      'package_kind: app_full_first_install',
      'full_first_install_allowed: true',
      'standard_updater_visible: false',
      'opl-release-manifest.json',
      `One-Person-Lab-Full-${versionToken}-mac-arm64.dmg`,
    ]) {
      if (!content.includes(required)) {
        throw new Error(`Full cask is missing required boundary marker: ${required}`);
      }
    }
    return;
  }
  if (/One-Person-Lab-Full-[^"'\s]+-mac-arm64\.dmg|(?:opl-release-manifest|full-package-manifest)\.json/i.test(content)) {
    throw new Error('Standard and Nightly casks must not reference Full first-install assets.');
  }
}

export function renderCask({
  channel,
  version,
  updaterVersion = version,
  checksum,
  manifestUrl,
  downloadUrl = null,
  dmgAssetName = null,
  dependsOnOplFormula = false,
  appRepo = DEFAULT_APP_REPO,
}) {
  const isFull = channel === 'full';
  return renderAppHomebrewCask({
    channel: isFull ? 'stable' : channel,
    packageKind: isFull ? 'app_full_first_install' : 'app_standard',
    version,
    updaterVersion: updaterVersion || version,
    checksumSha256: checksum,
    manifestUrl,
    downloadUrl,
    dmgAssetName,
    dependsOnOplFormula,
    appRepo,
  });
}

export function writeCaskAtomically(targetPath, content) {
  const directory = path.dirname(targetPath);
  fs.mkdirSync(directory, { recursive: true });
  const temporaryPath = path.join(directory, `.${path.basename(targetPath)}.${process.pid}.tmp`);
  try {
    fs.writeFileSync(temporaryPath, content, { encoding: 'utf8', mode: 0o644 });
    fs.renameSync(temporaryPath, targetPath);
  } finally {
    fs.rmSync(temporaryPath, { force: true });
  }
}

function sha256Text(content) {
  return `sha256:${crypto.createHash('sha256').update(content, 'utf8').digest('hex')}`;
}

export function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.help) {
    process.stdout.write(`${usage()}\n`);
    return 0;
  }

  const tapRoot = options.tapRoot || '.';
  if (options.dependsOnOplFormula && !fs.existsSync(path.join(tapRoot, 'Formula', 'opl.rb'))) {
    throw new Error('--with-opl-formula requires an already generated Formula/opl.rb.');
  }

  const tag = resolveTag(options);
  if (!tag) {
    console.log(JSON.stringify({
      status: 'no_op',
      channel: 'nightly',
      reason: 'no_eligible_published_prerelease',
    }, null, 2));
    return 0;
  }

  const version = versionFromTag(tag);
  if ((options.channel === 'stable' || options.channel === 'full') && !stableVersionPattern.test(version)) {
    throw new Error('Stable cask updates must use GA SemVer (1..19.Y.Z[-rN]) or YY.M.D without a same-day suffix.');
  }
  if (options.channel === 'nightly' && !nightlyVersionPattern.test(version)) {
    throw new Error('Nightly cask updates must use YY.M.D-nightly or YY.M.D-nightly.r1 through .r9.');
  }

  const updaterVersion = options.updaterVersion || version;
  const usesCsvVersion = updaterVersion !== version;
  const directMetadataMode = Boolean(options.checksumSha256 && options.manifestUrl);
  if (directMetadataMode && !options.allowUnverifiedLocalTest) {
    throw new Error(
      'Direct metadata bypass (--checksum-sha256 with --manifest-url) skips release attestation verification; pass --allow-unverified-local-test only for local testing.',
    );
  }

  let checksum = options.checksumSha256;
  let manifestUrl = options.manifestUrl;
  let dmgAssetName = options.dmgAssetName || null;

  if (!directMetadataMode) {
    const release = ghJson([
      'release',
      'view',
      tag,
      '--repo',
      options.appRepo,
      '--json',
      'tagName,isDraft,isPrerelease,assets',
    ]);
    if (release.tagName !== tag) {
      throw new Error(`Release tag mismatch: expected ${tag}, got ${release.tagName || '(missing)'}.`);
    }
    if (release.isDraft) throw new Error('Draft releases must not update Homebrew casks.');
    if ((options.channel === 'stable' || options.channel === 'full') && release.isPrerelease) {
      throw new Error('Stable cask updates must read a non-prerelease release.');
    }
    if (options.channel === 'nightly' && !release.isPrerelease) {
      throw new Error('Nightly cask updates must read a prerelease release.');
    }

    const assets = Array.isArray(release.assets) ? release.assets : [];
    const expectedDmgName = options.channel === 'full'
      ? `One-Person-Lab-Full-${version}-mac-arm64.dmg`
      : `One-Person-Lab-${version}-mac-arm64.dmg`;
    const dmgAsset = options.channel === 'full'
      ? assetByName(assets, expectedDmgName)
      : standardDmgAsset(assets, { channel: options.channel, version });
    const assetDmgDigest = digestOf(dmgAsset);
    if (checksum && checksum !== assetDmgDigest) {
      throw new Error(`--checksum-sha256 mismatch for ${dmgAsset.name}: expected ${assetDmgDigest}, got ${checksum}.`);
    }
    checksum = assetDmgDigest;
    requireStandardTrustAssets({
      assets,
      channel: options.channel,
      appRepo: options.appRepo,
      tag,
      version,
      dmgAsset,
      dmgDigest: checksum,
      allowUnverifiedLocalTest: options.allowUnverifiedLocalTest,
    });

    dmgAssetName = dmgAssetName || dmgAsset.name;
    if (!manifestUrl) {
      const manifestAsset = assetByName(
        assets,
        options.channel === 'full' ? 'opl-release-manifest.json' : 'latest-arm64-mac.yml',
      );
      manifestUrl = `https://github.com/${options.appRepo}/releases/download/${tag}/${manifestAsset.name}`;
    }
  }

  const relativeCaskPath = path.join('Casks', channelCaskFilename(options.channel));
  const caskPath = options.caskPath
    ? (path.isAbsolute(options.caskPath) ? options.caskPath : path.join(tapRoot, options.caskPath))
    : path.join(tapRoot, relativeCaskPath);

  const content = renderCask({
    channel: options.channel,
    version,
    updaterVersion,
    checksum,
    manifestUrl,
    downloadUrl: options.downloadUrl || null,
    dmgAssetName,
    dependsOnOplFormula: options.dependsOnOplFormula,
    appRepo: options.appRepo,
  });
  validateRenderedCask({ channel: options.channel, content, usesCsvVersion });

  const previousExists = fs.existsSync(caskPath);
  const previousContent = previousExists ? fs.readFileSync(caskPath, 'utf8') : '';
  const currentCaskSha256 = previousExists ? sha256Text(previousContent) : null;
  const expectedCaskSha256 = sha256Text(content);
  const changed = previousContent !== content;

  if (!options.dryRun) {
    writeCaskAtomically(caskPath, content);
  }

  console.log(JSON.stringify({
    status: options.dryRun ? 'dry_run' : 'rendered',
    channel: options.channel,
    tag,
    version,
    updater_version: updaterVersion,
    cask: caskPath,
    checksum_sha256: checksum,
    manifest_url: manifestUrl,
    current_cask_sha256: currentCaskSha256,
    cask_sha256: expectedCaskSha256,
    changed,
  }, null, 2));
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message);
    if (appReleaseFailurePattern.test(message)) {
      console.error(buildFailureRoute());
    }
    process.exit(1);
  }
}
