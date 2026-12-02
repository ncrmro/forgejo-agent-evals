# Evaluating Forgejo Actions as an Agentic Execution Layer

Most software engineers already use Actions to test code and deploy applications. The same execution model can run an agent: give it a task, provide a workspace and credentials, and keep a log of what it does.

This repository explores that idea with Forgejo Actions. Start with an issue or a pull request, run a coding harness inside an Action, and evaluate the result. The goal is a quick development loop for building agentic workflows and comparing how different models perform on the same tasks.

## A coding harness inside Actions

An issue can become a task for an agent. A review request can become a review job. A manual workflow dispatch can run either operation while we develop and test it.

The workflow supplies the context and starts Pi. Pi runs the model and its tools. The surrounding code publishes the result back to Forgejo as an issue comment, a pull request or a native review. Its text and tool activity appear in the Actions logs.

One workflow, `workflows/agent.yaml`, handles both repository events and manual dispatch:

| Trigger | Skill | Native result |
| --- | --- | --- |
| Issue opened or reopened | `triage-issue` | Bug/feature/question classification and next steps |
| Add the `implement` label to an issue | `implement-pull-request` | A PR linked to the issue |
| PR opened, updated, reopened, or review requested | `review-pull-request` | A review of the exact head revision |
| Manual dispatch with `skill` and `number` | The selected skill | The same result as the event route |

The workflow uses `pull_request_target` and runs the image's harness without checking out or executing PR code. It loads the chosen `.agents/skills/<name>/SKILL.md` from an immutable default-branch revision. Pi receives only `/skill:<name>`; native issue/PR content is supplied as task data through `read_context`. The default branch is the trusted source of workflow and skill instructions.

Applying `implement` is the explicit handoff from triage to implementation. A triage comment, approval, or positive review does not start repairs. Review-request events select review, not implementation. Repeated explicit dispatches are separate runs and can produce another comment or PR; automatic deduplication is a later improvement.

## Three tasks to start with

**Triage an issue.** Read the reported behavior, classify the issue, and explain what should happen next. The cases include an order form that accepts negative quantities and a request for a new reset button. The agent should recognize the bug and leave a useful response without starting implementation.

**Implement a pull request.** Make the requested change and open a pull request. The example asks the agent to validate order quantities. The PR must explain its goal, changes and demo; the current assertions check the native PR structure and changed-file scope. Functional acceptance is a later addition.

**Review a pull request.** Inspect the actual diff and submit a review against that revision. One example removes input validation and should receive a request for changes. Another makes a harmless label change and should be approved. Both matter: an agent that objects to every change is not a useful reviewer.

The issue, PR and review are the records a person reads. The eval checks those records and the resulting behavior. Passing an Action alone does not mean the agent completed the task.

## Evals and hill climbs

[Vercel's agent-eval](https://github.com/vercel-labs/agent-eval) provides experiment discovery, run results and a playground for inspecting them.

Each fixture in `evals/` contains a one-line skill invocation, starting scenario and `EVAL.ts` assertions. Shared task instructions live in `.agents/skills/`; expected outcomes stay in the evaluator. Each configuration in `experiments/` chooses a provider and thinking setting. The Forgejo adapter creates a private repository, installs the skills and workflow, triggers the native issue/label/PR event, waits for its matching workflow to complete and runs the assertions against the native records. Repositories remain available for inspection afterward.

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

The adapter currently runs Vitest itself and returns its output to agent-eval. Richer transcript ingestion and review-quality grading remain to be added. Implementation is deliberately limited to a small HTML page. The evaluator provisions a separate reviewer identity so native reviews cannot approve their own author. Protected merges and release publication remain outside this example. Container images and provider model versions should also be pinned before publishing reproducible comparisons.

The installed Pi version expands `/skill:name` through its native skill loader. GPT-4/5 model selections are rejected before inference. Luna/Terra identifiers were discovered from the configured OpenAI models endpoint; thinking support still requires an explicit verified setting. Routing tests run with `node --test tests/events.test.mjs`.

Use `--force` when changing shared skills or the system prompt: fixture fingerprints alone do not identify every shared dependency. Named experiments define the model and thinking treatment; all run the same seven cases, including manual dispatch and explicit review requests. The workflow needs `FOUNDRY_TOKEN` for author operations and `FOUNDRY_REVIEW_TOKEN` for a distinct reviewer with access to the repository. The eval adapter provisions these automatically.

Event names follow the [Forgejo Actions reference](https://forgejo.org/docs/v17.0/user/actions/reference/). Forgejo 17 reports target-PR runs as `pull_request` and manual runs with an empty event field in the runs API; the adapter accounts for those representations while the job reads the actual event payload.
