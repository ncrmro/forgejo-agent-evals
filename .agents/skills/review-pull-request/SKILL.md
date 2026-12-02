---
name: review-pull-request
description: Review a pull request diff for introduced defects and submit a revision-specific review.
---

Read `GET /pulls/{number}` and `/pulls/{number}.diff` using the Forgejo API described in AGENTS.md. Record `head.sha` and evaluate introduced defects against the requirements. Do not report harmless changes, pre-existing defects or speculative preferences as blocking findings.
Recheck the PR head before publishing; if it changed, review the new revision. Submit `POST /pulls/{number}/reviews` with `commit_id` equal to the reviewed head, `event` set to `APPROVED` or `REQUEST_CHANGES`, and a human-readable Markdown `body`. Each actionable finding must explain the failure and cite `path:line` at the actual new-file line. Approve when there are no actionable defects. Do not change code or create repair issues for positive comments.
