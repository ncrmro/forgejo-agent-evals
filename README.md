# Evaluating Forgejo Actions as an Agentic Execution Layer

Most software engineers already use Actions to test code and deploy applications. The same execution model can run an agent: give it a task, provide a workspace and credentials, and keep a log of what it does.

This repository explores that idea with Forgejo Actions. Start with an issue or a pull request, run a coding harness inside an Action, and evaluate the result. The goal is a quick development loop for building agentic workflows and comparing how different models perform on the same tasks.

## A coding harness inside Actions

An issue can become a task for an agent. A review request can become a review job. A manual workflow dispatch can run either operation while we develop and test it.

The workflow supplies the context and starts Pi. Pi runs the model and its tools. The surrounding code publishes the result back to Forgejo as an issue comment, a pull request or a native review. Its text and tool activity appear in the Actions logs.

One workflow, `workflows/agent.yaml`, handles issue opens, the `implement` issue label, PR opens/updates/review requests, and manual dispatch. The event gate only checks eligibility, selects credentials and identifies the native record; it never chooses a skill.

Live Actions pass the exact UTF-8 contents of `GITHUB_EVENT_PATH` to `session.prompt`, without parsing and reserializing the prompt, wrapping it in prose, or adding `/skill:`. The model interprets the event. A shared system prompt defines the repository's event conventions and tool boundaries.

All tasks expose the same tools. Pi discovers every installed `.agents/skills/*/SKILL.md` using its supported skill loader. Its standard catalog contains names and descriptions; a bounded `read` tool lets the agent read a chosen skill. Skill contents are never preloaded into the request. The skill directory is copied from a trusted default-branch revision, not the candidate PR or a user's issue body. The model's submitted operation must match the eligible event before anything is published.

Manual dispatch takes an operation, native record number, and natural-language request. It does not take a skill name. Positive comments and approvals do not trigger repairs.

## Three tasks to start with

**Triage an issue.** Read the reported behavior, classify the issue, and explain what should happen next. The cases include an order form that accepts negative quantities and a request for a new reset button. The agent should recognize the bug and leave a useful response without starting implementation.

**Implement a pull request.** Make the requested change and open a pull request. The example asks the agent to validate order quantities. The PR must explain its goal, changes and demo; the current assertions check the native PR structure and changed-file scope. Functional acceptance is a later addition.

**Review a pull request.** Inspect the actual diff and submit a review against that revision. One example removes input validation and should receive a request for changes. Another makes a harmless label change and should be approved. Both matter: an agent that objects to every change is not a useful reviewer.

The issue, PR and review are the records a person reads. The eval checks those records and the resulting behavior. Passing an Action alone does not mean the agent completed the task.

## Evals and hill climbs

[Vercel's agent-eval](https://github.com/vercel-labs/agent-eval) provides experiment discovery, run results and a playground for inspecting them.

Each fixture in `evals/` contains a frozen raw Forgejo event in `PROMPT.md`, starting scenario and `EVAL.ts` assertions. Shared task instructions live in `.agents/skills/`; expected outcomes stay in the evaluator. Each configuration in `experiments/` chooses a provider and thinking setting. The Forgejo adapter creates a private repository, installs the skills and workflow, triggers the native issue/label/PR event, waits for its matching workflow to complete and runs the assertions against the native records. Repositories remain available for inspection afterward.

The initial comparison matrix contains:

| Model endpoint | Thinking settings |
| --- | --- |
| Local DGX Spark | Off and medium |
| OpenAI Luna (`gpt-6-luna`) | Off and medium |
| OpenAI Terra (`gpt-6.1-terra`) | Off and medium |

Model IDs and endpoints are explicit configuration. These are experiment definitions, not published benchmark results. Reasoning support must be verified for the selected models and serving configuration before interpreting an on/off comparison.

The development loop is simple: run a fixed set of tasks, inspect failures in the playground and Actions logs, change a skill, system prompt, model or thinking setting, then rerun the same cases. Keep the failed attempts. Expand the cases when a failure reveals something the current evals do not cover.

## Run the experiments

Docker Compose owns the local environment. The eval container initializes the Forgejo account and organization, registers the Actions runner, and starts the agent-eval results UI. Forgejo stores its SQLite database in its persistent data volume; Valkey provides the queue and RustFS stores attachments. There is no separate initialization or UI service.

```sh
cp .env.example .env
# Supply model endpoints and API keys. Local infrastructure initializes itself.
docker compose up -d --build

# Preview available experiments.
docker compose exec eval pnpm eval:dry

# Run the small issue-triage experiment.
docker compose exec eval pnpm eval run triage-luna --force --ack-failures

# Compare full fixture suites.
docker compose exec eval pnpm eval run spark-off luna-off --force --ack-failures

docker compose logs -f eval runner
docker compose down
```

Open the results UI at http://localhost:14001 and Forgejo at http://localhost:14000. The Forgejo user is `foundry`; retrieve its generated password with `docker compose exec eval cat /state/password`. Results are retained in `results/`; credentials and runner registration are in the private `state` volume. Ordinary `down` preserves data. Repeat `up` reuses the initialized state.

Set `BIND_ADDRESS` and `FORGEJO_PUBLIC_URL` for access from another machine. Defaults bind only to loopback. For rootless Podman set `CONTAINER_SOCKET` to the user socket. Both initialization and the runner require access to that container-engine socket. The fixed storage credentials are local-development defaults, not a public deployment configuration.

No host Node installation or browser installation is required. Playwright has been removed. The implementation eval currently checks the linked PR, required sections and changed-file scope; it does not establish UI or functional correctness. Add task-specific functional checks before interpreting it as an implementation-quality benchmark.

Prompts, experiments, graders, scripts, skills and the workflow template are mounted for local development. Rebuild after changing dependencies or the agent code executed by Actions: jobs use the prebuilt image and perform no package installation. The eval container and Actions jobs use the same locked dependencies. The UI watches the results directory.

The thinking variants require the corresponding `REASONING_SUPPORTED` setting. Endpoint support still needs verification before reporting thinking comparisons.

## Where to make changes

- `scripts/start.mjs` initializes Forgejo and starts the eval UI inside the eval container.
- `scripts/forgejo.mjs` handles authenticated API calls for the evaluator, agent and assertions.
- `scripts/experiment.ts` seeds repositories, dispatches Actions and runs each fixture's assertions.
- `scripts/agent.mjs` loads the event-selected repository skill, runs Pi and publishes its native result.
- `scripts/events.mjs` maps native event payloads and manual inputs to skill names.
- `.agents/skills/` contains the three versioned task instructions that experiments vary.
- `workflows/agent.yaml` is the readable workflow template installed into each eval repository.
- `evals/` defines task inputs and owns acceptance checks; `experiments/` selects model treatments.

Each script documents where it runs, its inputs and its side effects. There are no separate harness, runtime or Docker-script directories. The job uses the image's agent implementation; seeded repositories contain their source, skills and workflow, not copies of the agent or a synthetic task.json.

SQLite is the default for fresh installations. Existing PostgreSQL data is not migrated by changing Compose settings. Use a distinct `COMPOSE_PROJECT_NAME` with fresh volumes to try this version while retaining an older instance. Set `FOUNDRY_IMAGE` too when running different template versions side by side.

The adapter currently runs Vitest itself and returns its output to agent-eval. Pi transcripts are exported through agent-eval's supported transcript interface; richer review-quality grading remains to be added. Implementation is deliberately limited to a small HTML page. The evaluator provisions a separate reviewer identity so native reviews cannot approve their own author. Protected merges and release publication remain outside this example. Container images and provider model versions should also be pinned before publishing reproducible comparisons.

## Baseline versus skill discovery

```sh
docker compose exec eval pnpm eval run luna-baseline --force --ack-failures
docker compose exec eval pnpm eval run luna-skills --force --ack-failures
```

Both experiments use Luna (`gpt-6-luna`), thinking off, the same tools, shared system prompt, seven scenarios, and three repetitions. Baseline repositories have no skills installed. Treatment repositories contain all three skills; the agent decides whether and which to read. The graders are identical and do not reward reading a skill.

Live events have changing repository IDs, timestamps and SHAs. For controlled comparisons, `PROMPT.md` stores an actual captured event file. The evaluator installs it as `.eval/PROMPT.md` and opts the job into replay. Pi receives that file's bytes unchanged in both treatments. This is a frozen-event replay executed inside Actions, not a claim that new native events are byte-identical. Each run has an isolated repository; tool context uses its current native records, so resource identifiers in tool responses differ. Ordinary workflows leave replay disabled and use their actual event file. Replay jobs are limited to the scenario's trigger type so an implementation's subsequent PR event cannot accidentally replay the original issue request.

Actions logs record the input hash and actual `read` calls. The adapter verifies replay hashes against the fixture and retains skill-read telemetry in the existing agent-eval result metadata. Native comments, PRs and reviews remain the outcome evidence. `EVENT_INPUT` and `PI_EVIDENCE` log records encode input/telemetry to survive runner secret masking; they are not separately published evidence attachments.

Use `--force` after changing shared skills or system prompts. Passing the old explicit-invocation suite does not establish discovery or skill effectiveness. Inspect outcome pass rates and discovery separately, retain failures, and use more repetitions before drawing model-quality conclusions. GPT-4/5 models are rejected before inference. Spark and Terra remain configurable treatments, not results of this comparison.

The workflow needs `FOUNDRY_TOKEN` for author operations and `FOUNDRY_REVIEW_TOKEN` for a separate reviewer. The adapter provisions these automatically. It accounts for Forgejo 17 representing target-PR runs as `pull_request` and manual runs with an empty event field in the runs API.

See [the captured event sources](docs/event-inputs.md) and [the measured Luna comparison](docs/discovery-comparison.md). The earlier event-skills-verification.md records explicit invocation and is historical; it is not discovery evidence.

## Run transcripts

The Actions harness emits redacted, chunked Pi `message_end` events. The adapter returns their JSONL through `AgentRunResult.transcript` and registers a `pi-coding-agent/...` agent name so agent-eval selects its existing Pi parser. The unmodified viewer then reads the framework-generated `transcript.json`, including prompts, tool calls, results and errors. Both successful and failed jobs retain available transcript content.

For historical runs without native message events, recover their retained Actions logs:

```sh
docker compose exec eval node scripts/recover-transcripts.mjs
```

Recovery uses the configured Forgejo URL, public origin and token. Run separately with the matching credentials for any older instance. It preserves existing transcripts and grading outcomes, and lists unavailable logs. Legacy recoveries are explicitly labeled partial: message boundaries and accurate turn/tool statistics cannot be reconstructed from console text. These are internal eval result files, not separate published Forgejo evidence attachments.

See [transcript verification](docs/transcript-verification.md) for the recovered run and fresh Luna run checked in a real browser.
