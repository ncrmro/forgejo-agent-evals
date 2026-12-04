# Forgejo Actions Agent Evaluations

This personal agents repository owns one reusable Pi composite action, three discoverable skills and the Vercel agent-eval experiments that measure them. A consumer application repository owns its event workflow and invokes the shared action.

```text
foundry-template/                 # personal agents repository
├── .forgejo/actions/pi-agent/    # one reusable composite action
├── .agents/skills/               # triage, implement, review
├── evals/                        # event fixtures and graders
├── experiments/                  # model and skill treatments
└── examples/consumer/            # separate application repository example
    ├── AGENTS.md
    ├── index.html
    └── .forgejo/workflows/agent.yaml
```

The action installs the shared skills into the consumer checkout and runs normal Pi on the unmodified event JSON. The workflow chooses which events run; Pi implicitly discovers skills. There is no event-to-skill router or custom model harness.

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

The reusable action lives at `.forgejo/actions/pi-agent/action.yaml`; the consumer workflow lives at `examples/consumer/.forgejo/workflows/agent.yaml`. It follows the latest `main` of the personal agents repository, then calls the action from that checkout. The action copies `.agents/skills/` into the consumer repository before Pi starts. The consumer's own `.forgejo/workflows/agent.yaml` owns event triggers and model settings. Issue and PR content supplies task data. Comments and approvals do not trigger repairs. Review jobs receive a separate reviewer identity.

The consumer example accepts `AGENT_REPO` and an optional `AGENT_REF` repository variable (default `main`). For a real cross-repository deployment, configure checkout credentials and permissions for both repositories; that setup is outside this example. The local eval adapter creates a fresh private agent-library repo per scenario, seeds the checked-in action and skills into it, and uses its `main` branch. This keeps a fresh Compose run self-contained. Commit pinning can be restored later when reproducible releases are needed.

This is a local development eval. Transcript text is preserved as-is. Ordinary model settings use Actions variables; only credentials use secrets. Deployment hardening is outside this example.

The Actions step checks out the repository, writes standard Pi provider configuration, then runs:

```sh
pi --offline --approve --mode json --provider foundry --model "$MODEL" \
  --thinking "$THINKING" < "$GITHUB_EVENT_PATH"
```

The workflow limits each invocation to four minutes and transports stdout into Actions logs. There is no SDK session, custom tool set, submission protocol, or publisher: Pi writes files, pushes commits, and calls Forgejo directly. Skills explain the native API operations. Baseline runs receive the same environment context without skills.

Actions logs use `jq` to show messages, emitted thinking, tool calls and results. The shared action saves Pi's native session and exports an HTML report, uploading both as the `agent-session` artifact (`agent-session.jsonl` and `agent-session.html`). Export and upload also run after failures when a session exists. Its `retention-days` input defaults to `365`; consumers can override it. Compose sets Forgejo's artifact retention to the same duration. Other installations must allow the requested retention period.

The eval adapter downloads `agent-session` from the exact workflow run and adapts its messages for the unmodified Vercel viewer. Missing artifacts are reported as failures. New runs do not encode or reconstruct transcripts through Actions logs; the recovery script only supports historical runs.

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
- `.forgejo/actions/pi-agent/action.yaml`: one reusable Pi action.
- `examples/consumer/.forgejo/workflows/agent.yaml`: separate consumer workflow.
- `examples/consumer/`: small consumer application fixture.
- `.agents/skills/`: task instructions.
- `evals/`: event inputs, scenarios and graders.
- `experiments/`: model, thinking and skill treatments.
- `scripts/start.mjs`: initialization and eval UI.
- `scripts/experiment.ts`: scenario setup, triggers and grading.
- `workflows/AGENTS.md`: shared Forgejo environment context.
- `scripts/forgejo.mjs`, `transcripts.mjs`: eval API access and CLI transcript transport.

The unmodified Vercel viewer reads agent-eval's parsed Pi transcripts. To recover historical logs, run `docker compose exec eval node scripts/recover-transcripts.mjs` against the matching Forgejo instance. Recovery preserves grades and labels incomplete logs. The checked-in 84-attempt historical comparison predates the two-repository layout; targeted evals exercise the current action snapshot.

## What is measured

Implementation graders check PR linkage, required sections and changed-file scope, not UI behavior. Review graders check disposition, revision and one known defect. Triage currently requires a literal `Type:` field. Provider failures count in totals. These native-record and structural checks do not establish functional correctness, security, or general coding quality; there is no LLM judge.

[Normal Pi CLI comparison](docs/pi-cli-comparison.md) · [Previous SDK harness results](docs/luna-spark-comparison.md) · [Earlier Luna comparison](docs/discovery-comparison.md) · [Captured inputs](docs/event-inputs.md) · [Transcript verification](docs/transcript-verification.md)
