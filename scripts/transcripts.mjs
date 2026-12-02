/** Local eval: preserve transcript text as-is. Revisit credential handling before deployment.
 * Chunking keeps native Pi events intact in Actions logs.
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

/** Transport Pi CLI stdout into Actions logs; never starts or controls the agent.
 * JSONL is split only on LF so Unicode separators in message text survive.
 */
if (
  process.argv[1] &&
  import.meta.url ===
    (await import("node:url")).pathToFileURL(process.argv[1]).href
) {
  let pending = "",
    sequence = 0;
  process.stdin.setEncoding("utf8");
  const emit = (line) => {
    if (!line.trim()) return;
    const event = JSON.parse(line);
    if (event.type !== "message_end") return;
    for (const chunk of encodeTranscriptEvent(event, sequence++))
      console.log(chunk);
    const message = event.message;
    const content =
      typeof message.content === "string"
        ? message.content
        : JSON.stringify(message.content);
    console.log(`[Pi ${message.role}] ${content}`);
    if (message.role === "assistant") {
      process.exitCode = ["error", "aborted", "length"].includes(
        message.stopReason,
      )
        ? 1
        : 0;
      if (process.exitCode)
        console.error(message.errorMessage || message.stopReason);
    }
  };
  for await (const chunk of process.stdin) {
    pending += chunk;
    let newline;
    while ((newline = pending.indexOf("\n")) !== -1) {
      emit(pending.slice(0, newline));
      pending = pending.slice(newline + 1);
    }
  }
  if (pending) emit(pending);
  if (!sequence) process.exitCode = 1;
}
