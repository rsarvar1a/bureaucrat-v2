FROM oven/bun:1
WORKDIR /app

COPY package.json bun.lock ./
# The grimoire, Feynmann and what they share are workspaces: the lockfile names them, so their manifests must be there to install by.
COPY frontend/grimoire/package.json frontend/grimoire/
COPY frontend/feynmann/package.json frontend/feynmann/
COPY frontend/shared/package.json frontend/shared/
RUN bun install --frozen-lockfile
COPY . .

CMD ["bun", "run", "docker"]
