---
name: review-pull-request
description: Review a pull request diff for introduced defects and submit a revision-specific review.
---

Read the native PR and immutable diff with read_context. Evaluate introduced defects against the issue requirements. Do not report harmless changes, pre-existing defects or speculative preferences as blocking findings.
Use submit_review with approve when no actionable defects exist, otherwise block. Each finding must explain the failure and cite its actual file and new-file line. Review only the supplied revision. Positive comments must never become repair requests.
