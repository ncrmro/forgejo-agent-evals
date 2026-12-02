/** Frozen raw-event comparison: only repository skill installation differs. */
import { experiment } from "../scripts/experiment.js";
export default experiment("luna-baseline", "OPENAI", "off", {
  skills: false,
  replay: true,
  runs: 3,
});
