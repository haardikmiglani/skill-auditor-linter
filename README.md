# skill-auditor-linter

Open-source **SKILL.md auditor and linter** for AI agent coding skills. Validates skill files against best practices for Claude Code, Cursor, Gemini CLI, Codex, and Windsurf.

## What it does

`skill-audit` scans SKILL.md files and reports:

- **Frontmatter validation** — checks for `name`, `slug`, and `risk_level`
- **Required sections** — ensures `## Purpose` and `## Install` exist
- **Token budget** — flags files exceeding 4000 tokens
- **Risk level detection** — classifies as read-only, file-write, shell-exec, or external-api
- **Agent compatibility** — detects which AI coding agents the skill targets
- **Code examples** — verifies fenced code blocks are present

## Install

```bash
npm install --global git+https://github.com/haardikmiglani/skill-auditor-linter.git
```

Or add it to a project directly from GitHub:

```bash
npm install --save-dev git+https://github.com/haardikmiglani/skill-auditor-linter.git
```

Then run:

```bash
skill-audit audit ./skills
```

## Usage

```bash
# Audit a single skill file
skill-audit audit ./skills/my-skill/SKILL.md

# Audit all skills in a directory
skill-audit audit ./skills

# Enforce stricter limits
skill-audit audit ./skills --max-tokens 3000 --min-score 80

# Output JSON for CI integration
skill-audit lint ./skills --json

# Fail CI on any invalid skill
skill-audit audit ./skills --fail-on-error
```

## Browser API

The same audit engine is available through a browser-safe package entry point. It runs locally in the browser and does not access the filesystem or make network requests.

```ts
import { auditSkill } from 'skill-auditor-linter/browser'

const result = auditSkill(skillMarkdown, 'SKILL.md')
```

The site imports this entry point so the hosted page and CLI use the same audit rules.

## CLI Commands

| Command | Description |
|---------|-------------|
| `audit [path]` | Audit SKILL.md file(s) and report pass/fail |
| `lint [path]` | Lint skill files (same as audit) |
| `version` | Show version |
| `help` | Show help |

## Options

| Option | Default | Description |
|--------|---------|-------------|
| `--max-tokens` | `4000` | Maximum allowed tokens per skill |
| `--min-score` | `70` | Minimum passing score (0-100) |
| `--json` | — | Output results as JSON |
| `--fail-on-error` | — | Exit with code 1 on any failure |

## Lint Rules

Each skill is checked against 9 rules across 3 severity levels:

- **Errors** (must fix): frontmatter, name, slug, purpose, install
- **Warnings** (should fix): risk level, token count
- **Info** (nice to have): agents, code blocks

## Compatible Agents

- Claude Code → `.claude/skills/`
- Cursor → `.cursor/skills/`
- Gemini CLI → `.gemini/skills/`
- OpenAI Codex → `.agents/skills/`
- Windsurf → `.windsurf/skills/`

## License

MIT — [haardikmiglani/skill-auditor-linter](https://github.com/haardikmiglani/skill-auditor-linter)
