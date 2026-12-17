// Runs scripts/check-skill-examples.mjs (every quickstart example vs its
// recorded .expected output) as part of `npm test`, skipping cleanly when no
// python with numpy+matplotlib is available (e.g. the plain-node CI job).
// Set PYTHON=/path/to/python to force an interpreter.
import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checker = path.join(repoRoot, 'scripts', 'check-skill-examples.mjs');

function findPython() {
  for (const candidate of [process.env.PYTHON, 'python3', 'python'].filter(Boolean)) {
    try {
      execFileSync(candidate, ['-c', 'import numpy, matplotlib'], { stdio: 'ignore', timeout: 30_000 });
      return candidate;
    } catch { /* try the next candidate */ }
  }
  return null;
}

const py = findPython();

describe('skill quickstart examples', () => {
  it.skipIf(!py)('reproduce their recorded .expected output', () => {
    const out = execFileSync(process.execPath, [checker], {
      cwd: repoRoot,
      encoding: 'utf8',
      timeout: 600_000,
      env: { ...process.env, PYTHON: py },
    });
    expect(out).toContain('reproduce their recorded output');
  });
});
