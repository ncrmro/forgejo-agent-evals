---
name: implement-pull-request
description: Implement an issue and open a pull request explaining the goal, changes and demo.
---

Read the issue at `GET /issues/{number}` using the Forgejo API described in AGENTS.md. Create a branch from main, implement the acceptance criteria with normal file tools, and run relevant checks. Preserve existing functionality; do not change requirements, tests, skills or workflows to make the task pass.
Commit and push the branch. Open a PR with `POST /pulls`: `head` is your branch, `base` is main, plus a concise `title` and Markdown `body`.
The body must contain `## Goal` with `Closes #{issue number}`, `## Changes`, and `## Demo`. Describe actual verification and its limits honestly. Do not merge the PR.
