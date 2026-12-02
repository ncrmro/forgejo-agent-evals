# Forgejo Actions agent experiments

A small pnpm project for developing three Actions tasks: triage an issue, implement an issue, and review a PR. Pi runs inside Forgejo Actions; agent-eval owns experiment discovery, run results and the playground. An existing Forgejo instance, organization, Actions runner and model endpoint are required.

```sh
pnpm install --frozen-lockfile
cp .env.example .env
# Fill in your Forgejo and provider settings.
pnpm exec playwright install chromium
pnpm eval:dry
pnpm eval run openai-off --ack-failures
pnpm playground
```

Use `pnpm eval run spark-off openai-off --ack-failures` for a comparison. Each named experiment runs the same four fixtures. Keep failed runs. Run IDs, duration, model, requested thinking setting, assertions and native repository links are returned through agent-eval. Full Pi text/tool logs remain in Actions. Public evidence is native Markdown issues, PRs and reviews; no separate JSON evidence attachments are published.

| Fixture | Action | Current acceptance |
| --- | --- | --- |
| triage-bug | Read a negative-order-total issue, classify and explain next steps | Native bug classification; no implementation PR |
| implement-validation | Implement positive-integer validation and open a PR | Linked PR, Goal/Changes/Demo sections, Playwright positive/invalid quantity behavior |
| review-defect | Review a real PR removing validation | Changes requested on the exact PR revision |
| review-clean | Review a harmless label addition | Approval on the exact PR revision |

Experiments: `spark-off`, `spark-thinking`, `openai-off`, `openai-thinking`, `openai-alt-off`, `openai-alt-thinking`. Set model IDs explicitly in .env; no guessed provider model names. Thinking requests Pi's `off` or `medium` level. Thinking runs fail preflight unless the provider is explicitly marked reasoning-capable. Actual endpoint support and wire-level behavior must be verified before claiming a thinking-on/off benchmark; some local endpoints use template settings instead of reasoning_effort. Model quality has not yet been measured in this template.

Edit runtime/task.mjs to change publication behavior, runtime/pi-agent.mjs to change agent tools/instructions, and evals/* for controlled task inputs. The adapter seeds a fresh private repository per run, installs a small workflow, dispatches it, polls completion and reads native records. Repositories are retained for debugging. The template intentionally has no setup installer, release pipeline, RustFS provisioning or broad application scaffold.

This first integration uses validation:none because the custom adapter observes remote Forgejo records; it invokes each fixture’s EVAL.ts independently with Vitest after the workflow completes and returns that output in testResult. Next work is richer review finding/location grading and transcript ingestion. The browser tests require Playwright Chromium and its system libraries. A successful workflow alone is not a passing eval.

Credentials must be scoped to the eval organization. The current worker and seeder share the configured token; independent author/reviewer identities and merge gates are outside this quick loop. No merges or deployments occur. The initial runtime package is version-pinned but the workflow resolves transitive dependencies at install time; lock the runner dependency graph before publishing comparisons.

Upstream: https://github.com/vercel-labs/agent-eval
