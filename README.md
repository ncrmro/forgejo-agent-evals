# Foundry eval template

A pnpm starter using the standard @vercel/agent-eval fixture, experiment, validation and playground interfaces. This is the first public-template candidate; it has not been published.

## Run

Requires Node 22+, pnpm and a supported sandbox backend. Configure the agent credentials in `.env` (see `.env.example`). Codex uses OPENAI_API_KEY; the Pi experiment uses Vercel AI Gateway. Sandbox credentials/runtime access are separate prerequisites. No secrets or experiment results are committed.

```sh
corepack pnpm install --frozen-lockfile
corepack pnpm eval:dry
corepack pnpm eval run setup-codex --ack-failures
corepack pnpm playground
```

Run `pnpm eval run setup-pi --ack-failures` to compare the same task through built-in Pi. Model selection currently uses each runner's default; pin explicit supported models before publishing a benchmark. Inspect run provenance before interpreting comparisons.

The playground reads framework-generated results. Dry-run discovery does not produce measured results. No fabricated runs are provided. Framework result JSON is private evaluation bookkeeping; native Forgejo issues, PRs, reviews and releases remain the public evidence for integration scenarios.

## Initial experiment

`evals/setup-conventions` provides PROMPT.md, EVAL.ts, package.json and seeded files. Named Vitest assertions check individual issue templates, ownership, instructions, preserved PR guidance and unchanged application content. The setup prompt forbids broad source inspection. This first grader checks output preservation; transcript-level enforcement of the read boundary remains to be added. The ownership check uses JavaScript-compatible patterns as a preliminary check; live Forgejo team routing belongs in integration acceptance.

## Next scenarios

| Fixture | What the agent does | What grading checks |
| --- | --- | --- |
| setup-conventions (included) | Install contribution conventions | Native template structure, preservation, team ownership |
| pr-review (planned) | Review a seeded diff | Expected defects and locations, clean cases, reviewed revision |
| release-review (planned) | Review an explicit release range | In-range findings, pinned advisories, release disposition |
| issue-implementation (planned) | Implement an issue | Requirements, checks, independent review, happy-path UI |
| release-repair-loop (planned integration) | Repair actionable issues and publish after merge | Native records, exact revision gates, media, termination |

Use experiments for controlled comparisons: agent/model/prompt treatment and repetitions. Use fixture names for tasks. Keep deterministic gates in EVAL.ts. Add focused LLM judge criteria only for semantic qualities; pin an independent judge model when comparing agents. The upstream judge defaults to the agent/model under test, so it is not independent by default. Validate judge support against the installed package before adding judge experiments.

The existing custom Forgejo adapter remains useful for full-system integration, but is not required for this starter. Port its native-record checks into separately reported assertions; preserve links to the original records. Do not let a successful workflow alone stand in for review quality.

Upstream: https://github.com/vercel-labs/agent-eval
