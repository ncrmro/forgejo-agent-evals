/** Restore missing transcript files from native Actions logs. Run with the
 * matching Forgejo token, API URL and public origin in the environment. Existing
 * transcripts and grading outcomes are preserved. Unrecoverable runs are listed.
 */
import { readdir, readFile, writeFile, access } from "node:fs/promises";
import { join } from "node:path";
import { parseTranscript } from "@vercel/agent-eval";
import { createForgejo, forgejoToken } from "./forgejo.mjs";
import { transcriptFromLogs } from "./transcripts.mjs";
const api = createForgejo({
  baseUrl: process.env.FORGEJO_URL + "/api/v1",
  token: forgejoToken(),
});
const origin = process.env.FORGEJO_PUBLIC_URL;
if (!origin)
  throw Error("FORGEJO_PUBLIC_URL must identify the source instance");
const cache = new Map();
const report = { recovered: [], unavailable: [], skipped: 0 };
async function* results(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* results(path);
    else if (entry.name === "result.json") yield path;
  }
}
for await (const file of results("results")) {
  const dir = file.slice(0, -"/result.json".length);
  try {
    await access(join(dir, "transcript.json"));
    report.skipped++;
    continue;
  } catch {}
  let meta;
  try {
    meta = JSON.parse(
      (await readFile(join(dir, "outputs/eval.txt"), "utf8"))
        .trim()
        .split("\n")
        .at(-1),
    );
  } catch {
    report.unavailable.push({ dir, reason: "No native record reference" });
    continue;
  }
  if (!meta.record?.startsWith(origin + "/")) continue;
  try {
    const repo = new URL(meta.record).pathname;
    const key = repo + ":" + (meta.workflow || "initial");
    let raw = cache.get(key);
    if (!raw) {
      const prefix = "/repos" + repo + "/actions";
      const runs = (await api(prefix + "/runs")).workflow_runs || [];
      // Earliest run is the seeded scenario. Later automatic PR reviews must not
      // be mistaken for the implementation run when old metadata lacks an ID.
      const run = meta.workflow
        ? runs.find((r) => r.id === meta.workflow)
        : runs.sort((a, b) => a.id - b.id)[0];
      if (!run) throw Error("Native workflow run not retained");
      const jobs = await api(prefix + `/runs/${run.id}/jobs`);
      const transcripts = [];
      for (const job of jobs) {
        const response = await fetch(
          process.env.FORGEJO_URL + "/api/v1" + prefix + `/jobs/${job.id}/logs`,
          { headers: { Authorization: "token " + forgejoToken() } },
        );
        if (!response.ok)
          throw Error("Job log unavailable: " + response.status);
        const log = await response.text();
        if (!log.trim()) throw Error("Job log is empty");
        transcripts.push(transcriptFromLogs(log, meta.record + "/actions"));
      }
      if (!transcripts.length) throw Error("No job logs retained");
      raw = transcripts.join("\n");
      cache.set(key, raw);
    }
    const result = JSON.parse(await readFile(file, "utf8"));
    const parsed = parseTranscript(raw, "pi-coding-agent", result.model);
    if (!parsed.events.length)
      throw Error("Recovered transcript has no visible events");
    await writeFile(join(dir, "transcript-raw.jsonl"), raw);
    await writeFile(
      join(dir, "transcript.json"),
      JSON.stringify(parsed, null, 2),
    );
    await writeFile(
      file,
      JSON.stringify(
        {
          ...result,
          transcriptPath: "./transcript.json",
          transcriptRawPath: "./transcript-raw.jsonl",
          o11y: parsed.summary,
        },
        null,
        2,
      ),
    );
    report.recovered.push(dir);
  } catch (error) {
    report.unavailable.push({ dir, reason: String(error) });
  }
}
console.log(JSON.stringify(report, null, 2));
