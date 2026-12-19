# Skill Auditor Linter Guide

Use the CLI or browser entry point to evaluate structure, trigger quality, safety signals and token budgets before a skill reaches an agent.

← Back to [README](../README.md)

## Choose an audit mode

Audit one file directly:

```sh
node dist/index.js audit path/to/SKILL.md
```

Scan a skills directory with a CI gate:

```sh
npx skill-audit lint ./skills --max-tokens 3000 --min-score 80 --json --fail-on-error
```

Directory scans look for `SKILL.md`, skip dependencies and build folders, and ignore symlinks. Use `--all-markdown` to include other Markdown files. JSON is one object for a single file and a sorted array for multiple files.

## Tune the CI gate

| Option | Purpose |
| --- | --- |
| `--max-tokens N` | Set the estimated token budget per file. The default is 4,000. |
| `--min-score N` | Set the minimum accepted score. The default is 70. |
| `--json` | Emit machine-readable results. |
| `--fail-on-error` | Return exit code 1 when a file has an error, misses the score, or exceeds the token budget. |
| `--all-markdown` | Include Markdown beyond files named `SKILL.md`. |

Without `--fail-on-error`, findings are advisory and a report can exit 0. Exit code 2 indicates invalid arguments, permissions, or a path with no matching files. Send diagnostics to CI logs; the JSON report is intended for tooling.

## Interpret the report

Scores start at 100; errors, warnings and informational findings subtract 25, 10 and 2 points respectively. Token estimates are whitespace-normalized character counts divided by four. Risk inference is heuristic: separately review scripts and requested permissions. The auditor checks common metadata and instruction patterns; it is not a full YAML schema validator.

## Use the browser API

```ts
import { auditSkill } from 'skill-auditor-linter/browser'

const report = auditSkill(skillMarkdown, 'SKILL.md', { maxTokens: 3000 })
```

The browser entry has no filesystem or network access. For repository development, run `npm ci`, `npm run build`, and `npm test`.
