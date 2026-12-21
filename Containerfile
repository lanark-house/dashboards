# Builds the Next.js dashboard application as a standalone server
# image. The bootc host image does not contain the application; this
# image is what the cluster deployment runs.
FROM node:22-slim AS build

WORKDIR /app

# Copy package management files
COPY package.json pnpm-lock.yaml ./

# Install dependencies and build the Next.js application
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# The runner carries only the standalone server tree: the traced
# production server (server.js with its node_modules subset), the
# static assets, and the public directory, in the layout the
# standalone server expects.
FROM node:22-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs && \
    useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=build /app/public ./public
COPY --from=build --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=build --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

CMD ["node", "server.js"]
