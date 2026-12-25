import { execFileSync } from 'node:child_process';
import { cp, copyFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

// The site preview is built from the same archive and sources that a consumer downloads.
const temp = await mkdtemp(join(tmpdir(), 'signal-starter-'));
try {
  const cache = join(temp,'cache');
  const npm = (cwd, ...args) => execFileSync('npm', [...args,'--offline','--ignore-scripts','--cache',cache], {cwd, encoding:'utf8'});
  const [{filename}] = JSON.parse(npm('packages/ui','pack','--json','--pack-destination',temp));
  await copyFile(join(temp,filename),'dist/signal-ui.tgz');
  const cwd = join(temp,'starter');
  const files = ['package.json','README.md','app.js','index.html','planner.css'];
  for (const file of files) await cp('examples/planner/'+file,join(cwd,file));
  await copyFile('dist/signal-ui.tgz',join(cwd,'signal-ui.tgz'));
  execFileSync('zip',['-q','-X','-FS',resolve('dist/signal-starter.zip'),...files,'signal-ui.tgz'],{cwd});
  // The local Vite executable provides the same pinned devDependency offline.
  npm(temp,'install','--no-save','--no-audit','--no-fund','--package-lock=false',join(temp,filename));
  execFileSync(resolve('node_modules/.bin/vite'),['build','--base','./','--outDir',resolve('dist/planner'),'--emptyOutDir'],{cwd,stdio:'inherit'});
} finally {
  await rm(temp,{recursive:true,force:true});
}
