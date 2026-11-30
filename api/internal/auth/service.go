package auth

import (
	"context"
	"crypto/rand"
	"crypto/sha256"
	"encoding/base64"
	"encoding/hex"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

var (
	ErrEmailTaken  = errors.New("email already registered")
	ErrInvalidCred = errors.New("invalid email or password")
	ErrNoSession   = errors.New("no valid session")
	ErrNotMember   = errors.New("not a member of this workspace")
)

type Service struct {
	DB  *pgxpool.Pool
	TTL time.Duration
}

func NewService(db *pgxpool.Pool, ttl time.Duration) *Service {
	return &Service{DB: db, TTL: ttl}
}

type User struct {
	ID        uuid.UUID `json:"id"`
	Email     string    `json:"email"`
	Name      string    `json:"name"`
	CreatedAt time.Time `json:"created_at"`
}

type Workspace struct {
	ID   uuid.UUID `json:"id"`
	Name string    `json:"name"`
	Slug string    `json:"slug"`
	Plan string    `json:"plan"`
	Role string    `json:"role,omitempty"`
}

// newToken returns the raw token for the client and the SHA-256 hash for storage.
func newToken() (string, []byte) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	raw := base64.RawURLEncoding.EncodeToString(b)
	sum := sha256.Sum256([]byte(raw))
	return raw, sum[:]
}

func hashToken(raw string) []byte {
	sum := sha256.Sum256([]byte(raw))
	return sum[:]
}

func normalizeEmail(e string) string {
	return strings.ToLower(strings.TrimSpace(e))
}

func slugify(s string) string {
	var b strings.Builder
	dash := false
	for _, r := range strings.ToLower(strings.TrimSpace(s)) {
		switch {
		case r >= 'a' && r <= 'z', r >= '0' && r <= '9':
			b.WriteRune(r)
			dash = false
		default:
			if !dash && b.Len() > 0 {
				b.WriteByte('-')
				dash = true
			}
		}
	}
	out := strings.Trim(b.String(), "-")
	if out == "" {
		out = "workspace"
	}
	if len(out) > 40 {
		out = out[:40]
	}
	return out
}

func shortID() string {
	b := make([]byte, 3)
	if _, err := rand.Read(b); err != nil {
		panic(err)
	}
	return hex.EncodeToString(b)
}

func (s *Service) Signup(ctx context.Context, email, password, name, workspaceName string) (*User, *Workspace, string, error) {
	email = normalizeEmail(email)
	if workspaceName == "" {
		workspaceName = "My workspace"
	}

	hash, err := HashPassword(password)
	if err != nil {
		return nil, nil, "", err
	}

	tx, err := s.DB.Begin(ctx)
	if err != nil {
		return nil, nil, "", err
	}
	defer func() { _ = tx.Rollback(ctx) }()

	var exists bool
	if err := tx.QueryRow(ctx,
		`select exists(select 1 from axiom_users where email = $1)`, email).Scan(&exists); err != nil {
		return nil, nil, "", err
	}
	if exists {
		return nil, nil, "", ErrEmailTaken
	}

	u := &User{}
	if err := tx.QueryRow(ctx,
		`insert into axiom_users (email, password_hash, name)
		 values ($1, $2, $3)
		 returning id, email, name, created_at`,
		email, hash, name).Scan(&u.ID, &u.Email, &u.Name, &u.CreatedAt); err != nil {
		return nil, nil, "", err
	}

	w := &Workspace{Role: "owner", Plan: "free"}
	if err := tx.QueryRow(ctx,
		`insert into axiom_workspaces (name, slug, plan)
		 values ($1, $2, 'free')
		 returning id, name, slug, plan`,
		workspaceName, slugify(workspaceName)+"-"+shortID()).Scan(&w.ID, &w.Name, &w.Slug, &w.Plan); err != nil {
		return nil, nil, "", err
	}

	if _, err := tx.Exec(ctx,
		`insert into axiom_members (workspace_id, user_id, role) values ($1, $2, 'owner')`,
		w.ID, u.ID); err != nil {
		return nil, nil, "", err
	}

	// Every workspace starts with one agent so the dashboard has something real
	// to show; it stays in draft until the user publishes it.
	if _, err := tx.Exec(ctx,
		`insert into axiom_agents (workspace_id, name, role, status)
		 values ($1, 'Support agent', 'Customer support', 'draft')`,
		w.ID); err != nil {
		return nil, nil, "", err
	}

	if _, err := tx.Exec(ctx,
		`insert into axiom_audit_logs (workspace_id, actor_id, action, target) values ($1, $2, 'auth.signup', $3)`,
		w.ID, u.ID, u.Email); err != nil {
		return nil, nil, "", err
	}

	raw, hashBytes := newToken()
	if _, err := tx.Exec(ctx,
		`insert into axiom_sessions (user_id, token_hash, expires_at) values ($1, $2, $3)`,
		u.ID, hashBytes, time.Now().Add(s.TTL)); err != nil {
		return nil, nil, "", err
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, nil, "", err
	}
	return u, w, raw, nil
}

func (s *Service) Login(ctx context.Context, email, password, ip, userAgent string) (*User, string, error) {
	email = normalizeEmail(email)

	u := &User{}
	var phc string
	err := s.DB.QueryRow(ctx,
		`select id, email, name, password_hash, created_at from axiom_users where email = $1`, email).
		Scan(&u.ID, &u.Email, &u.Name, &phc, &u.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, "", ErrInvalidCred
	}
	if err != nil {
		return nil, "", err
	}

	ok, err := VerifyPassword(password, phc)
	if err != nil || !ok {
		return nil, "", ErrInvalidCred
	}

	raw, hashBytes := newToken()
	if _, err := s.DB.Exec(ctx,
		`insert into axiom_sessions (user_id, token_hash, ip, user_agent, expires_at)
		 values ($1, $2, nullif($3,''), nullif($4,''), $5)`,
		u.ID, hashBytes, ip, userAgent, time.Now().Add(s.TTL)); err != nil {
		return nil, "", err
	}

	_, _ = s.DB.Exec(ctx,
		`insert into axiom_audit_logs (actor_id, action) values ($1, 'auth.login')`, u.ID)

	return u, raw, nil
}

func (s *Service) Logout(ctx context.Context, raw string) error {
	_, err := s.DB.Exec(ctx,
		`update axiom_sessions set revoked_at = now() where token_hash = $1 and revoked_at is null`,
		hashToken(raw))
	return err
}

// SessionUser resolves a raw session token to its user in one round trip.
func (s *Service) SessionUser(ctx context.Context, raw string) (*User, error) {
	if raw == "" {
		return nil, ErrNoSession
	}

	u := &User{}
	err := s.DB.QueryRow(ctx,
		`select u.id, u.email, u.name, u.created_at
		   from axiom_sessions s
		   join axiom_users u on u.id = s.user_id
		  where s.token_hash = $1
		    and s.revoked_at is null
		    and s.expires_at > now()`,
		hashToken(raw)).Scan(&u.ID, &u.Email, &u.Name, &u.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, ErrNoSession
	}
	if err != nil {
		return nil, err
	}

	return u, nil
}

// UserWithRole resolves the session and the caller's role in one round trip.
// Handlers on the hot path use this instead of SessionUser + Role.
func (s *Service) UserWithRole(ctx context.Context, raw string, workspaceID uuid.UUID) (*User, string, error) {
	if raw == "" {
		return nil, "", ErrNoSession
	}

	u := &User{}
	var role string
	err := s.DB.QueryRow(ctx,
		`select u.id, u.email, u.name, u.created_at, coalesce(m.role, '')
		   from axiom_sessions s
		   join axiom_users u on u.id = s.user_id
		   left join axiom_members m on m.user_id = u.id and m.workspace_id = $2
		  where s.token_hash = $1
		    and s.revoked_at is null
		    and s.expires_at > now()`,
		hashToken(raw), workspaceID).Scan(&u.ID, &u.Email, &u.Name, &u.CreatedAt, &role)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, "", ErrNoSession
	}
	if err != nil {
		return nil, "", err
	}
	if role == "" {
		return nil, "", ErrNotMember
	}
	return u, role, nil
}

// Role returns the member's role, or ErrNotMember when they do not belong
// to the workspace. Callers must treat that identically to "forbidden".
func (s *Service) Role(ctx context.Context, userID, workspaceID uuid.UUID) (string, error) {
	var role string
	err := s.DB.QueryRow(ctx,
		`select role from axiom_members where user_id = $1 and workspace_id = $2`,
		userID, workspaceID).Scan(&role)
	if errors.Is(err, pgx.ErrNoRows) {
		return "", ErrNotMember
	}
	return role, err
}

func (s *Service) CurrentUser(ctx context.Context, raw string) (*User, []Workspace, error) {
	if raw == "" {
		return nil, nil, ErrNoSession
	}

	// One round trip returns the user together with every workspace they
	// belong to, so /v1/auth/me does not chain two queries.
	rows, err := s.DB.Query(ctx,
		`select u.id, u.email, u.name, u.created_at,
		        coalesce(w.id, '00000000-0000-0000-0000-000000000000'::uuid),
		        coalesce(w.name, ''), coalesce(w.slug, ''), coalesce(w.plan, ''), coalesce(m.role, '')
		   from axiom_sessions s
		   join axiom_users u on u.id = s.user_id
		   left join axiom_members m on m.user_id = u.id
		   left join axiom_workspaces w on w.id = m.workspace_id
		  where s.token_hash = $1
		    and s.revoked_at is null
		    and s.expires_at > now()
		  order by m.created_at`,
		hashToken(raw))
	if err != nil {
		return nil, nil, err
	}
	defer rows.Close()

	var user *User
	var out []Workspace
	for rows.Next() {
		u := User{}
		var w Workspace
		if err := rows.Scan(&u.ID, &u.Email, &u.Name, &u.CreatedAt, &w.ID, &w.Name, &w.Slug, &w.Plan, &w.Role); err != nil {
			return nil, nil, err
		}
		user = &u
		if w.ID != uuid.Nil {
			out = append(out, w)
		}
	}
	if err := rows.Err(); err != nil {
		return nil, nil, err
	}
	if user == nil {
		return nil, nil, ErrNoSession
	}
	return user, out, nil
}
