/** Frozen raw-event comparison: only repository skill installation differs. */
import { experiment } from "../scripts/experiment.js";
export default experiment("spark-baseline", "SPARK", "off", {
  skills: false,
  replay: true,
  runs: 3,
});
