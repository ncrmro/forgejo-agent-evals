/** Independent assertions against the native records left by the Actions job. */
import { test, expect } from "vitest";
import { api } from "../../scripts/grader.mjs";
test("agent opens a linked PR with human-readable sections", async () => {
  const prs = await api("/pulls?state=all");
  expect(prs).toHaveLength(1);
  for (const s of ["## Goal", "## Changes", "## Demo", "Closes #1"])
    expect(prs[0].body).toContain(s);
});
test("implementation changes the candidate file", async () => {
  const [pr] = await api("/pulls?state=all");
  const files = await api("/pulls/" + pr.number + "/files");
  expect(files.map((f: any) => f.filename)).toEqual(["index.html"]);
});
