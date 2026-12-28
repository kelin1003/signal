// Run the checks of the repository. "--check" runs the fast static checks only.
import { spawnSync } from 'node:child_process';
import { parts, run } from './parallel.mjs';

const command = (name, ...args) => async () => { await run(name, args); };
const script = (...args) => command(process.execPath, ...args);
const bin = (name, ...args) => command(`node_modules/.bin/${name}`, ...args);

const checks = {
  'catalogue': script('scripts/check-catalogue.mjs'),
  'eslint': bin('eslint', '.'),
  'signal check': bin('signal', 'check', 'apps', 'examples', 'stories', '.storybook', 'tokens', 'packages/ui/src'),
  'types of stories': bin('tsc', '-p', 'stories'),
  'types of tests': bin('tsc', '-p', 'tests'),
  'types of tools': bin('tsc', '-p', 'packages/tools'),
  'public API': script('scripts/check-api.mjs'),
};

async function verify() {
  await parts({ 'libraries': command('pnpm', 'build:libs') });
  await parts({ 'site': command('pnpm', 'build:hosts'), 'stories': command('pnpm', 'build:stories') });
  await parts({
    ...checks,
    'Figma captures': script('scripts/figma-captures.mjs'),
    'site links': script('scripts/check-site.mjs'),
    'markup of built pages': bin('signal', 'check', 'dist'),
    'unit tests': command('pnpm', 'test'),
    'script tests': command('pnpm', 'test:scripts'),
    'packages': command('pnpm', 'verify:package'),
    'release rehearsal': command('pnpm', 'release:rehearse'),
  });
  console.log('Browser tests');
  if (spawnSync('pnpm', ['e2e'], { stdio: 'inherit' }).status !== 0) throw new Error('Failed: browser tests.');
}

try {
  await (process.argv.includes('--check') ? parts(checks) : verify());
} catch (error) {
  console.error(`\n${error.message}`);
  process.exitCode = 1;
}
