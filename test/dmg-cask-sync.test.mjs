import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  TARGETS,
  checksumFromFile,
  compareSemver,
  detectOutdatedTargets,
  parseArgs,
  readCurrentCaskVersion,
  releaseTagFromAppcast,
  renderCask,
  validateRelease,
  verifyDownloadedAssets,
  writeAtomically,
} from '../scripts/sync-dmg-cask.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const digest = (content) => createHash('sha256').update(content).digest('hex');

const renames = JSON.parse(fs.readFileSync(path.join(root, 'cask_renames.json'), 'utf8'));
for (const retired of [
  'opl-codex-model-manager',
  'opl-codex-models',
  'opl-fleet-agent',
  'opl-fleet-host',
  'opl-fleet-link',
  'opl-gateway-companion',
  'opl-gemini-companion',
]) {
  assert.equal(renames[retired], 'opl-fleet-bridge', `${retired} migrates directly to OPL Fleet Bridge`);
}
assert.equal(renames['opl-link'], undefined, 'opl-link is an independent tri-platform product and must not alias to opl-fleet-bridge');
assert.ok(fs.existsSync(path.join(root, 'Casks/opl-fleet-bridge.rb')));
assert.ok(!fs.existsSync(path.join(root, 'Casks/opl-codex-models.rb')));
assert.ok(!fs.existsSync(path.join(root, 'Casks/opl-codex-model-manager.rb')));
assert.ok(!fs.existsSync(path.join(root, 'Casks/opl-gemini-companion.rb')));
assert.deepEqual(
  Object.keys(TARGETS),
  [
    'opl-fleet-bridge',
    'opl-netfleet',
    'photo-steward',
  ],
);

assert.deepEqual(parseArgs(['--target', 'opl-fleet-bridge']), {
  detectOutdated: false,
  allowDowngrade: false,
  target: 'opl-fleet-bridge',
  releaseTag: '',
  caskPath: path.join('Casks', 'opl-fleet-bridge.rb'),
});
assert.deepEqual(
  parseArgs(['--target', 'opl-fleet-bridge', '--release-tag', 'v1.0.1', '--cask-path', '/tmp/custom.rb']),
  { detectOutdated: false, allowDowngrade: false, target: 'opl-fleet-bridge', releaseTag: 'v1.0.1', caskPath: '/tmp/custom.rb' },
);
assert.deepEqual(parseArgs(['--detect-outdated']), {
  detectOutdated: true,
  allowDowngrade: false,
  target: '',
  releaseTag: '',
  caskPath: '',
});
assert.equal(compareSemver('1.10.0', '1.9.9'), 1);
assert.equal(compareSemver('0.9.69', '0.9.70'), -1);
assert.equal(compareSemver('1.0.1', '1.0.1'), 0);
assert.equal(readCurrentCaskVersion(path.join(root, 'Casks', 'missing.rb')), '');
assert.throws(() => parseArgs([]), /--target is required/);
assert.throws(() => parseArgs(['--target', 'unknown']), /Unknown target/);
assert.throws(() => parseArgs(['--target', 'opl-fleet-bridge', '--wat', '1']), /Unknown option/);

const targetCases = [
  {
    target: 'opl-fleet-bridge',
    sampleVersion: '1.0.1',
    sampleChecksum: 'f0a1d74fe0b20e77580ab923b6c1f18fb8ca3536e12ab6b69d9cdd20e1dc3574',
    wrongDmgName: 'Other.dmg',
    assertCask(content) {
      assert.match(content, /depends_on macos: :sonoma/);
      assert.match(content, /auto_updates true/);
      assert.match(content, /strategy :github_latest/);
      assert.match(content, /desc "Unified menu bar companion for AI fuel, OPL Link, Gateway & Fleet compute"/);
      assert.match(content, /app "OPL Fleet Bridge\.app"/);
      assert.match(content, /zap trash: \[/);
      assert.doesNotMatch(content, /depends_on formula:/);
    },
  },
  {
    target: 'opl-netfleet',
    sampleVersion: '0.9.70',
    sampleChecksum: '2e9a7f4726480b282b4da9745910d001317676acc856f7d5f40f1361a366f79a',
    wrongDmgName: 'OPL-NetFleet.dmg',
    assertCask(content) {
      assert.match(content, /depends_on arch: :arm64/);
      assert.match(content, /depends_on macos: :ventura/);
      assert.match(content, /auto_updates true/);
      assert.ok(content.includes('url "https://github.com/gaofeng21cn/opl-netfleet/releases/download/macos-stable/appcast.xml"'));
      assert.match(content, /strategy :sparkle, &:short_version/);
      assert.match(content, /app "OPL NetFleet\.app"/);
      assert.match(content, /zap trash: \[/);
      assert.doesNotMatch(content, /depends_on formula:/);
    },
  },
  {
    target: 'photo-steward',
    sampleVersion: '0.4.20',
    sampleChecksum: '22fd5857e531a7e66c7271adef64fc49647c01e077935ade09f87791391106b3',
    wrongDmgName: 'Other.dmg',
    assertCask(content) {
      assert.match(content, /depends_on macos: :ventura/);
      assert.match(content, /auto_updates true/);
      assert.match(content, /strategy :github_latest/);
      assert.match(content, /app "Photo Steward\.app"/);
      assert.match(content, /zap trash: \[/);
      assert.doesNotMatch(content, /depends_on formula:/);
    },
  },
];

const appcastFixture = `<?xml version="1.0"?>
<rss xmlns:sparkle="http://www.andymatuschak.org/xml-namespaces/sparkle">
  <channel><item>
    <sparkle:shortVersionString>0.9.70</sparkle:shortVersionString>
  </item></channel>
</rss>`;
assert.equal(releaseTagFromAppcast(appcastFixture, 'opl-netfleet'), 'v0.9.70');
assert.throws(
  () => releaseTagFromAppcast('<rss></rss>', 'opl-netfleet'),
  /shortVersionString/,
);
assert.throws(
  () => releaseTagFromAppcast(appcastFixture, 'opl-fleet-bridge'),
  /does not define an appcast release channel/,
);

for (const testCase of targetCases) {
  const config = TARGETS[testCase.target];
  const sampleTag = `v${testCase.sampleVersion}`;

  assert.deepEqual(
    validateRelease({ tagName: sampleTag, isDraft: false, isPrerelease: false }, '', testCase.target),
    { tag: sampleTag, version: testCase.sampleVersion },
  );
  assert.throws(
    () => validateRelease({ tagName: sampleTag, isDraft: false, isPrerelease: true }, '', testCase.target),
    /published, non-prerelease/,
  );
  assert.throws(
    () => validateRelease({ tagName: `${sampleTag}-beta.1`, isDraft: false, isPrerelease: false }, '', testCase.target),
    /vX\.Y\.Z/,
  );
  assert.throws(
    () => validateRelease({ tagName: sampleTag, isDraft: false, isPrerelease: false }, 'v9.9.9', testCase.target),
    /Release tag mismatch/,
  );

  assert.equal(checksumFromFile(`${testCase.sampleChecksum}  ${config.dmgName}\n`, testCase.target), testCase.sampleChecksum);
  assert.throws(
    () => checksumFromFile(`${testCase.sampleChecksum}  ${testCase.wrongDmgName}\n`, testCase.target),
    /one checksum/,
  );

  const dmgBytes = Buffer.from(`signed-and-notarized-dmg-fixture-${testCase.target}`);
  const publishedChecksum = digest(dmgBytes);
  const checksumBytes = Buffer.from(`${publishedChecksum}  ${config.dmgName}\n`);
  const release = {
    assets: [
      { name: config.dmgName, digest: `sha256:${publishedChecksum}` },
      { name: config.checksumName, digest: `sha256:${digest(checksumBytes)}` },
    ],
  };
  assert.equal(
    verifyDownloadedAssets({ target: testCase.target, release, dmgBytes, checksumBytes }),
    publishedChecksum,
  );
  assert.throws(
    () => verifyDownloadedAssets({
      target: testCase.target,
      release,
      dmgBytes: Buffer.from('tampered'),
      checksumBytes,
    }),
    /GitHub asset digest/,
  );

  const checkedInCask = fs.readFileSync(path.join(root, config.defaultCaskPath), 'utf8');
  const checkedInVersion = checkedInCask.match(/^  version "(?<version>\d+\.\d+\.\d+)"$/m)?.groups?.version;
  const checkedInChecksum = checkedInCask.match(/^  sha256 "(?<checksum>[a-f0-9]{64})"$/m)?.groups?.checksum;
  assert.ok(checkedInVersion);
  assert.ok(checkedInChecksum);
  const rendered = renderCask({
    target: testCase.target,
    version: checkedInVersion,
    checksum: checkedInChecksum,
  });
  assert.equal(checkedInCask, rendered);
  testCase.assertCask(checkedInCask);

  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), `${testCase.target}-atomic.`));
  try {
    const targetPath = path.join(temporaryDirectory, config.defaultCaskPath);
    writeAtomically(targetPath, rendered);
    assert.equal(fs.readFileSync(targetPath, 'utf8'), rendered);
    assert.deepEqual(fs.readdirSync(path.dirname(targetPath)), [path.basename(config.defaultCaskPath)]);
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
}

const cliTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-dmg-cask-cli.'));
try {
  const binDir = path.join(cliTmp, 'bin');
  fs.mkdirSync(binDir, { recursive: true });
  const dmgBytes = Buffer.from('cli-e2e-dmg-fixture');
  const dmgHash = digest(dmgBytes);
  const netfleetChecksumBytes = Buffer.from(`${dmgHash}  OPL-NetFleet-macos-arm64.dmg\n`);
  const netfleetChecksumHash = digest(netfleetChecksumBytes);
  const netfleetReleaseJson = JSON.stringify({
    tagName: 'v0.9.70',
    isDraft: false,
    isPrerelease: false,
    assets: [
      { name: 'OPL-NetFleet-macos-arm64.dmg', digest: `sha256:${dmgHash}` },
      { name: 'OPL-NetFleet-macos-arm64.dmg.sha256', digest: `sha256:${netfleetChecksumHash}` },
    ],
  });
  const releaseJson = JSON.stringify({
    tagName: 'v1.0.1',
    isDraft: false,
    isPrerelease: false,
    assets: [
      { name: 'OPL-Fleet-Bridge.dmg', digest: `sha256:${dmgHash}` },
    ],
  });
  const ghPath = path.join(binDir, 'gh');
  fs.writeFileSync(ghPath, `#!/usr/bin/env bash
set -euo pipefail
if [ "$1" = "release" ] && [ "$2" = "view" ]; then
  if [ "\${3:-}" = "v0.9.70" ]; then
    printf '%s' '${netfleetReleaseJson}'
  else
    printf '%s' '${releaseJson}'
  fi
  exit 0
fi
if [ "$1" = "release" ] && [ "$2" = "download" ]; then
  tag="\${3:-}"
  dest=""
  pattern=""
  while [ "$#" -gt 0 ]; do
    if [ "$1" = "--dir" ]; then
      dest="$2"
      shift 2
      continue
    fi
    if [ "$1" = "--pattern" ]; then
      pattern="$2"
      shift 2
      continue
    fi
    shift
  done
  if [ "$pattern" = "appcast.xml" ]; then
    printf '%s' '${appcastFixture}' > "$dest/appcast.xml"
    exit 0
  fi
  if [ "$tag" = "v0.9.70" ]; then
    printf '%s' '${dmgBytes.toString('utf8')}' > "$dest/OPL-NetFleet-macos-arm64.dmg"
    printf '%s' '${netfleetChecksumBytes.toString('utf8')}' > "$dest/OPL-NetFleet-macos-arm64.dmg.sha256"
  else
    printf '%s' '${dmgBytes.toString('utf8')}' > "$dest/OPL-Fleet-Bridge.dmg"
  fi
  exit 0
fi
exit 99
`, { mode: 0o755 });

  const cliOk = spawnSync(
    process.execPath,
    [path.join(root, 'scripts/sync-dmg-cask.mjs'), '--target', 'opl-fleet-bridge', '--release-tag', 'v1.0.1'],
    {
      cwd: cliTmp,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}` },
    },
  );
  assert.equal(cliOk.status, 0, cliOk.stderr);
  assert.equal(
    fs.readFileSync(path.join(cliTmp, 'Casks/opl-fleet-bridge.rb'), 'utf8'),
    renderCask({ target: 'opl-fleet-bridge', version: '1.0.1', checksum: dmgHash }),
  );

  const netfleetCli = spawnSync(
    process.execPath,
    [path.join(root, 'scripts/sync-dmg-cask.mjs'), '--target', 'opl-netfleet'],
    {
      cwd: cliTmp,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}` },
    },
  );
  assert.equal(netfleetCli.status, 0, netfleetCli.stderr);
  assert.deepEqual(JSON.parse(netfleetCli.stdout), {
    status: 'rendered',
    target: 'opl-netfleet',
    tag: 'v0.9.70',
    version: '0.9.70',
    checksum: dmgHash,
    cask: path.join('Casks', 'opl-netfleet.rb'),
  });
  assert.equal(
    fs.readFileSync(path.join(cliTmp, 'Casks/opl-netfleet.rb'), 'utf8'),
    renderCask({ target: 'opl-netfleet', version: '0.9.70', checksum: dmgHash }),
  );

  const cliBadArg = spawnSync(
    process.execPath,
    [path.join(root, 'scripts/sync-dmg-cask.mjs'), '--wat'],
    { cwd: cliTmp, encoding: 'utf8' },
  );
  assert.notEqual(cliBadArg.status, 0);
  assert.doesNotMatch(cliBadArg.stderr, /Route this failure/);

  fs.mkdirSync(path.join(cliTmp, 'Casks'), { recursive: true });
  fs.writeFileSync(
    path.join(cliTmp, 'Casks/opl-fleet-bridge.rb'),
    renderCask({ target: 'opl-fleet-bridge', version: '1.0.0', checksum: dmgHash }),
  );
  fs.writeFileSync(
    path.join(cliTmp, 'Casks/opl-netfleet.rb'),
    renderCask({ target: 'opl-netfleet', version: '0.9.70', checksum: dmgHash }),
  );
  fs.writeFileSync(
    path.join(cliTmp, 'Casks/photo-steward.rb'),
    renderCask({ target: 'photo-steward', version: '0.4.20', checksum: dmgHash }),
  );
  const photoReleaseJson = JSON.stringify({
    tagName: 'v0.4.20',
    isDraft: false,
    isPrerelease: false,
  });
  fs.writeFileSync(ghPath, `#!/usr/bin/env bash
set -euo pipefail
if [ "$1" = "release" ] && [ "$2" = "view" ]; then
  if [ "\${4:-}" = "gaofeng21cn/photo-steward" ]; then
    printf '%s' '${photoReleaseJson}'
  elif [ "\${3:-}" = "v0.9.70" ]; then
    printf '%s' '${netfleetReleaseJson}'
  else
    printf '%s' '${releaseJson}'
  fi
  exit 0
fi
if [ "$1" = "release" ] && [ "$2" = "download" ]; then
  dest=""
  while [ "$#" -gt 0 ]; do
    if [ "$1" = "--dir" ]; then dest="$2"; shift 2; continue; fi
    shift
  done
  printf '%s' '${appcastFixture}' > "$dest/appcast.xml"
  exit 0
fi
exit 99
`, { mode: 0o755 });
  const detectCli = spawnSync(
    process.execPath,
    [path.join(root, 'scripts/sync-dmg-cask.mjs'), '--detect-outdated'],
    {
      cwd: cliTmp,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}` },
    },
  );
  assert.equal(detectCli.status, 0, detectCli.stderr);
  assert.deepEqual(JSON.parse(detectCli.stdout).outdated, ['opl-fleet-bridge']);

  // INV-S04-31: remote downgrade must NOT be flagged outdated and direct sync must refuse downgrade
  fs.writeFileSync(
    path.join(cliTmp, 'Casks/opl-fleet-bridge.rb'),
    renderCask({ target: 'opl-fleet-bridge', version: '2.0.0', checksum: dmgHash }),
  );
  const detectDowngrade = spawnSync(
    process.execPath,
    [path.join(root, 'scripts/sync-dmg-cask.mjs'), '--detect-outdated'],
    {
      cwd: cliTmp,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}` },
    },
  );
  assert.equal(detectDowngrade.status, 0, detectDowngrade.stderr);
  assert.deepEqual(JSON.parse(detectDowngrade.stdout).outdated, []);

  const beforeDowngrade = fs.readFileSync(path.join(cliTmp, 'Casks/opl-fleet-bridge.rb'), 'utf8');
  const blockedDowngrade = spawnSync(
    process.execPath,
    [path.join(root, 'scripts/sync-dmg-cask.mjs'), '--target', 'opl-fleet-bridge', '--release-tag', 'v1.0.1'],
    {
      cwd: cliTmp,
      encoding: 'utf8',
      env: { ...process.env, PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}` },
    },
  );
  assert.notEqual(blockedDowngrade.status, 0);
  assert.match(blockedDowngrade.stderr, /Refusing to downgrade/);
  assert.equal(fs.readFileSync(path.join(cliTmp, 'Casks/opl-fleet-bridge.rb'), 'utf8'), beforeDowngrade);

} finally {
  fs.rmSync(cliTmp, { recursive: true, force: true });
}

console.log('DMG Cask sync tests passed.');
