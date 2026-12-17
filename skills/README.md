# Agent skills for Practical Spiking Neural Networks

This directory ships agent skills (SKILL.md format, agentskills.io
compatible) distilled from the book, so you can pull this repo and load
foundational SNN knowledge straight into your AI agent. Each agent looks for
skills in its own directory, so see [Installing](#installing) — only Mistral
Vibe reads this one directly. Each skill is built **code-first**: a runnable
quickstart example, a cheat sheet of defaults that work, an "it doesn't work"
checklist, then the concepts and links to the full chapters in `topics/`.

## Quickstart: pick your goal, run one command

A bare clone plus `pip install -r skills/requirements.txt` is enough — the
book build env (uv sync / nix) is NOT needed for the examples. Run the
commands from the repo root — or, if you installed via `npx skills add` (which
copies each skill directory into your agent's skills folder, without the rest of
the repo), from the skill's own directory instead, e.g.
`python examples/lif_step.py` inside `.claude/skills/snn-fundamentals/`. Each
SKILL.md gives both forms, and its source-chapter pointers give both the repo
path and the published snnbook.net URL, so they resolve either way:

| I want to... | Run | Skill |
|---|---|---|
| see a neuron spike | `python skills/snn-fundamentals/examples/lif_step.py` | `snn-fundamentals` |
| encode/decode signals | `python skills/encoding-decoding/examples/encodings.py` | `encoding-decoding` |
| watch STDP change a weight | `python skills/plasticity/examples/stdp.py` | `plasticity` |
| train an SNN and see accuracy | `python skills/surrogate-gradient-training/examples/train_bars.py` | `surrogate-gradient-training` |
| plan a hardware deployment | `python skills/neuromorphic-deployment/examples/deployment_checklist.py` | `neuromorphic-deployment` |

Every example prints its expected output, so you can tell in seconds whether
it worked. Generated `*.png` plots land next to the scripts (gitignored).

## Available skills

| Skill | Covers | Source chapters |
|---|---|---|
| `snn-fundamentals` | Why SNNs; IF/LIF point neurons, discrete-time equations, forward-Euler discretization, spiking vs. artificial neurons | `topics/0_why_snns.md`, `topics/1_2_1_point-neurons.md`, `topics/1_2_3_spk-vs-artfcl.md`, `topics/a_point_neurons_discretization.md` |
| `encoding-decoding` | Rate/temporal encoding (Poisson, neuron, two-neuron, TTFS, GRF) and decoding (rate decoding, spike traces) | `topics/1_3_1_rate-enc.md`, `topics/1_3_2_temp-enc.md`, `topics/1_3_3_decoding.md` |
| `plasticity` | LTP/LTD and spike-timing-dependent plasticity (STDP) | `topics/1_6_plasticity.md` |
| `surrogate-gradient-training` | Credit assignment, BPTT, surrogate gradients, output decoding and loss; runnable synthetic-bars example (the book's MNIST version is cross-referenced) | `topics/2_1_credit_assignment.md`, `topics/2_2_surrogate_gradients.md` |
| `neuromorphic-deployment` | Deploying SNNs on neuromorphic hardware: constraints, right-sizing, toolchain, deployment metrics | `topics/3_1_motivation.md` |

Only released chapters have skills — enforced: `npm test` fails if a skill
links to a chapter that is commented out of the `myst.yml` TOC. Draft chapters
get skills when they release. `npm test` also enforces: every skill's
`metadata.book-version` matches `book_version` in `myst.yml`, and every
chapter file, anchor and equation label a skill cites still exists.

## Installing

### Mistral Vibe

Open this repo in Vibe and trust the folder when prompted: the
`.vibe/skills` symlink makes every skill in this directory a project skill,
listed by `/skills` and invocable as `/snn-fundamentals` etc. — e.g. type
`/surrogate-gradient-training` and then "train on MNIST, numpy only".

On checkouts where the git symlink did not survive (e.g. Windows without
developer mode), point Vibe at the directory via `~/.vibe/config.toml`:

```toml
skill_paths = ["/abs/path/to/snn-book/skills"]
```

### Claude Code

Claude Code reads project skills from `.claude/skills/`, never from a
top-level `skills/`. Two ways in:

```bash
# in any project — installs into that project's .claude/skills/
npx skills add open-neuromorphic/snn-book -a claude-code
#   ... add -g to install for every project (~/.claude/skills/)
#   ... add -s snn-fundamentals to take a single skill
```

Working *in this repo*, the tracked `.claude/skills -> ../skills` symlink
already does it: run `claude` here and `/snn-fundamentals` is available.

Prefer either of those to copying the directory. A copy is a snapshot that
stops tracking the chapters, which is the one failure these skills are built
to avoid — `npx skills add` re-run picks the current release up again.

### Other agentskills-compatible agents

```bash
npx skills add open-neuromorphic/snn-book
```

The [skills CLI](https://github.com/vercel-labs/skills) discovers every
`SKILL.md` here, detects which agents you have, and writes each one into the
directory that agent reads.

## Contributing

- Keep skills as primers that **link to chapters instead of duplicating
  them** — the full text lives in `topics/` and stays the source of truth.
- Structure each SKILL.md code-first: Quickstart (runnable example + expected
  output) -> cheat sheet -> "it doesn't work" checklist -> concepts -> source
  chapters.
- Put runnable code in `examples/*.py` inside the skill directory, numpy /
  matplotlib only (see `skills/requirements.txt`). Each example needs a
  recorded `<script>.py.expected` stdout file and the SKILL.md must pin verbatim
  `<!-- expect: ... -->` assertions for its output. After reviewing an
  intentional change, re-record with `npm run skills:bless`; verify with
  `npm run skills:examples` (or `npm test`, which runs it too when a
  numpy-capable python is on PATH). The quickstart command in SKILL.md must
  point at a real file — `scripts/check-skills.test.mjs` verifies it.
- In SKILL.md, reference chapters as `` `topics/<file>.md` — anchors:
  `(label)=` — online: https://snnbook.net/topics/<slug> `` so the pointer
  resolves both in a clone and after `npx skills add` copies the skill out of
  the repo (the checker verifies the URL slug matches the file). Give quickstart
  commands in both forms: repo-root-relative (`python skills/<name>/examples/x.py`)
  and skill-relative (`python examples/x.py`). Never rename a chapter anchor
  without updating the skills (and vice versa).
- **Cite the label of every equation a skill restates**, as
  ``{eq}`eq:discrete-lif` ``. `scripts/check-skills.test.mjs` fails if the
  label is not defined in one of the chapters that skill links to, so renaming
  or deleting a chapter equation surfaces every skill restating it instead of
  leaving them asserting the old maths.
- **Machine-check every number a skill advertises.** `npm run skills:examples`
  runs each `examples/*.py` and diffs stdout against the recorded
  `*.py.expected`; any line written as `<!-- expect: ... -->` in SKILL.md must
  appear in that output. After a deliberate change, review the diff and
  re-record with `npm run skills:bless`. This is the only check that validates
  the mathematics rather than the links: the examples implement the chapter
  equations, so a changed equation shows up as a numeric diff.
- Bump `metadata.book-version` in every SKILL.md together with `book_version`
  in `myst.yml` on each release.

## License

CC BY 4.0, same as the book — see `LICENSE`. Attribute *Practical Spiking
Neural Networks* (open-neuromorphic/snn-book) when you reuse the content.
