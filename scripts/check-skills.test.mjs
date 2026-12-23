import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { findSkillProblems, parseFrontmatter } from './check-skills.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

describe('skills in this repo', () => {
  it('have valid frontmatter, links, anchors and an index entry', () => {
    expect(findSkillProblems(repoRoot)).toEqual([]);
  });
});

describe('parseFrontmatter', () => {
  it('parses folded descriptions and flow metadata', () => {
    const fm = parseFrontmatter(
      '---\n' +
      'name: x-y\n' +
      'description: >-\n' +
      '  line one\n' +
      '  line two: with colon\n' +
      'license: CC-BY-4.0\n' +
      'metadata: {display-name: "X Y", book-version: "0.8"}\n' +
      '---\n# Body\n'
    );
    expect(fm.fields.name).toBe('x-y');
    expect(fm.fields.description).toBe('line one line two: with colon');
    expect(fm.fields.license).toBe('CC-BY-4.0');
    expect(fm.metadata['book-version']).toBe('0.8');
    expect(fm.metadata['display-name']).toBe('X Y');
  });

  it('returns null without a frontmatter block', () => {
    expect(parseFrontmatter('# No frontmatter\n')).toBeNull();
  });
});

describe('findSkillProblems on a synthetic tree', () => {
  const makeTree = (skillMd) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skills-'));
    fs.mkdirSync(path.join(dir, 'skills', 'my-skill'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'topics'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'topics', 'a.md'), '(chapter:a)=\n# A\n```{math}\n:label: eq:real\nV = 1\n```\n');
    fs.writeFileSync(path.join(dir, 'myst.yml'),
      "project:\n  toc:\n    - file: topics/a.md\n    # - file: topics/draft.md\n" +
      "exports:\n  book_version: '0.8'\n");
    fs.writeFileSync(path.join(dir, 'skills', 'README.md'), 'see `my-skill`\n');
    fs.writeFileSync(path.join(dir, 'skills', 'my-skill', 'SKILL.md'), skillMd);
    return dir;
  };

  const goodMd =
    '---\n' +
    'name: my-skill\n' +
    'description: A test skill.\n' +
    'metadata: {book-version: "0.8"}\n' +
    '---\n' +
    '- `topics/a.md` — anchors: `(chapter:a)=` — online: https://snnbook.net/topics/a\n' +
    '<!-- expect: hello -->\n';

  it('accepts a valid skill', () => {
    expect(findSkillProblems(makeTree(goodMd))).toEqual([]);
  });

  it('flags a broken anchor reference', () => {
    const problems = findSkillProblems(makeTree(goodMd.replace('(chapter:a)=', '(chapter:gone)=')));
    expect(problems.some((p) => p.includes('(chapter:gone)=') && p.includes('topics/a.md'))).toBe(true);
  });

  it('flags a name/directory mismatch and a stale book-version', () => {
    const bad = goodMd
      .replace('name: my-skill', 'name: other-name')
      .replace('book-version: "0.8"', 'book-version: "0.7"');
    const problems = findSkillProblems(makeTree(bad));
    expect(problems.some((p) => p.includes('does not match directory name'))).toBe(true);
    expect(problems.some((p) => p.includes("'0.7'") && p.includes("'0.8'"))).toBe(true);
  });

  it('flags a quickstart example path that does not exist', () => {
    const withCmd = goodMd + '\nQuickstart: `python skills/my-skill/examples/nope.py`\n';
    const problems = findSkillProblems(makeTree(withCmd));
    expect(problems.some((p) => p.includes('skills/my-skill/examples/nope.py'))).toBe(true);
  });

  it('accepts an equation label defined in a linked chapter', () => {
    const md = goodMd + '\nLIF voltage update: {eq}`eq:real`\n';
    expect(findSkillProblems(makeTree(md))).toEqual([]);
  });

  it('flags a chapter pointer with no online URL beside it', () => {
    const md = goodMd.replace(' — online: https://snnbook.net/topics/a', '');
    const problems = findSkillProblems(makeTree(md));
    expect(problems.some((p) => p.includes('carries no online:') && p.includes('topics/a.md'))).toBe(true);
  });

  it('flags an equation label no linked chapter defines', () => {
    const md = goodMd + '\nLIF voltage update: {eq}`eq:renamed`\n';
    const problems = findSkillProblems(makeTree(md));
    expect(problems.some((p) => p.includes("equation label 'eq:renamed'"))).toBe(true);
  });

  it('flags a shipped example with no recorded .expected output', () => {
    const dir = makeTree(goodMd);
    const exDir = path.join(dir, 'skills', 'my-skill', 'examples');
    fs.mkdirSync(exDir, { recursive: true });
    fs.writeFileSync(path.join(exDir, 'run.py'), 'print("hello")\n');
    const problems = findSkillProblems(dir);
    expect(problems.some((p) => p.includes('examples/run.py') && p.includes('no recorded output'))).toBe(true);
  });

  // An example whose recorded output carries a number must be pinned; one that
  // only prints prose is exempt, so a checklist-style skill is never pushed
  // into inventing a computation just to satisfy the check.
  const withExample = (skillMd, recorded) => {
    const dir = makeTree(skillMd);
    const exDir = path.join(dir, 'skills', 'my-skill', 'examples');
    fs.mkdirSync(exDir, { recursive: true });
    fs.writeFileSync(path.join(exDir, 'run.py'), 'print("x")\n');
    fs.writeFileSync(path.join(exDir, 'run.py.expected'), recorded);
    return dir;
  };

  it('flags numeric example output that no expect assertion pins', () => {
    const md = goodMd.replace('<!-- expect: hello -->\n', '');
    const problems = findSkillProblems(withExample(md, 'rate decode: 0.195 spikes/step\n'));
    expect(problems.some((p) => p.includes('examples/run.py') && p.includes('pins no'))).toBe(true);
  });

  it('exempts prose-only example output from the expect requirement', () => {
    const md = goodMd.replace('<!-- expect: hello -->\n', '');
    const recorded = '1. PRE-MAPPING — does the target support your model?\n'
      + '   [ ] neuron model supported as an operator?\n'
      + '======================================================\n';
    expect(findSkillProblems(withExample(md, recorded))).toEqual([]);
  });

  it('flags a link to a draft chapter commented out of the TOC', () => {
    const dir = makeTree(goodMd + '\n- `topics/draft.md` — anchors: `(chapter:draft)=`\n');
    fs.writeFileSync(path.join(dir, 'topics', 'draft.md'), '(chapter:draft)=\n# Draft\n');
    const problems = findSkillProblems(dir);
    expect(problems.some((p) => p.includes('topics/draft.md') && p.includes('not in the myst.yml TOC'))).toBe(true);
  });

  it('flags a skill-relative quickstart path that does not exist', () => {
    const problems = findSkillProblems(makeTree(goodMd + '\n    python examples/nope.py\n'));
    expect(problems.some((p) => p.includes('examples/nope.py') && p.includes('skill-relative'))).toBe(true);
  });

  it('accepts an online URL whose slug matches the linked file', () => {
    const md = goodMd + '\n- `topics/a.md` — online: https://snnbook.net/topics/a\n';
    expect(findSkillProblems(makeTree(md))).toEqual([]);
  });

  it('flags an online URL whose slug does not match the linked file', () => {
    const md = goodMd + '\n- `topics/a.md` — online: https://snnbook.net/topics/wrong-slug\n';
    const problems = findSkillProblems(makeTree(md));
    expect(problems.some((p) => p.includes("'wrong-slug'") && p.includes("'a'"))).toBe(true);
  });
});
