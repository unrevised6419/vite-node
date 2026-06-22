# --- build stage: full monorepo + vite/esbuild (build-time only) ---
FROM node:24-slim AS build
WORKDIR /repo
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm build
# Produce a self-contained deploy dir: apps/server/dist + prod node_modules
# (only @poc/core, compiled to JS — no vite, no dev deps).
RUN pnpm --filter=@poc/server deploy --prod --legacy /prod

# --- runtime stage: node + the deployed app ---
FROM node:24-alpine AS runtime
WORKDIR /app
COPY --from=build /prod/dist ./dist
COPY --from=build /prod/node_modules ./node_modules
COPY --from=build /prod/package.json ./package.json
ENV PORT=8080
EXPOSE 8080
CMD ["node", "dist/server.js"]
