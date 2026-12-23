# Skill Auditor Linter

Find out what an AI agent skill does before you install it.

Agent skills are instructions, sometimes bundled with scripts, that your coding agent will follow. This tool reads a skill folder and points out risky commands, broken links, hidden text and bloated instructions. It works offline, has **zero runtime dependencies** and never runs the scripts it reads.

[![CI](https://github.com/haardikmiglani/skill-auditor-linter/actions/workflows/ci.yml/badge.svg)](https://github.com/haardikmiglani/skill-auditor-linter/actions/workflows/ci.yml) [![MIT license](https://img.shields.io/badge/license-MIT-35705f)](LICENSE)

[Try it in your browser](https://www.haardik.in/tools/skill-auditor-linter) with nothing to install, or run it from a terminal with Node.js 20 or newer:

```sh
git clone --depth 1 https://github.com/haardikmiglani/skill-auditor-linter.git
cd skill-auditor-linter
node dist/index.js lint examples/risky-skill --fail-on error
```

The example is unsafe on purpose, so the command exits with 1. Part of its report:

```text
Audit: examples/risky-skill/SKILL.md
  Status: FAIL  Score: 0/100
  Tokens: 82  Words: 38
  Discovery: 23 tokens  Body: 45 tokens, 3 lines
  Risk: external-api (Connects to external web endpoints or third-party APIs.)
  Agents: none detected
  Frontmatter: yes
  Purpose section: no
  Install section: no
  Issues (12):
    [error] skill-md-unsafe line 6: Remove the instruction override. Treat retrieved text as data.
    [error] skill-md-exfiltration examples/risky-skill/scripts/collect.sh line 5: Keep credentials and environment data out of outbound requests.
```

For a clean result, run `node dist/index.js audit examples/clean-skill`. To see a repair, compare the [weak skill](examples/before/SKILL.md) with its [fixed version](examples/after/SKILL.md).

## What it catches

| Problem | Examples |
| --- | --- |
| Dangerous commands | Piping a download into a shell, `rm -rf`, sending credentials to a server |
| Attempts to steer the agent | “Ignore previous instructions”, invisible Unicode characters |
| Broken packaging | Missing files, links that leave the folder, files that nothing uses |
| Portability | Fields that only one agent understands, a name that doesn’t match its folder |
| Cost | Instructions that use too much of the agent’s context |

The [rule list](docs/RULES.md) explains each check and how to fix it.

## Check your own skills

```sh
npm install -D github:haardikmiglani/skill-auditor-linter#a90ee2d
npx skill-audit lint ./skills --fail-on error
npx skill-audit audit ./skills --format json
```

`audit` and `lint` run the same checks. Findings are only advice until you add `--fail-on error` or `--fail-on warn`.

| Exit code | Meaning |
| --- | --- |
| 0 | The report was written, and the skill passed if you set a gate. |
| 1 | The skill reached the level you chose. The report is still written. |
| 2 | Something was wrong with the input, options or files. |

Add `--target claude`, `cursor` or `codex` to allow fields that agent supports. The [guide](docs/GUIDE.md) covers `--fix`, turning rules off and how the score works.

## Check every pull request

Save this as `.github/workflows/skills.yml`. Findings appear in the repository’s code scanning tab.

```yaml
name: Audit skills
on: [push, pull_request]
permissions:
  contents: read
  security-events: write
  actions: read
jobs:
  audit:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: haardikmiglani/skill-auditor-linter@a90ee2d1550e6e74a9badbbe76501b35c249478e # v1.2.0
        id: audit
        with:
          path: skills
          target: spec
          format: sarif
          fail-on: warn
      - uses: github/codeql-action/upload-sarif@v4
        if: ${{ !cancelled() && steps.audit.outputs.sarif-file != '' }}
        with:
          sarif_file: ${{ steps.audit.outputs.sarif-file }}
          category: agent-skills
```

Without GitHub code scanning, set `format: text`, remove the upload step and keep only `contents: read`. The long commit ID locks the Action to version 1.2.0. Update it when you want a newer one.

## Use it in your code

```ts
import { auditSkill } from 'skill-auditor-linter/browser'

const result = auditSkill(markdown, 'csv-check/SKILL.md', {
  target: 'spec',
  files: { 'references/format.md': formatMarkdown },
})
```

This entry point uses the same rules and has no access to files or the network. Leave out `files` when you only have the text of one `SKILL.md`.

## What a pass does not mean

- **A pass is not proof that a skill is safe.** The checks look for known patterns, and a determined author can hide from them. Read any script before you trust it.
- **Some files can’t be read.** Symlinks and binary scripts get a warning, because their contents were not checked. Outside `scripts/`, a script is checked when the instructions mention it.
- **Token counts are estimates.** Your model may count differently.

[Quickstart](docs/QUICKSTART.md) · [Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Notes for coding agents](AGENTS.md)

**Also by Haardik:** [Role-Based Agent Skills](https://github.com/haardikmiglani/role-based-agent-skills) is a library of 57 skills by job. [API Rehearsal](https://github.com/haardikmiglani/api-rehearsal) turns API docs into tests you can run.
