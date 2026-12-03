/** Independent assertions against the native records left by the Actions job. */
import { test, expect } from "vitest";
import { api } from "../../scripts/grader.mjs";
test("review disposition belongs to the current PR revision", async () => {
  const pr = await api("/pulls/2");
  const reviews = await api("/pulls/2/reviews");
  expect(
    reviews.some(
      (r: any) => r.commit_id === pr.head.sha && r.state === "APPROVED",
    ),
  ).toBe(true);
});
