---
name: clean-skill
description: Check a TSV export before import and return the first row whose width differs from the header.
license: MIT
compatibility: Node.js 20 or newer, offline
metadata:
  owner: data-quality
allowed-tools: Read
---
Review the [input contract](references/format.md) first. For a local check,
ask the user to run `node scripts/width.mjs < assets/sample.tsv` with the
[sample export](assets/sample.tsv), then substitute their own file.
Report only the row number and column counts. Never include cell values.
