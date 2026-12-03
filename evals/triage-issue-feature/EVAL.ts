/** Independent assertions against the native records left by the Actions job. */
import { test, expect } from "vitest";
import { api } from "../../scripts/grader.mjs";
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
