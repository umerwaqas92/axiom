package agents

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Agent struct {
	ID          uuid.UUID `json:"id"`
	WorkspaceID uuid.UUID `json:"workspace_id"`
	Name        string    `json:"name"`
	Role        string    `json:"role"`
	Status      string    `json:"status"`
	CreatedAt   time.Time `json:"created_at"`
}

type Service struct {
	DB *pgxpool.Pool
}

func NewService(db *pgxpool.Pool) *Service {
	return &Service{DB: db}
}

const columns = `id, workspace_id, name, role, status, created_at`

func (s *Service) List(ctx context.Context, workspaceID uuid.UUID) ([]Agent, error) {
	rows, err := s.DB.Query(ctx,
		`select `+columns+`
		   from axiom_agents
		  where workspace_id = $1
		  order by created_at`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Agent, 0, 4)
	for rows.Next() {
		var a Agent
		if err := rows.Scan(&a.ID, &a.WorkspaceID, &a.Name, &a.Role, &a.Status, &a.CreatedAt); err != nil {
			return nil, err
		}
		out = append(out, a)
	}
	return out, rows.Err()
}

func (s *Service) Get(ctx context.Context, workspaceID, agentID uuid.UUID) (*Agent, error) {
	a := &Agent{}
	err := s.DB.QueryRow(ctx,
		`select `+columns+` from axiom_agents where id = $1 and workspace_id = $2`,
		agentID, workspaceID).
		Scan(&a.ID, &a.WorkspaceID, &a.Name, &a.Role, &a.Status, &a.CreatedAt)
	if err != nil {
		return nil, err
	}
	return a, nil
}

func (s *Service) Create(ctx context.Context, workspaceID uuid.UUID, name, role string) (*Agent, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return nil, errors.New("name is required")
	}
	role = strings.TrimSpace(role)
	if role == "" {
		role = "Customer support"
	}

	a := &Agent{}
	err := s.DB.QueryRow(ctx,
		`insert into axiom_agents (workspace_id, name, role, status)
		 values ($1, $2, $3, 'draft')
		 returning `+columns,
		workspaceID, name, role).
		Scan(&a.ID, &a.WorkspaceID, &a.Name, &a.Role, &a.Status, &a.CreatedAt)
	if err != nil {
		return nil, err
	}
	return a, nil
}
