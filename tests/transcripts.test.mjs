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

test("CLI transport preserves multiline and Unicode text through the upstream parser", async () => {
  const { spawnSync } = await import("node:child_process");
  const event = {
    type: "message_end",
    message: {
      role: "user",
      content: "raw\nJSON \u2028 separator " + "x".repeat(16000),
    },
  };
  const result = spawnSync(process.execPath, ["scripts/transcripts.mjs"], {
    input: JSON.stringify(event) + "\n",
    encoding: "utf8",
  });
  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(transcriptFromLogs(result.stdout)), event);
  assert.ok(
    parseTranscript(transcriptFromLogs(result.stdout), "pi-coding-agent").events
      .length,
  );
});
test("CLI transport marks provider errors and empty output as failures", async () => {
  const { spawnSync } = await import("node:child_process");
  const event = {
    type: "message_end",
    message: {
      role: "assistant",
      content: [],
      stopReason: "error",
      errorMessage: "provider failed",
    },
  };
  for (const input of ["", JSON.stringify(event) + "\n"]) {
    const result = spawnSync(process.execPath, ["scripts/transcripts.mjs"], {
      input,
      encoding: "utf8",
    });
    assert.equal(result.status, 1);
  }
});

test("a recovered CLI provider retry is graded by its final response", async () => {
  const { spawnSync } = await import("node:child_process");
  const events = ["error", "stop"].map((stopReason) => ({
    type: "message_end",
    message: { role: "assistant", content: [], stopReason },
  }));
  const result = spawnSync(process.execPath, ["scripts/transcripts.mjs"], {
    input: events.map((e) => JSON.stringify(e)).join("\n"),
    encoding: "utf8",
  });
  assert.equal(result.status, 0);
  assert.equal(transcriptFromLogs(result.stdout).split("\n").length, 2);
});
