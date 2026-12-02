import type { ExperimentConfig } from '@vercel/agent-eval';
export default {
  "agent": "vercel-ai-gateway/pi-coding-agent",
  "evals": [
    "setup-conventions"
  ],
  "runs": 1,
  "earlyExit": false,
  "validation": "vitest",
  "timeout": 600,
  "copyFiles": "changed"
} satisfies ExperimentConfig;
