// Executable check for the agent skills: runs every quickstart example and
// compares its stdout against the recorded skills/<name>/examples/<script>.expected.
//
// This is the only check that validates the *mathematics* in the skills rather
// than their links: each example implements the chapter equations, so a changed
// equation (or a changed constant in the cheat sheet) shows up as a numeric
// diff here. check-skills.mjs covers the static side (links, anchors, equation
// labels); it deliberately does not shell out to Python.
//
//   node scripts/check-skill-examples.mjs           # verify
//   node scripts/check-skill-examples.mjs --bless   # re-record after review
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bless = process.argv.includes('--bless');
const python = process.env.PYTHON ?? 'python';

// Absolute paths in "plot saved to ..." lines differ per checkout.
const normalise = (s) => s.split(repoRoot).join('<repo>').replace(/\r\n/g, '\n').trimEnd();

export function findExamples(rootDir) {
  const skillsDir = path.join(rootDir, 'skills');
  if (!fs.existsSync(skillsDir)) return [];
  return fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .flatMap((e) => {
      const dir = path.join(skillsDir, e.name, 'examples');
      if (!fs.existsSync(dir)) return [];
      return fs.readdirSync(dir)
        .filter((f) => f.endsWith('.py'))
        .map((f) => path.join('skills', e.name, 'examples', f));
    });
}

const problems = [];
for (const rel of findExamples(repoRoot)) {
  const expectedPath = path.join(repoRoot, `${rel}.expected`);
  let actual;
  try {
    actual = normalise(execFileSync(python, [path.join(repoRoot, rel)], {
      cwd: repoRoot, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 300_000,
    }));
  } catch (err) {
    const tail = String(err.stderr ?? err.message).trim().split('\n').slice(-3).join(' | ');
    problems.push(`${rel}: python failed to run it (${err.status ?? err.code}) — needs numpy+matplotlib (pip install -r skills/requirements.txt) or set PYTHON=/path/to/python. Last output: ${tail}`);
    continue;
  }
  if (bless) {
    fs.writeFileSync(expectedPath, `${actual}\n`);
    console.log(`blessed ${rel}.expected`);
    continue;
  }
  if (!fs.existsSync(expectedPath)) {
    problems.push(`${rel}: no recorded output — run \`npm run skills:bless\``);
    continue;
  }
  const expected = normalise(fs.readFileSync(expectedPath, 'utf8'));
  if (actual !== expected) {
    problems.push(`${rel}: output changed\n--- expected\n${expected}\n--- actual\n${actual}`);
    continue;
  }
  // Assertions the SKILL.md states about this example, as
  //   <!-- expect: IF neuron (v_decay=0.0): 11 spikes in 100 steps -->
  // Each must appear verbatim in the recorded output, so the prose can never
  // advertise a figure the code no longer produces. A skill with no expect
  // line is still covered by the .expected diff above.
  const skillMd = path.join(repoRoot, path.dirname(path.dirname(rel)), 'SKILL.md');
  const script = path.basename(rel);
  for (const m of fs.readFileSync(skillMd, 'utf8').matchAll(/<!--\s*expect(?:\[([^\]]+)\])?:\s*([\s\S]*?)-->/g)) {
    if (m[1] && m[1].trim() !== script) continue;   // <!-- expect[other.py]: ... -->
    const want = m[2].trim();
    if (!expected.includes(want)) {
      problems.push(`${rel}: SKILL.md asserts \`${want}\`, absent from the recorded output`);
    }
  }
}

if (problems.length) {
  console.error(`${problems.length} problem(s):\n\n${problems.join('\n\n')}`);
  process.exit(1);
}
if (!bless) console.log(`${findExamples(repoRoot).length} skill example(s) reproduce their recorded output.`);
