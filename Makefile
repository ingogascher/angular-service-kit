# angular-service-kit — Quality Gate des Kit-Repos (Angular-Bibliothek angular-service-kit).
#
#   quality    = cs → audit → tests   (billig vor teuer; make bricht beim ersten Fehler ab)
#   quality-ci = dasselbe Gate, wie es die CI fährt: veraltete Abhängigkeiten warnen nur
#   cs-fast    = alles aus cs außer der Typprüfung — die schnelle Prüfung zwischendurch, nie ein Gate-Schritt
#
# Jeder npm- und node-Aufruf und jede Prüfung läuft im Dev-Container (`dev-up`), nie mit lokalem Node; er bringt auch den
# Browser der Oberflächentests mit. Das Dev-Image trägt die Pakete (/app/node_modules); ein anonymes Volume, gefüllt aus
# dem Image, hält sie über dem Bind-Mount von /app. Nichts, was der Container installiert, landet auf dem Host.

# Alle Namen tragen die Kennung dieses Clones (Pfad des Verzeichnisses): zwei Clones teilen keinen Container, kein
# Image, kein Netz und keinen Builder. Werte von der Befehlszeile gehen vor.
KENNUNG := $(shell printf %s "$(CURDIR)" | sha256sum | cut -c1-8)
PREFIX  := angular-service-kit-$(KENNUNG)
DEV_IMAGE     := $(PREFIX)-build
DEV_CONTAINER := $(PREFIX)-dev
DEV_EXEC      := docker exec $(DEV_CONTAINER)
NPM           := $(DEV_EXEC) npm

# Image-Builds nutzen nie den Docker-Build-Cache: er wird vor dem Build geleert und danach wieder — auch wenn der
# Build scheitert; es zählt dessen Exit-Code. Gebaut wird im eigenen Builder (Speicherlimit BUILDER_MEMORY), geleert
# nur dieser — nie der Standard-Builder „default“ von Docker. --pull: das Basis-Image immer frisch.
BUILDER        ?= $(PREFIX)-bau
BUILDER_MEMORY ?= 4g
DEV_MEMORY     ?= 4g
# Host-Port des Katalogs (make storybook), nur an 127.0.0.1.
STORYBOOK_PORT ?= 6006
ENSURE_BUILDER := docker buildx inspect $(BUILDER) >/dev/null 2>&1 \
	|| docker buildx create --name $(BUILDER) --driver docker-container --driver-opt memory=$(BUILDER_MEMORY) >/dev/null
BUILD := docker buildx build --builder $(BUILDER) --load --no-cache --pull
FREE_BUILD_CACHE := docker buildx prune --builder $(BUILDER) -af >/dev/null || echo "Warnung: Build-Cache nicht geleert" >&2
# Dasselbe Node wie im Dockerfile, ohne die Pakete des Dev-Images (make lock).
NODE_IMAGE = $(shell sed -n 's/^FROM \([^ ]*\).*/\1/p' Dockerfile)
LABEL_DEV := --label dev-umgebung.projekt=angular-service-kit
# Das Git-Verzeichnis des Clones, nur lesend: Bei einem Submodul liegt es außerhalb des Arbeitsbaums; ohne es fände
# gitleaks null Commits und endete trotzdem mit Exit 0.
GIT_MOUNT = $(shell dir=$$(git rev-parse --absolute-git-dir 2>/dev/null) && echo "-v '$$dir':/gitdir:ro")
GIT_EXEC := docker exec -e GIT_DIR=/gitdir -e GIT_WORK_TREE=/app $(DEV_CONTAINER)
# Woraus das Dev-Image entsteht: Dockerfile, die Manifeste und package-lock.json (npm ci). Ihr Hash ist ein Label des
# Dev-Images; dev-ensure baut neu, wenn der laufende Container ein anderes trägt — so läuft keine Prüfung auf einem
# Image oder Paketen, die älter sind als Dockerfile oder Lock-Datei.
DEV_INPUTS       := Dockerfile package.json package-lock.json projects/angular-service-kit/package.json
DEV_INPUTS_HASH   = $(shell sha256sum $(sort $(wildcard $(DEV_INPUTS))) | sha256sum | cut -c1-16)
LABEL_DEV_INPUTS  = --label dev-umgebung.eingaben=$(DEV_INPUTS_HASH)
# Das Dev-Image vor einem Neubau; dev-up entfernt es, sobald der neue Container läuft (sonst läuft die Platte voll).
DEV_IMAGE_BEFORE = $(shell docker image inspect -f '{{.Id}}' $(DEV_IMAGE) 2>/dev/null)

entfaellt = @echo "  $@: entfällt — $(1)"

.PHONY: help quality quality-ci cs cs-fast audit tests lint format typecheck complexity dead-code duplication \
	architecture policy theme deps-audit secrets outdated test-namen test-unit test-integration test-contract test-ui \
	test-e2e coverage storybook build package dev-ensure dev-up dev-down dev-shell lock

help: ## Diese Hilfe
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) \
		| awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-16s\033[0m %s\n", $$1, $$2}'

# --- Gate ---------------------------------------------------------------------------------------

quality: cs audit tests ## Komplettes Gate — vor jedem Push und jedem Tag

quality-ci: export GATE_CI := 1
quality-ci: cs audit tests ## Dasselbe Gate, wie es die CI fährt (outdated nur Warnung)

# Ohne die Typprüfung (ngc, tsc) und ohne Tests.
cs-fast: test-namen lint complexity dead-code duplication architecture policy ## Schnelle Prüfung ohne Typprüfung und Tests

cs: lint typecheck complexity dead-code duplication architecture policy ## Statische Prüfung

lint: dev-ensure ## eslint (Code, Templates, Tests), stylelint und prettier (Prüfung), hadolint über das Dockerfile
	$(NPM) run lint
	$(DEV_EXEC) hadolint Dockerfile

format: dev-ensure ## eslint und stylelint korrigieren Befunde, prettier schreibt das Format (kein Gate-Schritt)
	$(NPM) run format

typecheck: dev-ensure ## Typprüfung von Code, Templates und Tests (ngc und tsc, ohne Ausgabe)
	$(NPM) run typecheck

complexity:
	$(call entfaellt,die Grenzen stehen in den ESLint-Einstellungen des Kits und laufen in lint mit)

dead-code: dev-ensure ## knip: ungenutzte Dateien, Exporte und Abhängigkeiten
	$(NPM) run dead-code

duplication: dev-ensure ## jscpd: doppelter Code (Schwelle 0 %)
	$(NPM) run duplication

architecture: dev-ensure ## dependency-cruiser: Stufen des Atomic Design, Slices, Zyklen
	$(NPM) run architecture

policy: dev-ensure ## Katalog vollständig; Farbschema des Katalogs passt zu seiner Konfiguration
	$(NPM) run catalog-check
	$(NPM) run theme -- --check

theme: dev-ensure ## Farbschema des Katalogs aus .storybook/theme.config.json erzeugen (kein Gate-Schritt)
	$(NPM) run theme

audit: deps-audit secrets outdated ## Abhängigkeiten und Geheimnisse

deps-audit: dev-ensure ## npm audit über alle Abhängigkeiten; Ausnahmen mit Grund in audit-exceptions.json (braucht das Netz)
	$(NPM) run audit

secrets: dev-ensure ## gitleaks über die ganze Git-Historie; ohne lesbare Historie rot
	@$(GIT_EXEC) git rev-parse --verify -q HEAD >/dev/null \
		|| { echo "secrets: keine lesbare Git-Historie im Dev-Container (/gitdir) — make dev-up" >&2; exit 1; }
	$(GIT_EXEC) gitleaks git /app --no-banner --redact

outdated: dev-ensure ## Direkte Abhängigkeiten hinter der neuesten Version (in der CI nur Warnung; braucht das Netz)
	$(DEV_EXEC) env GATE_CI="$(GATE_CI)" npm run outdated

# --- Tests: offline und deterministisch; jede Suite läuft je Gate einmal ------------------------------------

tests: test-namen test-unit test-integration test-contract test-ui test-e2e coverage build ## Alle Tests, dazu das Paket

test-namen: ## Namen je Clone (tests/clone-namen.sh, auf dem Host, ohne Container)
	@bash tests/clone-namen.sh

test-unit: dev-ensure ## vitest: Befehle und Einstellungen des Kits (FILTER=<Testname> wählt aus)
	$(NPM) run test-unit $(if $(FILTER),-- --coverage.enabled=false -t "$(FILTER)")

test-integration:
	$(call entfaellt,Bibliothek ohne Datenbank und ohne Dienste)

test-contract:
	$(call entfaellt,keine Schnittstelle zu einem Service)

test-ui: dev-ensure ## Oberflächentests im Browser ohne Fenster (FILTER=<Testname> wählt aus)
	$(NPM) run test-ui $(if $(FILTER),-- --no-coverage --filter "$(FILTER)")

test-e2e: dev-ensure ## Katalog bauen und jeden Eintrag in hell und dunkel auf Barrierefreiheit prüfen
	$(NPM) run test-catalog

coverage:
	$(call entfaellt,die Untergrenzen prüfen test-unit und test-ui im selben Lauf (vitest.config.ts und angular.json))

# --- Katalog und Paket --------------------------------------------------------------------------

storybook: dev-ensure ## Katalog starten: http://127.0.0.1:6006 (STORYBOOK_PORT), beenden mit Strg+C
	docker run --rm -it --init --name $(PREFIX)-storybook --memory=$(DEV_MEMORY) --security-opt no-new-privileges \
		$(LABEL_DEV) --user "$$(id -u):$$(id -g)" -e HOME=/tmp -p 127.0.0.1:$(STORYBOOK_PORT):6006 \
		-v "$(CURDIR)":/app -v /app/node_modules -w /app $(DEV_IMAGE) npm run storybook

build: dev-ensure ## Das Paket nach dist/angular-service-kit bauen
	$(NPM) run build

package: build ## dist/angular-service-kit-<version>.tgz: genau die Datei, die an das GitHub-Release kommt
	$(NPM) pack ./dist/angular-service-kit --pack-destination dist

# Nach einer Änderung an package.json: package-lock.json nachziehen. Das Dev-Image trägt die Pakete; dev-ensure baut
# es danach beim nächsten Schritt neu.
lock: ## package-lock.json nach einer Änderung an einem Manifest nachziehen (eigener Container, braucht das Netz)
	docker run --rm --user "$$(id -u):$$(id -g)" -e HOME=/tmp -v "$(CURDIR)":/app -w /app $(NODE_IMAGE) \
		npm install --package-lock-only --ignore-scripts

# --- Dev-Container ------------------------------------------------------------------------------

dev-ensure: ## Dev-Container (neu) starten, wenn er fehlt oder sein Image veraltet ist
	@docker ps --filter name=^/$(DEV_CONTAINER)$$ --filter label=dev-umgebung.eingaben=$(DEV_INPUTS_HASH) \
		--format '{{.Names}}' | grep -q . \
		|| $(MAKE) dev-up

dev-up: ## Dev-Container bauen und (neu) starten
	$(ENSURE_BUILDER); $(FREE_BUILD_CACHE); $(BUILD) $(LABEL_DEV) $(LABEL_DEV_INPUTS) -t $(DEV_IMAGE) .; \
		status=$$?; $(FREE_BUILD_CACHE); exit $$status
	-docker rm -fv $(DEV_CONTAINER) 2>/dev/null
	docker run -d --name $(DEV_CONTAINER) --init --memory=$(DEV_MEMORY) --shm-size=1g --security-opt no-new-privileges \
		$(LABEL_DEV) --user "$$(id -u):$$(id -g)" -e HOME=/tmp \
		$(GIT_MOUNT) -v "$(CURDIR)":/app -v /app/node_modules -w /app $(DEV_IMAGE) sleep infinity
	@before='$(DEV_IMAGE_BEFORE)'; now=$$(docker image inspect -f '{{.Id}}' $(DEV_IMAGE)); \
		if [ -n "$$before" ] && [ "$$before" != "$$now" ]; then \
			docker rmi "$$before" >/dev/null && echo "vorheriges Dev-Image $$before entfernt" \
				|| echo "vorheriges Dev-Image $$before bleibt (noch in Gebrauch)"; \
		fi
	@echo "Dev-Container '$(DEV_CONTAINER)' läuft — weiter mit: make quality"

dev-down: ## Dev-Container entfernen
	-docker rm -fv $(DEV_CONTAINER) 2>/dev/null

dev-shell: dev-ensure ## Shell im Dev-Container
	docker exec -it $(DEV_CONTAINER) bash
