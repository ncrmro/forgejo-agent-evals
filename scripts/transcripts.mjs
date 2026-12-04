/** Local eval: preserve transcript text as-is. Revisit credential handling before deployment.
 * Log chunking/recovery supports historical runs; new runs use native session artifacts.
 */
export function encodeTranscriptEvent(event, sequence) {
  const encoded = Buffer.from(JSON.stringify(event)).toString("base64");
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
  const notice = `RECOVERED ACTIONS LOG — ${source}\nPartial historical recovery. Original message boundaries and missing/redacted content are unavailable.`;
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

/** Adapt messages from a fresh native Pi session for the unmodified Vercel parser. */
export function transcriptFromSession(session) {
  const messages = session.split("\n").filter((line) => line.trim())
    .map((line) => JSON.parse(line))
    .filter((entry) => entry.type === "message" && entry.message)
    .map((entry) => JSON.stringify({ type: "message_end", message: entry.message }));
  if (!messages.length) throw Error("Agent session contains no messages");
  return messages.join("\n");
}
