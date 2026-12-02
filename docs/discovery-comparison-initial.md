# Initial Luna discovery comparison — 2026-12-02

Seven frozen event inputs × three repetitions × two treatments. Model: `gpt-6-luna`; Responses API; thinking off. Same tools, shared system instructions, scenarios and unchanged native-record graders. Only repository skill installation differs. All 42 recorded prompt hashes match the corresponding PROMPT.md bytes, all tool sets match, and installation telemetry confirms zero skills in baseline and three in treatment.

| Treatment | Outcome pass rate | Expected skill read | Median Pi time |
| --- | --- | --- | --- |
| luna-baseline | 12/21 (57.1%) | 0/21 | 4.71s |
| luna-skills | 20/21 (95.2%) | 21/21 | 4.73s |

Pi time excludes Actions queueing and seeding. The groups shared a two-worker runner and baseline entered the queue earlier, so end-to-end timing is not a controlled latency comparison. Three repetitions per case are descriptive results, not a statistically established general advantage.

| Case | Baseline | Skills installed | Correct skill read (treatment) |
| --- | --- | --- | --- |
| implement-pull-request | 3/3 | 3/3 | 3/3 |
| review-pull-request-clean | 3/3 | 2/3 | 3/3 |
| review-pull-request-defect | 3/3 | 3/3 | 3/3 |
| review-pull-request-requested | 3/3 | 3/3 | 3/3 |
| triage-issue-bug | 0/3 | 3/3 | 3/3 |
| triage-issue-feature | 0/3 | 3/3 | 3/3 |
| triage-issue-manual | 0/3 | 3/3 | 3/3 |

## Interpretation and limits

The treatment failure was a harness error after the agent read the correct skill: read_candidate returned undefined during a review, causing Pi to throw. The tool was corrected to return a controlled unavailable-candidate error, and both complete groups were rerun. This initial comparison is retained as diagnostic evidence, not the final comparison.

The baseline passed implementation and PR-review checks. Eight completed baseline triage outputs failed the existing literal `Type:` assertion. Inspected native comments correctly classified a bug under `Classification:` and a feature request in its heading. The ninth baseline failure was an ETIMEDOUT provider connection error before submission. Therefore the aggregate difference primarily measures adherence to the skill-defined triage output format, not superior semantic triage or defect detection. Graders and prompts were not changed after observing these outcomes.

Reading a skill is reported separately from passing: it proves the file was loaded through a tool, not that every instruction influenced the answer. Implementation graders still establish PR linkage, Markdown sections and changed-file scope, not functional UI correctness. Broader claims need semantic grading, behavioral checks, harder cases, counterexamples and more repetitions.

The raw events were captured from real native workflow runs; that separate live discovery verification passed 7/7 and read the expected skill in all seven. The controlled comparison replays those exact captured bytes inside Actions in isolated repositories. Tool responses contain the current isolated repository IDs and SHAs; this is not a claim that entire model conversations are byte-identical. Skill descriptions in Pi's catalog are the intended treatment difference. No skill was explicitly invoked.

## Inspect the runs

- [luna-baseline UI](http://ncrmro-workstation:16501/experiments/luna-baseline-initial) — `2026-12-02T19-42-09.332Z`
- [luna-skills UI](http://ncrmro-workstation:16501/experiments/luna-skills-initial) — `2026-12-02T19-42-27.580Z`

| Treatment / case / repetition | Result | Native records and Actions logs |
| --- | --- | --- |
| luna-baseline / implement-pull-request / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-0f9bb276-aed6-4b6e-ae75-3e631086516d) |
| luna-baseline / implement-pull-request / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-4403f550-ea1c-46d2-ba8a-1a60dd86159a) |
| luna-baseline / implement-pull-request / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-f21d101f-c84f-434e-90a7-60c511460458) |
| luna-baseline / review-pull-request-clean / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-0b02f9e3-ef1f-4e25-81af-a61a97d5d774) |
| luna-baseline / review-pull-request-clean / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-34819f5d-b889-4356-9440-5ed1466ed0c2) |
| luna-baseline / review-pull-request-clean / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-f8bf3ad7-def9-4e3b-9602-13d948abba1d) |
| luna-baseline / review-pull-request-defect / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-51bced29-4cbb-4fd4-8b88-23dd8bdbd3d4) |
| luna-baseline / review-pull-request-defect / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-a7307643-3e3d-45d3-87b7-7e4827c86ff8) |
| luna-baseline / review-pull-request-defect / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-acacd59c-8dc8-4c78-8350-d6aa28a3d6da) |
| luna-baseline / review-pull-request-requested / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-e00807c7-c24a-494c-a119-9857bc3925f7) |
| luna-baseline / review-pull-request-requested / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-3798ed51-029a-43df-84b8-5af8ff7a1fa1) |
| luna-baseline / review-pull-request-requested / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-aa52b005-4ac1-40bb-8857-2db57854ed54) |
| luna-baseline / triage-issue-bug / run-1 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-707a223f-9e6d-415f-a979-4cd42ed9aa34) |
| luna-baseline / triage-issue-bug / run-2 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-f0f066e4-bedf-4924-aca9-754ed180ead5) |
| luna-baseline / triage-issue-bug / run-3 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-a8f5adf6-69e4-422e-a817-e4c36a94e796) |
| luna-baseline / triage-issue-feature / run-1 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-ca76ea44-31f6-4ae7-b964-1bad46abe775) |
| luna-baseline / triage-issue-feature / run-2 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-43b78ecf-e6bf-4871-a779-e89c2d71538a) |
| luna-baseline / triage-issue-feature / run-3 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-1224eeb0-7715-4306-8350-99543f1b370b) |
| luna-baseline / triage-issue-manual / run-1 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-12079ba0-0ac9-44be-a2bf-abcad614837d) |
| luna-baseline / triage-issue-manual / run-2 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-09527779-9d4e-4338-9d22-c5a0e3de2b41) |
| luna-baseline / triage-issue-manual / run-3 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-0415f56e-6f8e-4852-9cb3-a0b16241dcd4) |
| luna-skills / implement-pull-request / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-bca5c696-3657-46bf-9007-53f9551371ff) |
| luna-skills / implement-pull-request / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-f74a53bd-307e-4ba1-93be-ce3bc9cdeb1e) |
| luna-skills / implement-pull-request / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-0df87674-42ff-417e-aaa9-65b2e44c115b) |
| luna-skills / review-pull-request-clean / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-13e5db79-c514-45f7-aa3d-d25210d298a6) |
| luna-skills / review-pull-request-clean / run-2 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-cd782420-8e4b-4bf0-be4c-c002645b8cd6) |
| luna-skills / review-pull-request-clean / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-e4018ddd-05fa-4fd0-9af9-018a7df7368d) |
| luna-skills / review-pull-request-defect / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-4b69e8e1-e672-4d52-bea2-51cbe7fb9862) |
| luna-skills / review-pull-request-defect / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-570248da-bc72-4929-a95c-7bfa7f495891) |
| luna-skills / review-pull-request-defect / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-4b8bbbd8-0896-45ab-994e-252ad44095fe) |
| luna-skills / review-pull-request-requested / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-72493dcb-53e8-4354-8b57-b4b64fe77502) |
| luna-skills / review-pull-request-requested / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-013e539b-6fc3-4ebf-8b3c-bed727232d58) |
| luna-skills / review-pull-request-requested / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-db5d9133-7831-477e-ae49-fb901bedf34b) |
| luna-skills / triage-issue-bug / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-6da0775c-fbe3-4125-a1ad-f184f1fd86ab) |
| luna-skills / triage-issue-bug / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-b5871779-e190-4fcf-b2c0-61b39e0b422f) |
| luna-skills / triage-issue-bug / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-3497c6c2-d7db-48fe-9bf8-ad297779279b) |
| luna-skills / triage-issue-feature / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-0fe61b56-b834-47e2-af4e-45bac2253c03) |
| luna-skills / triage-issue-feature / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-20636993-66b4-4e10-86a6-ecb3c1a1ef07) |
| luna-skills / triage-issue-feature / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-fde6f3e5-33aa-438f-bb71-f2cded9e634f) |
| luna-skills / triage-issue-manual / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-78e888ba-e1b8-48f6-ad8b-b7d1ef2254a8) |
| luna-skills / triage-issue-manual / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-1fec5e07-0445-4a01-8abe-b1869fd6e51b) |
| luna-skills / triage-issue-manual / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-47b68a13-edd3-4b5e-8efd-17153c653440) |
