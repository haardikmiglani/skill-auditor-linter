---
name: csv-check
description: When a CSV import fails, check each row against the header width and return the first mismatch.
---
Read the CSV with a parser that respects quoted fields. Report the row number and expected and actual counts. If every width matches, return the row count. Never print cell values.
