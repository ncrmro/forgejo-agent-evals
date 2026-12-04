FROM docker.io/library/node:22-bookworm
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends jq unzip && rm -rf /var/lib/apt/lists/*
RUN corepack enable && corepack prepare pnpm@10.24.0 --activate
COPY package.json pnpm-lock.yaml .npmrc ./
RUN pnpm install --frozen-lockfile --ignore-scripts
COPY . .
CMD ["node", "scripts/start.mjs"]
