# Changelog

Version history for the SKILL.md auditor, covering CLI checks, browser use, agent compatibility and the limits of its heuristic reports.

← Back to [README](README.md)

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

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
