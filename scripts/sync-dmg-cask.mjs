#!/usr/bin/env node

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs as parseNodeArgs } from 'node:util';

const releaseTagPattern = /^v(?<version>\d+\.\d+\.\d+)$/;
const semverPattern = /^(?<major>\d+)\.(?<minor>\d+)\.(?<patch>\d+)$/;
const digestPattern = /^sha256:(?<hash>[a-f0-9]{64})$/i;

export function compareSemver(left, right) {
  const lm = String(left ?? '').trim().match(semverPattern);
  const rm = String(right ?? '').trim().match(semverPattern);
  if (!lm?.groups || !rm?.groups) {
    throw new Error(`Invalid SemVer comparison input: ${String(left)} vs ${String(right)}.`);
  }
  for (const key of ['major', 'minor', 'patch']) {
    const diff = Number(lm.groups[key]) - Number(rm.groups[key]);
    if (diff !== 0) return diff > 0 ? 1 : -1;
  }
  return 0;
}

export const TARGETS = {
  'opl-fleet-bridge': {
    token: 'opl-fleet-bridge',
    label: 'OPL Fleet Bridge',
    releaseRepo: 'gaofeng21cn/opl-fleet-bridge',
    dmgName: 'OPL-Fleet-Bridge.dmg',
    defaultCaskPath: path.join('Casks', 'opl-fleet-bridge.rb'),
    tempPrefix: 'opl-fleet-bridge-cask.',
    name: 'OPL Fleet Bridge',
    desc: 'Unified menu bar companion for AI fuel, OPL Link, Gateway & Fleet compute',
    homepage: 'https://github.com/gaofeng21cn/opl-fleet-bridge',
    hasLivecheck: true,
    autoUpdates: true,
    macos: ':sonoma',
    boundaryComments: [
      '  # release_truth_authority: opl-fleet-bridge_release',
      '  # downstream_mirror_only: true',
    ],
    app: 'OPL Fleet Bridge.app',
    uninstall: '',
    zapTrash: [
      '~/.local/state/opl-fleet',
      '~/Library/Application Support/CodexModelManager',
      '~/Library/Application Support/OPL Fleet Agent',
      '~/Library/Application Support/OPL/config/opl-fleet-bridge',
      '~/Library/Application Support/OPL/data/opl-fleet-bridge',
      '~/Library/Application Support/OPL/state/opl-fleet-bridge',
      '~/Library/Caches/com.onepersonlab.opl-fleet-bridge',
      '~/Library/Caches/io.github.gaofeng21cn.opl-fleet-agent',
      '~/Library/Caches/io.github.gaofeng21cn.opl-fleet-bridge',
      '~/Library/LaunchAgents/com.onepersonlab.codex-model-manager.sync.plist',
      '~/Library/Logs/OPL/opl-fleet-bridge',
      '~/Library/Preferences/com.onepersonlab.codex-model-manager.plist',
      '~/Library/Preferences/com.onepersonlab.link-host.plist',
      '~/Library/Preferences/io.github.gaofeng21cn.opl-fleet-agent.plist',
      '~/Library/Preferences/io.github.gaofeng21cn.opl-fleet-bridge.plist',
    ],
  },
  'opl-netfleet': {
    token: 'opl-netfleet',
    label: 'OPL NetFleet',
    releaseRepo: 'gaofeng21cn/opl-netfleet',
    dmgName: 'OPL-NetFleet-macos-arm64.dmg',
    checksumName: 'OPL-NetFleet-macos-arm64.dmg.sha256',
    defaultCaskPath: path.join('Casks', 'opl-netfleet.rb'),
    tempPrefix: 'opl-netfleet-cask.',
    name: 'OPL NetFleet',
    desc: 'Unified proxy and service-card routing control plane',
    homepage: 'https://github.com/gaofeng21cn/opl-netfleet',
    livecheck: {
      url: 'https://github.com/gaofeng21cn/opl-netfleet/releases/download/macos-stable/appcast.xml',
      strategy: ':sparkle, &:short_version',
    },
    appcastReleaseTag: 'macos-stable',
    autoUpdates: true,
    arch: ':arm64',
    macos: ':ventura',
    boundaryComments: [
      '  # release_truth_authority: opl-netfleet_release',
      '  # downstream_mirror_only: true',
    ],
    app: 'OPL NetFleet.app',
    uninstall: '',
    zapTrash: [
      '~/.cache/opl-netfleet',
      '~/Library/Application Support/OPL NetFleet',
      '~/Library/Application Support/OPL/config/opl-netfleet',
      '~/Library/Application Support/OPL/data/opl-netfleet',
      '~/Library/Application Support/OPL/state/opl-netfleet',
      '~/Library/Caches/com.onepersonlab.netfleet',
      '~/Library/Caches/com.onepersonlab.opl-netfleet',
      '~/Library/Logs/OPL NetFleet',
      '~/Library/Logs/OPL/opl-netfleet',
      '~/Library/Preferences/com.onepersonlab.netfleet.plist',
      '~/Library/Saved Application State/com.onepersonlab.netfleet.savedState',
    ],
  },
  'photo-steward': {
    token: 'photo-steward',
    label: 'Photo Steward',
    releaseRepo: 'gaofeng21cn/photo-steward',
    dmgName: 'Photo-Steward.dmg',
    checksumName: 'Photo-Steward.dmg.sha256',
    defaultCaskPath: path.join('Casks', 'photo-steward.rb'),
    tempPrefix: 'photo-steward-cask.',
    name: 'Photo Steward',
    desc: 'Guarded iCloud Photos mirroring and review console',
    homepage: 'https://github.com/gaofeng21cn/photo-steward',
    hasLivecheck: true,
    autoUpdates: true,
    macos: ':ventura',
    boundaryComments: [
      '  # release_truth_authority: photo-steward_release',
      '  # downstream_mirror_only: true',
    ],
    app: 'Photo Steward.app',
    uninstall: '',
    zapTrash: [
      '~/Library/Application Support/OPL/config/photo-steward',
      '~/Library/Application Support/OPL/data/photo-steward',
      '~/Library/Application Support/OPL/state/photo-steward',
      '~/Library/Application Support/Photo Steward',
      '~/Library/Caches/com.onepersonlab.photo-steward',
      '~/Library/Caches/com.photosteward.photo-center',
      '~/Library/Logs/OPL/photo-steward',
      '~/Library/Logs/Photo Steward',
      '~/Library/Preferences/com.photosteward.photo-center.plist',
      '~/Library/Saved Application State/com.photosteward.photo-center.savedState',
    ],
  },
};

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function getTargetConfig(target) {
  const config = typeof target === 'string' ? TARGETS[target] : null;
  if (!config) {
    throw new Error(`Unknown target "${target ?? ''}". Expected one of: ${Object.keys(TARGETS).join(', ')}.`);
  }
  return config;
}

export function parseArgs(argv = process.argv.slice(2)) {
  const { values } = parseNodeArgs({
    args: argv,
    options: {
      target: { type: 'string' },
      'release-tag': { type: 'string' },
      'cask-path': { type: 'string' },
      'detect-outdated': { type: 'boolean', default: false },
      'allow-downgrade': { type: 'boolean', default: false },
    },
    allowPositionals: false,
    strict: true,
  });

  const detectOutdated = Boolean(values['detect-outdated']);
  const allowDowngrade = Boolean(values['allow-downgrade']);
  const target = values.target;
  if (!detectOutdated && (!target || target.startsWith('--'))) {
    throw new Error(`--target is required and must be one of: ${Object.keys(TARGETS).join(', ')}.`);
  }
  if (target && target.startsWith('--')) {
    throw new Error(`--target is required and must be one of: ${Object.keys(TARGETS).join(', ')}.`);
  }
  const config = target ? getTargetConfig(target) : null;

  const releaseTag = values['release-tag'] ?? '';
  if (values['release-tag'] !== undefined && (!releaseTag || releaseTag.startsWith('--'))) {
    throw new Error('--release-tag requires a value.');
  }

  const caskPath = values['cask-path'] ?? config?.defaultCaskPath ?? '';
  if (values['cask-path'] !== undefined && (!caskPath || caskPath.startsWith('--'))) {
    throw new Error('--cask-path requires a value.');
  }

  return { detectOutdated, allowDowngrade, target: target ?? '', releaseTag, caskPath };
}

export function readCurrentCaskVersion(caskPath) {
  if (!fs.existsSync(caskPath)) return '';
  const content = fs.readFileSync(caskPath, 'utf8');
  return content.match(/^\s*version\s+"([^"]+)"$/m)?.[1] ?? '';
}

export function detectOutdatedTargets({ targets = Object.keys(TARGETS), cwd = process.cwd() } = {}) {
  const outdated = [];
  const checked = [];
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-cask-detect.'));
  try {
    for (const target of targets) {
      const config = getTargetConfig(target);
      const currentVersion = readCurrentCaskVersion(path.resolve(cwd, config.defaultCaskPath));
      try {
        let remoteVersion = '';
        if (config.appcastReleaseTag) {
          const targetDir = path.join(temporaryDirectory, target);
          fs.mkdirSync(targetDir, { recursive: true });
          downloadReleaseAssets(config, config.appcastReleaseTag, targetDir, ['appcast.xml']);
          const tag = releaseTagFromAppcast(
            fs.readFileSync(path.join(targetDir, 'appcast.xml'), 'utf8'),
            target,
          );
          remoteVersion = tag.replace(/^v/, '');
        } else {
          const release = ghJson([
            'release',
            'view',
            '--repo',
            config.releaseRepo,
            '--json',
            'tagName,isDraft,isPrerelease',
          ]);
          remoteVersion = validateRelease(release, '', target).version;
        }
        const isOutdated = !currentVersion || compareSemver(remoteVersion, currentVersion) > 0;
        if (isOutdated) outdated.push(target);
        checked.push({ target, currentVersion, remoteVersion, outdated: isOutdated });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Warning: failed to inspect ${target} (${config.releaseRepo}): ${message}`);
        checked.push({ target, currentVersion, remoteVersion: '', outdated: false, error: message });
      }
    }
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
  return { status: 'detected', outdated, checked };
}

function ghJson(args) {
  return JSON.parse(execFileSync('gh', args, { encoding: 'utf8' }));
}

export function validateRelease(release, requestedTag = '', target = '') {
  const label = target ? getTargetConfig(target).label : 'DMG Cask';
  const tag = String(release?.tagName ?? '');
  const match = tag.match(releaseTagPattern);
  if (!match?.groups?.version) {
    throw new Error(`${label} Homebrew sync requires a vX.Y.Z release tag.`);
  }
  if (requestedTag && tag !== requestedTag) {
    throw new Error(`Release tag mismatch: expected ${requestedTag}, got ${tag}.`);
  }
  if (release.isDraft || release.isPrerelease) {
    throw new Error(`${label} Homebrew sync requires a published, non-prerelease release.`);
  }
  return { tag, version: match.groups.version };
}

export function assetByName(assets, name) {
  const matches = assets.filter((asset) => asset?.name === name);
  if (matches.length !== 1) throw new Error(`Release must contain exactly one ${name} asset.`);
  return matches[0];
}

export function assetDigest(asset) {
  const match = String(asset?.digest ?? '').trim().match(digestPattern);
  if (!match?.groups?.hash) {
    throw new Error(`Release asset ${asset?.name ?? '(unknown)'} must expose a SHA-256 digest.`);
  }
  return match.groups.hash.toLowerCase();
}

export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

export function checksumFromFile(content, target) {
  const { dmgName, checksumName } = getTargetConfig(target);
  const pattern = new RegExp(`^([a-f0-9]{64})  ${escapeRegExp(dmgName)}$`, 'i');
  const match = String(content).trim().match(pattern);
  if (!match) throw new Error(`${checksumName} must contain one checksum for ${dmgName}.`);
  return match[1].toLowerCase();
}

export function releaseTagFromAppcast(content, target) {
  const { label, appcastReleaseTag } = getTargetConfig(target);
  if (!appcastReleaseTag) {
    throw new Error(`${label} does not define an appcast release channel.`);
  }
  const match = String(content).match(
    /<sparkle:shortVersionString>\s*([0-9]+\.[0-9]+\.[0-9]+)\s*<\/sparkle:shortVersionString>/i,
  );
  if (!match) {
    throw new Error(`${label} appcast must declare sparkle:shortVersionString as X.Y.Z.`);
  }
  return `v${match[1]}`;
}

export function verifyDownloadedAssets({ target, release, dmgBytes, checksumBytes }) {
  const { dmgName, checksumName } = getTargetConfig(target);
  const assets = Array.isArray(release.assets) ? release.assets : [];
  const dmgAsset = assetByName(assets, dmgName);
  const actualDmgDigest = sha256(dmgBytes);
  if (actualDmgDigest !== assetDigest(dmgAsset)) {
    throw new Error(`${dmgName} bytes do not match the GitHub asset digest.`);
  }
  if (!checksumName) return actualDmgDigest;

  const checksumAsset = assetByName(assets, checksumName);
  const actualChecksumDigest = sha256(checksumBytes);
  const publishedChecksum = checksumFromFile(checksumBytes.toString('utf8'), target);
  if (actualChecksumDigest !== assetDigest(checksumAsset)) {
    throw new Error(`${checksumName} bytes do not match the GitHub asset digest.`);
  }
  if (actualDmgDigest !== publishedChecksum) {
    throw new Error(`${dmgName} bytes do not match the published checksum file.`);
  }
  return actualDmgDigest;
}

export function renderCask({ target, version, checksum }) {
  const config = getTargetConfig(target);
  const lines = [
    `cask "${config.token}" do`,
    `  version "${version}"`,
    `  sha256 "${checksum}"`,
    '',
    `  url "https://github.com/${config.releaseRepo}/releases/download/v#{version}/${config.dmgName}"`,
    `  name "${config.name}"`,
    `  desc "${config.desc}"`,
    `  homepage "${config.homepage}"`,
    '',
  ];

  if (config.livecheck) {
    lines.push(
      '  livecheck do',
      `    url ${config.livecheck.url ? `"${config.livecheck.url}"` : ':url'}`,
      `    strategy ${config.livecheck.strategy}`,
      '  end',
      '',
    );
  } else if (config.hasLivecheck) {
    lines.push(
      '  livecheck do',
      '    url :url',
      '    strategy :github_latest',
      '  end',
      '',
    );
  }

  if (config.autoUpdates) {
    lines.push('  auto_updates true');
  }

  if (config.arch) {
    lines.push(`  depends_on arch: ${config.arch}`);
  }

  lines.push(
    `  depends_on macos: ${config.macos}`,
    '',
    ...config.boundaryComments,
    '',
    `  app "${config.app}"`,
  );

  if (config.uninstall) {
    lines.push('', config.uninstall);
  }

  if (Array.isArray(config.zapTrash) && config.zapTrash.length > 0) {
    lines.push(
      '',
      '  zap trash: [',
      ...config.zapTrash.map((entry) => `    "${entry}",`),
      '  ]',
    );
  }

  lines.push('end', '');
  return lines.join('\n');
}

export function writeAtomically(targetPath, content) {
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

function downloadReleaseAssets(config, tag, destination, assetNames) {
  execFileSync('gh', [
    'release',
    'download',
    tag,
    '--repo',
    config.releaseRepo,
    '--dir',
    destination,
    ...assetNames.flatMap((name) => ['--pattern', name]),
  ], { stdio: 'inherit' });
}

export function main(argv = process.argv.slice(2)) {
  const options = parseArgs(argv);
  if (options.detectOutdated) {
    const targets = options.target ? [options.target] : Object.keys(TARGETS);
    const result = detectOutdatedTargets({ targets });
    console.log(JSON.stringify(result, null, 2));
    return;
  }
  const config = getTargetConfig(options.target);
  try {
    const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), config.tempPrefix));
    try {
      let releaseTag = options.releaseTag;
      if (!releaseTag && config.appcastReleaseTag) {
        downloadReleaseAssets(config, config.appcastReleaseTag, temporaryDirectory, ['appcast.xml']);
        releaseTag = releaseTagFromAppcast(
          fs.readFileSync(path.join(temporaryDirectory, 'appcast.xml'), 'utf8'),
          options.target,
        );
      }
      const viewArgs = ['release', 'view'];
      if (releaseTag) viewArgs.push(releaseTag);
      viewArgs.push('--repo', config.releaseRepo, '--json', 'tagName,isDraft,isPrerelease,assets');
      const release = ghJson(viewArgs);
      const { tag, version } = validateRelease(release, releaseTag, options.target);
      const currentVersion = readCurrentCaskVersion(options.caskPath);
      if (currentVersion && compareSemver(version, currentVersion) < 0 && !options.allowDowngrade) {
        throw new Error(
          `Refusing to downgrade ${options.target} from ${currentVersion} to ${version}. Pass --allow-downgrade only for an intentional rollback.`,
        );
      }
      const assetsToDownload = [config.dmgName];
      if (config.checksumName) assetsToDownload.push(config.checksumName);
      downloadReleaseAssets(config, tag, temporaryDirectory, assetsToDownload);
      const checksum = verifyDownloadedAssets({
        target: options.target,
        release,
        dmgBytes: fs.readFileSync(path.join(temporaryDirectory, config.dmgName)),
        checksumBytes: config.checksumName
          ? fs.readFileSync(path.join(temporaryDirectory, config.checksumName))
          : undefined,
      });
      writeAtomically(options.caskPath, renderCask({ target: options.target, version, checksum }));
      console.log(JSON.stringify({
        status: 'rendered',
        target: options.target,
        tag,
        version,
        checksum,
        cask: options.caskPath,
      }, null, 2));
    } finally {
      fs.rmSync(temporaryDirectory, { recursive: true, force: true });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const wrapped = new Error(message);
    wrapped.releaseRepo = config.releaseRepo;
    throw wrapped;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(fs.realpathSync(process.argv[1])).href) {
  try {
    main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    if (error && typeof error === 'object' && 'releaseRepo' in error && error.releaseRepo) {
      console.error(`Route this failure to the release owner for ${error.releaseRepo}; the Tap is only a downstream Cask projection.`);
    }
    process.exit(1);
  }
}
