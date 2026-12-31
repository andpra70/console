FROM oven/bun:1.3.8 AS build
WORKDIR /app
ENV CONSOLE_BASE_PATH=console
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY index.html vite.config.ts ./
COPY src/frontend ./src/frontend
COPY src/shared ./src/shared
COPY .env ./.env
# Trasferisce solo l'account autorizzato nel runtime Bun.
RUN grep -E '^CONSOLE_ALLOWED_(EMAIL|SUB)=' .env > /app/console.env
RUN bun run --bun build && bun install --production --frozen-lockfile

FROM docker:27-cli AS docker-cli

FROM node:24-bookworm-slim AS node-runtime

FROM ubuntu:24.04
RUN apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
        bash build-essential ca-certificates curl file git iproute2 iputils-ping jq less \
        nano openssh-client procps util-linux python3 python3-pip python3-venv rsync \
        tar unzip xz-utils zip \
    && rm -rf /var/lib/apt/lists/*
COPY --from=docker-cli /usr/local/bin/docker /usr/local/bin/docker
COPY --from=build /usr/local/bin/bun /usr/local/bin/bun
COPY --from=node-runtime /usr/local/bin/node /usr/local/bin/node
COPY --from=node-runtime /usr/local/lib/node_modules/ /usr/local/lib/node_modules/
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm \
    && ln -s ../lib/node_modules/npm/bin/npx-cli.js /usr/local/bin/npx
WORKDIR /app
COPY --from=build /app/console.env ./.env
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules ./node_modules
COPY src/backend ./src/backend
COPY src/shared ./src/shared
ENV CONSOLE_BIND=0.0.0.0 CONSOLE_PORT=8092 CONSOLE_DATA_DIR=/data CONSOLE_PUBLIC_DIR=/public-files HOME=/tmp
USER 65534:1000
EXPOSE 8092
CMD ["bun", "src/backend/index.ts"]
