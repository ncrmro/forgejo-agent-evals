/**
 * Eval-container entry point: initialize the local Forgejo account, organization
 * and Actions runner, then serve the results UI. Persists credentials and runner
 * registration under /state; repeated starts reuse that state. Requires the
 * Compose project name, Forgejo URL and access to the container-engine socket.
 */
import http from "node:http";
import { spawn } from "node:child_process";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
const dir = "/state";
await mkdir(dir, { recursive: true });
const e = process.env,
  base = e.FORGEJO_URL;
/** Read persisted initialization state; missing files have no value. */
async function saved(name) {
  try {
    return (await readFile(`${dir}/${name}`, "utf8")).trim();
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}
/** Call the local container engine to locate Forgejo and execute its admin CLI. */
async function docker(path, body) {
  return new Promise((resolve, reject) => {
    const req = http.request(
      {
        socketPath: "/var/run/docker.sock",
        path,
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json" },
      },
      (r) => {
        let chunks = [];
        r.on("data", (b) => chunks.push(b));
        r.on("end", () => {
          const b = Buffer.concat(chunks);
          if (r.statusCode >= 300)
            return reject(Error(`Container API ${path}: ${r.statusCode}`));
          resolve(b);
        });
      },
    );
    req.on("error", reject);
    req.end(body ? JSON.stringify(body) : undefined);
  });
}
const containers = JSON.parse((await docker("/containers/json")).toString());
const container = containers.find(
  (c) =>
    c.Labels?.["com.docker.compose.project"] === e.COMPOSE_PROJECT_NAME &&
    c.Labels?.["com.docker.compose.service"] === "forgejo",
);
if (!container) throw Error("Compose Forgejo container not found");
/** Execute Forgejo's admin CLI and decode the engine's multiplexed output. */
async function cli(args) {
  const { Id } = JSON.parse(
    (
      await docker(`/containers/${container.Id}/exec`, {
        User: "git",
        AttachStdout: true,
        AttachStderr: true,
        Cmd: ["forgejo", ...args],
      })
    ).toString(),
  );
  const raw = await docker(`/exec/${Id}/start`, { Detach: false, Tty: false });
  let out = "";
  for (let i = 0; i + 8 <= raw.length; ) {
    const n = raw.readUInt32BE(i + 4);
    out += raw.subarray(i + 8, i + 8 + n).toString();
    i += 8 + n;
  }
  const status = JSON.parse((await docker(`/exec/${Id}/json`)).toString());
  if (status.ExitCode !== 0)
    throw Error("Forgejo initialization command failed");
  return out;
}
for (let n = 0; ; n++) {
  try {
    if ((await fetch(base + "/api/healthz")).ok) break;
  } catch {}
  if (n > 90) throw Error("Forgejo startup timed out");
  await sleep(1000);
}
let password = await saved("password");
if (!password) {
  password = randomBytes(24).toString("hex");
  await writeFile(dir + "/password", password, { mode: 0o600 });
}
if ((await fetch(base + "/api/v1/users/foundry")).status === 404)
  await cli([
    "admin",
    "user",
    "create",
    "--username",
    "foundry",
    "--password",
    password,
    "--email",
    "foundry@example.test",
    "--admin",
    "--must-change-password=false",
  ]);
let token = await saved("token");
if (!token) {
  const r = await fetch(base + "/api/v1/users/foundry/tokens", {
    method: "POST",
    headers: {
      Authorization:
        "Basic " + Buffer.from("foundry:" + password).toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ name: "eval-container", scopes: ["all"] }),
  });
  if (!r.ok) throw Error("Token initialization failed");
  token = (await r.json()).sha1;
  await writeFile(dir + "/token", token, { mode: 0o600 });
}
const headers = {
  Authorization: "token " + token,
  "Content-Type": "application/json",
};
if (
  (await fetch(base + "/api/v1/orgs/" + e.FORGEJO_ORG, { headers })).status ===
  404
) {
  const r = await fetch(base + "/api/v1/orgs", {
    method: "POST",
    headers,
    body: JSON.stringify({ username: e.FORGEJO_ORG, visibility: "private" }),
  });
  if (!r.ok) throw Error("Organization initialization failed");
}
// Keep the registration, but refresh image/network settings on every startup.
const previousRunner = await saved("runner.yaml");
let uuid = previousRunner?.match(/^      uuid: (.+)$/m)?.[1];
let secret = previousRunner?.match(/^      token: (.+)$/m)?.[1];
if (previousRunner && (!uuid || !secret))
  throw Error("Persisted runner configuration is missing its registration");
if (!previousRunner) {
  secret = randomBytes(20).toString("hex");
  const out = await cli([
    "forgejo-cli",
    "actions",
    "register",
    "--name",
    "template-runner",
    "--scope",
    e.FORGEJO_ORG,
    "--secret",
    secret,
  ]);
  uuid = out.match(/[0-9a-f]{8}-[0-9a-f-]{27,}/)?.[0];
  if (!uuid) throw Error("Runner registration returned no UUID");
}
await writeFile(
  dir + "/runner.yaml",
  `log:\n  level: info\nrunner:\n  capacity: 2\n  timeout: 10m\n  labels:\n    - 'foundry:docker://${e.FOUNDRY_IMAGE || "foundry-template:local"}'\ncontainer:\n  network: ${e.COMPOSE_PROJECT_NAME}_default\n  docker_host: unix:///var/run/docker.sock\nserver:\n  connections:\n    forgejo:\n      url: ${base}\n      uuid: ${uuid}\n      token: ${secret}\n`,
  { mode: 0o600 },
);
console.log("Forgejo account, organization and runner initialized.");
const child = spawn(
  "pnpm",
  [
    "exec",
    "agent-eval-playground",
    "--port",
    "3000",
    "--results-dir",
    "/app/results",
    "--evals-dir",
    "/app/evals",
    "--watch",
  ],
  {
    stdio: "inherit",
    env: { ...process.env, HOST: "0.0.0.0", HOSTNAME: "0.0.0.0" },
  },
);
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => child.kill(s));
child.on("exit", (code) => process.exit(code ?? 1));
