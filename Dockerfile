FROM node:26-bookworm-slim AS build
WORKDIR /app

# Reuse installed dependencies when only app code changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json ./
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
COPY packages/schemas/package.json packages/schemas/

RUN npm install --global "$(node -p 'require("./package.json").packageManager')" \
    && pnpm install --frozen-lockfile

COPY apps/ apps/
COPY packages/ packages/
RUN pnpm build

# The server bundle and web files run with Node alone.
FROM node:26-bookworm-slim
WORKDIR /app

COPY --from=build /app/dist ./dist

ENV NODE_ENV=production HOST=0.0.0.0
EXPOSE 3001

RUN mkdir /app/data && chown node:node /app/data
USER node
CMD ["node", "dist/server.mjs"]
