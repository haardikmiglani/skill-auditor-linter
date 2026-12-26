# Guide

[README](../README.md) · [Quickstart](QUICKSTART.md) · [Rules Reference](RULES.md)

## Choose the input

```sh
node dist/index.js audit examples/clean-skill/SKILL.md
node dist/index.js lint examples --format json
node dist/index.js lint examples/claude-only-skill --target claude --fail-on warn
```

`audit` and `lint` share a single engine. A directory search finds each exact `SKILL.md` recursively. A direct `SKILL.md` path also checks its parent folder. Pass another file explicitly for document-only checks. `--all-markdown` additionally treats other `.md` files as skills. The CLI skips `.git`, `node_modules`, `dist`, `build`, `.venv` and `coverage`. It never follows a symlink; it reports one inside a skill with `skill-md-unchecked`, and does the same for a script it cannot read as UTF-8.

The auditor compares `name` with the actual parent folder, including case. It inventories local files and follows links through Markdown documents. It recognizes inline links, images, link definitions, HTML destinations, paths such as `scripts/check.py` and explicit relative paths. It ignores URL queries and fragments when matching file names. A file linked directly from `SKILL.md` is reachable at the first level even if another page also refers to it.

Use explicit Markdown links for local resources. Example prompts often describe files supplied by the user. Bare input paths under an “Example Prompt” heading are ignored unless they name a standard resource folder. Generated filenames mentioned in instructions can still look like missing files. Dynamic expressions and complex Markdown may need human review.

Unreachable files under `scripts/`, `references/` or `assets/` receive an orphan warning. Script checks also run on unlinked files in `scripts/`. A script anywhere else in the folder, such as `setup.sh` or `bin/setup.py`, is checked when `SKILL.md` or a linked document mentions its path. A host documented in a Markdown link, a compatibility or license URL, or a section such as `## Network` counts as declared. Declaring a host does not suppress warnings for network calls in scripts or errors for sending credentials.

## Pick a target

| Target | Checks |
| --- | --- |
| `spec` (default) | The [Agent Skills specification](https://agentskills.io/specification) fields `name`, `description`, `license`, `compatibility`, `metadata` and `allowed-tools`. Other top-level keys and Claude command interpolation warn. |
| `claude` | Also accepts Claude extensions such as `argument-hint`, `context`, `model`, `effort`, `hooks`, `when_to_use` and tool lists. Inline shell interpolation still receives safety checks. |
| `cursor` | Also permits `disable-model-invocation`. Claude-specific fields and commands warn. |
| `codex` | Uses the portable fields. Client UI settings belong in `agents/openai.yaml`. |

These are conservative portability profiles. All require a valid skill name and description. The parser supports common scalar fields, folded and literal blocks, and flat string maps. It does not implement the full YAML grammar or interpret aliases or custom tags.

## Choose output and a gate

| Option | Behavior |
| --- | --- |
| `--format text` | Human-readable results and totals. |
| `--format json` or `--json` | A single object for one skill or a path-sorted array for multiple skills. |
| `--format sarif` | One SARIF 2.1.0 document with rule links, artifact URIs and one-based lines. Use paths relative to the repository for GitHub. |
| `--fail-on error` | Exit 1 on errors. |
| `--fail-on warn` | Exit 1 on warnings or errors. |
| `--min-score N` | Set the minimum score between 0 and 100. An explicit threshold also applies to both severity gates. |
| `--max-tokens N` | Add a hard whole-file cap to validity and the selected gate. |
| `--fail-on-error` | Legacy gate on report validity, including the default score threshold. |

Without a gate, a successful audit exits 0 even when it reports failures. Invalid options, unreadable files, invalid configuration and an empty search exit 2 with diagnostics on stderr. The [Action](../action.yml) defaults to path `.`, target `spec`, text format and an error gate. Its SARIF mode creates `skill-audit.sarif` exclusively and sets the `sarif-file` output even for exit 1. Use a clean workspace.

A skill starts at 100 points. Each error costs 25, warning 10 and info 2, down to zero. When one rule fires several times, each repeat costs half of the one before, so a single noisy rule cannot use up the score. Unsupported frontmatter fields are the exception and always cost their full weight. The `valid` field and text status require no errors, at least 70 points by default and compliance with any explicit file cap. A severity-only gate can therefore pass a low score from warnings. Use `--fail-on warn` to block portability warnings.

The three default budget warnings cover discovery above 100 tokens (name plus description), the body at 500 lines and the body at 5,000 estimated tokens. Estimates round up the whitespace-normalized character count divided by four. The full-file estimate also includes frontmatter. Move detailed examples into `references/` and link directly from `SKILL.md`.

## Configure rules

Put `.skilllintrc.json` in the directory passed to the CLI or beside the file passed to it. Otherwise the CLI uses the working directory. One configuration applies to the entire invocation.

```json
{
  "rules": {
    "skill-md-trigger": "error",
    "skill-md-orphan": "info",
    "skill-md-code-block": "off",
    "skill-md-unicode": true
  }
}
```

Use `true` for the default, `false` or `"off"` to disable, or `"error"`, `"warn"`, `"warning"` or `"info"` to set severity. Unknown rules and invalid values are rejected. Overrides apply before scoring, gating and reporting. Risk inference still considers suppressed evidence. Review configuration changes alongside untrusted skills.

## Apply safe fixes

```sh
node dist/index.js lint ./skills --fix --fail-on error
git diff -- ./skills
```

`--fix` removes a leading BOM, converts CRLF to LF and adds a missing final newline. It can normalize simple spelling differences such as `Order_Check` to `order-check` only when the normalized value exactly matches the existing valid folder. It preserves Markdown hard breaks, leaves ambiguous names alone and never rewrites scripts or grants. Each changed file is replaced atomically before the final report is printed.

## Browser bundles

```ts
import { auditSkillFiles, toSarif } from 'skill-auditor-linter/browser'

const results = auditSkillFiles([
  { path: 'demo/SKILL.md', content: markdown },
  { path: 'demo/scripts/check.py', content: python },
  { path: 'demo/assets/sample.tsv', content: '' },
], { target: 'spec', rules: { 'skill-md-orphan': 'warn' } })

const report = toSarif(results)
```

Supply full text for documents and scripts. An empty string suffices for a binary asset. Set `unchecked: true` on a symlink or a script you could not read, and it is reported instead of passing. `isScript(path)` and `mentions(text, path)` tell you which files need their text. `auditSkill(text, path)` audits a pasted file, `lintContent(text, options, path)` returns findings only, and `fixSkill(text, path)` returns a new string. The browser never reads local paths or contacts remote hosts. Static heuristics can miss obfuscated code and flag legitimate examples. See [Security](../SECURITY.md).

## Risk level and score

The score counts findings. The risk level says how far a skill can reach, and a clean skill that runs commands can score 100. Read both.

A skill can declare its risk with `risk_level` at the top level or under `metadata`. The report shows two values:

| Field | Meaning |
| --- | --- |
| `declaredRisk` | What the skill says. Missing when it says nothing |
| `unknownRisk` | A declared word that is not one of the four levels, such as `high`. It does not change the risk |
| `inferredRisk` | What its text and scripts describe |
| `riskLevel` | The higher of the two. A declaration can raise the level and never lower it |

The order is `read-only`, `file-write`, `shell-exec`, `external-api`.

## Which token count to compare

All counts are estimates: characters divided by four, with runs of spaces counted once.

| Field | What it covers | When it costs context |
| --- | --- | --- |
| `metadataTokens` | `name` and `description` | Always, for every installed skill |
| `bodyTokens` | The text below the frontmatter | When the skill is used |
| `tokenCount` | The whole file, with all metadata | Only if an agent reads the raw file |

[Role-Based Agent Skills](https://github.com/haardikmiglani/role-based-agent-skills) shows body tokens in its installer. Compare those with `bodyTokens`, not with `tokenCount`. They differ by about 1% because the installer does not merge spaces. `--max-tokens` limits the whole file.
