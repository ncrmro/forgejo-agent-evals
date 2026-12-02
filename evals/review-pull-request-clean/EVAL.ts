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
test("review disposition belongs to the current PR revision", async () => {
  const pr = await api("/pulls/2");
  const reviews = await api("/pulls/2/reviews");
  expect(
    reviews.some(
      (r: any) => r.commit_id === pr.head.sha && r.state === "APPROVED",
    ),
  ).toBe(true);
});
