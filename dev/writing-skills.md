# Writing and extending agent skills (contributor guide)

The skills in `skills/` ship to end users — via `npx skills add
open-neuromorphic/snn-book`, or as project skills through the tracked
`.vibe/skills` and `.claude/skills` symlinks. `npx skills add` copies each
*skill directory* into the agent's skills folder, not the repo: so everything a
skill points at must resolve both inside a clone and standalone. This guide is
for writing skills; chapter-authoring conventions live in `AGENTS.md` (don't
merge the two documents).

## When to add a skill

- One skill per released topic group. Skills may only link to chapters that are
  uncommented in the `myst.yml` TOC — `npm test` enforces this. Draft chapters
  get skills when they release.

## SKILL.md format

Frontmatter:

- `name`: lowercase-hyphen slug, must equal the directory name.
- `description`: 1–1024 chars, trigger-rich — name the user goals AND failure
  modes ("my SNN doesn't learn", "which encoding do I use"), because this is
  the only text the model always sees when routing. Keep it install-agnostic:
  say "runnable example in this skill's `examples/`", not a repo-root path.
- `license: CC-BY-4.0` and `metadata: {display-name: ..., book-version: "..."}`
  (must match `book_version` in `myst.yml`).

Body structure (code-first, for impatient users):

1. **Quickstart** — the runnable command(s) and the expected output, verbatim.
2. **Cheat sheet** — defaults/decisions table that works out of the box.
3. **"It doesn't work" checklist** — symptom -> likely cause -> fix.
4. **Concepts in five bullets.**
5. **Source chapters (read for depth)** — dual pointers, see below.

## Pointers must survive installation

- Chapter pointers are dual:
  `` `topics/<file>.md` — anchors: `(label)=` — online: https://snnbook.net/topics/<slug> ``
  The repo path serves clone users and the static checker; the URL serves
  everyone else and never dangles. **Every** mention of a chapter needs the URL
  beside it on the same line, prose included — not just the entries under
  *Source chapters* — because a bare `topics/x.md` is a dead pointer for anyone
  who installed the skill. `npm test` checks both directions (slug matches the
  file name, and no file is cited without its URL); `npm run skills:urls`
  additionally checks each slug against the routes the site build emitted
  (`_build/html/sitemap.xml`), which is the authoritative list — the slug rule
  in `check-skills.mjs` only reproduces MyST's slugging and could drift from
  it.
- Quickstart commands are given twice:
  `python skills/<name>/examples/x.py` (repo root) and `python examples/x.py`
  (the skill's own directory). Both paths are checked to exist.

## Examples

- `examples/*.py` inside the skill directory, numpy/matplotlib only. The
  versions are pinned in **both** `skills/requirements.txt` (pip/CI path) and
  `pyproject.toml` (devshell venv path, since `uv.lock` is gitignored) — the
  `.expected` diff is byte-for-byte, so the pins are load-bearing. Bump both
  files together and re-record with `npm run skills:bless`.
- Record stdout: review the diff, then `npm run skills:bless`. Verify:
  `npm run skills:examples`, or `npm test` (runs it when a numpy-capable python
  is on PATH, skips otherwise; CI installs the pinned deps and always runs it).
- Pin every advertised number with `<!-- expect: ... -->` — recorded output that
  contains digits must have at least one matching assertion (prose-only output
  is exempt). The executable checker verifies the assertions against the
  recording.

## What `npm test` enforces (scripts/check-skills.mjs)

Frontmatter schema; unique names matching directories; linked chapter files
exist, are released (in the `myst.yml` TOC), and contain the cited anchors;
`{eq}` labels are defined in a linked chapter; online slugs match files and no
chapter is cited without its URL; both quickstart path forms exist; every
example has a `.expected` and the SKILL.md pins its numeric output;
`skills/README.md` indexes every skill; `metadata.book-version` ==
`book_version` in `myst.yml`.

`npm run skills:urls` needs a built site, so it runs in the `html` CI job after
`make html` rather than in the plain-node test job.

## Release ritual

Bump `book_version` in `myst.yml` and every skill's `metadata.book-version`
together; re-bless `.expected` files if any example output changed.
