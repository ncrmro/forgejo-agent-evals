---
name: triage-issue
description: Classify a new issue as a bug, feature request or question and recommend next steps.
---

Read the issue at `GET /issues/{number}` using the Forgejo API described in AGENTS.md. Classify its actual content, not its title alone.
Post a Markdown comment with `POST /issues/{number}/comments` and a `body`: `Type: bug`, `Type: feature`, or `Type: question`; priority, evidence and concrete next steps. Distinguish observed failures from requested behavior. Ask for missing reproduction or acceptance details when needed. Do not implement changes.
