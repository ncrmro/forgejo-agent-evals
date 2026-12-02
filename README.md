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

**Implement an issue.** Make the requested change and open a pull request. The example asks the agent to validate order quantities. The PR must explain its goal, changes and demo; independent browser tests check that positive integers work and invalid quantities are rejected.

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

You need a Forgejo instance with an organization and Actions runner, credentials for the selected model endpoint, Node.js 22 or later, and Playwright's browser dependencies.

```sh
pnpm install --frozen-lockfile
cp .env.example .env
# Configure Forgejo and the model endpoints in .env.
pnpm exec playwright install chromium

# Preview the experiment matrix.
pnpm eval:dry

# Compare Spark and OpenAI on the same fixtures.
pnpm eval run spark-off openai-off --ack-failures

# Browse recorded results.
pnpm playground
```

The other configurations are `spark-thinking`, `openai-thinking`, `openai-alt-off` and `openai-alt-thinking`. The thinking variants require the corresponding `REASONING_SUPPORTED` setting. Keep credentials scoped to the evaluation organization.

## Where to make changes

- `runtime/task.mjs` connects an agent task to native Forgejo records.
- `runtime/pi-agent.mjs` defines the agent's tools and instructions.
- `evals/` defines the tasks and checks their outcomes.
- `experiments/` defines the model and thinking comparisons.
- `harness/adapter.ts` connects the remote Actions runs to agent-eval.

The adapter currently runs Vitest itself and returns its output to agent-eval. Richer transcript ingestion and review-quality grading remain to be added. Implementation is deliberately limited to a small HTML page. These experiments do not yet test independent author/reviewer identities, protected merges or release publication. The runner dependency graph also needs a lockfile before publishing reproducible comparisons.
