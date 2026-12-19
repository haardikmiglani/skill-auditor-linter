# Contributing

Use Node.js 20 or newer and npm. Development uses TypeScript and the Node test runner through `tsx`. Keep runtime dependencies at zero.

```sh
npm ci
npm run typecheck
npm run build
npm test
npm exec --offline -- skill-audit audit SKILL.md --fail-on-error
node dist/index.js lint examples/clean-skill --fail-on warn
node dist/index.js audit examples/risky-skill --format sarif --fail-on error
npm pack --dry-run
```

The risky fixture should exit 1 and emit valid SARIF. Use inert fixtures with reserved example domains. Never run bundled scripts to validate a detector.

## Change a rule

1. Define its ID, default severity and short description in `src/rules.ts`. Keep the existing IDs stable for saved configuration and scanning alerts.
2. Implement the check in the shared engine. Return one-based locations and actionable messages without echoing secrets.
3. Test a failing example and a safe near miss. Add a section to [docs/RULES.md](docs/RULES.md) with a matching ID, severity and repair.
4. Rebuild before testing. Tests consume the packaged browser entry and CLI. Include the generated `dist/*.js` and `dist/*.d.ts` with your change so Git installs and the Action work without a build.

Document any impact on CLI exits, browser results, rule overrides or compatibility. For reproducible bug reports, include the version, target, command and smallest redacted input that demonstrates the behavior.
