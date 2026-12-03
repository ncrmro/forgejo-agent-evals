# Evaluating Forgejo Actions as an Agentic Execution Layer

Run the normal Pi CLI inside Forgejo Actions, then evaluate the issues, pull requests and reviews it produces. Change skills, prompts, models or thinking levels and rerun the same cases with [Vercel agent-eval](https://github.com/vercel-labs/agent-eval).

## Run

```sh
cp .env.example .env
# Set model endpoints and API keys.
docker compose up -d --build
docker compose exec eval pnpm eval run triage-luna --force --ack-failures
```

Defaults: [eval UI](http://localhost:14001), [Forgejo](http://localhost:14000). The `eval` container initializes Forgejo and its runner, then serves the UI. SQLite stores repository metadata, Valkey provides the queue, and RustFS stores attachments.

The Forgejo user is `foundry`. Retrieve its password with `docker compose exec eval cat /state/password`. Results live in `results/`; credentials and registration live in the `state` volume. `docker compose down` preserves data.

Set `BIND_ADDRESS` and `FORGEJO_PUBLIC_URL` for access from another machine. Rootless Podman also needs `CONTAINER_SOCKET`. Use a separate `COMPOSE_PROJECT_NAME` and `FOUNDRY_IMAGE` when retaining an older stack; changing database settings does not migrate PostgreSQL data.

## Workflow

One workflow handles these events and manual dispatch:

| Event | Task |
| --- | --- |
| Issue opened or reopened | Triage a bug, feature request or question |
| Issue labeled `implement` | Implement it and open a PR |
| PR opened, updated or review requested | Review the current revision |

Pi receives the raw event JSON unchanged. It sees the installed skill descriptions and chooses which files to read. The workflow gates eligible events; it does not select a skill. Pi uses its standard shell and file tools to operate on the checkout and Forgejo API. Manual dispatch takes an operation, record number and user request.

Skills come from `.agents/skills/` on the default branch. Issue and PR content supplies task data. Comments and approvals do not trigger repairs. Review jobs receive a separate reviewer identity.

This is a local development eval. Transcript text is preserved as-is. Ordinary model settings use Actions variables; only credentials use secrets. Deployment hardening is outside this example.

The Actions step checks out the repository, writes standard Pi provider configuration, then runs:

```sh
pi --offline --approve --mode json --provider foundry --model "$MODEL" \
  --thinking "$THINKING" < "$GITHUB_EVENT_PATH"
```

The workflow limits each invocation to four minutes and transports stdout into Actions logs. There is no SDK session, custom tool set, submission protocol, or publisher: Pi writes files, pushes commits, and calls Forgejo directly. Skills explain the native API operations. Baseline runs receive the same environment context without skills.

## Compare

```sh
docker compose exec eval pnpm eval run luna-cli-baseline --force --ack-failures
docker compose exec eval pnpm eval run luna-cli-skills --force --ack-failures
docker compose exec eval pnpm eval run spark-cli-baseline --force --ack-failures
docker compose exec eval pnpm eval run spark-cli-skills --force --ack-failures
```

The four `*-cli-*` definitions are the baseline/skills comparison; older SDK snapshots remain available under `results/`.

Each model uses seven scenarios and three repetitions per treatment (84 attempts total). Pi thinking is set to off; Spark server defaults may still generate reasoning. Only skill installation differs. `PROMPT.md` contains captured event JSON; replay passes the same bytes in both treatments. Each attempt gets an isolated repository. Graders inspect native records independently of skill-read telemetry.

Live experiments use their actual event files. Replay experiments use the frozen input and limit jobs to its trigger type. Prompts, scripts, skills and graders are mounted for iteration; rebuild after changing the agent code executed by Actions or its dependencies. Use `--force` after changing shared code or skills.

Luna, Terra and Spark configurations include off/medium thinking variants. Verify endpoint reasoning support before comparing them. GPT-4/5 selections are disabled.

## Files

- `workflows/agent.yaml`: Actions workflow template.
- `.agents/skills/`: task instructions.
- `evals/`: event inputs, scenarios and graders.
- `experiments/`: model, thinking and skill treatments.
- `scripts/start.mjs`: initialization and eval UI.
- `scripts/experiment.ts`: scenario setup, triggers and grading.
- `workflows/AGENTS.md`: shared Forgejo environment context.
- `scripts/forgejo.mjs`, `transcripts.mjs`: eval API access and CLI transcript transport.

The unmodified viewer reads agent-eval's parsed Pi transcripts. To recover historical logs, run `docker compose exec eval node scripts/recover-transcripts.mjs` against the matching Forgejo instance. Recovery preserves grades and labels incomplete logs.

## What is measured

Implementation checks PR linkage, sections and file scope—not UI behavior. Review checks cover disposition, revision and one known defect. Triage currently requires a literal `Type:` field. Provider failures count in the totals. These checks do not establish general coding quality; semantic grading, functional checks and controlled retry policies are later improvements.

[Normal Pi CLI comparison](docs/pi-cli-comparison.md) · [Previous SDK harness results](docs/luna-spark-comparison.md) · [Earlier Luna comparison](docs/discovery-comparison.md) · [Captured inputs](docs/event-inputs.md) · [Transcript verification](docs/transcript-verification.md)
