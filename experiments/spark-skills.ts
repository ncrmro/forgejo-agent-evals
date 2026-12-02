/** Frozen raw-event comparison: only repository skill installation differs. */
import { experiment } from "../scripts/experiment.js";
export default experiment("spark-skills", "SPARK", "off", {
  skills: true,
  replay: true,
  runs: 3,
});
