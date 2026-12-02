/** Routing contracts: no model/provider required; prevent accidental repair loops. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { routeEvent } from "../scripts/events.mjs";
test("new issues route to triage regardless of bug/feature wording", () => {
  for (const body of ["Bug: negative totals", "Feature: add reset"])
    assert.equal(
      routeEvent("issues", { action: "opened", issue: { number: 1, body } })
        .skill,
      "triage-issue",
    );
});
test("implementation requires the implement label, not positive comments or unrelated labels", () => {
  assert.equal(
    routeEvent("issues", {
      action: "labeled",
      label: { name: "implement" },
      issue: { number: 1 },
    }).skill,
    "implement-pull-request",
  );
  assert.equal(
    routeEvent("issues", {
      action: "unlabeled",
      label: { name: "implement" },
      issue: { number: 1 },
    }),
    null,
  );
  assert.equal(
    routeEvent("issues", {
      action: "labeled",
      label: { name: "bug" },
      issue: { number: 1 },
    }),
    null,
  );
  assert.equal(
    routeEvent("issue_comment", {
      action: "created",
      issue: { number: 1 },
      comment: { body: "Looks good" },
    }),
    null,
  );
});
test("PR opens, pushes and explicit review requests select review, never implementation", () => {
  for (const action of [
    "opened",
    "synchronize",
    "synchronized",
    "review_requested",
  ])
    assert.equal(
      routeEvent("pull_request_target", { action, pull_request: { number: 2 } })
        .skill,
      "review-pull-request",
    );
});
test("manual dispatch uses the same skills and rejects unknown skills and invalid targets", () => {
  for (const skill of [
    "triage-issue",
    "implement-pull-request",
    "review-pull-request",
  ])
    assert.equal(
      routeEvent("workflow_dispatch", { inputs: { skill, number: "2" } }).skill,
      skill,
    );
  assert.throws(() =>
    routeEvent("workflow_dispatch", {
      inputs: { skill: "shell", number: "1" },
    }),
  );
  assert.throws(() =>
    routeEvent("workflow_dispatch", {
      inputs: { skill: "triage-issue", number: "-1" },
    }),
  );
});
