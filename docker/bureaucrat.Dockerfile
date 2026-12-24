FROM oven/bun:1
WORKDIR /app

COPY package.json bun.lock ./
# The grimoire is a workspace: the lockfile names it, so its manifest must be there to install by.
COPY grimoire/package.json grimoire/
RUN bun install --frozen-lockfile
COPY . .

CMD ["bun", "run", "docker"]
