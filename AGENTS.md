# Skill Auditor Linter for AI Coding Agents

Use these repository-specific checks when changing the SKILL.md auditor, its CLI, browser entry point, fixtures, tests or compatibility guarantees for published use.

← Back to [README](README.md)

## Before editing

- Keep CLI and browser behavior aligned where they share audit rules.
- Preserve the browser entry point's no-filesystem and no-network boundary.
- Treat risk detection and token counts as heuristics; describe limitations clearly.
- Keep the weak and repaired fixtures useful as an explainable before-and-after example.

## Verify changes

```sh
npm ci
npm run build
npm test
```

For CLI behavior, exercise both `audit` and `lint`; include JSON and gate behavior when changing output or exit codes. Avoid adding credentials, network calls or install scripts to the browser path. Keep documentation examples consistent with `README.md` and `docs/GUIDE.md`.
