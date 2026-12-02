# Compose verification — 2026-12-02

## SQLite simplification

The current stack has five services: SQLite-backed Forgejo, Valkey, RustFS, runner and eval. The image built successfully without proxy build arguments. The eval container owns initialization and the results UI; four documented scripts replace the docker, harness and runtime script directories. EVAL.ts files are the sole acceptance graders.

A fresh isolated project (`foundry-template-sqlite`) preserves the earlier PostgreSQL instance and its data. This is not a database migration. The first startup failed because `/data/forgejo.db` was not writable; the final configuration uses `/data/gitea/forgejo.db`, whose live header was verified as `SQLite format 3`.

`docker compose exec -T eval pnpm eval run triage-openai --force --ack-failures` passed 1/1 in 13.2 seconds using GPT-4.1 with thinking off. The Actions agent posted Markdown triage on the native issue; both acceptance assertions passed. This run verifies triage only, not implementation or review scenarios.

- [Current eval UI](http://ncrmro-workstation:16501/experiments/triage-openai)
- [Native issue](http://ncrmro-workstation:16500/foundry-evals/eval-ea5c17d1-3b4e-4e47-8242-cf5d9f7aa869/issues/1)
- [Actions logs](http://ncrmro-workstation:16500/foundry-evals/eval-ea5c17d1-3b4e-4e47-8242-cf5d9f7aa869/actions)

Run ID: `2026-12-02T18-31-00.036Z`. Restarting eval and repeating `docker compose up -d` succeeded with existing state. The experiment page returned HTTP 200. TypeScript, JavaScript syntax and Git whitespace checks passed. No browser automation was added.

## Earlier PostgreSQL verification (historical)

The template stack was built and started with Docker Compose on the workstation's rootless Podman engine. The six services are PostgreSQL, Valkey, RustFS, Forgejo, runner and eval. The eval container creates the account, organization, API token and runner registration, then serves the agent-eval UI. There is no separate init or UI service, and Playwright is removed.

The workstation uses ports 16400 (Forgejo) and 16401 (eval UI), bound to its Tailscale address. The documented defaults remain 14000 and 14001. An unrelated local service already occupied the default port. The ignored .env selects these bindings and supplies the existing OpenAI credential.

- [Eval UI](http://ncrmro-workstation:16401/experiments/triage-openai)
- [Passing run's native issue](http://ncrmro-workstation:16400/foundry-evals/eval-386ff5c9-bbb2-436c-b502-9377305b732c/issues/1)
- [Earlier failed run's issue](http://ncrmro-workstation:16400/foundry-evals/eval-2cc93ec7-6026-4d59-b8a9-200d5db0a1d7/issues/1)

`docker compose exec -T eval pnpm eval run triage-openai --force --ack-failures` passed 1/1 in 14.475 seconds using gpt-4.1 with Pi thinking off. The workflow completed, the native comment classified the supplied issue as a bug, no PR was opened, and the independent Vitest assertion passed. This verifies the triage scenario only; it is not a provider comparison or implementation/review acceptance run.

The preceding run failed in 14.643 seconds because the adapter supplied only an issue number rather than its body. The adapter now passes the native issue record. The grader also accepts bold Markdown field labels. Both runs remain in the results directory; the rendered experiment page shows the 0% and 100% runs. No native comment was manually edited.

Additional startup fixes: the lockfile's pnpm setting is now explicit; download concurrency/timeouts are bounded; the UI's Next.js runtime is pinned to its recorded build version 16.1.6; the credential secret uses FOUNDRY_TOKEN because Forgejo reserves the FORGEJO_ prefix. Initial failed seeding repositories are retained for diagnosis.

The UI returned HTTP 200. Restarting eval reran initialization successfully using the existing state, and a subsequent `docker compose up -d` reported the eval container healthy with the runner running. TypeScript checks and git whitespace checks passed. Browser rendering was not automated; the returned HTML was checked for the experiment and both recorded pass rates.
