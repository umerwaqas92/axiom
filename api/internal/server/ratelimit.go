package server

import (
	"math"
	"net/http"
	"strconv"
	"sync"
	"time"
)

type bucket struct {
	tokens float64
	last   float64
}

type limiter struct {
	mu     sync.Mutex
	bucket map[string]*bucket
	max    int
}

func newLimiter(max int) *limiter {
	return &limiter{bucket: make(map[string]*bucket), max: max}
}

// allow implements a token bucket: rate tokens/second, burst capacity.
func (l *limiter) allow(key string, rate, burst float64) bool {
	now := float64(time.Now().UnixNano()) / 1e9

	l.mu.Lock()
	defer l.mu.Unlock()

	if len(l.bucket) > l.max {
		l.bucket = make(map[string]*bucket)
	}

	b, ok := l.bucket[key]
	if !ok {
		b = &bucket{tokens: burst, last: now}
		l.bucket[key] = b
	}

	b.tokens = math.Min(burst, b.tokens+(now-b.last)*rate)
	b.last = now

	if b.tokens < 1 {
		return false
	}
	b.tokens--
	return true
}

// rateLimit applies a strict bucket to credential endpoints and a normal one
// everywhere else. Read-only session checks must not share the login budget.
func rateLimit(l *limiter) func(http.Handler) http.Handler {
	strict := map[string]bool{
		"/v1/auth/login":  true,
		"/v1/auth/signup": true,
		"/v1/auth/forgot": true,
		"/v1/auth/reset":  true,
		"/v1/auth/verify": true,
	}

	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			rate, burst := 20.0, 40.0
			if strict[r.URL.Path] {
				rate, burst = 1.0, 5.0
			}

			key := clientIP(r) + "|" + strconv.FormatFloat(rate, 'f', 0, 64)
			if !l.allow(key, rate, burst) {
				w.Header().Set("Retry-After", "1")
				w.Header().Set("Content-Type", "application/problem+json")
				w.WriteHeader(http.StatusTooManyRequests)
				_, _ = w.Write([]byte(`{"title":"Too Many Requests","detail":"Slow down and try again.","status":429}`))
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}
