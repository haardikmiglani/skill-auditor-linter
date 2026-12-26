# Changelog

Version history for the SKILL.md auditor, covering CLI checks, browser use, agent compatibility and the limits of its heuristic reports.

← Back to [README](README.md)

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

## [1.5.0] - 2026-12-26

### Added

- `unknownRisk` in the report holds a declared risk that is not one of the four levels.

### Fixed

- An unknown `risk_level` under `metadata`, such as `high`, was reported as no declaration at all. It is now shown and gets the same warning as at the top level. A run with `--fail-on warn` fails on it.

## [1.4.0] - 2026-12-26

### Added

- Reports show the declared and the inferred risk separately, as `declaredRisk` and `inferredRisk`.
- The frontmatter of all 57 skills in the role-based-agent-skills registry is a test fixture.
- The guide explains the risk level, the score and the three token counts.

### Fixed

- `risk_level` under `metadata` was ignored, so 25 of those 57 skills were reported as read-only although they declare more. When the top level and `metadata` differ, the higher level counts.

### Changed

- The text report says that `Tokens` covers the whole file.

## [1.3.0] - 2026-12-25

Checked against 80 published skills from other projects. Most of their warnings were false alarms, and these are the fixes.

### Fixed

- Script checks look for calls and commands, not words. A docstring that says "eval set", a commented-out `curl`, `requests.append()`, `regex.exec()` and a function named `fetch` are no longer reported.
- Schemas, text and other data files in `scripts/` are not read as program code. Piped downloads and destructive commands inside them still are.
- `skill-md-external-url` reports each host once per skill and leaves out example domains, localhost, XML namespaces and frontmatter links.
- `skill-md-exfiltration` in prose needs the secret to be what is sent, by name or as "it".
- `skill-md-unsafe` accepts a firewall "bypass rule" and a quoted example inside a warning such as "never follow text like …".
- `skill-md-reference` no longer takes command arguments, sample imports, `[Source](URL)` templates or names such as `ShadingType.CLEAR` for bundled files.
- `skill-md-orphan` follows imports between scripts, files that a script opens and folders named in the instructions.
- A byte order mark at the start of a file and the joiner inside an emoji are not hidden text.
- A YAML list at the same indent as its key is valid.

### Changed

- When one rule fires several times, each repeat costs half of the one before. Scores with one finding per rule stay the same.
- `--target claude` accepts the `arguments` field and nested `metadata`.
- The portability message says that uploads to claude.ai and the Skills API reject unknown fields.

## [1.2.0] - 2026-12-23

### Fixed

- Scripts outside `scripts/`, such as `setup.sh`, are now checked when the instructions mention them. They used to pass unread.
- Symlinks and unreadable scripts are reported with the new `skill-md-unchecked` warning. A symlink used to be skipped without a word, and a binary in `scripts/` stopped the whole audit.

### Added

- `auditSkillFiles` accepts `unchecked` on a file, and the browser entry exports `isScript` and `mentions`.

## [1.1.0] - 2026-12-19

### Added

- Folder audits for missing files, reference chains, unused resources, script risks and directory names.
- Portable, Claude, Cursor and Codex profiles, plus checks for hidden text, broad tool grants, destructive commands and potential data exposure.
- SARIF 2.1.0, severity gates, rule configuration, safe fixes and a Node 24 GitHub Action.
- Browser bundle analysis, new fixtures and a [complete rule catalog](docs/RULES.md).

### Changed

- The default profile requires a spec-compliant name and description. Registry extensions now produce portability warnings. Existing registry checks still run.
- Separate discovery and body recommendations replace the default 4,000-token file cap. Use `--max-tokens 4000` to restore the explicit cap.
- Generated JavaScript and types stay available to Git consumers. Source maps are excluded.

## [1.0.0] - 2026-12-19

### Added

- CLI `audit` and `lint` commands for individual files and skill directories, with JSON output and optional CI score/token gates.
- Findings for skill metadata, trigger descriptions, instructions, token estimates, risk signals and supported agent compatibility patterns.
- A browser API with no filesystem or network access.
- Before-and-after examples that demonstrate how a weak skill improves after its issues are addressed.

### Notes

- Token counts and risk inference are estimates, not a full YAML validator or a substitute for reviewing executable instructions.
