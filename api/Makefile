HTTP_PORT ?= 80
HTTPS_PORT ?= 443
HTTP3_PORT ?= 443
DATABASE_PORT ?= 5432
DOCKER_COMPOSE = EXTERNAL_USER_ID=$(shell id -u) HTTP_PORT=$(HTTP_PORT) HTTPS_PORT=$(HTTPS_PORT) HTTP3_PORT=$(HTTP3_PORT) DATABASE_PORT=$(DATABASE_PORT) docker compose
PHP = $(DOCKER_COMPOSE) exec -T php

.DEFAULT_GOAL := help

.PHONY: help
help: ## Display this help message
	@grep -E '^[a-zA-Z0-9_-]+:.*?## .*$$' $(MAKEFILE_LIST) | sort | awk 'BEGIN {FS = ":.*?## "}; {printf "\033[36m%-20s\033[0m %s\n", $$1, $$2}'

##
## Environment
##

.PHONY: pull
pull: ## Pull the docker images
	@$(DOCKER_COMPOSE) pull --ignore-pull-failures

.PHONY: build
build: ## Build the docker images
	@$(DOCKER_COMPOSE) build

vendor/:
	@$(DOCKER_COMPOSE) run --rm --no-deps php composer install

.infra/docker/tls/cert.pem:
	mkdir -p .infra/docker/tls
	mkcert -cert-file .infra/docker/tls/cert.pem -key-file .infra/docker/tls/cert.key localhost 127.0.0.1

.PHONY: tls
tls: .infra/docker/tls/cert.pem ## Create the local TLS certificates with mkcert

.PHONY: up
up: ## Start the containers
	@$(DOCKER_COMPOSE) up -d --remove-orphans --wait

.PHONY: down
down: ## Stop the containers
	@$(DOCKER_COMPOSE) down --remove-orphans

.PHONY: logs
logs: ## Follow the logs of the containers
	@$(DOCKER_COMPOSE) logs -f

.configured:
	$(MAKE) first_run
	touch .configured

.PHONY: first_run
first_run: tls pull build vendor/ up reset

.PHONY: run
run: .configured up ## Run the project. Build the images and create the database the first time

.PHONY: cli
cli: ## Open a shell in the PHP container
	@$(DOCKER_COMPOSE) exec php bash

.PHONY: reset
reset: ## Reset (or create) the database
	@$(PHP) composer reset

.PHONY: reset-test
reset-test: ## Reset (or create) the test database
	@$(PHP) composer reset-test

.PHONY: clean
clean: ## Stop the containers and remove all the data
	$(DOCKER_COMPOSE) down -v --remove-orphans
	rm -rf .configured .infra/docker/tls/cert.* .phpunit.cache var vendor

##
## Quality
##

.PHONY: fmt
fmt: ## Format the code (Mago)
	@$(PHP) composer fmt

.PHONY: lint
lint: ## Lint the code (Mago) and the container, the YAML files, the translations and the Doctrine mapping (Symfony)
	@$(PHP) composer lint
	@$(PHP) bin/console lint:container
	@$(PHP) bin/console lint:yaml config/
	@$(PHP) bin/console lint:translations
	@$(PHP) bin/console doctrine:schema:validate

.PHONY: analyze
analyze: ## Run the static analysis (Mago)
	@$(PHP) composer analyze

.PHONY: test
test: ## Run the test suite (PHPUnit)
	@$(PHP) bin/phpunit --testdox --colors=always

.PHONY: qa
qa: ## Run every check the CI runs
	@$(PHP) composer check
	@$(PHP) bin/console doctrine:schema:validate
