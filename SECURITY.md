# Security

## Report a vulnerability

Use [GitHub private vulnerability reporting](https://github.com/haardikmiglani/skill-auditor-linter/security/advisories/new) when available. Otherwise contact the maintainer privately at [contact@haardik.in](mailto:contact@haardik.in). Include the version, environment, a minimal inert fixture, expected behavior and impact. Remove real credentials, personal data and private file contents. Please keep exploitable details out of public issues while a fix is prepared.

## Audit boundary

The CLI reads files as data and does not execute bundled scripts, expand YAML tags, install tools or fetch URLs. Directory discovery skips symlinks. The browser entry only examines supplied text and paths. The Action writes a local SARIF file when requested. A separate workflow step uploads it.

The checks are heuristic. A clean report does not prove code is safe. Review script behavior, dependencies and permissions in isolation. Dynamic data flows, runtime downloads and advanced encoding can escape static checks. Literal examples and legitimate Unicode formatting can also produce findings.

Run on untrusted input with a read-only checkout and no secrets. Review changes to `.skilllintrc.json` and workflows because they can change the gate. Audit reports may contain filenames, metadata keys and missing path names. Check them before sharing. Use `--fix` only in an editable working copy and review the diff.
