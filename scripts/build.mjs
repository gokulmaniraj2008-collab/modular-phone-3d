import { cp, mkdir, readFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = process.cwd();
const output = resolve(root, 'dist');
const requiredFiles = ['index.html', 'style.css', 'app.js', 'bootstrap.js', 'src/catalog.js'];

for (const file of requiredFiles) {
  await readFile(resolve(root, file));
}

const html = await readFile(resolve(root, 'index.html'), 'utf8');
const app = await readFile(resolve(root, 'app.js'), 'utf8');
const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(match => match[1]);
if (new Set(ids).size !== ids.length) {
  throw new Error('index.html contains duplicate element IDs.');
}
const missingIds = [...app.matchAll(/document\.querySelector\('#([^']+)'/g)]
  .map(match => match[1])
  .filter(id => !ids.includes(id));
if (missingIds.length) {
  throw new Error(`app.js references missing HTML IDs: ${[...new Set(missingIds)].join(', ')}`);
}

for (const file of ['app.js', 'bootstrap.js', 'src/catalog.js']) {
  const syntax = spawnSync(process.execPath, ['--check', file], {
    cwd: root,
    encoding: 'utf8',
  });
  if (syntax.status !== 0) {
    process.stderr.write(syntax.stderr);
    process.exit(syntax.status ?? 1);
  }
}

await rm(output, { recursive: true, force: true });
await mkdir(output, { recursive: true });
for (const file of ['index.html', 'style.css', 'app.js', 'bootstrap.js', 'src']) {
  await cp(resolve(root, file), resolve(output, file), { recursive: true });
}
console.log(`Built static site in ${output}`);
