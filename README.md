# Skill Auditor Linter

Catch weak triggers, unsafe instructions and oversized `SKILL.md` files before they reach your coding agent.

[![CI](https://github.com/haardikmiglani/skill-auditor-linter/actions/workflows/ci.yml/badge.svg)](https://github.com/haardikmiglani/skill-auditor-linter/actions/workflows/ci.yml) [![CLI 1.0.0](https://img.shields.io/badge/CLI-1.0.0-315e9c)](package.json) [![MIT license](https://img.shields.io/badge/license-MIT-35705f)](LICENSE)

## Documentation & Quick Links

- [Quickstart Guide](docs/QUICKSTART.md)
- [Skill Auditor Linter Guide](docs/GUIDE.md)
- [Skill Auditor Linter for AI Coding Agents](AGENTS.md)
- [Changelog](CHANGELOG.md) · [Latest Releases](https://github.com/haardikmiglani/skill-auditor-linter/releases)
- [Live Skill Auditor Linter](https://www.haardik.in/tools/skill-auditor-linter)

## Try a failing skill and its fix

Node.js 20+ runs the checked-in CLI without an install or an API key.

```sh
git clone --depth 1 https://github.com/haardikmiglani/skill-auditor-linter.git
cd skill-auditor-linter
node dist/index.js audit examples/before/SKILL.md
node dist/index.js audit examples/after/SKILL.md
```

![A CSV skill scores 55 before the changes and 100 after the trigger and instructions are fixed](docs/audit.svg)

Compare the [original](examples/before/SKILL.md) and [fixed skill](examples/after/SKILL.md). A Markdown formatter would accept both. Here the audit points to the exact step that overrides prior instructions and the description that gives an agent no reason to select the skill.

## Use it in CI

```sh
npm install -D git+https://github.com/haardikmiglani/skill-auditor-linter.git
npx skill-audit lint ./skills --max-tokens 3000 --min-score 80 --json --fail-on-error
```

`audit` and `lint` run the same checks. A directory scan looks for `SKILL.md`, skips dependencies and build folders, and ignores symlinks. Pass a file directly or use `--all-markdown` to include other Markdown. JSON is a single result for one file or a sorted array for multiple files.

| Exit | Meaning |
| --- | --- |
| 0 | Report produced. Findings are advisory unless you pass `--fail-on-error`. |
| 1 | With the gate on, at least one file has an error, misses the minimum score or exceeds the budget. |
| 2 | Fix arguments, permissions or a path with no matching files. Diagnostics go to stderr. |

Scores start at 100. Errors cost 25, warnings 10 and informational findings 2. Defaults are 70 points and 4,000 estimated tokens per file. Token estimates use whitespace-normalized characters divided by four. Risk inference is a heuristic. Review scripts and permissions separately.

## Audit a real registry

```sh
git clone --depth 1 https://github.com/haardikmiglani/role-based-agent-skills.git roles
node dist/index.js audit roles/skills --fail-on-error
```

The paired registry revision passed **57 of 57** files with zero findings. The registry tracks body cost. This CLI counts frontmatter too.

Portable skills for Claude Code, Cursor, OpenAI Codex, Gemini CLI and Windsurf can use `name`, `description` and a body. Older registry entries with `slug` or `risk_level` and no description keep the Purpose and Install checks. The parser reads top-level scalar metadata, including folded descriptions. Use a full YAML validator for nested schemas.

## Browser API

```ts
import { auditSkill } from 'skill-auditor-linter/browser'
const report = auditSkill(skillMarkdown, 'SKILL.md', { maxTokens: 3000 })
```

The browser entry has no filesystem or network access. To work on the CLI, run `npm ci && npm run build && npm test`.

## Related Tools

- [Role-Based Agent Skills](https://github.com/haardikmiglani/role-based-agent-skills) includes an [API migration review](https://github.com/haardikmiglani/role-based-agent-skills/blob/main/skills/api-contract-migration-guard/SKILL.md).
- [API Rehearsal](https://github.com/haardikmiglani/api-rehearsal) turns reviewed API plans into local Python tests.
- [API Rehearsal MCP setup](https://github.com/haardikmiglani/api-rehearsal#connect-your-assistant) explains how to validate plans and connect an assistant to the hosted endpoint.
