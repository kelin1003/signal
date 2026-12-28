// Run independent checks at the same time and show which one failed.
import { spawn } from 'node:child_process';

/** Run a command. Return its output, or throw an error that contains the output. */
export function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'], ...options });
    let output = '';
    let stdout = '';
    child.stdout.on('data', data => { stdout += data; output += data; });
    child.stderr.on('data', data => { output += data; });
    child.on('error', reject);
    child.on('close', code => {
      if (code === 0) resolve(stdout);
      else {
        const error = new Error(`${[command, ...args].join(' ')} failed with code ${code}.\n${output}`);
        error.stack = error.message; // The output of the command tells more than the stack of this file.
        reject(error);
      }
    });
  });
}

/**
 * Run all parts, also after a failure, so that one run shows each problem.
 * A part is a function. Its return value is printed when it is a text.
 */
export async function parts(work) {
  const failed = [];
  await Promise.all(Object.entries(work).map(async ([name, part]) => {
    const start = performance.now();
    const time = () => `${((performance.now() - start) / 1000).toFixed(1)} s`;
    try {
      const result = await part();
      console.log(`✓ ${name} (${time()})${typeof result === 'string' && result ? `\n${result.trimEnd().replace(/^/gm, '    ')}` : ''}`);
    } catch (error) {
      failed.push(name);
      console.error(`✗ ${name} (${time()})\n${(error.stack ?? String(error)).replace(/^/gm, '    ')}`);
    }
  }));
  if (failed.length) throw new Error(`Failed: ${failed.join(', ')}.`);
}
