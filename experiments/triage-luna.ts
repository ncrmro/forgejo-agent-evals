/** Provider and thinking treatment applied to the shared task fixtures. */
import { experiment } from "../scripts/experiment.js";
export default {
  ...experiment("triage-luna", "OPENAI", "off"),
  evals: ["triage-issue-bug"],
};
