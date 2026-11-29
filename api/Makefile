# Loads .env.local so `make dev` and `make migrate` match the running app.
-include .env.local
export

.PHONY: dev migrate build test fmt tidy psql

dev:
	go run ./cmd/api

migrate:
	go run ./cmd/migrate up

migrate-down:
	go run ./cmd/migrate down

build:
	go build -o bin/api ./cmd/api

test:
	go test ./...

fmt:
	gofmt -w ./internal ./cmd

tidy:
	go mod tidy

psql:
	psql "$(DIRECT_DATABASE_URL)"
