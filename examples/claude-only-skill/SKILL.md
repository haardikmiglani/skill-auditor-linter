---
name: claude-only-skill
description: Draft a one-line commit subject for staged changes when the user requests a commit message.
argument-hint: "[scope]"
context: fork
model: sonnet
effort: medium
allowed-tools: Bash(git diff:*)
---
Read the staged summary below and apply the [subject style](references/subjects.md).

!`git diff --cached --stat`

Return the suggested subject. Leave the index alone.
