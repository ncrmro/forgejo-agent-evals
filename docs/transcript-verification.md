# Transcript integration verification

## Native session artifacts — 2026-12-04

The shared action now uses `jq` for readable Actions logs and uploads `agent-session.jsonl` plus Pi's exported `agent-session.html` as the `agent-session` artifact. The adapter downloads the artifact from the exact workflow run and converts native session messages for the unchanged Vercel viewer. Historical log recovery remains separate.

Fresh Luna triage passed 1/1 in 25.9 seconds. Forgejo 17.0.2 workflow ID 461 uploaded artifact ID 1 with both files; its creation time was `2026-12-04T22:09:58Z` and expiry `2027-12-04T22:09:58Z` (365 days). Downloaded files were 36,299 bytes JSONL and 333,368 bytes HTML. Actions logs contained readable assistant/tool output and no `PI_TRANSCRIPT` records.

A Chromium check navigated from the experiment's run card to the transcript, expanded a tool call, and rendered the downloaded HTML report. Both displayed the actual session, with no client-side errors. The transcript contained 13 events and four tool calls. Five parser/recovery tests, TypeScript checking, and YAML/shell validation passed. No viewer code or browser dependencies were added.

Consumers now follow `main` by default. Eight existing shared-action consumers were updated and their seeded libraries refreshed. A subsequent Luna triage run passed 1/1 in 23.0 seconds using `main`; agent-eval housekeeping replaced the earlier duplicate UI result. Its native Forgejo workflow and artifact remain available below.

- [Latest Luna transcript](http://ncrmro-workstation:16501/transcript/triage-luna/2026-12-04T22-27-17.505Z/triage-issue-bug/run-1)
- [Forgejo workflow and artifact](http://ncrmro-workstation:16500/foundry-evals/eval-b0ab08ef-6fd8-473e-ad1d-b81c7f540610/actions)

## Historical log recovery — 2026-12-02

The reported run returned HTTP 404 because the adapter saved grader output without a transcript. Run cards always link to a transcript route, and the upstream viewer calls notFound when transcript.json is absent. The adapter also needed a pi-coding-agent agent identifier: agent-eval 3.0.0 chooses the saved-transcript parser from the registered agent name, not just o11yAgentName.

The Actions harness now exports native Pi message_end events, redacts credentials before encoding, and chunks transport records to avoid log-line truncation. The adapter returns JSONL through the existing transcript interface on success and failure. No Vercel viewer, package source, overlay or dependency was modified.

Recovery restored 94 existing run pages: 92 from the SQLite instance and two from the earlier PostgreSQL instance. All retained source logs were available. Historical pages explicitly identify their content as a partial Actions-log recovery; the original message boundaries, usage and missing/redacted content are not invented. Grades, models and durations were preserved. Recovery is not a new inference run.

The fresh triage-luna eval passed 1/1 in 14.6 seconds using gpt-6-luna, thinking off. Its native transcript parsed successfully with 10 events and three tool calls, including the skill read. Run ID: 2026-12-02T20-21-56.579Z.

- [Previously broken run](http://ncrmro-workstation:16501/transcript/triage-openai/2026-12-02T18-31-00.036Z/triage-bug/run-1)
- [Fresh Luna transcript](http://ncrmro-workstation:16501/transcript/triage-luna/2026-12-02T20-21-56.579Z/triage-issue-bug/run-1)

All 95 saved run URLs returned HTTP 200 and rendered a Transcript heading. A real Chromium browser loaded the originally reported URL and displayed the recovery notice; navigating from the fresh experiment page by clicking its run card displayed the transcript and expanded read_context tool details. No client-side JavaScript errors occurred. Existing external browser tooling was used; Playwright was not added to this repository or its Compose services.

Three tests passed against the upstream parser in Node 22: chunked native event round-trip and redaction, legacy-log recovery labeling, and truncated-chunk recovery. TypeScript and Git whitespace checks passed.
