# Evaluating Forgejo Actions as an Agentic Execution Layer

Most software engineers already use Actions to test code and deploy applications. The same execution model can run an agent: give it a task, provide a workspace and credentials, and keep a log of what it does.

This repository explores that idea with Forgejo Actions. Start with an issue or a pull request, run a coding harness inside an Action, and evaluate the result. The goal is a quick development loop for building agentic workflows and comparing how different models perform on the same tasks.

## A coding harness inside Actions

An issue can become a task for an agent. A review request can become a review job. A manual workflow dispatch can run either operation while we develop and test it.

The workflow supplies the context and starts Pi. Pi runs the model and its tools. The surrounding code publishes the result back to Forgejo as an issue comment, a pull request or a native review. Its text and tool activity appear in the Actions logs.

For example, an issue-triggered workflow starts with:

```yaml
on:
  issues:
    types: [opened]
```

The evals in this repository currently use `workflow_dispatch` so each run has a controlled starting point. Testing automatic issue and review-request routing is a later step.

## Three tasks to start with

**Triage an issue.** Read the reported behavior, classify the issue, and explain what should happen next. The first example is an order form that accepts negative quantities. The agent should recognize the bug and leave a useful response without starting implementation.

**Implement an issue.** Make the requested change and open a pull request. The example asks the agent to validate order quantities. The PR must explain its goal, changes and demo; the current assertions check the native PR structure and changed-file scope. Functional acceptance is a later addition.

**Review a pull request.** Inspect the actual diff and submit a review against that revision. One example removes input validation and should receive a request for changes. Another makes a harmless label change and should be approved. Both matter: an agent that objects to every change is not a useful reviewer.

The issue, PR and review are the records a person reads. The eval checks those records and the resulting behavior. Passing an Action alone does not mean the agent completed the task.

## Evals and hill climbs

[Vercel's agent-eval](https://github.com/vercel-labs/agent-eval) provides experiment discovery, run results and a playground for inspecting them.

Each fixture in `evals/` contains a task prompt, starting scenario and `EVAL.ts` assertions. Each configuration in `experiments/` chooses a provider and thinking setting. The Forgejo adapter creates a private repository, seeds the scenario, dispatches the Action, waits for completion and runs the assertions against the native records. Repositories remain available for inspection afterward.

The initial comparison matrix contains:

| Model endpoint | Thinking settings |
| --- | --- |
| Local DGX Spark | Off and medium |
| OpenAI model | Off and medium |
| Second OpenAI model | Off and medium |

Model IDs and endpoints are explicit configuration. These are experiment definitions, not published benchmark results. Reasoning support must be verified for the selected models and serving configuration before interpreting an on/off comparison.

The development loop is simple: run a fixed set of tasks, inspect failures in the playground and Actions logs, change the prompt or tools, then rerun the same cases. Keep the failed attempts. Expand the cases when a failure reveals something the current evals do not cover.

## Run the experiments

Docker Compose owns the local environment. The eval container initializes the Forgejo account and organization, registers the Actions runner, and starts the agent-eval results UI. Forgejo stores its SQLite database in its persistent data volume; Valkey provides the queue and RustFS stores attachments. There is no separate initialization or UI service.

```sh
cp .env.example .env
# Supply model endpoints and API keys. Local infrastructure initializes itself.
docker compose up -d --build

# Preview available experiments.
docker compose exec eval pnpm eval:dry

# Run the small issue-triage experiment.
docker compose exec eval pnpm eval run triage-openai --ack-failures

# Compare full fixture suites.
docker compose exec eval pnpm eval run spark-off openai-off --ack-failures

docker compose logs -f eval runner
docker compose down
```

Open the results UI at http://localhost:14001 and Forgejo at http://localhost:14000. The Forgejo user is `foundry`; retrieve its generated password with `docker compose exec eval cat /state/password`. Results are retained in `results/`; credentials and runner registration are in the private `state` volume. Ordinary `down` preserves data. Repeat `up` reuses the initialized state.

Set `BIND_ADDRESS` and `FORGEJO_PUBLIC_URL` for access from another machine. Defaults bind only to loopback. For rootless Podman set `CONTAINER_SOCKET` to the user socket. Both initialization and the runner require access to that container-engine socket. The fixed database/storage passwords are local-development defaults, not a public deployment configuration.

No host Node installation or browser installation is required. Playwright has been removed. The implementation eval currently checks the linked PR, required sections and changed-file scope; it does not establish UI or functional correctness. Add task-specific functional checks before interpreting it as an implementation-quality benchmark.

Prompts, experiments, graders, scripts and the workflow template are mounted for local development. Rebuild after changing dependencies or the agent code executed by Actions: jobs use the prebuilt image and perform no package installation. The eval container and Actions jobs use the same locked dependencies. The UI watches the results directory.

The thinking variants require the corresponding `REASONING_SUPPORTED` setting. Endpoint support still needs verification before reporting thinking comparisons.

## Where to make changes

- `scripts/start.mjs` initializes Forgejo and starts the eval UI inside the eval container.
- `scripts/forgejo.mjs` handles authenticated API calls for the evaluator, agent and assertions.
- `scripts/experiment.ts` seeds repositories, dispatches Actions and runs each fixture's assertions.
- `scripts/agent.mjs` runs Pi inside an Actions job and publishes its native result.
- `workflows/agent.yaml` is the readable workflow template installed into each eval repository.
- `evals/` defines task inputs and owns acceptance checks; `experiments/` selects model treatments.

Each script documents where it runs, its inputs and its side effects. There are no separate harness, runtime or Docker-script directories. The job uses the image's agent implementation; seeded repositories contain only their task context and workflow, not unused copies of the agent.

SQLite is the default for fresh installations. Existing PostgreSQL data is not migrated by changing Compose settings. Use a distinct `COMPOSE_PROJECT_NAME` with fresh volumes to try this version while retaining an older instance. Set `FOUNDRY_IMAGE` too when running different template versions side by side.

The adapter currently runs Vitest itself and returns its output to agent-eval. Richer transcript ingestion and review-quality grading remain to be added. Implementation is deliberately limited to a small HTML page. These experiments do not yet test independent author/reviewer identities, protected merges or release publication. Container images and provider model versions should also be pinned before publishing reproducible comparisons.
