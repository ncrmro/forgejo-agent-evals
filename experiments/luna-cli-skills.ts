/** Normal Pi CLI; only skill installation differs within each model pair. */
import { experiment } from "../scripts/experiment.js";
export default experiment("luna-cli-skills", "OPENAI", "off", {
  skills: true,
  replay: true,
  runs: 3,
});
