package config

import (
	"os"
	"strings"
	"time"
)

type Config struct {
	Addr              string
	DatabaseURL       string
	DirectDatabaseURL string
	MigrationsDir     string
	SessionTTL        time.Duration
	SecureCookie      bool
	AllowedOrigins    []string
}

func env(key, def string) string {
	if v := strings.TrimSpace(os.Getenv(key)); v != "" {
		return v
	}
	return def
}

func Load() Config {
	return Config{
		Addr:              env("API_ADDR", ":8080"),
		DatabaseURL:       env("DATABASE_URL", ""),
		DirectDatabaseURL: env("DIRECT_DATABASE_URL", ""),
		MigrationsDir:     env("MIGRATIONS_DIR", "migrations"),
		SessionTTL:        30 * 24 * time.Hour,
		SecureCookie:      env("INSECURE_COOKIES", "") != "1",
		AllowedOrigins:    strings.Split(env("ALLOWED_ORIGINS", "http://localhost:3000"), ","),
	}
}
