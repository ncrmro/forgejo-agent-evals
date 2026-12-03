/** Forgejo client scoped to the completed run being graded. */
import "dotenv/config";
import { createForgejo, forgejoToken } from "./forgejo.mjs";
if (!process.env.NATIVE_REPO)
  throw Error("NATIVE_REPO must identify a completed Actions run");
export const api = createForgejo({
  baseUrl: `${process.env.FORGEJO_URL}/api/v1/repos/${process.env.NATIVE_REPO}`,
  token: forgejoToken(),
});
