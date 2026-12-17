# AGENTS.md — working on this repo

This repo is **Practical Spiking Neural Networks** (open-neuromorphic/snn-book),
a community-driven MyST book published at https://snnbook.net and as a PDF
release.

## Layout

- `topics/` — all book content as MyST markdown. The table of contents lives
  in `myst.yml` (`project.toc`); draft chapters exist as files but are
  commented out of the TOC (and out of `exports.articles` levels for the PDF).
- `glossary.md` — terms referenced from chapters via `` {term}`...` `` roles.
- `references.bib` — all citations.
- `_plugins/` — custom MyST plugins; `_widgets/` and `_static/dynsim/` —
  interactive in-browser simulators (PyScript); `dev/simulation.md` documents
  the dynsim plugin; `scripts/` — node build/test scripts run under vitest.
- `skills/` — agent skills derived from the released chapters (see below).
- `myst.yml` `exports.book_version` is the single source of truth for the
  release version: it is stamped on the PDF cover and read by
  `_plugins/draft-notice.mjs`. Bump it on every release.

## Anchors are a public interface

Chapters define anchors like `(chapter:point-neurons)=` / `(sec:spk-nrn-lif)=`.
The website, the PDF cross-references, and the agent skills in `skills/` all
link to them. Never rename or remove an anchor without updating every
referencer — grep for the label across `topics/`, `_plugins/`, and `skills/`.

## Agent skills

- Writing or extending a skill? See `dev/writing-skills.md` (pointer
  conventions, example/.expected workflow, what `npm test` enforces).
- One skill per released topic group: `skills/<name>/SKILL.md`, structured
  code-first: Quickstart (runnable `examples/*.py`, numpy/matplotlib only, see
  `skills/requirements.txt`) -> cheat sheet -> "it doesn't work" checklist ->
  concepts -> source chapters. Do not duplicate chapter text into skills.
- In SKILL.md, reference chapters as `` `topics/<file>.md` — anchors:
  `(label)=` `` and quickstart commands as `skills/<name>/examples/<file>.py`,
  so the link checker can verify file and anchor still exist.
- Cite the label of every equation a skill restates, as
  ``{eq}`eq:discrete-lif` ``: the checker fails if that label is not defined in
  one of the chapters the skill links to, so renaming or deleting a chapter
  equation surfaces every skill that restates it.
- Numbers a skill advertises go in `<!-- expect: ... -->` comments, verified
  against the examples' recorded stdout by `npm run skills:examples`
  (review the diff, then re-record with `npm run skills:bless`). That run is
  the only check on the skills' *mathematics* rather than their links.
- Every skill's `metadata.book-version` must equal `book_version` in
  `myst.yml` — bump both together on release.
- `scripts/check-skills.test.mjs` (run by `npm test`) validates frontmatter,
  unique skill names, and that all linked files/anchors, equation labels and
  quickstart example paths exist, that linked chapters are released
  (uncommented in the `myst.yml` TOC), that every example has a recorded
  `.expected` file, and that the SKILL.md pins at least one `expect` comment.
  `scripts/check-skill-examples.mjs` (`npm run skills:examples`, needs
  numpy — run it under `nix develop --command`) runs the examples themselves and
  diffs their stdout against the `.expected` files; `npm test` runs the same
  check automatically when a numpy-capable python is on PATH and skips it
  otherwise (see `check-skill-examples.test.mjs`). numpy/matplotlib are
  pinned in both `skills/requirements.txt` (pip/CI) and `pyproject.toml`
  (devshell venv) because the `.expected` comparison is byte-for-byte. Generated example plots
  (`skills/*/examples/*.png`) and Vibe project state (`.vibe/*` except the
  tracked `skills` symlink) are gitignored; the recorded
  `examples/*.py.expected` files are not.

## Checks and builds

- `npm test` — vitest unit tests for `scripts/*.test.mjs` (also runs in CI;
  CI installs `skills/requirements.txt`, so the skill example check
  `check-skill-examples.test.mjs` runs there too — locally it runs when a
  numpy-capable python is on PATH and skips otherwise).
- `make html` / `make pdf` — build the site/PDF via `uv run jupyter-book`
  (see the Makefile for the `DYNSIM_STATIC` / `PDF_EXPORT` env vars).
- `make plots` — regenerate the static plot fallbacks (needs playwright
  chromium installed).
- Note: `package-lock.json`, `uv.lock`, `.claude/`, `.vibe/*` (except the
  `skills` symlink) and `*.pdf` are gitignored. `package.json` is listed in
  `.gitignore` too, but it is **tracked**, so the rule is inert for it —
  commit changes to it normally (CI runs `npm install` and `npm test`
  against it).
