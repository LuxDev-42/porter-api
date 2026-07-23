include .env

DOCKERFILE := docker-compose.${APP_ENV}.yml

build:
	@docker compose -f $(DOCKERFILE) build --no-cache

build-cache:
	@docker compose -f $(DOCKERFILE) build

up:
	@docker compose -f $(DOCKERFILE) up -d

watch:
	@docker compose -f $(DOCKERFILE) up

down:
	@docker compose -f $(DOCKERFILE) down

restart:
	@docker compose -f $(DOCKERFILE) down
	@docker compose -f $(DOCKERFILE) up -d

a :=
logs:
	@docker logs -f $(a)

logs-api:
	@make logs a=porter-api

reset-db:
	@rm -f ./data/db.json
	@echo "db.json removido — será recriado com dados de seed no próximo start"
