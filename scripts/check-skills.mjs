// Validates the agent skills in skills/ so they stay in sync with the book:
// SKILL.md frontmatter schema, unique names matching their directory, that
// every chapter file + anchor the skills link to still exists AND is released
// (uncommented in the myst.yml TOC — skills cover released chapters only),
// that every {eq}`...` label is defined in a linked chapter, that every
// quickstart example path (skills/<name>/examples/*.py) exists and has a
// recorded .expected output, that the SKILL.md pins at least one
// <!-- expect: ... --> assertion (verified against the recording by
// check-skill-examples.mjs), that skills/README.md indexes every skill, and
// that each skill's metadata.book-version matches book_version in myst.yml.
// Run via `npm test` (vitest, see check-skills.test.mjs).
import fs from 'node:fs';
import path from 'node:path';

const NAME_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

// Files listed (uncommented) in myst.yml's project.toc — the released set.
// Draft chapters exist on disk but are commented out of the TOC.
export function releasedTocFiles(mystYml) {
  const lines = mystYml.split('\n');
  const start = lines.findIndex((l) => /^ {2}toc:\s*$/.test(l));
  const files = new Set();
  if (start === -1) return files;
  for (let i = start + 1; i < lines.length; i++) {
    const line = lines[i];
    if (/^ {2}\S/.test(line) || /^\S/.test(line)) break; // next key ends the toc block
    if (line.trimStart().startsWith('#')) continue;       // draft entry
    const fm = line.match(/-\s+file:\s*(\S+)/);
    if (fm) files.add(fm[1]);
  }
  return files;
}

// Minimal YAML-frontmatter parser: flat `key: value` lines, folded scalars
// (`key: >-` / `key: >` with indented continuation lines), and a flow-map
// `metadata: {k: v, ...}`. Enough for the SKILL.md schema, not general YAML.
export function parseFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const fields = {};
  const metadata = {};
  const lines = m[1].split('\n');
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (!kv) { i++; continue; }
    const [, key, rawVal] = kv;
    let value = rawVal.trim();
    if (value === '>-' || value === '>' || value === '') {
      const parts = [];
      i++;
      while (i < lines.length && /^\s+\S/.test(lines[i])) {
        parts.push(lines[i].trim());
        i++;
      }
      fields[key] = parts.join(' ');
      continue;
    }
    if (key === 'metadata' && value.startsWith('{') && value.endsWith('}')) {
      for (const pair of value.slice(1, -1).split(',')) {
        const pm = pair.match(/^\s*([a-zA-Z0-9_-]+)\s*:\s*(.+?)\s*$/);
        if (pm) metadata[pm[1]] = pm[2].replace(/^["']|["']$/g, '');
      }
    }
    fields[key] = value.replace(/^["']|["']$/g, '');
    i++;
  }
  return { fields, metadata };
}

export function findSkillProblems(rootDir) {
  const problems = [];
  const skillsDir = path.join(rootDir, 'skills');
  if (!fs.existsSync(skillsDir)) return ['skills/ directory is missing'];

  const myst = fs.readFileSync(path.join(rootDir, 'myst.yml'), 'utf8');
  const bv = myst.match(/book_version:\s*'([^']+)'/);
  const bookVersion = bv ? bv[1] : null;
  if (!bookVersion) problems.push('myst.yml: no book_version found');
  const released = releasedTocFiles(myst);
  if (released.size === 0) problems.push('myst.yml: no files found in project.toc');

  const dirs = fs.readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name);
  const seen = new Map();

  for (const name of dirs) {
    const file = path.join(skillsDir, name, 'SKILL.md');
    if (!fs.existsSync(file)) {
      problems.push(`skills/${name}: missing SKILL.md`);
      continue;
    }
    const text = fs.readFileSync(file, 'utf8');
    const fm = parseFrontmatter(text);
    if (!fm) {
      problems.push(`skills/${name}/SKILL.md: no YAML frontmatter block`);
      continue;
    }
    const { name: skillName, description } = fm.fields;
    if (!skillName || !NAME_RE.test(skillName) || skillName.length > 64) {
      problems.push(`skills/${name}: invalid frontmatter name ${JSON.stringify(skillName)} (want ^[a-z0-9]+(-[a-z0-9]+)*$, max 64 chars)`);
    } else {
      if (skillName !== name) problems.push(`skills/${name}: frontmatter name '${skillName}' does not match directory name`);
      if (seen.has(skillName)) problems.push(`duplicate skill name '${skillName}' in skills/${seen.get(skillName)} and skills/${name}`);
      seen.set(skillName, name);
    }
    if (!description || description.length < 1 || description.length > 1024) {
      problems.push(`skills/${name}: description missing or outside 1..1024 chars`);
    }
    const skillVersion = fm.metadata['book-version'];
    if (bookVersion && skillVersion && skillVersion !== bookVersion) {
      problems.push(`skills/${name}: metadata book-version '${skillVersion}' != book_version '${bookVersion}' in myst.yml`);
    }

    const eqRefs = new Set();
    const chapters = new Set();
    for (const line of text.split('\n')) {
      for (const pm of line.matchAll(/(topics\/[A-Za-z0-9_./-]+\.md)/g)) {
        const rel = pm[1];
        const abs = path.join(rootDir, rel);
        if (!fs.existsSync(abs)) {
          problems.push(`skills/${name}: links to missing file ${rel}`);
          continue;
        }
        if (!released.has(rel)) {
          problems.push(`skills/${name}: links to ${rel}, which is not in the myst.yml TOC — skills cover released chapters only`);
        }
        chapters.add(rel);
        const content = fs.readFileSync(abs, 'utf8');
        for (const am of line.matchAll(/\(([A-Za-z0-9:_-]+)\)=/g)) {
          if (!content.includes(`(${am[1]})=`)) {
            problems.push(`skills/${name}: anchor (${am[1]})= not found in ${rel}`);
          }
        }
      }
      for (const qm of line.matchAll(/\{eq\}`([A-Za-z0-9:_-]+)`/g)) eqRefs.add(qm[1]);
      for (const em of line.matchAll(/(skills\/[a-z0-9-]+\/examples\/[A-Za-z0-9_./-]+\.py)/g)) {
        if (!fs.existsSync(path.join(rootDir, em[1]))) {
          problems.push(`skills/${name}: quickstart example ${em[1]} does not exist`);
        }
      }
      // Skill-relative quickstart form (`python examples/x.py`), which is what
      // works after `npx skills add` copies the skill directory out of the repo.
      // The lookbehind keeps this from matching the repo-relative form above.
      for (const sm of line.matchAll(/(?<![\w/])examples\/([A-Za-z0-9_.-]+\.py)\b/g)) {
        if (!fs.existsSync(path.join(skillsDir, name, 'examples', sm[1]))) {
          problems.push(`skills/${name}: skill-relative example examples/${sm[1]} does not exist`);
        }
      }
      // Online pointers must match the linked chapter file: MyST slug = file
      // basename, numeric prefixes stripped, underscores -> hyphens. Checked
      // both ways, because only the file -> URL direction catches a chapter
      // mentioned without one: a bare `topics/x.md` is a dead pointer for
      // anyone who installed the skill instead of cloning the repo, and that
      // is the common case. scripts/check-skill-urls.mjs then checks the slugs
      // against the built sitemap, which is the authoritative route list; this
      // rule only reproduces MyST's slugging.
      const slugOf = (f) => path.basename(f, '.md').replace(/^\d+(_\d+)*_/, '').replace(/_/g, '-');
      for (const um of line.matchAll(/https:\/\/snnbook\.net\/topics\/([a-z0-9-]+)/g)) {
        const tm = line.match(/topics\/([A-Za-z0-9_./-]+)\.md/);
        if (!tm) {
          problems.push(`skills/${name}: online URL ${um[0]} has no topics/ file on the same line`);
          continue;
        }
        if (um[1] !== slugOf(tm[1])) {
          problems.push(`skills/${name}: online slug '${um[1]}' != file-derived slug '${slugOf(tm[1])}' (${tm[1]})`);
        }
      }
      for (const tm of line.matchAll(/topics\/([A-Za-z0-9_./-]+)\.md/g)) {
        if (!line.includes(`https://snnbook.net/topics/${slugOf(tm[1])}`)) {
          problems.push(`skills/${name}: chapter pointer topics/${tm[1]}.md carries no online: https://snnbook.net/topics/${slugOf(tm[1])} on the same line — it would dangle for an installed skill`);
        }
      }
    }

    // Executable-check pairing: every example shipped in the skill directory
    // needs a recorded .expected output, and the SKILL.md must pin a verbatim
    // <!-- expect: ... --> assertion for every example whose output carries a
    // NUMBER. An example that only prints prose (a checklist, a template) is
    // exempt: its .expected diff already guards it, and demanding a numeric
    // assertion there only invites inventing a computation to satisfy the
    // check — which is how unsourced figures get into a book-derived skill.
    const examplesDir = path.join(skillsDir, name, 'examples');
    if (fs.existsSync(examplesDir)) {
      const pinned = /<!--\s*expect(?:\[[^\]]+\])?:/.test(text);
      for (const f of fs.readdirSync(examplesDir).filter((f) => f.endsWith('.py'))) {
        const recorded = path.join(examplesDir, `${f}.expected`);
        if (!fs.existsSync(recorded)) {
          problems.push(`skills/${name}: examples/${f} has no recorded output — run \`npm run skills:bless\``);
          continue;
        }
        const numeric = /\d/.test(
          fs.readFileSync(recorded, 'utf8')
            .split('\n')
            .filter((l) => !/^\d+\.\s|^\s*\[\s*\]|^=+$|plot saved to/.test(l))
            .join('\n'),
        );
        if (numeric && !pinned) {
          problems.push(`skills/${name}: examples/${f} prints numbers but SKILL.md pins no <!-- expect: ... --> assertion`);
        }
      }
    }

    // Equation provenance. A skill that restates a chapter equation cites its
    // label as {eq}`eq:discrete-lif`; the label must still exist in one of the
    // chapters the skill links to. Renaming or deleting an equation in a
    // chapter therefore breaks the build instead of silently leaving the skill
    // asserting the old maths.
    if (eqRefs.size > 0) {
      const haystack = [...chapters]
        .map((rel) => fs.readFileSync(path.join(rootDir, rel), 'utf8'))
        .join('\n');
      for (const label of eqRefs) {
        const defined = haystack.includes(`:label: ${label}`)
          || haystack.includes(`\\label{${label}}`);
        if (!defined) {
          problems.push(`skills/${name}: equation label '${label}' is not defined in any linked chapter (${[...chapters].join(', ') || 'none'})`);
        }
      }
    }
  }

  const readme = path.join(skillsDir, 'README.md');
  if (!fs.existsSync(readme)) {
    problems.push('skills/README.md is missing');
  } else {
    const rtext = fs.readFileSync(readme, 'utf8');
    for (const name of dirs) {
      if (!rtext.includes('`' + name + '`')) {
        problems.push(`skills/README.md does not list skill '${name}'`);
      }
    }
  }
  return problems;
}
