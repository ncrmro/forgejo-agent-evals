/**
 * Shared Forgejo HTTP client. Handles empty successful responses, authentication
 * and request cancellation. Does not log tokens or response bodies, mutate global
 * environment variables, initialize services, or decide evaluation outcomes.
 */
import { readFileSync } from "node:fs";
/** Load the token from initialization's private file or the Actions environment. */
export function forgejoToken(env = process.env) {
  const token = env.FORGEJO_TOKEN_FILE
    ? readFileSync(env.FORGEJO_TOKEN_FILE, "utf8").trim()
    : env.FORGEJO_TOKEN;
  if (!token) throw Error("Forgejo token is not configured");
  return token;
}
/**
 * Create a JSON API client; baseUrl may be instance-wide or repository-scoped.
 * @param {{baseUrl: string, token: string, signal?: AbortSignal}} options
 */
export function createForgejo({ baseUrl, token, signal = undefined }) {
  /** @param {string} path @param {unknown} [data] @param {string} [method] */
  return async function api(
    path,
    data = undefined,
    method = data === undefined ? "GET" : "POST",
  ) {
    const response = await fetch(baseUrl + path, {
      method,
      signal,
      headers: {
        Authorization: "token " + token,
        "Content-Type": "application/json",
      },
      body: data === undefined ? undefined : JSON.stringify(data),
    });
    if (!response.ok)
      throw Error(`Forgejo ${method} ${path}: ${response.status}`);
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  };
}
