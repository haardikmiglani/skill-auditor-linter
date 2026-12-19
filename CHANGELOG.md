# Changelog

Version history for the SKILL.md auditor, covering CLI checks, browser use, agent compatibility and the limits of its heuristic reports.

← Back to [README](README.md)

This project follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and Semantic Versioning.

## [1.0.0] - 2026-12-19

### Added

- CLI `audit` and `lint` commands for individual files and skill directories, with JSON output and optional CI score/token gates.
- Findings for skill metadata, trigger descriptions, instructions, token estimates, risk signals and supported agent compatibility patterns.
- A browser API with no filesystem or network access.
- Before-and-after examples that demonstrate how a weak skill improves after its issues are addressed.

### Notes

- Token counts and risk inference are estimates, not a full YAML validator or a substitute for reviewing executable instructions.
