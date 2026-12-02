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
import { skills } from "./events.mjs";
import { readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
const root = new URL("../", import.meta.url);
/** Register one provider/thinking treatment. Fixtures own acceptance assertions. */
export function experiment(
  name: string,
  prefix: string,
  thinking: string,
): ExperimentConfig {
  const definition = {
    name,
    displayName: `Forgejo Actions / ${name}`,
    defaultModel:
      process.env[prefix + "_MODEL"] || prefix + "_MODEL (configure)",
    o11yAgentName: "pi",
    runnerPath: "scripts/agent.mjs",
    getApiKeyEnvVar: () => prefix + "_API_KEY",
    install: () => [],
    configFiles: () => [],
    authEnv: () => ({}),
  } satisfies Agent["definition"];
  registerAgent({
    name,
    displayName: definition.displayName,
    definition,
    getDefaultModel: () => definition.defaultModel,
    getApiKeyEnvVar: definition.getApiKeyEnvVar,
    async run(fixture, options) {
      const started = Date.now();
      const repo = `eval-${randomUUID()}`;
      let record = "";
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
          AbortSignal.timeout(300000),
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
        if (
          readFileSync(fixture + "/PROMPT.md", "utf8").trim() !==
          `/skill:${skill}`
        )
          throw Error(
            "Eval prompt must invoke the event-selected repository skill",
          );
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
        await put("index.html", d.source);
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
        for (const [n, v] of Object.entries({
          MODEL: model,
          MODEL_API:
            env[prefix + "_API"] ||
            (prefix.startsWith("OPENAI")
              ? "openai-responses"
              : "openai-completions"),
          MODEL_BASE_URL: url,
          MODEL_API_KEY: key,
          FOUNDRY_TOKEN: token,
          FOUNDRY_REVIEW_TOKEN: reviewToken,
          THINKING: thinking,
          REASONING_SUPPORTED: env[prefix + "_REASONING_SUPPORTED"] || "false",
        }))
          await api(rp + "/actions/secrets/" + n, { data: v }, "PUT");
        for (const name of Object.values(skills))
          await put(
            `.agents/skills/${name}/SKILL.md`,
            readFileSync(
              new URL(`.agents/skills/${name}/SKILL.md`, root),
              "utf8",
            ),
          );
        const workflow = readFileSync(
          new URL("workflows/agent.yaml", root),
          "utf8",
        )
          .replaceAll("__RUNNER_LABEL__", env.FORGEJO_RUNNER_LABEL || "foundry")
          .replaceAll(
            "__IMAGE__",
            env.FOUNDRY_IMAGE || "foundry-template:local",
          )
          .replaceAll(
            "__FORGEJO_URL__",
            env.FORGEJO_ACTIONS_URL || env.FORGEJO_URL!,
          )
          .replaceAll("__REPO__", full);
        await put(".forgejo/workflows/agent.yaml", workflow);
        // Trigger real native events after the workflow and skills are installed.
        if (d.trigger === "workflow_dispatch") {
          await api(rp + "/actions/workflows/agent.yaml/dispatches", {
            ref: "main",
            inputs: { skill, number: String(issue.number) },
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
        for (;;) {
          signal.throwIfAborted();
          run = (await api(rp + "/actions/runs")).workflow_runs?.find(
            (r: any) =>
              d.trigger === "workflow_dispatch"
                ? ["", "workflow_dispatch"].includes(r.event)
                : r.event === (d.kind === "review" ? "pull_request" : "issues"),
          );
          if (run && ["success", "failure", "cancelled"].includes(run.status))
            break;
          await sleep(1500, undefined, { signal });
        }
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
          skill,
        });
        return {
          success,
          output,
          duration: Date.now() - started,
          testResult: { success, output: testOutput + "\n" + output },
        };
      } catch (e) {
        console.error("Scenario failed:", String(e));
        return {
          success: false,
          error: String(e),
          output: record,
          duration: Date.now() - started,
          testResult: { success: false, output: String(e) },
        };
      }
    },
  });
  return {
    agent: name,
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
    runs: 1,
    earlyExit: false,
    validation: "none",
    timeout: 330,
  };
}
