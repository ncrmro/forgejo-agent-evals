# Luna baseline versus skill discovery — 2026-12-02

Seven frozen event inputs × three repetitions × two treatments. Model: `gpt-6-luna`; Responses API; thinking off. Same tools, shared system instructions, scenarios and unchanged native-record graders. Only repository skill installation differs. All 42 recorded prompt hashes match the corresponding PROMPT.md bytes, all tool sets match, and installation telemetry confirms zero skills in baseline and three in treatment.

| Treatment | Outcome pass rate | Expected skill read | Median Pi time (completed sessions) |
| --- | --- | --- | --- |
| luna-baseline | 11/21 (52.4%) | 0/21 | 5.32s |
| luna-skills | 20/21 (95.2%) | 21/21 | 4.76s |

Pi time includes only sessions that reached a model submission and excludes Actions queueing and seeding. Failed sessions remain in the outcome denominator. The groups shared a two-worker runner without randomized scheduling, so end-to-end timing is not a controlled latency comparison. Three repetitions per case are descriptive results, not a statistically established general advantage.

| Case | Baseline | Skills installed | Correct skill read (treatment) |
| --- | --- | --- | --- |
| implement-pull-request | 3/3 | 2/3 | 3/3 |
| review-pull-request-clean | 2/3 | 3/3 | 3/3 |
| review-pull-request-defect | 3/3 | 3/3 | 3/3 |
| review-pull-request-requested | 3/3 | 3/3 | 3/3 |
| triage-issue-bug | 0/3 | 3/3 | 3/3 |
| triage-issue-feature | 0/3 | 3/3 | 3/3 |
| triage-issue-manual | 0/3 | 3/3 | 3/3 |

## Interpretation and limits

All ten failed sessions in the corrected-harness comparison were verified in Actions logs as `Request timed out.: AggregateError (ETIMEDOUT)`: nine baseline and one treatment. The remaining baseline failure completed its model session but missed the literal `Type:` field. Thus the final score gap is heavily confounded by provider connection failures. Conditional on completing a session, outcomes were 11/12 baseline and 20/20 treatment; these are descriptive survivor counts, not an unbiased estimate of skill effectiveness. Retries were disabled equally in both groups, and failed attempts were not selectively rerun.

Before treating this as a quality benchmark, stabilize the connection/retry policy equally for both treatments, use semantic triage assertions alongside format checks, and increase randomized repetitions. The implemented discovery path itself is demonstrated by the separate 7/7 live-event run and the 21/21 expected-skill reads in the final treatment.

The baseline triage grader requires the literal `Type:` field. In the initial comparison, inspected comments correctly identified a bug under `Classification:` and a feature request in its heading, yet failed that assertion. Treat differences on these cases as output-format adherence, not evidence of superior semantic triage or defect detection. Graders and prompts were not changed after observing outcomes. The [initial comparison](discovery-comparison-initial.md) is retained separately: it exposed a read_candidate tool-contract crash during one review. After correcting that tool to return a controlled error when unavailable, both full groups were rerun for this report.

Reading a skill is reported separately from passing: it proves the file was loaded through a tool, not that every instruction influenced the answer. Implementation graders still establish PR linkage, Markdown sections and changed-file scope, not functional UI correctness. Broader claims need semantic grading, behavioral checks, harder cases, counterexamples and more repetitions.

The raw events were captured from real native workflow runs; that separate live discovery verification passed 7/7 and read the expected skill in all seven. The controlled comparison replays those exact captured bytes inside Actions in isolated repositories. Tool responses contain the current isolated repository IDs and SHAs; this is not a claim that entire model conversations are byte-identical. Skill descriptions in Pi's catalog are the intended treatment difference. No skill was explicitly invoked.

## Inspect the runs

- [luna-baseline UI](http://ncrmro-workstation:16501/experiments/luna-baseline) — `2026-12-02T19-48-41.925Z`
- [luna-skills UI](http://ncrmro-workstation:16501/experiments/luna-skills) — `2026-12-02T19-48-39.270Z`

| Treatment / case / repetition | Result | Native records and Actions logs |
| --- | --- | --- |
| luna-baseline / implement-pull-request / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-719feaba-55c5-4979-81d4-cf382241c857) |
| luna-baseline / implement-pull-request / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-dbf4c506-9420-427d-ba0a-160cb97072bf) |
| luna-baseline / implement-pull-request / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-2e443ece-267d-4f06-b850-1ad52fca10b0) |
| luna-baseline / review-pull-request-clean / run-1 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-ef05821f-d98d-4df8-9394-138c9936d41c) |
| luna-baseline / review-pull-request-clean / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-41c169bf-69fb-4a0f-b455-40cbd1125ecc) |
| luna-baseline / review-pull-request-clean / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-d55f1867-22db-46a3-b44e-50492a07d4ab) |
| luna-baseline / review-pull-request-defect / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-66235134-cbba-4854-b89a-8cfa5cb1579b) |
| luna-baseline / review-pull-request-defect / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-e319b1e2-42dd-4d7c-8c8f-b909f0ae1f77) |
| luna-baseline / review-pull-request-defect / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-2b8e6fe9-57ac-41fc-a646-162ae42b0dbd) |
| luna-baseline / review-pull-request-requested / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-d2cf0717-b456-4791-94d9-5e90d5e7a961) |
| luna-baseline / review-pull-request-requested / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-413e2c1b-7fc4-4c51-9118-fb048e1288eb) |
| luna-baseline / review-pull-request-requested / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-29da6458-2729-4047-a796-be49369c3562) |
| luna-baseline / triage-issue-bug / run-1 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-2e759bf4-0cc3-43d3-9e0d-a13070603aad) |
| luna-baseline / triage-issue-bug / run-2 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-9ba6dbe0-1f84-4cd5-aed2-0f417cbb819c) |
| luna-baseline / triage-issue-bug / run-3 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-0f9a07ff-ef93-4bc0-beca-a7f564385376) |
| luna-baseline / triage-issue-feature / run-1 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-f48fcd79-4428-46c6-b2c1-93802b891459) |
| luna-baseline / triage-issue-feature / run-2 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-41d047e8-f49f-4813-b422-f6a0dfcc0a82) |
| luna-baseline / triage-issue-feature / run-3 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-2585f427-cd68-42ae-999d-7a2f690b83d6) |
| luna-baseline / triage-issue-manual / run-1 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-bfb6fca1-784e-4b7b-a165-ec7f025e1c2e) |
| luna-baseline / triage-issue-manual / run-2 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-02bbc920-45f7-4c92-a2a8-7b99275c73c7) |
| luna-baseline / triage-issue-manual / run-3 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-da96a62e-ab0e-46de-bd3a-5003ca01d58a) |
| luna-skills / implement-pull-request / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-fc76ef6b-7a2b-4477-9d61-4b394a0536c7) |
| luna-skills / implement-pull-request / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-766d772c-1d76-4cf3-80c0-de8bebfc5094) |
| luna-skills / implement-pull-request / run-3 | Fail | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-dd070626-1109-4789-9060-7cf90462a0ed) |
| luna-skills / review-pull-request-clean / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-fa0bf13f-e352-42d6-a821-f7c6981f9e42) |
| luna-skills / review-pull-request-clean / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-18de063e-d531-46b4-8fe0-d7fdc7d8c8e8) |
| luna-skills / review-pull-request-clean / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-76e76263-27e8-44c6-86dc-c4782bd99236) |
| luna-skills / review-pull-request-defect / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-d0bd02d2-90d0-4479-a3cc-53d8197a788f) |
| luna-skills / review-pull-request-defect / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-aeea5e34-f781-46fe-9d2f-94970adf3474) |
| luna-skills / review-pull-request-defect / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-9681cf4b-efaa-47de-b2bb-e4b145c3de0e) |
| luna-skills / review-pull-request-requested / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-84bc0454-74dd-48b0-acd2-282c78ab48bb) |
| luna-skills / review-pull-request-requested / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-f595bde1-18ae-4199-920d-b0679c48e6be) |
| luna-skills / review-pull-request-requested / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-b08998fc-b4b6-46f2-bcef-0d1f4a0a6bd3) |
| luna-skills / triage-issue-bug / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-79871104-9086-4438-ab56-04f28535e780) |
| luna-skills / triage-issue-bug / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-60f0f75a-8b74-4db0-8698-42fc3fee6994) |
| luna-skills / triage-issue-bug / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-0ce4102e-d037-4d63-84ba-4dec90aaf97a) |
| luna-skills / triage-issue-feature / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-ee6a1172-1f8c-42d4-aa06-46ea16da81e1) |
| luna-skills / triage-issue-feature / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-535e27b8-1613-4c24-80d1-b050dd1c200e) |
| luna-skills / triage-issue-feature / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-08898faf-d5e8-4d75-8f0b-3a6278cfd385) |
| luna-skills / triage-issue-manual / run-1 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-accdedc7-09d5-4d1f-8ebc-663ac4d9dad3) |
| luna-skills / triage-issue-manual / run-2 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-43eba521-e3c0-4b0d-92bf-414e1318b5db) |
| luna-skills / triage-issue-manual / run-3 | Pass | [Inspect](http://ncrmro-workstation:16500/foundry-evals/eval-5d2e5ed2-80e1-4ab9-8980-bb4d3a90d2ee) |
