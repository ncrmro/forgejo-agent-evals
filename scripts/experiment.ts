/**
 * Runs in the eval container through agent-eval. Seeds an isolated repository,
 * dispatches its checked-in workflow template, waits for Actions, and invokes the
 * fixture's EVAL.ts as the sole acceptance grader. Retains native records and
 * returns logs/results to agent-eval. Model settings come from the named prefix.
 */
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import "dotenv/config";
import { createForgejo, forgejoToken } from "./forgejo.mjs";
import {
  registerAgent,
  type Agent,
  type ExperimentConfig,
} from "@vercel/agent-eval";
import { transcriptFromSession } from "./transcripts.mjs";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const skills = {
  triage: "triage-issue",
  implement: "implement-pull-request",
  review: "review-pull-request",
};
import { readFileSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
const root = new URL("../", import.meta.url);
/** Register one provider/thinking treatment. Fixtures own acceptance assertions. */
export function experiment(
  name: string,
  prefix: string,
  thinking: string,
  treatment: { skills?: boolean; replay?: boolean; runs?: number } = {},
): ExperimentConfig {
  const agentName = `pi-coding-agent/${name}`;
  const definition = {
    name: agentName,
    displayName: `Forgejo Actions / ${name}`,
    defaultModel:
      process.env[prefix + "_MODEL"] || prefix + "_MODEL (configure)",
    o11yAgentName: "pi-coding-agent",
    runnerPath: "workflows/agent.yaml",
    getApiKeyEnvVar: () => prefix + "_API_KEY",
    install: () => [],
    configFiles: () => [],
    authEnv: () => ({}),
  } satisfies Agent["definition"];
  registerAgent({
    name: agentName,
    displayName: definition.displayName,
    definition,
    getDefaultModel: () => definition.defaultModel,
    getApiKeyEnvVar: definition.getApiKeyEnvVar,
    async run(fixture, options) {
      const started = Date.now();
      const repo = `eval-${randomUUID()}`;
      let record = "";
      let telemetry: any = null;
      let transcript: string | undefined;
      try {
        const env = process.env,
          token = forgejoToken(env),
          model = env[prefix + "_MODEL"],
          url = env[prefix + "_BASE_URL"],
          key = env[prefix + "_API_KEY"];
        if (!model || !url || !key || !env.FORGEJO_URL || !env.FORGEJO_ORG)
          throw Error(
            "Configure Forgejo and " + prefix + " model/base URL/key in .env",
          );
        if (
          thinking !== "off" &&
          env[prefix + "_REASONING_SUPPORTED"] !== "true"
        )
          throw Error(
            "Thinking experiment requires verified reasoning support for " +
              prefix,
          );
        const signal = AbortSignal.any([
          ...(options.signal ? [options.signal] : []),
          AbortSignal.timeout(3600000),
        ]);
        const full = `${env.FORGEJO_ORG}/${repo}`;
        record = `${env.FORGEJO_PUBLIC_URL || env.FORGEJO_URL}/${full}`;
        const api = createForgejo({
          baseUrl: env.FORGEJO_URL + "/api/v1",
          token,
          signal,
        });
        const rp = "/repos/" + full;
        const d = JSON.parse(readFileSync(fixture + "/scenario.json", "utf8"));
        const skill = skills[d.kind as keyof typeof skills];
        const prompt = readFileSync(fixture + "/PROMPT.md", "utf8");
        if (treatment.replay) JSON.parse(prompt);
        if (/gpt[-_ ]?[45]/i.test(model))
          throw Error(
            "GPT-4/5 models are disabled; configure Luna/Terra or Spark",
          );
        await api("/orgs/" + env.FORGEJO_ORG + "/repos", {
          name: repo,
          private: true,
          auto_init: true,
          default_branch: "main",
        });
        await api(rp, { has_actions: true }, "PATCH");
        const put = async (path: string, text: string) =>
          api(rp + "/contents/" + path, {
            content: Buffer.from(text).toString("base64"),
            message: "Seed " + path,
          });
        const agentLibrary = `agents-${randomUUID()}`;
        await api("/orgs/" + env.FORGEJO_ORG + "/repos", {
          name: agentLibrary,
          private: true,
          auto_init: true,
          default_branch: "main",
        });
        const agentRp = "/repos/" + env.FORGEJO_ORG + "/" + agentLibrary;
        const putAgentFile = async (path: string) =>
          api(agentRp + "/contents/" + path, {
            content: Buffer.from(
              readFileSync(new URL(path, root), "utf8"),
            ).toString("base64"),
            message: "Seed shared agent file " + path,
          });
        await putAgentFile(".forgejo/actions/pi-agent/action.yaml");
        for (const name of Object.values(skills))
          await putAgentFile(`.agents/skills/${name}/SKILL.md`);
        const agentBranch = await api(agentRp + "/branches/main");
        const agentCommit = agentBranch.commit.id as string;
        await put("index.html", d.source);
        await put(
          "AGENTS.md",
          readFileSync(new URL("workflows/AGENTS.md", root), "utf8"),
        );
        if (d.kind === "review" && d.expected[0] === "block")
          await put(
            "order.js",
            'export const total = q => { if (!Number.isInteger(q) || q <= 0) throw Error("Invalid"); return q * 10; };',
          );
        const createIssue = () =>
          api(rp + "/issues", {
            title: d.kind + " example",
            body: d.issue,
          });
        let issue =
          d.kind === "triage" && d.trigger !== "workflow_dispatch"
            ? undefined
            : await createIssue();
        let head = (await api(rp + "/branches/main")).commit.id,
          pr;
        if (d.kind === "review") {
          await api(rp + "/branches", {
            new_branch_name: "candidate",
            old_ref_name: head,
          });
          const path = d.expected[0] === "block" ? "order.js" : "label.txt";
          const existing =
            path === "order.js" ? await api(rp + "/contents/order.js") : null;
          await api(
            rp + "/contents/" + path,
            {
              branch: "candidate",
              ...(existing ? { sha: existing.sha } : {}),
              content: Buffer.from(
                existing
                  ? "export const total = q => q * 10;"
                  : "Order preview",
              ).toString("base64"),
              message: "Candidate change",
            },
            existing ? "PUT" : "POST",
          );
        }
        const createPr = () =>
          api(rp + "/pulls", {
            head: "candidate",
            base: "main",
            title: "Review candidate",
            body: `## Goal\n${d.issue}\n\n## Changes\nCandidate\n\n## Demo\nReview only`,
          });
        if (d.trigger === "review_requested") pr = await createPr();
        // A reviewer must be distinct from the PR author, including agent-created PRs.
        const reviewer = `reviewer-${randomUUID().slice(0, 8)}`;
        const reviewerPassword = randomUUID() + "Aa1!";
        await api("/admin/users", {
          username: reviewer,
          email: `${reviewer}@example.test`,
          password: reviewerPassword,
          must_change_password: false,
        });
        await api(
          rp + "/collaborators/" + reviewer,
          { permission: "write" },
          "PUT",
        );
        const tokenResponse = await fetch(
          `${env.FORGEJO_URL}/api/v1/users/${reviewer}/tokens`,
          {
            method: "POST",
            signal,
            headers: {
              Authorization:
                "Basic " +
                Buffer.from(`${reviewer}:${reviewerPassword}`).toString(
                  "base64",
                ),
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              name: "review",
              scopes: ["write:repository", "write:issue"],
            }),
          },
        );
        if (!tokenResponse.ok) throw Error("Reviewer token setup failed");
        const reviewToken = ((await tokenResponse.json()) as { sha1: string })
          .sha1;
        // Ordinary settings are variables so Actions does not mask words like "off" and "true".
        for (const [name, value] of Object.entries({
          MODEL: model,
          AGENT_REPO: `${env.FORGEJO_ORG}/${agentLibrary}`,
          AGENT_REF: agentCommit,
          MODEL_API:
            env[prefix + "_API"] ||
            (prefix.startsWith("OPENAI")
              ? "openai-responses"
              : "openai-completions"),
          MODEL_BASE_URL: url,
          THINKING: thinking,
          REASONING_SUPPORTED: env[prefix + "_REASONING_SUPPORTED"] || "false",
        }))
          await api(rp + "/actions/variables/" + name, { value });
        for (const [name, value] of Object.entries({
          MODEL_API_KEY: key,
          FOUNDRY_TOKEN: token,
          FOUNDRY_REVIEW_TOKEN: reviewToken,
        }))
          await api(rp + "/actions/secrets/" + name, { data: value }, "PUT");
        if (treatment.replay) await put(".eval/PROMPT.md", prompt);
        const workflow = readFileSync(
          new URL("workflows/agent.yaml", root),
          "utf8",
        )
          .replaceAll(
            "__JOB_CONDITION__",
            treatment.replay
              ? "github.event_name == '" +
                  (d.trigger === "workflow_dispatch"
                    ? "workflow_dispatch"
                    : d.kind === "review"
                      ? "pull_request_target"
                      : "issues") +
                  "'"
              : "true",
          )
          .replaceAll("__EVAL_REPLAY__", treatment.replay ? "true" : "false")
          .replaceAll(
            "__EVENT_FILE__",
            treatment.replay ? ".eval/PROMPT.md" : "",
          )
          .replaceAll(
            "__SKILLS_ENABLED__",
            treatment.skills === false ? "false" : "true",
          )
          .replaceAll("__RUNNER_LABEL__", env.FORGEJO_RUNNER_LABEL || "foundry")
          .replaceAll(
            "__IMAGE__",
            env.FOUNDRY_IMAGE || "foundry-template:local",
          )
          .replaceAll(
            "__FORGEJO_URL__",
            env.FORGEJO_ACTIONS_URL || env.FORGEJO_URL!,
          );
        await put(".forgejo/workflows/agent.yaml", workflow);
        // Trigger real native events after the workflow and skills are installed.
        if (d.trigger === "workflow_dispatch") {
          await api(rp + "/actions/workflows/agent.yaml/dispatches", {
            ref: "main",
            inputs: {
              operation: d.kind,
              request: "Triage this issue and recommend next steps.",
              number: String(issue.number),
            },
          });
        } else if (d.trigger === "review_requested") {
          await api(rp + `/pulls/${pr.number}/requested_reviewers`, {
            reviewers: [reviewer],
          });
        } else if (d.kind === "triage") issue = await createIssue();
        else if (d.kind === "implement") {
          const label = await api(rp + "/labels", {
            name: "implement",
            color: "0052cc",
          });
          await api(rp + `/issues/${issue.number}/labels`, {
            labels: [label.id],
          });
        } else {
          pr = await createPr();
        }
        let run;
        let runId: number | undefined;
        for (;;) {
          signal.throwIfAborted();
          // Observe the seeded trigger, not later runs caused by the agent.
          run = (await api(rp + "/actions/runs")).workflow_runs
            ?.reverse()
            .find((r: any) =>
              runId
                ? r.id === runId
                : d.trigger === "workflow_dispatch"
                  ? ["", "workflow_dispatch"].includes(r.event)
                  : r.event ===
                    (d.kind === "review" ? "pull_request" : "issues"),
            );
          if (run) runId = run.id;
          if (run && ["success", "failure", "cancelled"].includes(run.status))
            break;
          await sleep(1500, undefined, { signal });
        }
        const artifacts = await api(rp + `/actions/runs/${run.id}/artifacts?name=agent-session`);
        const artifact = artifacts.find((a: any) => a.name === "agent-session" && !a.expired);
        if (!artifact) throw Error("agent-session artifact unavailable: " + record + "/actions");
        const sessionDir = await mkdtemp(join(tmpdir(), "agent-session-"));
        try {
          const response = await fetch(
            env.FORGEJO_URL + "/api/v1" + rp + `/actions/artifacts/${artifact.id}/zip`,
            {
              signal,
              headers: { Authorization: `token ${token}` },
            },
          );
          if (!response.ok) throw Error("Agent session download failed: " + response.status);
          const archive = join(sessionDir, "session.zip");
          await writeFile(archive, Buffer.from(await response.arrayBuffer()));
          const { stdout } = await promisify(execFile)("unzip", ["-p", archive, "agent-session.jsonl"], {
            signal, maxBuffer: 64 * 1024 * 1024,
          });
          transcript = transcriptFromSession(stdout);
        } finally {
          await rm(sessionDir, { recursive: true, force: true });
        }
        const messages = (transcript || "")
          .split("\n")
          .filter(Boolean)
          .map((line) => JSON.parse(line).message);
        const first = messages.find((m) => m?.role === "user");
        const input =
          typeof first?.content === "string"
            ? first.content
            : first?.content
                ?.filter((c: any) => c.type === "text")
                .map((c: any) => c.text)
                .join("");
        const calls = messages.flatMap((m) =>
          Array.isArray(m?.content)
            ? m.content.filter((c: any) => c.type === "toolCall")
            : [],
        );
        telemetry = {
          kind: "pi-cli",
          model,
          thinking,
          workflowStatus: run.status,
          artifactId: artifact.id,
          promptSha256:
            input === undefined
              ? null
              : createHash("sha256").update(input).digest("hex"),
          skillsRead: [
            ...new Set(
              calls
                .filter((c) => c.name === "read")
                .map(
                  (c) =>
                    c.arguments?.path?.match(
                      /skills\/([^/]+)\/SKILL\.md$/,
                    )?.[1],
                )
                .filter(Boolean),
            ),
          ],
          toolNames: calls.map((c) => c.name),
        };
        if (
          treatment.replay &&
          telemetry.promptSha256 !==
            createHash("sha256").update(prompt).digest("hex")
        )
          throw Error("Pi CLI did not receive the exact fixture prompt bytes");
        if (run.status !== "success")
          throw Error("Actions task failed: " + record + "/actions");
        let success = true;
        let testOutput = "";
        try {
          const result = await promisify(execFile)(
            "pnpm",
            [
              "exec",
              "vitest",
              "run",
              fixture + "/EVAL.ts",
              "--config",
              "vitest.config.ts",
            ],
            { env: { ...process.env, NATIVE_REPO: full }, timeout: 30000 },
          );
          testOutput = result.stdout;
        } catch (e) {
          success = false;
          testOutput = String((e as any).stdout || e);
        }
        const output = JSON.stringify({
          record,
          model,
          thinking,
          workflow: run.id,
          event: run.event,
          expectedSkill: skill,
          treatment: treatment.skills === false ? "baseline" : "skills",
          telemetry,
        });
        return {
          success,
          transcript,
          output,
          duration: Date.now() - started,
          testResult: { success, output: testOutput + "\n" + output },
        };
      } catch (e) {
        console.error("Scenario failed:", String(e));
        return {
          success: false,
          transcript,
          error: String(e),
          output: JSON.stringify({ record, telemetry }),
          duration: Date.now() - started,
          testResult: {
            success: false,
            output: String(e) + "\n" + JSON.stringify({ record, telemetry }),
          },
        };
      }
    },
  });
  return {
    agent: agentName,
    model: definition.defaultModel,
    evals: [
      "triage-issue-bug",
      "triage-issue-feature",
      "triage-issue-manual",
      "implement-pull-request",
      "review-pull-request-defect",
      "review-pull-request-clean",
      "review-pull-request-requested",
    ],
    runs: treatment.runs ?? 1,
    earlyExit: false,
    validation: "none",
    // Allow a full batch to queue on the local runner; Pi still has a 4-minute limit.
    timeout: 3660,
  };
}
