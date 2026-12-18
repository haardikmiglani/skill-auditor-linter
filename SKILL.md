---
name: skill-auditor-linter
slug: skill-auditor-linter
description: Audit SKILL.md files before installation or CI for broken metadata, vague instructions, unsafe commands and context cost.
risk_level: shell-exec
agents: [claude-code, cursor, gemini-cli, codex, windsurf]
inputs: [SKILL.md file path, skills directory]
updated_at: 2026-12-18
token_count: ~1200
word_count: ~300
---

## Purpose

Audit and lint SKILL.md files for AI agent coding skills. Validates frontmatter, required sections, token budget, risk level, and agent compatibility for Claude Code, Cursor, Gemini CLI, Codex, and Windsurf. Outputs a pass/fail score with actionable issues.

## Install

```bash
npm install skill-auditor-linter
```

Or run directly via npx:

```bash
npx https://github.com/haardikmiglani/skill-auditor-linter
```

## Usage

Audit a single skill file:

```bash
skill-audit audit ./skills/my-skill/SKILL.md
```

Audit all skills in a directory:

```bash
skill-audit audit ./skills --max-tokens 3000 --min-score 80
```

Output as JSON:

```bash
skill-audit lint ./skills --json
```

Fail CI on any invalid skill:

```bash
skill-audit audit ./skills --fail-on-error
```

## Lint Rules

| Rule | Severity | Description |
|------|----------|-------------|
| skill-md-frontmatter | error | Missing YAML frontmatter block |
| skill-md-name | error | Missing `name` field |
| skill-md-slug | error | Missing `slug` field |
| skill-md-risk-level | warning | Missing or invalid `risk_level` |
| skill-md-purpose | error | Missing `## Purpose` section |
| skill-md-install | error | Missing `## Install` section |
| skill-md-token-count | warning | Exceeds 4000 token budget |
| skill-md-agents | info | No compatible agents listed |
| skill-md-code-block | info | No code block examples |

## Compatible Agents

- Claude Code (`.claude/skills`)
- Cursor (`.cursor/skills`)
- Gemini CLI (`.gemini/skills`)
- OpenAI Codex (`.agents/skills`)
- Windsurf (`.windsurf/skills`)

## License

MIT
