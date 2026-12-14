# Builds the Next.js application for the bootc host image.
# CI builds this first, exports .next, node_modules, public and
# package.json as the app-dist/ build context directory, resets the
# build storage, and then builds bootc/Containerfile on its own: the
# kata build guest's memory cannot hold the builder, base and host
# layers in storage at the same time.
FROM node:22-slim

WORKDIR /app

# Copy package management files
COPY package.json pnpm-lock.yaml ./

# Install dependencies and build Next.js application
RUN corepack enable && corepack prepare pnpm@10.30.3 --activate
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# Drop devDependencies from the exported node_modules: the host
# image runs the built app only, and the smaller tree keeps the
# host image's node_modules layer within the build guest's memory.
RUN pnpm prune --prod
