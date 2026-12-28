import { shell } from '../apps/operations/shell.mjs';
import { readFile, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { cp, copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pack } from './pack.mjs';

// The site preview is built from the same archive and sources that a consumer downloads.
const temp = await mkdtemp(join(tmpdir(), 'signal-starter-'));
try {
  const cache = join(temp,'cache');
  const npm = (cwd, ...args) => execFileSync('npm', [...args,'--offline','--ignore-scripts','--cache',cache], {cwd, encoding:'utf8'});
  for (const {name, archive} of await pack(temp)) await copyFile(archive,`dist/${name.slice(1).replace('/','-')}.tgz`);
  const cwd = join(temp,'starter');
  const files = ['package.json','README.md','app.js','index.html','planner.css'];
  for (const file of files) await cp('examples/planner/'+file,join(cwd,file));
  await copyFile('dist/signal-ui.tgz',join(cwd,'signal-ui.tgz'));
  execFileSync('zip',['-q','-X','-FS',resolve('dist/signal-starter.zip'),...files,'signal-ui.tgz'],{cwd});
  // The local Vite executable provides the same pinned devDependency offline.
  npm(temp,'install','--no-save','--no-audit','--no-fund','--package-lock=false',resolve('dist/signal-ui.tgz'));
  execFileSync(resolve('node_modules/.bin/vite'),['build','--base','./','--outDir',resolve('dist/planner'),'--emptyOutDir'],{cwd,stdio:'inherit'});
  // Wrap only the hosted preview. The downloaded starter has no dependency on Operations.
  const path = 'dist/planner/index.html';
  const preview = (await readFile(path, 'utf8'))
    .replace(/<header>[\s\S]*?<\/header>/, shell('planner'))
    .replace('<main>', '<main id="overview" tabindex="-1">')
    .replace('</head>', '<link rel="stylesheet" href="../operations/operations.css">  <script type="module" src="../operations/operations.js"></script></head>')
    .replace('</main>', '<div class="ops-links"><a href="../maintenance/">Return to maintenance handover →</a></div></main>');
  await writeFile(path, preview);
} finally {
  await rm(temp,{recursive:true,force:true});
}
