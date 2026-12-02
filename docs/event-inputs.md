# Frozen event inputs

These PROMPT.md files are byte-for-byte captures of real Forgejo Actions event files from the native discovery verification on 2026-12-02. They are input fixtures, not generated evidence reports. Do not prettify or interpolate them. The harness logs a hash of the exact string passed to Pi, and replay verifies that hash against the fixture.

| Scenario | Capture repository |
| --- | --- |
| implement-pull-request | [Native source](http://ncrmro-workstation:16500/foundry-evals/eval-f02871c1-ae8c-4ed4-a36d-aa68031bd4cb) |
| review-pull-request-clean | [Native source](http://ncrmro-workstation:16500/foundry-evals/eval-58442f60-1b85-4ed6-832f-7d5147e534cf) |
| review-pull-request-defect | [Native source](http://ncrmro-workstation:16500/foundry-evals/eval-8b276660-8e1d-4ce6-b091-780f71193a8c) |
| review-pull-request-requested | [Native source](http://ncrmro-workstation:16500/foundry-evals/eval-1e8c2043-282a-4187-9ea1-a706699402c9) |
| triage-issue-bug | [Native source](http://ncrmro-workstation:16500/foundry-evals/eval-4e9bd88a-da8b-4cf4-a0a6-5f0408bc10d4) |
| triage-issue-feature | [Native source](http://ncrmro-workstation:16500/foundry-evals/eval-faf0268e-e7f5-44ea-950f-066baea7088b) |
| triage-issue-manual | [Native source](http://ncrmro-workstation:16500/foundry-evals/eval-56b7089e-0253-443a-b232-84848c8eb8ba) |

All seven native-event discovery checks passed; each session read the expected skill. Frozen-input baseline/treatment results are reported separately in discovery-comparison.md. Replay uses isolated repositories and the current native tool context; historical resource IDs in the prompt remain unchanged.
