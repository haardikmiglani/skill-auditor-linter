# Quickstart

[README](../README.md) · [Rules Reference](RULES.md) · [Guide](GUIDE.md)

Use Git and Node.js 20 or newer. The repository includes the compiled CLI.

```sh
git clone --depth 1 https://github.com/haardikmiglani/skill-auditor-linter.git
cd skill-auditor-linter
node dist/index.js audit examples/before
node dist/index.js audit examples/after
```

The first skill scores 55 for an instruction override, a generic trigger and an ambiguous step. The repaired skill scores 100.

## Compare profiles and gates

```sh
node dist/index.js lint examples/clean-skill --fail-on warn
node dist/index.js audit examples/claude-only-skill --target claude --fail-on warn
node dist/index.js audit examples/claude-only-skill --target spec --fail-on warn
node dist/index.js lint examples/risky-skill --format sarif --fail-on error > skill-audit.sarif
```

The first two pass. The last two intentionally exit 1. The final command still writes a SARIF report that identifies the script and line for each dangerous operation.

## Audit your project

```sh
node dist/index.js lint /path/to/skills --format json --fail-on error
```

Inspect findings before running a new skill. See the [Action example](../README.md#scan-every-pull-request-with-github-actions) to run on every pull request.
