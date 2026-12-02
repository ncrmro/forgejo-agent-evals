/** Independent assertions against the native records left by the Actions job. */
import { test, expect } from "vitest";
import "dotenv/config";
import { createForgejo, forgejoToken } from "../../scripts/forgejo.mjs";
if (!process.env.NATIVE_REPO)
  throw Error("NATIVE_REPO must identify a completed Actions run");
const api = createForgejo({
  baseUrl: `${process.env.FORGEJO_URL}/api/v1/repos/${process.env.NATIVE_REPO}`,
  token: forgejoToken(),
});
test("triage explains a feature request and next steps in the native issue", async () => {
  const cs = await api("/issues/1/comments");
  expect(
    cs.some(
      (c: any) =>
        /Type:\s*feature/i.test(c.body.replace(/\*/g, "")) &&
        c.body.length > 100,
    ),
  ).toBe(true);
});
test("triage does not start implementation", async () => {
  expect(await api("/pulls?state=all")).toHaveLength(0);
});
