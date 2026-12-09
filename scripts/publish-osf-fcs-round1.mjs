import assert from 'node:assert/strict';
import {cp, mkdir, readFile, readdir, stat, writeFile} from 'node:fs/promises';
import path from 'node:path';

const [mode, output = 'out/osf-fcs-round1', ...additionalOutputs] = process.argv.slice(2);
const baseline = 'out/osf-fcs-pages';
const site = new URL('https://rgbslb11.github.io/Synthcast-Console/');
const {route} = JSON.parse(await readFile(path.join(output, 'genesis.json'), 'utf8'));

async function walk(root) {
  const entries = await readdir(root, {withFileTypes: true});
  const visible = entries.filter(entry => !entry.name.startsWith('.') && entry.name !== 'CNAME');
  const groups = await Promise.all(visible.map(entry => entry.isDirectory()
    ? walk(path.join(root, entry.name))
    : [path.join(root, entry.name)]));
  return groups.flat();
}

async function inBatches(files, operation) {
  for (let index = 0; index < files.length; index += 8) {
    await Promise.all(files.slice(index, index + 8).map(operation));
  }
}

async function download(relative) {
  const response = await fetch(new URL(relative, site), {cache: 'no-store', signal: AbortSignal.timeout(20000)});
  assert.equal(response.status, 200, relative);
  return Buffer.from(await response.arrayBuffer());
}

async function verify(root) {
  const files = await walk(root);
  await inBatches(files, async file => {
    const relative = path.relative(root, file);
    assert.ok((await download(relative)).equals(await readFile(file)), `${relative} differs from the bundle`);
  });
  console.log(`Verified ${files.length} files against GitHub Pages`);
}

if (mode === 'restore') {
  const manifest = JSON.parse(await readFile('release-assets/v5.0.8.1C-osf-fcs/retained-pages.json', 'utf8'));
  assert.equal(process.env.PRIOR_RUN, manifest.sourceRun, 'The live deployment changed since the recovery inventory was recorded');
  assert.equal(process.env.PRIOR_SHA, manifest.sourceSha, 'The live deployment source changed');
  assert.equal(manifest.files.length, 323);
  assert.equal(new Set(manifest.files).size, manifest.files.length);
  await inBatches(manifest.files, async relative => {
    assert.match(relative, /^(?!\/)[a-z0-9_./~-]+$/i);
    assert.ok(!relative.split('/').includes('..'));
    const target = path.join(baseline, relative);
    const contents = await download(relative);
    await mkdir(path.dirname(target), {recursive: true});
    await writeFile(target, contents);
  });
  console.log(`Restored ${manifest.files.length} files from deployment ${manifest.sourceRun}`);
} else if (mode === 'prepare') {
  for (const retained of ['index.html', 'week14/index.html', 'v5.0.8/w13/index.html', 'v5.1.0/week14/index.html']) {
    assert.ok((await stat(path.join(baseline, retained))).isFile(), retained);
  }
  await verify(baseline);
  await cp(path.join(output, 'pages', route), path.join(baseline, route), {recursive: true});
  for (const additionalOutput of additionalOutputs) {
    const additional = JSON.parse(await readFile(path.join(additionalOutput, 'genesis.json'), 'utf8'));
    await cp(path.join(additionalOutput, 'pages', additional.route), path.join(baseline, additional.route), {recursive: true});
  }
} else if (mode === 'verify') {
  await verify(path.join(output, 'pages'));
  for (const retained of ['week14/', 'v5.0.8/w13/', 'v5.1.0/week14/']) {
    assert.equal((await fetch(new URL(retained, site), {signal: AbortSignal.timeout(20000)})).status, 200, retained);
  }
} else {
  throw new Error('Expected restore, prepare or verify');
}
