/** Gate eligible events and identify their native record and permitted operation.
 * Does not select or invoke a skill.
 * No model calls or writes. Unknown events and unrelated labels are ignored.
 */
export const skills = {
  triage: "triage-issue",
  implement: "implement-pull-request",
  review: "review-pull-request",
};
export function routeEvent(name, event) {
  let mode, number;
  if (name === "workflow_dispatch") {
    mode = event.inputs?.operation;
    if (!["triage", "implement", "review"].includes(mode))
      throw Error("Select a supported operation");
    number = Number(event.inputs?.number);
  } else if (name === "issues" && !event.issue?.pull_request) {
    number = event.issue?.number;
    if (["opened", "reopened"].includes(event.action)) mode = "triage";
    if (
      ["labeled", "label_updated"].includes(event.action) &&
      event.label?.name === "implement"
    )
      mode = "implement";
  } else if (
    ["pull_request", "pull_request_target"].includes(name) &&
    [
      "opened",
      "reopened",
      "synchronize",
      "synchronized",
      "review_requested",
    ].includes(event.action)
  ) {
    mode = "review";
    number = event.pull_request?.number ?? event.number;
  }
  if (!mode) return null;
  if (!Number.isSafeInteger(number) || number < 1)
    throw Error("A positive issue/PR number is required");
  return { mode, number };
}
