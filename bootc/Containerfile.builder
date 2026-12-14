# Builds the Next.js application for the bootc host image.
# CI builds this first, exports the standalone server tree assembled
# below as the app-dist/ build context directory, resets the build
# storage, and then builds bootc/Containerfile on its own: the kata
# build guest's memory cannot hold the builder, base and host layers
# in storage at the same time.
FROM node:22-slim

WORKDIR /app

# Copy package management files
COPY package.json pnpm-lock.yaml ./

# Install dependencies and build Next.js application
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# Assemble the standalone server tree the host image ships: the
# traced production server (server.js with its node_modules subset),
# with the static assets and the public directory copied into the
# layout the standalone server expects. The full node_modules tree
# never enters the host image.
RUN mkdir -p /app-dist/.next && \
    cp -a .next/standalone/. /app-dist/ && \
    cp -a .next/static /app-dist/.next/static && \
    cp -a public /app-dist/public
