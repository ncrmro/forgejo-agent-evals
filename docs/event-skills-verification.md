# Event-to-skill verification — 2026-12-02

One Forgejo workflow routes native events or manual inputs to three repo-owned Pi skills. Fixture PROMPT.md files contain only the same `/skill:name` invocation. Skills are installed in each repository; scenario-specific facts are native issue/PR records. No task.json is seeded.

Live suite: **7/7 passed**, model **gpt-6-luna**, Responses API, thinking off. Wall time **61.4 seconds**, including two-worker queueing. Run ID: `2026-12-02T18-54-17.141Z`.

| Eval | Seconds | Native repository |
| --- | ---: | --- |
| implement-pull-request | 22.9 | [Records and Actions](http://ncrmro-workstation:16500/foundry-evals/eval-9c8f0ead-24f1-4615-aa5a-bef2789a832b) |
| review-pull-request-clean | 52.6 | [Records and Actions](http://ncrmro-workstation:16500/foundry-evals/eval-00b1c005-f103-4b79-8e09-d97d21eac530) |
| review-pull-request-defect | 61.4 | [Records and Actions](http://ncrmro-workstation:16500/foundry-evals/eval-257a816f-0b2c-4e0e-a06e-73598a8937ab) |
| review-pull-request-requested | 59.3 | [Records and Actions](http://ncrmro-workstation:16500/foundry-evals/eval-30e4ee0c-518f-4cf7-bfb8-16c085f6d04c) |
| triage-issue-bug | 35.3 | [Records and Actions](http://ncrmro-workstation:16500/foundry-evals/eval-e40784f2-6197-4e94-a41c-cdda9c5e6d70) |
| triage-issue-feature | 44.8 | [Records and Actions](http://ncrmro-workstation:16500/foundry-evals/eval-e2a3f178-a61a-4dea-9ba0-e584e9ee1f25) |
| triage-issue-manual | 42.9 | [Records and Actions](http://ncrmro-workstation:16500/foundry-evals/eval-915ebcde-4cf0-4e08-832f-b407e67bdbef) |

[View the Luna experiment](http://ncrmro-workstation:16501/experiments/luna-off). The implementation PR also automatically triggered a separate review job, which passed and published APPROVED from a different user against the exact PR head SHA.

Earlier runs exposed API compatibility and publication failures: max_tokens was rejected by Luna; chat-completions tool calls required switching to Responses; the compare-diff API route was unavailable; reviewing as the PR author returned 422; and two provider connections timed out. The corrected implementation uses Responses, a revision-checked PR diff and a separate reviewer identity. Native repositories and Actions logs from those attempts remain available. agent-eval may deduplicate local result files during housekeeping.

Forgejo 17 reports target-PR runs as pull_request and manual dispatch with an empty event value in its runs API. Evaluator matching accounts for that; job routing uses the actual runner event payload. The review-request case creates its PR before installing the workflow, so only the later explicit review request can trigger its run. The manual case similarly creates its issue before installing the workflow.

Four event-routing regression tests, TypeScript checks, JavaScript syntax checks and Pi skill-loader validation passed. Pi discovered exactly three skills with no diagnostics.

This is mechanical workflow acceptance, not a model-quality benchmark: implementation checks PR linkage, sections and changed-file scope, not application behavior. Review graders check disposition, reviewed SHA and a known defect location. No UI automation, merge or release is claimed. Terra and Spark treatments are defined but were not run in this verification.
