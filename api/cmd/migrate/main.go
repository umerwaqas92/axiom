package main

import (
	"database/sql"
	"fmt"
	"log/slog"
	"os"

	_ "github.com/jackc/pgx/v5/stdlib"
	"github.com/pressly/goose/v3"

	"github.com/axiom/api/internal/config"
)

func main() {
	cfg := config.Load()
	dsn := cfg.DirectDatabaseURL
	if dsn == "" {
		dsn = cfg.DatabaseURL
	}
	if dsn == "" {
		slog.Error("DATABASE_URL (or DIRECT_DATABASE_URL) is required")
		os.Exit(1)
	}

	command := "up"
	if len(os.Args) > 1 {
		command = os.Args[1]
	}

	db, err := sql.Open("pgx", dsn)
	if err != nil {
		slog.Error("open database", "err", err)
		os.Exit(1)
	}
	defer db.Close()

	if err := db.Ping(); err != nil {
		slog.Error("ping database", "err", err)
		os.Exit(1)
	}

	// Migrations live on disk, next to the binary, not embedded: the owner
	// connection string is used here while the API uses a restricted role.
	// The table is prefixed because this database is shared with another app.
	goose.SetTableName("axiom_goose_db_version")
	goose.SetBaseFS(os.DirFS(cfg.MigrationsDir))
	if err := goose.SetDialect("postgres"); err != nil {
		slog.Error("set dialect", "err", err)
		os.Exit(1)
	}

	if err := goose.Run(command, db, "."); err != nil {
		fmt.Fprintf(os.Stderr, "migrate %s: %v\n", command, err)
		os.Exit(1)
	}
}
