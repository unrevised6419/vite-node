# --- build stage: full monorepo + vite (build-time only) ---
FROM node:24-slim AS build
WORKDIR /repo
RUN corepack enable
COPY . .
RUN pnpm install --frozen-lockfile && pnpm build

# --- runtime stage: node:24-alpine ---
# Runs the self-contained bundle. No node_modules, no vite.
FROM node:24-alpine AS runtime
WORKDIR /app
COPY --from=build /repo/packages/server/dist/server.js ./server.js
ENV PORT=8080
EXPOSE 8080
CMD ["node", "server.js"]
