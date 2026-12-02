/** Bridge Pi message events and retained Actions logs to agent-eval's public Pi
 * transcript parser. No viewer patches. Chunked base64 survives runner line
 * limits and secret masking; credentials are redacted before encoding.
 */
export function encodeTranscriptEvent(event, sequence, secrets = []) {
  let json = JSON.stringify(event);
  for (const secret of secrets.filter(Boolean))
    json = json.split(secret).join("[REDACTED]");
  const encoded = Buffer.from(json).toString("base64");
  const chunks = encoded.match(/.{1,4096}/g) || [];
  return chunks.map(
    (chunk, i) =>
      `PI_TRANSCRIPT ${sequence} ${i + 1} ${chunks.length} ${chunk}`,
  );
}

/** Return native JSONL when every emitted chunk is present. Legacy/truncated
 * logs are preserved verbatim with an explicit recovery notice, never invented
 * model messages or fabricated tool results.
 */
export function transcriptFromLogs(log, source = "Forgejo Actions") {
  const groups = new Map();
  for (const match of log.matchAll(
    /PI_TRANSCRIPT (\d+) (\d+) (\d+) ([A-Za-z0-9+/=]+)/g,
  )) {
    const [, seq, part, count, data] = match;
    if (!groups.has(seq))
      groups.set(seq, { count: Number(count), parts: new Map() });
    groups.get(seq).parts.set(Number(part), data);
  }
  const lines = [];
  let incomplete = false;
  for (const [, group] of [...groups].sort(
    (a, b) => Number(a[0]) - Number(b[0]),
  )) {
    try {
      if (group.parts.size !== group.count) throw Error("Missing chunk");
      const encoded = Array.from({ length: group.count }, (_, i) =>
        group.parts.get(i + 1),
      ).join("");
      const json = Buffer.from(encoded, "base64").toString("utf8");
      const event = JSON.parse(json);
      if (event.type !== "message_end" || !event.message)
        throw Error("Invalid message event");
      lines.push(json);
    } catch {
      incomplete = true;
    }
  }
  if (lines.length && !incomplete) return lines.join("\n");
  const message = (role, text) =>
    JSON.stringify({
      type: "message_end",
      message: { role, content: [{ type: "text", text }] },
    });
  const notice = `RECOVERED ACTIONS LOG — ${source}\nThis is a partial historical recovery, not a complete original Pi transcript. Original message boundaries, usage and missing/redacted content cannot be reconstructed. The log below is retained evidence, not a new agent response.`;
  const retained = log
    .split("\n")
    .filter((line) => !/PI_TRANSCRIPT |PI_EVIDENCE |EVENT_INPUT /.test(line))
    .join("\n");
  return [
    message("user", notice),
    ...lines,
    message(
      "assistant",
      `Retained Actions log:\n${retained || "(No log text was available.)"}`,
    ),
  ].join("\n");
}
