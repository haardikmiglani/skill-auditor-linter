# Skill Auditor Linter

[Quickstart](docs/QUICKSTART.md) · [Rules Reference](docs/RULES.md) · [Guide](docs/GUIDE.md) · [CLAUDE.md](CLAUDE.md) · [Releases](https://github.com/haardikmiglani/skill-auditor-linter/releases)

Check Agent Skills before installation or merge. Find broken references, risky scripts, nonportable fields and oversized instructions. Runs offline on Node.js 20+ with **zero runtime dependencies**. The auditor never executes the scripts it reads.

[![CI](https://github.com/haardikmiglani/skill-auditor-linter/actions/workflows/ci.yml/badge.svg)](https://github.com/haardikmiglani/skill-auditor-linter/actions/workflows/ci.yml) [MIT](LICENSE) · [Browser tool](https://www.haardik.in/tools/skill-auditor-linter) · [Changelog](CHANGELOG.md)

## Try it

```sh
git clone --depth 1 https://github.com/haardikmiglani/skill-auditor-linter.git
cd skill-auditor-linter
node dist/index.js audit examples/clean-skill
node dist/index.js lint examples/risky-skill --fail-on error
```

The second command exits 1. This excerpt comes from that run.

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

Compare the [weak CSV skill](examples/before/SKILL.md) with its [repair](examples/after/SKILL.md), or run the [Claude fixture](examples/claude-only-skill) with `--target spec` and `--target claude`.

## Use the GitHub Action

Save this workflow as `.github/workflows/skills.yml` in a repository with skills under `skills/`. The Action runs on Node 24 without a package install.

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
      - uses: actions/checkout@v4
      - uses: haardikmiglani/skill-auditor-linter@v1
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

For a simple pass/fail check, use `format: text`, omit the upload step and keep only `contents: read`. SARIF upload requires GitHub Code Scanning access. Pin a release commit SHA for a fixed revision.

## Run in another project

```sh
npm install -D github:haardikmiglani/skill-auditor-linter#v1.1.0
npx skill-audit lint ./skills --target spec --fail-on error
npx skill-audit audit ./skills --format json
npx skill-audit lint ./skills --format sarif --fail-on warn > skills.sarif
```

Both commands run the same checks. The CLI is advisory until a gate is set. The Action defaults to `--fail-on error`.

| Exit | Meaning |
| --- | --- |
| 0 | Report written and the selected gate passed, or no gate was requested. |
| 1 | The selected threshold was reached. The report is still available. |
| 2 | Invalid arguments, configuration, missing input or an I/O failure. |

See the [guide](docs/GUIDE.md) for `.skilllintrc.json`, `--fix`, browser bundles and the difference between a score and a CI gate.

## Browser API

```ts
import { auditSkill } from 'skill-auditor-linter/browser'

const result = auditSkill(markdown, 'csv-check/SKILL.md', {
  target: 'spec',
  files: { 'references/format.md': formatMarkdown },
})
```

Omit `files` for a pasted document with no folder available. The browser entry uses the same rules without filesystem or network access. Token counts and risk findings are estimates. Review executable code and permissions before trusting a skill.

[Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Agent instructions](AGENTS.md) · [Role-Based Agent Skills](https://github.com/haardikmiglani/role-based-agent-skills) · [API Rehearsal](https://github.com/haardikmiglani/api-rehearsal)
