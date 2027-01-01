import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  formulaMetadataFromArtifact,
  prebuiltFrameworkReleaseArchiveUrl,
  renderFormula,
  resolveTransportArchive,
  writeFormulaAtomically,
} from '../scripts/sync-formula-from-framework-artifact.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');

const formulaDir = path.join(root, 'Formula');
const formulaPublished = fs.existsSync(path.join(formulaDir, 'opl.rb'));
const formulaFiles = fs.existsSync(formulaDir)
  ? fs.readdirSync(formulaDir).filter((name) => name.endsWith('.rb')).sort()
  : [];
assert.deepEqual(
  formulaFiles.filter((name) => name !== 'opl.rb'),
  [],
  'the tap may publish only Formula/opl.rb',
);

if (formulaPublished) {
  const oplFormula = read('Formula/opl.rb');
  assert.match(oplFormula, /depends_on "node@24"/);
  assert.match(oplFormula, /node_bin = HOMEBREW_PREFIX\/"opt\/node@24\/bin"/);
  assert.doesNotMatch(oplFormula, /npm = formula_opt_bin/);
  assert.match(oplFormula, /write_env_script libexec\/"bin\/opl", PATH: "#\{node_bin\}:\$PATH"/);
  assert.match(oplFormula, /write_env_script libexec\/"packages\/daemon\/bin\/opld", PATH: "#\{node_bin\}:\$PATH"/);
  assert.match(oplFormula, /ENV\["PATH"\] = "\/usr\/bin:\/bin"/);
}

const caskFiles = fs.readdirSync(path.join(root, 'Casks'))
  .filter((name) => name.endsWith('.rb'))
  .sort();
assert.deepEqual(
  caskFiles.filter((name) => ![
    'one-person-lab-nightly.rb',
    'opl-fleet-bridge.rb',
    'opl-netfleet.rb',
    'photo-steward.rb',
  ].includes(name)),
  ['one-person-lab-full.rb', 'one-person-lab.rb'],
  'the tap may publish only the Stable, Full, optional Nightly, and three independent utility casks',
);
assert.ok(caskFiles.includes('opl-fleet-bridge.rb'), 'the unified OPL Tap must publish OPL Fleet Bridge');
for (const utility of ['opl-netfleet.rb', 'photo-steward.rb']) {
  assert.ok(caskFiles.includes(utility), `the unified OPL Tap must publish ${utility}`);
}
for (const retired of ['opl-fleet-agent.rb', 'opl-fleet-host.rb', 'opl-fleet-link.rb', 'opl-gateway-companion.rb']) {
  assert.ok(!caskFiles.includes(retired), `${retired} must be retired in favor of OPL Fleet Bridge`);
}

const standardCask = read('Casks/one-person-lab.rb');
const fullCask = read('Casks/one-person-lab-full.rb');
const nightlyPath = path.join(root, 'Casks/one-person-lab-nightly.rb');
const hasNightlyCask = fs.existsSync(nightlyPath);

function assertCsvStableCask(content, { token, dmgPrefix, requiresFormula }) {
  assert.match(content, new RegExp(`^cask "${token}" do$`, 'm'));
  const versionMatch = content.match(/^\s*version "([^"]+)"$/m);
  assert.ok(versionMatch, `${token} must declare version`);
  const rawVersion = versionMatch[1];
  assert.match(content, /^\s*sha256 "[a-f0-9]{64}"$/m, `${token} must declare a 64-char sha256`);
  if (rawVersion.includes(',')) {
    const parts = rawVersion.split(',');
    assert.equal(parts.length, 2, `${token} CSV version must use updater,display semantics`);
    assert.ok(parts[0] && parts[1], `${token} CSV version parts must be non-empty`);
    assert.match(
      content,
      new RegExp(`^\\s*url "https://github\\.com/gaofeng21cn/one-person-lab-app/releases/download/v#\\{version\\.csv\\.second\\}/${dmgPrefix}-#\\{version\\.csv\\.second\\}-mac-arm64\\.dmg"$`, 'm'),
      `${token} URL must bind the display version`,
    );
  } else {
    assert.match(
      rawVersion,
      /^(?:[1-9]|1[0-9])\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)(?:-r[1-9][0-9]*)?$/,
      `${token} non-CSV version must use canonical GA SemVer (1..19.Y.Z)`,
    );
    const escapedVer = rawVersion.replaceAll('.', '\\.');
    assert.match(
      content,
      new RegExp(`^\\s*url "https://github\\.com/gaofeng21cn/one-person-lab-app/releases/download/v(?:#\\{version\\}|${escapedVer})/${dmgPrefix}-(?:#\\{version\\}|${escapedVer})-mac-arm64\\.dmg"$`, 'm'),
      `${token} URL must bind the GA SemVer version`,
    );
  }
  assert.match(content, /^\s*depends_on arch: :arm64$/m);
  assert.match(content, /^\s*depends_on macos: :ventura$/m);
  assert.doesNotMatch(content, /depends_on macos: :big_sur/);
  assert.doesNotMatch(content, /immutable/i);
  assert.equal(
    /depends_on formula: "opl"/.test(content),
    requiresFormula,
    `${token} Formula dependency expectation mismatch`,
  );
}

assertCsvStableCask(standardCask, {
  token: 'one-person-lab',
  dmgPrefix: 'One-Person-Lab',
  requiresFormula: formulaPublished,
});
assert.match(standardCask, /conflicts_with cask: \["one-person-lab-full", "one-person-lab-nightly"\]/);
assert.match(standardCask, /^\s*auto_updates true$/m);
assert.doesNotMatch(standardCask, /One-Person-Lab-Full/);

assertCsvStableCask(fullCask, {
  token: 'one-person-lab-full',
  dmgPrefix: 'One-Person-Lab-Full',
  requiresFormula: false,
});
assert.match(fullCask, /conflicts_with cask: \["one-person-lab", "one-person-lab-nightly"\]/);
assert.doesNotMatch(fullCask, /releases\/latest/);
assert.doesNotMatch(fullCask, /releases\/download\/v[^/]+-full-[a-f0-9]{12}\//);

if (hasNightlyCask) {
  const nightlyCask = read('Casks/one-person-lab-nightly.rb');
  assert.match(nightlyCask, /^cask "one-person-lab-nightly" do$/m);
  const nightlyVersionMatch = nightlyCask.match(/^\s*version "([^"]+)"$/m);
  assert.ok(nightlyVersionMatch, 'one-person-lab-nightly must declare version');
  const nightlyPattern = /^[0-9]{2}\.(?:[1-9]|1[0-2])\.(?:[1-9]|[12][0-9]|3[01])-nightly(?:\.r[1-9])?$/;
  if (nightlyVersionMatch[1].includes(',')) {
    const parts = nightlyVersionMatch[1].split(',');
    assert.equal(parts.length, 2, 'one-person-lab-nightly CSV version must use updater,display semantics');
    assert.ok(parts[0], 'one-person-lab-nightly CSV updater version must be non-empty');
    assert.match(parts[1], nightlyPattern);
    assert.match(
      nightlyCask,
      /^\s*url "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app\/releases\/download\/v#\{version\.csv\.second\}\/One-Person-Lab-[^"]+-mac-arm64\.dmg"$/m,
    );
  } else {
    assert.match(nightlyVersionMatch[1], nightlyPattern);
    assert.match(
      nightlyCask,
      /^\s*url "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app\/releases\/download\/v#\{version\}\/One-Person-Lab-[^"]+-mac-arm64\.dmg"$/m,
    );
  }
  assert.match(nightlyCask, /^\s*sha256 "[a-f0-9]{64}"$/m);
  assert.match(nightlyCask, /conflicts_with cask: \["one-person-lab", "one-person-lab-full"\]/);
  assert.match(nightlyCask, /^\s*auto_updates true$/m);
  assert.match(nightlyCask, /^\s*depends_on arch: :arm64$/m);
  assert.match(nightlyCask, /^\s*depends_on macos: :ventura$/m);
  assert.doesNotMatch(nightlyCask, /depends_on macos: :big_sur/);
  assert.doesNotMatch(nightlyCask, /One-Person-Lab-Full/);
  assert.equal(
    /depends_on formula: "opl"/.test(nightlyCask),
    formulaPublished,
    'one-person-lab-nightly.rb Formula dependency must match Formula/opl.rb publication',
  );
}

const frameworkSha = '1'.repeat(40);
const frameworkArtifactDigest = `sha256:${'4'.repeat(64)}`;
const frameworkArtifact = `ghcr.io/gaofeng21cn/one-person-lab-framework@${frameworkArtifactDigest}`;
const manifestFixture = {
  artifactType: 'application/vnd.onepersonlab.framework.v1',
  annotations: {
    'org.opencontainers.image.version': '0.2.1',
    'org.opencontainers.image.revision': frameworkSha,
    'org.opencontainers.image.source': 'https://github.com/gaofeng21cn/one-person-lab',
  },
  layers: [{ mediaType: 'application/vnd.onepersonlab.framework.source.v1+gzip', digest: `sha256:${'2'.repeat(64)}` }],
};
const formulaMetadata = formulaMetadataFromArtifact(manifestFixture, frameworkArtifact, frameworkArtifactDigest);
assert.equal(formulaMetadata.version, '0.2.1');
assert.throws(
  () => formulaMetadataFromArtifact(manifestFixture, frameworkArtifact.replace('one-person-lab-framework', 'other'), frameworkArtifactDigest),
  /canonical immutable/,
);
assert.throws(
  () => formulaMetadataFromArtifact({ ...manifestFixture, layers: [] }, frameworkArtifact, frameworkArtifactDigest),
  /Invalid Framework/,
);

const renderedFormula = renderFormula({
  ...formulaMetadata,
  transportSha256: '3'.repeat(64),
});
assert.match(renderedFormula, /version "0\.2\.1"/);
assert.match(renderedFormula, new RegExp(`url "https://github\\.com/gaofeng21cn/one-person-lab/archive/${frameworkSha}\\.tar\\.gz"`));
assert.match(renderedFormula, new RegExp(`sha256 "${'3'.repeat(64)}"`));
assert.match(renderedFormula, /depends_on "node@24"/);
assert.match(renderedFormula, /ENV\["npm_config_cache"\] = buildpath\/"\.npm-cache"/);
assert.match(renderedFormula, /node_bin = HOMEBREW_PREFIX\/"opt\/node@24\/bin"/);
assert.doesNotMatch(renderedFormula, /npm = formula_opt_bin/);
assert.match(renderedFormula, /write_env_script libexec\/"bin\/opl", PATH: "#\{node_bin\}:\$PATH"/);
assert.match(renderedFormula, /write_env_script libexec\/"packages\/daemon\/bin\/opld", PATH: "#\{node_bin\}:\$PATH"/);
assert.match(renderedFormula, /ENV\["PATH"\] = "\/usr\/bin:\/bin"/);
assert.match(renderedFormula, /packages\/daemon\/dist\/cli\/bin-opl\.js/);
assert.match(renderedFormula, /system npm, "ci", "--omit=dev", "--ignore-scripts"/);
assert.match(renderedFormula, /system npm, "ci", "--ignore-scripts"/);
assert.match(renderedFormula, /system npm, "prune", "--omit=dev", "--ignore-scripts"/);
assert.match(renderedFormula, /system npm, "run", "build"/);
assert.match(renderedFormula, /def caveats/);
assert.match(renderedFormula, /opl doctor --json/);
assert.match(renderedFormula, /opl pack --help/);
assert.doesNotMatch(renderedFormula, /system .*"opl", "install"/);

{
  const prebuiltBytes = Buffer.from('prebuilt-framework-tarball');
  const prebuiltSha = crypto.createHash('sha256').update(prebuiltBytes).digest('hex');
  const prebuiltUrl = prebuiltFrameworkReleaseArchiveUrl('0.2.1');
  const legacyPrebuiltUrl = prebuiltFrameworkReleaseArchiveUrl('0.2.1', 'framework-v');
  assert.equal(
    prebuiltUrl,
    'https://github.com/gaofeng21cn/one-person-lab/releases/download/v0.2.1/one-person-lab-framework-0.2.1.tar.gz',
  );
  assert.equal(
    legacyPrebuiltUrl,
    'https://github.com/gaofeng21cn/one-person-lab/releases/download/framework-v0.2.1/one-person-lab-framework-0.2.1.tar.gz',
  );
  const resolvedPrebuilt = await resolveTransportArchive(
    { ...formulaMetadata, packageSha256: prebuiltSha },
    async (url) => {
      assert.equal(url, prebuiltUrl);
      return new Response(prebuiltBytes, { status: 200 });
    },
  );
  assert.deepEqual(resolvedPrebuilt, {
    archiveUrl: prebuiltUrl,
    transportSha256: prebuiltSha,
    transportKind: 'prebuilt_framework_release_archive',
  });
  const renderedPrebuilt = renderFormula({ ...formulaMetadata, ...resolvedPrebuilt });
  assert.ok(renderedPrebuilt.includes(`url "${prebuiltUrl}"`));
  assert.doesNotMatch(renderedPrebuilt, /^  version /m);

  const resolvedLegacy = await resolveTransportArchive(
    { ...formulaMetadata, packageSha256: prebuiltSha },
    async (url) => {
      if (url === prebuiltUrl) return new Response('missing', { status: 404 });
      assert.equal(url, legacyPrebuiltUrl);
      return new Response(prebuiltBytes, { status: 200 });
    },
  );
  assert.deepEqual(resolvedLegacy, {
    archiveUrl: legacyPrebuiltUrl,
    transportSha256: prebuiltSha,
    transportKind: 'prebuilt_framework_release_archive',
  });
  const renderedLegacy = renderFormula({ ...formulaMetadata, ...resolvedLegacy });
  assert.ok(renderedLegacy.includes(`url "${legacyPrebuiltUrl}"`));
  assert.doesNotMatch(renderedLegacy, /^  version /m);

  await assert.rejects(
    () =>
      resolveTransportArchive(
        { ...formulaMetadata, packageSha256: 'a'.repeat(64) },
        async () => new Response(prebuiltBytes, { status: 200 }),
      ),
    /digest mismatch/,
  );

  const sourceBytes = Buffer.from('legacy-github-source-tarball');
  const sourceSha = crypto.createHash('sha256').update(sourceBytes).digest('hex');
  const seenUrls = [];
  await assert.rejects(
    () =>
      resolveTransportArchive(
        formulaMetadata,
        async (url) => {
          seenUrls.push(url);
          if (url === prebuiltUrl || url === legacyPrebuiltUrl) return new Response('missing', { status: 404 });
          return new Response(sourceBytes, { status: 200 });
        },
      ),
    /org\.opencontainers\.image\.source\.archive\.sha256/,
  );
  assert.deepEqual(seenUrls, [prebuiltUrl, legacyPrebuiltUrl]);
  await assert.rejects(
    () =>
      resolveTransportArchive(
        { ...formulaMetadata, sourceArchiveSha256: 'f'.repeat(64) },
        async (url) => {
          if (url === prebuiltUrl || url === legacyPrebuiltUrl) return new Response('missing', { status: 404 });
          return new Response(sourceBytes, { status: 200 });
        },
      ),
    /Source archive digest mismatch/,
  );
  const resolvedFallback = await resolveTransportArchive(
    { ...formulaMetadata, sourceArchiveSha256: sourceSha },
    async (url) => {
      if (url === prebuiltUrl || url === legacyPrebuiltUrl) return new Response('missing', { status: 404 });
      return new Response(sourceBytes, { status: 200 });
    },
  );
  assert.deepEqual(resolvedFallback, {
    archiveUrl: formulaMetadata.archiveUrl,
    transportSha256: sourceSha,
    transportKind: 'github_source_archive',
  });
}

const atomicFormulaTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-homebrew-atomic-formula-'));
try {
  const atomicFormulaPath = path.join(atomicFormulaTmp, 'Formula/opl.rb');
  writeFormulaAtomically(atomicFormulaPath, renderedFormula);
  assert.equal(fs.readFileSync(atomicFormulaPath, 'utf8'), renderedFormula);
  assert.deepEqual(
    fs.readdirSync(path.dirname(atomicFormulaPath)),
    ['opl.rb'],
    'atomic Formula generation must not leave temporary files',
  );
  const atomicFormulaSyntax = spawnSync('ruby', ['-c', atomicFormulaPath], { encoding: 'utf8' });
  assert.equal(atomicFormulaSyntax.status, 0, atomicFormulaSyntax.stderr);
} finally {
  fs.rmSync(atomicFormulaTmp, { recursive: true, force: true });
}

function writeMockGh(dir, {
  tagName = 'v26.7.12',
  isDraft = false,
  isPrerelease = false,
  assets = [],
  releases = [],
  assetFiles = {},
} = {}) {
  const bin = path.join(dir, 'bin');
  fs.mkdirSync(bin, { recursive: true });
  const fixturesDir = path.join(dir, 'gh-fixtures');
  fs.mkdirSync(fixturesDir, { recursive: true });
  for (const [name, content] of Object.entries(assetFiles)) {
    fs.writeFileSync(path.join(fixturesDir, name), typeof content === 'string' ? content : JSON.stringify(content));
  }
  const gh = path.join(bin, 'gh');
  const payload = JSON.stringify({ tagName, isDraft, isPrerelease, assets });
  const releasesPayload = JSON.stringify(releases);
  fs.writeFileSync(path.join(fixturesDir, '__release.json'), payload);
  fs.writeFileSync(path.join(fixturesDir, '__releases.json'), releasesPayload);
  fs.writeFileSync(gh, `#!/usr/bin/env bash
set -euo pipefail
if [ "$1" = "release" ] && [ "$2" = "view" ]; then
  cat '${fixturesDir}/__release.json'
  exit 0
fi
if [ "$1" = "release" ] && [ "$2" = "list" ]; then
  cat '${fixturesDir}/__releases.json'
  exit 0
fi
if [ "$1" = "release" ] && [ "$2" = "download" ]; then
  dest=""
  pattern=""
  while [ "$#" -gt 0 ]; do
    if [ "$1" = "--dir" ]; then dest="$2"; shift 2; continue; fi
    if [ "$1" = "--pattern" ]; then pattern="$2"; shift 2; continue; fi
    shift
  done
  if [ -n "$pattern" ] && [ -f '${fixturesDir}/'"$pattern" ]; then
    cp '${fixturesDir}/'"$pattern" "$dest/$pattern"
    exit 0
  fi
  echo "missing fixture asset: $pattern" >&2
  exit 1
fi
echo "unexpected gh args: $*" >&2
exit 99
`, { mode: 0o755 });
  return bin;
}

function runSyncCask(cwd, binDir, args) {
  return spawnSync(process.execPath, [path.join(root, 'scripts/sync-cask-from-release.mjs'), ...args], {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      PATH: `${binDir}${path.delimiter}${process.env.PATH ?? ''}`,
    },
  });
}

function assertRubySyntax(filePath) {
  const syntax = spawnSync('ruby', ['-c', filePath], { encoding: 'utf8' });
  assert.equal(syntax.status, 0, syntax.stderr);
}

const successTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-homebrew-boundary-success-'));
try {
  fs.mkdirSync(path.join(successTmp, 'Casks'));
  const shaText = (txt) => `sha256:${crypto.createHash('sha256').update(txt).digest('hex')}`;
  const notarizationText = JSON.stringify({
    status: 'accepted',
    version: '26.7.12',
    dmg_sha256: `sha256:${'a'.repeat(64)}`,
  });
  const gatekeeperText = JSON.stringify({
    notarization_receipt_sha256: shaText(notarizationText),
  });
  const fullManifestText = JSON.stringify({
    schema: 'opl_public_release_manifest.v1',
    status: 'passed',
    version: '26.7.12',
    assets: [
      {
        name: 'One-Person-Lab-Full-26.7.12-mac-arm64.dmg',
        digest: `sha256:${'d'.repeat(64)}`,
      },
    ],
  });
  const successBin = writeMockGh(successTmp, {
    assets: [
      { name: 'One-Person-Lab-26.7.12-mac-arm64.dmg', digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
      { name: 'One-Person-Lab-Full-26.7.12-mac-arm64.dmg', digest: 'sha256:dddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddddd' },
      { name: 'latest-arm64-mac.yml', digest: 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
      { name: 'opl-release-manifest.json', digest: shaText(fullManifestText) },
      { name: 'standard-gatekeeper-launch-policy.json', digest: shaText(gatekeeperText) },
      { name: 'standard-apple-notarization-receipt.json', digest: shaText(notarizationText) },
    ],
    assetFiles: {
      'opl-release-manifest.json': fullManifestText,
      'standard-gatekeeper-launch-policy.json': gatekeeperText,
      'standard-apple-notarization-receipt.json': notarizationText,
    },
  });

  const standardPath = path.join(successTmp, 'Casks/one-person-lab.rb');
  const success = runSyncCask(successTmp, successBin, ['--channel', 'stable', '--release-tag', 'v26.7.12']);
  assert.equal(success.status, 0, success.stderr);
  assertRubySyntax(standardPath);
  const generated = fs.readFileSync(standardPath, 'utf8');
  assert.match(generated, /^cask "one-person-lab" do$/m);
  assert.match(generated, /^\s*version "26\.7\.12"$/m);
  assert.match(generated, /^\s*sha256 "a{64}"$/m);
  assert.match(
    generated,
    /^\s*url "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app\/releases\/download\/v#\{version\}\/One-Person-Lab-#\{version\}-mac-arm64\.dmg"$/m,
  );
  assert.match(generated, /^\s*name "One Person Lab"$/m);
  assert.match(generated, /^\s*homepage "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app"$/m);
  assert.match(generated, /^\s*livecheck do[\s\S]*?^\s*skip\s+"[^"]+"[\s\S]*?^\s*end$/m);
  assert.match(generated, /^\s*auto_updates true$/m);
  assert.match(generated, /^\s*conflicts_with cask: \["one-person-lab-full", "one-person-lab-nightly"\]$/m);
  assert.match(generated, /^\s*depends_on arch: :arm64$/m);
  assert.match(generated, /^\s*depends_on macos: :ventura$/m);
  assert.match(generated, /^\s*app "One Person Lab\.app"$/m);
  assert.doesNotMatch(generated, /depends_on formula: "opl"/);
  assert.doesNotMatch(generated, /One-Person-Lab-Full/);

  fs.mkdirSync(path.join(successTmp, 'Formula'));
  fs.writeFileSync(path.join(successTmp, 'Formula/opl.rb'), '# current Formula\n');
  const successWithFormula = runSyncCask(successTmp, successBin, [
    '--channel',
    'stable',
    '--release-tag',
    'v26.7.12',
    '--with-opl-formula',
  ]);
  assert.equal(successWithFormula.status, 0, successWithFormula.stderr);
  assertRubySyntax(standardPath);
  assert.match(fs.readFileSync(standardPath, 'utf8'), /^\s*depends_on formula: "opl"$/m);

  const fullPath = path.join(successTmp, 'Casks/one-person-lab-full.rb');
  const fullSuccess = runSyncCask(successTmp, successBin, ['--channel', 'full', '--release-tag', 'v26.7.12']);
  assert.equal(fullSuccess.status, 0, fullSuccess.stderr);
  assertRubySyntax(fullPath);
  const generatedFull = fs.readFileSync(fullPath, 'utf8');
  assert.match(generatedFull, /^cask "one-person-lab-full" do$/m);
  assert.match(generatedFull, /^\s*version "26\.7\.12"$/m);
  assert.match(generatedFull, /^\s*sha256 "d{64}"$/m);
  assert.match(
    generatedFull,
    /^\s*url "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app\/releases\/download\/v#\{version\}\/One-Person-Lab-Full-#\{version\}-mac-arm64\.dmg"$/m,
  );
  assert.match(generatedFull, /^\s*conflicts_with cask: \["one-person-lab", "one-person-lab-nightly"\]$/m);
  assert.match(generatedFull, /^\s*depends_on arch: :arm64$/m);
  assert.match(generatedFull, /^\s*depends_on macos: :ventura$/m);
  assert.match(generatedFull, /^\s*app "One Person Lab\.app"$/m);
  assert.match(generatedFull, /^\s*caveats <<~EOS$/m);
  assert.doesNotMatch(generatedFull, /auto_updates true/);
  assert.doesNotMatch(generatedFull, /releases\/latest/);
  assert.doesNotMatch(generatedFull, /depends_on formula: "opl"/);

  const validAttestationText = JSON.stringify({
    schema: 'opl_app_release_attestation.v1',
    status: 'passed',
    release: {
      repository: 'gaofeng21cn/one-person-lab-app',
      tag: 'v26.7.12',
      version: '26.7.12',
    },
    publication_record: {
      publication_intent: {
        payload_assets: [
          {
            name: 'One-Person-Lab-26.7.12-mac-arm64.dmg',
            size_bytes: 123,
            digest: `sha256:${'a'.repeat(64)}`,
          },
        ],
      },
    },
  });
  const unifiedTrustBin = writeMockGh(successTmp, {
    assets: [
      { name: 'One-Person-Lab-26.7.12-mac-arm64.dmg', digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
      { name: 'latest-arm64-mac.yml', digest: 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
      { name: 'opl-release-attestation.json', digest: shaText(validAttestationText) },
    ],
    assetFiles: { 'opl-release-attestation.json': validAttestationText },
  });
  assert.equal(
    runSyncCask(successTmp, unifiedTrustBin, ['--channel', 'stable', '--release-tag', 'v26.7.12']).status,
    0,
  );

  // INV-S04-32: attestation with failed status or mismatched DMG digest must fail closed
  const failedAttestationText = JSON.stringify({
    ...JSON.parse(validAttestationText),
    status: 'failed',
  });
  const failedAttBin = writeMockGh(successTmp, {
    assets: [
      { name: 'One-Person-Lab-26.7.12-mac-arm64.dmg', digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
      { name: 'latest-arm64-mac.yml', digest: 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
      { name: 'opl-release-attestation.json', digest: shaText(failedAttestationText) },
    ],
    assetFiles: { 'opl-release-attestation.json': failedAttestationText },
  });
  const failedAttRes = runSyncCask(successTmp, failedAttBin, ['--channel', 'stable', '--release-tag', 'v26.7.12']);
  assert.notEqual(failedAttRes.status, 0);
  assert.match(failedAttRes.stderr, /status is not passed/i);

  const mismatchedAttText = JSON.stringify({
    ...JSON.parse(validAttestationText),
    publication_record: {
      publication_intent: {
        payload_assets: [
          {
            name: 'One-Person-Lab-26.7.12-mac-arm64.dmg',
            size_bytes: 123,
            digest: `sha256:${'9'.repeat(64)}`,
          },
        ],
      },
    },
  });
  const mismatchedAttBin = writeMockGh(successTmp, {
    assets: [
      { name: 'One-Person-Lab-26.7.12-mac-arm64.dmg', digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
      { name: 'latest-arm64-mac.yml', digest: 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
      { name: 'opl-release-attestation.json', digest: shaText(mismatchedAttText) },
    ],
    assetFiles: { 'opl-release-attestation.json': mismatchedAttText },
  });
  const mismatchedAttRes = runSyncCask(successTmp, mismatchedAttBin, ['--channel', 'stable', '--release-tag', 'v26.7.12']);
  assert.notEqual(mismatchedAttRes.status, 0);
  assert.match(mismatchedAttRes.stderr, /digest mismatch/i);

  // INV-S10-11: legacy fallback standard-local-authorization-policy.json rejected unless explicit local-test flag
  const legacyTrustBin = writeMockGh(successTmp, {
    assets: [
      { name: 'One-Person-Lab-26.7.12-mac-arm64.dmg', digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
      { name: 'latest-arm64-mac.yml', digest: 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
      { name: 'standard-local-authorization-policy.json', digest: 'sha256:cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc' },
    ],
  });
  const legacyRejected = runSyncCask(successTmp, legacyTrustBin, ['--channel', 'stable', '--release-tag', 'v26.7.12']);
  assert.notEqual(legacyRejected.status, 0);
  assert.match(legacyRejected.stderr, /allow-unverified-local-test/);
  assert.equal(
    runSyncCask(successTmp, legacyTrustBin, ['--channel', 'stable', '--release-tag', 'v26.7.12', '--allow-unverified-local-test']).status,
    0,
  );

  const missingTrustBin = writeMockGh(successTmp, {
    assets: [
      { name: 'One-Person-Lab-26.7.12-mac-arm64.dmg', digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
      { name: 'latest-arm64-mac.yml', digest: 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
    ],
  });
  fs.rmSync(standardPath, { force: true });
  const missingTrust = runSyncCask(successTmp, missingTrustBin, ['--channel', 'stable', '--release-tag', 'v26.7.12']);
  assert.notEqual(missingTrust.status, 0);
  assert.match(missingTrust.stderr, /attestation|trust|policy|receipt/i);
  assert.equal(fs.existsSync(standardPath), false);

  const fullBeforeBypass = fs.readFileSync(fullPath, 'utf8');
  const fullFormulaBypass = runSyncCask(successTmp, successBin, [
    '--channel',
    'full',
    '--release-tag',
    'v26.7.12',
    '--with-opl-formula',
  ]);
  assert.notEqual(fullFormulaBypass.status, 0);
  assert.match(fullFormulaBypass.stderr, /full|formula|opl/i);
  assert.equal(fs.readFileSync(fullPath, 'utf8'), fullBeforeBypass);
  assert.doesNotMatch(fs.readFileSync(fullPath, 'utf8'), /depends_on formula: "opl"/);

  const nightlyVersion = '26.7.12-nightly';
  const nightlyBin = writeMockGh(successTmp, {
    tagName: `v${nightlyVersion}`,
    isPrerelease: true,
    assets: [
      { name: `One-Person-Lab-${nightlyVersion}-mac-arm64.dmg`, digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
      { name: 'latest-arm64-mac.yml', digest: 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
    ],
  });
  const nightlyFile = path.join(successTmp, 'Casks/one-person-lab-nightly.rb');
  const nightlySuccess = runSyncCask(successTmp, nightlyBin, ['--channel', 'nightly', '--release-tag', `v${nightlyVersion}`]);
  assert.equal(nightlySuccess.status, 0, nightlySuccess.stderr);
  assertRubySyntax(nightlyFile);
  const generatedNightly = fs.readFileSync(nightlyFile, 'utf8');
  assert.match(generatedNightly, /^# WARNING: Nightly prerelease cask/m);
  assert.match(generatedNightly, /^\s*# notarization_verified: false$/m);
  assert.match(generatedNightly, /^cask "one-person-lab-nightly" do$/m);
  assert.match(generatedNightly, /^\s*version "26\.7\.12-nightly"$/m);
  assert.match(generatedNightly, /^\s*sha256 "a{64}"$/m);
  assert.match(generatedNightly, /^\s*auto_updates true$/m);
  assert.match(generatedNightly, /^\s*conflicts_with cask: \["one-person-lab", "one-person-lab-full"\]$/m);
  assert.match(generatedNightly, /^\s*depends_on arch: :arm64$/m);
  assert.match(generatedNightly, /^\s*depends_on macos: :ventura$/m);
  assert.match(
    generatedNightly,
    /^\s*url "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app\/releases\/download\/v#\{version\}\/One-Person-Lab-#\{version\}-mac-arm64\.dmg"$/m,
  );
  assert.match(generatedNightly, /^\s*app "One Person Lab\.app"$/m);

  const migratedNightlyVersion = '26.7.15-nightly';
  const migratedNightlyAssetVersion = `${migratedNightlyVersion}.29445296888.1`;
  const migratedNightlyBin = writeMockGh(successTmp, {
    tagName: `v${migratedNightlyVersion}`,
    isPrerelease: true,
    assets: [
      { name: `One-Person-Lab-${migratedNightlyAssetVersion}-mac-arm64.dmg`, digest: 'sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' },
      { name: 'latest-arm64-mac.yml', digest: 'sha256:bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb' },
    ],
  });
  const migratedNightly = runSyncCask(successTmp, migratedNightlyBin, [
    '--channel',
    'nightly',
    '--release-tag',
    `v${migratedNightlyVersion}`,
  ]);
  assert.equal(migratedNightly.status, 0, migratedNightly.stderr);
  assertRubySyntax(nightlyFile);
  const generatedMigratedNightly = fs.readFileSync(nightlyFile, 'utf8');
  assert.match(generatedMigratedNightly, /^\s*version "26\.7\.15-nightly"$/m);
  assert.match(
    generatedMigratedNightly,
    /^\s*url "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app\/releases\/download\/v#\{version\}\/One-Person-Lab-26\.7\.15-nightly\.29445296888\.1-mac-arm64\.dmg"$/m,
  );
} finally {
  fs.rmSync(successTmp, { recursive: true, force: true });
}

const noNightlyTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-homebrew-nightly-noop-'));
try {
  fs.mkdirSync(path.join(noNightlyTmp, 'Casks'));
  const noNightlyBin = writeMockGh(noNightlyTmp, { releases: [] });
  const noNightly = runSyncCask(noNightlyTmp, noNightlyBin, ['--channel', 'nightly', '--allow-missing-nightly']);
  assert.equal(noNightly.status, 0, noNightly.stderr);
  assert.deepEqual(JSON.parse(noNightly.stdout), {
    status: 'no_op',
    channel: 'nightly',
    reason: 'no_eligible_published_prerelease',
  });
  assert.equal(fs.existsSync(path.join(noNightlyTmp, 'Casks/one-person-lab-nightly.rb')), false);

  const noNightlyStrict = runSyncCask(noNightlyTmp, noNightlyBin, ['--channel', 'nightly']);
  assert.notEqual(noNightlyStrict.status, 0);
  assert.match(noNightlyStrict.stderr, /nightly|prerelease/i);
  assert.equal(fs.existsSync(path.join(noNightlyTmp, 'Casks/one-person-lab-nightly.rb')), false);
} finally {
  fs.rmSync(noNightlyTmp, { recursive: true, force: true });
}

const failureTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-homebrew-boundary-failure-'));
try {
  fs.mkdirSync(path.join(failureTmp, 'Casks'));
  const failureBin = writeMockGh(failureTmp);

  const result = runSyncCask(failureTmp, failureBin, ['--channel', 'stable']);
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /missing|asset|release/i);
  assert.match(result.stderr, /gaofeng21cn\/one-person-lab-app/);
  assert.equal(fs.readdirSync(path.join(failureTmp, 'Casks')).length, 0);

  for (const [channel, tag] of [
    ['stable', 'v26.7.12-a'],
    ['stable', 'v0.2.3'],
    ['stable', 'v20.1.0'],
    ['nightly', 'v26.7.12-nightly.r0'],
    ['nightly', 'v26.7.12-nightly.r10'],
    ['nightly', 'v26.7.12-nightly.123456789.1'],
    ['nightly', 'v26.7.12-nightly.123456789.0'],
  ]) {
    const invalidVersion = runSyncCask(failureTmp, failureBin, ['--channel', channel, '--release-tag', tag]);
    assert.notEqual(invalidVersion.status, 0);
    assert.match(invalidVersion.stderr, new RegExp(`${channel}|YY\\.M\\.D|version`, 'i'));
    assert.equal(fs.readdirSync(path.join(failureTmp, 'Casks')).length, 0);
  }

  const usage = runSyncCask(failureTmp, failureBin, ['--wat', 'stable']);
  assert.notEqual(usage.status, 0);
  assert.match(usage.stderr, /unknown option|--wat/i);
  assert.doesNotMatch(usage.stderr, /gaofeng21cn\/one-person-lab-app/);
  assert.equal(fs.readdirSync(path.join(failureTmp, 'Casks')).length, 0);
} finally {
  fs.rmSync(failureTmp, { recursive: true, force: true });
}

const singlePointTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'opl-homebrew-single-point-'));
try {
  fs.mkdirSync(path.join(singlePointTmp, 'Formula'));
  fs.mkdirSync(path.join(singlePointTmp, 'Casks'));
  fs.writeFileSync(path.join(singlePointTmp, 'Formula/opl.rb'), '# Formula opl\n');
  const dmgDigest = 'b'.repeat(64);
  const manifestUrl = 'https://github.com/gaofeng21cn/one-person-lab-app/releases/download/v26.12.2/opl-app-component-manifest.json';

  const directBypassRejected = spawnSync(
    process.execPath,
    [
      path.join(root, 'scripts/sync-cask-from-release.mjs'),
      '--channel', 'stable',
      '--version', '26.12.2',
      '--updater-version', '26.12.291',
      '--checksum-sha256', `sha256:${dmgDigest}`,
      '--manifest-url', manifestUrl,
      '--tap-root', singlePointTmp,
      '--with-opl-formula',
      '--dry-run',
    ],
    { encoding: 'utf8' },
  );
  assert.notEqual(directBypassRejected.status, 0);
  assert.match(directBypassRejected.stderr, /allow-unverified-local-test/);

  const dryRun = spawnSync(
    process.execPath,
    [
      path.join(root, 'scripts/sync-cask-from-release.mjs'),
      '--channel', 'stable',
      '--version', '26.12.2',
      '--updater-version', '26.12.291',
      '--checksum-sha256', `sha256:${dmgDigest}`,
      '--manifest-url', manifestUrl,
      '--tap-root', singlePointTmp,
      '--with-opl-formula',
      '--allow-unverified-local-test',
      '--dry-run',
    ],
    { encoding: 'utf8' },
  );
  assert.equal(dryRun.status, 0, dryRun.stderr);
  const drySummary = JSON.parse(dryRun.stdout);
  assert.equal(drySummary.status, 'dry_run');
  assert.equal(drySummary.changed, true);
  assert.equal(drySummary.updater_version, '26.12.291');
  assert.match(drySummary.cask_sha256, /^sha256:[a-f0-9]{64}$/);
  assert.equal(fs.existsSync(path.join(singlePointTmp, 'Casks/one-person-lab.rb')), false);

  const applied = spawnSync(
    process.execPath,
    [
      path.join(root, 'scripts/sync-cask-from-release.mjs'),
      '--channel', 'stable',
      '--version', '26.12.2',
      '--updater-version', '26.12.291',
      '--checksum-sha256', dmgDigest,
      '--manifest-url', manifestUrl,
      '--tap-root', singlePointTmp,
      '--with-opl-formula',
      '--allow-unverified-local-test',
    ],
    { encoding: 'utf8' },
  );
  assert.equal(applied.status, 0, applied.stderr);
  const stableCsvCaskPath = path.join(singlePointTmp, 'Casks/one-person-lab.rb');
  assertRubySyntax(stableCsvCaskPath);
  const stableCsvCask = fs.readFileSync(stableCsvCaskPath, 'utf8');
  assert.match(stableCsvCask, /^\s*version "26\.12\.291,26\.12\.2"$/m);
  assert.match(stableCsvCask, new RegExp(`^\\s*sha256 "${dmgDigest}"$`, 'm'));
  assert.match(
    stableCsvCask,
    /^\s*url "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app\/releases\/download\/v#\{version\.csv\.second\}\/One-Person-Lab-#\{version\.csv\.second\}-mac-arm64\.dmg"$/m,
  );
  assert.match(stableCsvCask, /^\s*depends_on formula: "opl"$/m);

  const fullCsvOut = path.join(singlePointTmp, 'Casks/one-person-lab-full.rb');
  const fullRendererCli = spawnSync(
    process.execPath,
    [
      path.join(root, 'scripts/homebrew-cask-renderer.mjs'),
      '--channel', 'full',
      '--version', '26.12.2',
      '--updater-version', '26.12.291',
      '--checksum-sha256', dmgDigest,
      '--manifest-url', 'https://github.com/gaofeng21cn/one-person-lab-app/releases/download/v26.12.2/opl-release-manifest.json',
      '--output', fullCsvOut,
    ],
    { encoding: 'utf8' },
  );
  assert.equal(fullRendererCli.status, 0, fullRendererCli.stderr);
  assertRubySyntax(fullCsvOut);
  const renderedFullCsv = fs.readFileSync(fullCsvOut, 'utf8');
  assert.match(renderedFullCsv, /^cask "one-person-lab-full" do$/m);
  assert.match(renderedFullCsv, /^\s*version "26\.12\.291,26\.12\.2"$/m);
  assert.match(
    renderedFullCsv,
    /^\s*url "https:\/\/github\.com\/gaofeng21cn\/one-person-lab-app\/releases\/download\/v#\{version\.csv\.second\}\/One-Person-Lab-Full-#\{version\.csv\.second\}-mac-arm64\.dmg"$/m,
  );
  assert.doesNotMatch(renderedFullCsv, /depends_on formula: "opl"/);

  const mismatchedPath = spawnSync(
    process.execPath,
    [
      path.join(root, 'scripts/sync-cask-from-release.mjs'),
      '--channel', 'nightly',
      '--version', '26.12.2-nightly',
      '--checksum-sha256', dmgDigest,
      '--manifest-url', manifestUrl,
      '--tap-root', singlePointTmp,
      '--cask-path', 'Casks/one-person-lab.rb',
    ],
    { encoding: 'utf8' },
  );
  assert.notEqual(mismatchedPath.status, 0);
  assert.equal(fs.readFileSync(stableCsvCaskPath, 'utf8'), stableCsvCask);
} finally {
  fs.rmSync(singlePointTmp, { recursive: true, force: true });
}

const packageSpecificFormula = spawnSync(
  process.execPath,
  [
    path.join(root, 'scripts/sync-formula-from-framework-artifact.mjs'),
    '--artifact-ref',
    frameworkArtifact,
    '--formula-path',
    '/tmp/mas.rb',
  ],
  { encoding: 'utf8' },
);
assert.notEqual(packageSpecificFormula.status, 0);
assert.match(packageSpecificFormula.stderr, /only allowed Formula output is opl\.rb/);
