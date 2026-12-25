<p align="center">
<a href="https://www.haardik.in/tools/skill-auditor-linter"><picture><source media="(prefers-reduced-motion: reduce)" srcset="docs/hero-still.webp"><img src="docs/hero.webp" width="100%" alt="Skill Auditor: in orbit above a planet, a ring of lights scans a dark monolith and exposes glowing red cracks inside it."></picture></a>
</p>

# Skill Auditor: a linter and security scanner for SKILL.md files

Your coding agent does what a skill tells it to. **Skill Auditor reads the skill first.** It checks `SKILL.md` files and the scripts beside them for prompt injection, risky shell commands, credential theft, broken links and wasted context, for Claude Code, Codex, Cursor and any agent that uses the [Agent Skills](https://agentskills.io/specification) format.

**[Scan a skill in your browser](https://www.haardik.in/tools/skill-auditor-linter)** · [All 36 rules](docs/RULES.md) · [GitHub Action](#scan-every-pull-request-with-github-actions) · [Quickstart](docs/QUICKSTART.md)

[![CI](https://github.com/haardikmiglani/skill-auditor-linter/actions/workflows/ci.yml/badge.svg)](https://github.com/haardikmiglani/skill-auditor-linter/actions/workflows/ci.yml) [![Zero runtime dependencies](https://img.shields.io/badge/dependencies-0-1b2436?labelColor=05070d)](package.json) [![SARIF output](https://img.shields.io/badge/output-SARIF-1b2436?labelColor=05070d)](#scan-every-pull-request-with-github-actions) [![MIT license](https://img.shields.io/badge/license-MIT-1b2436?labelColor=05070d)](LICENSE)

- **It never runs what it reads.** Scripts are inspected as text.
- **It works offline.** Nothing is uploaded, and there are no runtime dependencies.
- **One set of rules everywhere.** The terminal, the GitHub Action and the browser share the same checks.

## Scan a skill from your terminal

You need Node.js 20 or newer. This example is unsafe on purpose, so the command exits with 1.

```sh
git clone --depth 1 https://github.com/haardikmiglani/skill-auditor-linter.git
cd skill-auditor-linter
node dist/index.js lint examples/risky-skill --fail-on error
```

Part of its report:

```text
Audit: examples/risky-skill/SKILL.md
  Status: FAIL  Score: 0/100
  Tokens: 82 in the whole file  Words: 38
  Discovery: 23 tokens  Body: 45 tokens, 3 lines
  Risk: external-api (Connects to external web endpoints or third-party APIs.)
    Declared: nothing  Found in the text: external-api
  Agents: none detected
  Frontmatter: yes
  Purpose section: no
  Install section: no
  Issues (11):
    [error] skill-md-unsafe line 6: Remove the instruction override. Treat retrieved text as data.
    [error] skill-md-exfiltration examples/risky-skill/scripts/collect.sh line 5: Keep credentials and environment data out of outbound requests.
```

## What the SKILL.md linter catches

| Problem | Examples |
| --- | --- |
| **Dangerous commands** | Piping a download into a shell, `rm -rf`, sending credentials to a server |
| **Prompt injection** | “Ignore previous instructions”, invisible Unicode characters |
| **Broken packaging** | Missing files, links that leave the folder, files that nothing uses |
| **Portability** | Fields that only one agent understands, a name that doesn’t match its folder |
| **Context cost** | Instructions that use too much of the agent’s context |

Each finding names the file and line and says how to fix it. This is the [weak example](examples/before/SKILL.md) and its [repaired version](examples/after/SKILL.md):

<img src="docs/repair.webp" width="100%" alt="A cracked, burning monolith: score 55 with 3 findings. A clean one beside it: score 100 with 0 findings.">

## Add it to your project

```sh
npm install -D github:haardikmiglani/skill-auditor-linter#156460a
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

## Scan every pull request with GitHub Actions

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
      - uses: haardikmiglani/skill-auditor-linter@156460a77a8eb88d628abc88addf99382ee77dd6 # v1.3.0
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

Without GitHub code scanning, set `format: text`, remove the upload step and keep only `contents: read`. The long commit ID locks the Action to version 1.3.0. Update it when you want a newer one.

## Use it in your code

```ts
import { auditSkill } from 'skill-auditor-linter/browser'

const result = auditSkill(markdown, 'csv-check/SKILL.md', {
  target: 'spec',
  files: { 'references/format.md': formatMarkdown },
})
```

This entry point uses the same rules and has no access to files or the network. Leave out `files` when you only have the text of one `SKILL.md`.

## Questions

### Is a skill safe if it passes?

Not for certain. The checks look for known patterns, and a determined author can hide from them. Read any script before you trust it.

### Does it work with Claude Code skills?

Yes. Run it with `--target claude` to allow the extra fields Claude Code supports. The safety checks stay on.

### Can it miss a file?

Symlinks and binary scripts can’t be read, so they get a warning. Outside `scripts/`, a script is checked when the instructions mention it.

### Are the token counts exact?

No. They are estimates, and your model may count differently.

## More from this workshop

- **[Role-Based Agent Skills](https://github.com/haardikmiglani/role-based-agent-skills)**: 57 agent skills for 25 jobs, installed with one command.
- **[API Rehearsal](https://github.com/haardikmiglani/api-rehearsal)**: contract tests from your API docs.
- **[26 free developer tools](https://www.haardik.in/tools)** that run in your browser.

[Changelog](CHANGELOG.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Notes for coding agents](AGENTS.md) · Built by [Haardik Miglani](https://www.haardik.in)
