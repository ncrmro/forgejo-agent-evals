/** Routing contracts: no model/provider required; prevent accidental repair loops. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { routeEvent } from "../scripts/events.mjs";
test("new issues route to triage regardless of bug/feature wording", () => {
  for (const body of ["Bug: negative totals", "Feature: add reset"])
    assert.equal(
      routeEvent("issues", { action: "opened", issue: { number: 1, body } })
        .mode,
      "triage",
    );
});
test("implementation requires the implement label, not positive comments or unrelated labels", () => {
  assert.equal(
    routeEvent("issues", {
      action: "labeled",
      label: { name: "implement" },
      issue: { number: 1 },
    }).mode,
    "implement",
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
        .mode,
      "review",
    );
});
test("manual dispatch accepts operations and rejects unknown operations and invalid targets", () => {
  for (const operation of ["triage", "implement", "review"])
    assert.equal(
      routeEvent("workflow_dispatch", { inputs: { operation, number: "2" } })
        .mode,
      operation,
    );
  assert.throws(() =>
    routeEvent("workflow_dispatch", {
      inputs: { operation: "shell", number: "1" },
    }),
  );
  assert.throws(() =>
    routeEvent("workflow_dispatch", {
      inputs: { operation: "triage", number: "-1" },
    }),
  );
});
