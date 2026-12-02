/** Exercise the real upstream parser, including verbatim content and truncated logs. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseTranscript } from "@vercel/agent-eval";
import {
  encodeTranscriptEvent,
  transcriptFromLogs,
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
