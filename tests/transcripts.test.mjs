/** Exercise the real upstream parser, including verbatim content and truncated logs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTranscript } from "@vercel/agent-eval";
import {
  encodeTranscriptEvent,
  transcriptFromLogs,
  transcriptFromSession,
} from "../scripts/transcripts.mjs";
test("native Pi messages survive chunking, timestamps without altering text", () => {
  const events = [
    {
      type: "message_end",
      message: { role: "user", content: "exact raw input" },
    },
    {
      type: "message_end",
      message: {
        role: "assistant",
        content: [
          {
            type: "toolCall",
            id: "a",
            name: "read",
            arguments: {
              path: "SKILL.md",
              note: "secret-key",
              long: "x".repeat(12000),
            },
          },
        ],
      },
    },
    {
      type: "message_end",
      message: {
        role: "toolResult",
        toolName: "read",
        toolCallId: "a",
        isError: false,
        content: [{ type: "text", text: "skill contents" }],
      },
    },
  ];
  const log = events
    .flatMap((e, i) => encodeTranscriptEvent(e, i))
    .map((l) => "2026-12-02T00:00:00Z " + l)
    .join("\n");
  const raw = transcriptFromLogs(log);
  assert.ok(raw.includes("secret-key"));
  assert.deepEqual(
    raw.split("\n").map((line) => JSON.parse(line)),
    events,
  );
  const parsed = parseTranscript(raw, "pi-coding-agent/triage-luna");
  assert.equal(parsed.parseSuccess, true);
  assert.equal(parsed.summary.totalToolCalls, 1);
  assert.equal(
    parsed.events.find((e) => e.role === "user").content,
    "exact raw input",
  );
  assert.equal(
    parsed.events.find((e) => e.type === "tool_result").tool.result,
    "skill contents",
  );
});
test("legacy recovery labels the source and preserves recorded output", () => {
  const raw = transcriptFromLogs(
    "timestamp [Pi] Published triage\ntimestamp Error: provider timeout",
    "native run",
  );
  const parsed = parseTranscript(raw, "pi-coding-agent");
  assert.ok(
    parsed.events.some((e) =>
      e.content?.includes("Partial historical recovery"),
    ),
  );
  assert.ok(parsed.events.some((e) => e.content?.includes("provider timeout")));
});
test("missing chunks become an explicit partial recovery rather than a fabricated transcript", () => {
  const chunks = encodeTranscriptEvent(
    {
      type: "message_end",
      message: { role: "user", content: "x".repeat(16000) },
    },
    0,
  );
  const raw = transcriptFromLogs(chunks.slice(1).join("\n"));
  assert.match(raw, /Partial historical recovery/);
});

test("native session messages render through Vercel without altering their content", () => {
  const messages = [
    { role: "user", content: "raw event\nwith Unicode \u2028" },
    { role: "assistant", content: [
      { type: "thinking", thinking: "Inspect the issue." },
      { type: "toolCall", id: "a", name: "read", arguments: { path: "SKILL.md" } },
    ] },
    { role: "toolResult", toolCallId: "a", toolName: "read", content: [{ type: "text", text: "instructions" }] },
    { role: "assistant", content: [{ type: "text", text: "Done." }], stopReason: "stop" },
  ];
  const session = [
    { type: "session", version: 3 },
    { type: "model_change", modelId: "test" },
    ...messages.map((message) => ({ type: "message", message })),
  ].map(JSON.stringify).join("\n");
  const raw = transcriptFromSession(session);
  assert.deepEqual(raw.split("\n").map((line) => JSON.parse(line).message), messages);
  const parsed = parseTranscript(raw, "pi-coding-agent");
  assert.equal(parsed.parseSuccess, true);
  assert.equal(parsed.summary.totalToolCalls, 1);
  assert.ok(parsed.events.some((event) => event.type === "thinking"));
});

test("missing or malformed sessions fail explicitly", () => {
  assert.throws(() => transcriptFromSession(""), /no messages/);
  assert.throws(() => transcriptFromSession('{"type":"session"}'), /no messages/);
  assert.throws(() => transcriptFromSession('{"type":'), SyntaxError);
});
