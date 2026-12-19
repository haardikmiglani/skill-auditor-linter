# Quickstart Guide

Run the checked-in SKILL.md auditor without credentials, compare a weak fixture with its repaired version, and see the findings and score change.

← Back to [README](../README.md)

## Requirements

- Node.js 20 or newer
- Git

## Run the two example audits

```sh
git clone --depth 1 https://github.com/haardikmiglani/skill-auditor-linter.git
cd skill-auditor-linter
node dist/index.js audit examples/before/SKILL.md
node dist/index.js audit examples/after/SKILL.md
```

The first report identifies issues in the intentionally weak skill. The repaired example reaches a score of 100. Neither command needs an API key or installs dependencies.

## Audit your own skills

```sh
node dist/index.js lint ./skills --max-tokens 3000 --min-score 80 --json --fail-on-error
```

Use `audit` for a single file or `lint` for a directory. Add `--all-markdown` when the directory contains Markdown files that are not named `SKILL.md`. See the [full guide](GUIDE.md) for exit codes and CI use.
