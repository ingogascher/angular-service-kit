# syntax=docker/dockerfile:1
# Dev-Container des Kit-Repos (Makefile `dev-up`): Node, die Werkzeuge des Gates und die Pakete aus package-lock.json;
# die Quellen kommen per Bind-Mount. Das Kit ist eine Bibliothek — es gibt kein ausgeliefertes Image. Binärdateien mit
# Prüfsumme.
FROM node:26.15.1-trixie-slim AS dev
# Jede Stufe aus einem fremden Image aktualisiert zuerst alle Systempakete, nicht erst mit dem nächsten Basis-Image.
RUN DEBIAN_FRONTEND=noninteractive apt-get update \
    && DEBIAN_FRONTEND=noninteractive apt-get upgrade -y \
    && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends ca-certificates curl git \
    && rm -rf /var/lib/apt/lists/*
ARG HADOLINT_VERSION=2.17.0
ARG HADOLINT_SHA256=f6b18723466c74b16396a3d9a7018a7822592978a7246ddb6f4e2de1357706b3
ARG GITLEAKS_VERSION=8.30.1
ARG GITLEAKS_SHA256=551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb
SHELL ["/bin/bash", "-o", "pipefail", "-c"]
RUN curl -fsSL -o /usr/local/bin/hadolint \
        "https://github.com/hadolint/hadolint/releases/download/v${HADOLINT_VERSION}/hadolint-linux-x86_64" \
    && echo "${HADOLINT_SHA256}  /usr/local/bin/hadolint" | sha256sum -c - \
    && chmod 755 /usr/local/bin/hadolint \
    && curl -fsSL -o /tmp/gitleaks.tar.gz \
        "https://github.com/gitleaks/gitleaks/releases/download/v${GITLEAKS_VERSION}/gitleaks_${GITLEAKS_VERSION}_linux_x64.tar.gz" \
    && echo "${GITLEAKS_SHA256}  /tmp/gitleaks.tar.gz" | sha256sum -c - \
    && tar -xzf /tmp/gitleaks.tar.gz -C /usr/local/bin gitleaks \
    && rm /tmp/gitleaks.tar.gz
# Die Pakete liegen in /app/node_modules; `make dev-up` legt ein anonymes Volume darüber, das Docker beim Anlegen aus dem
# Image füllt: Der Bind-Mount über /app verdeckt sie so nicht. Das Verzeichnis selbst ist beschreibbar, weil Vite und
# Storybook dort ihren Zwischenspeicher anlegen.
WORKDIR /app
COPY package.json package-lock.json ./
COPY projects/angular-service-kit/package.json projects/angular-service-kit/
RUN npm ci --ignore-scripts && npm cache clean --force && chmod 1777 node_modules
# Der Browser der Oberflächentests, in der Version, die playwright verlangt; nur die Variante ohne Fenster.
ENV PLAYWRIGHT_BROWSERS_PATH=/ms-playwright
RUN DEBIAN_FRONTEND=noninteractive npx playwright install --with-deps --only-shell chromium \
    && rm -rf /var/lib/apt/lists/*
ENV PATH=/app/node_modules/.bin:$PATH NG_CLI_ANALYTICS=false STORYBOOK_DISABLE_TELEMETRY=1
# Ohne Angabe nie als root; `make dev-up` startet mit dem Benutzer des Hosts.
USER 65534:65534
