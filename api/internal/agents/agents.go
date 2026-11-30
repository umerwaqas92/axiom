package agents

import (
	"context"
	"errors"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Agent struct {
	ID            uuid.UUID `json:"id"`
	WorkspaceID   uuid.UUID `json:"workspace_id"`
	Name          string    `json:"name"`
	Role          string    `json:"role"`
	Status        string    `json:"status"`
	CreatedAt     time.Time `json:"created_at"`
	Credits       int64     `json:"credits"`
	Conversations int64     `json:"conversations"`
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
		`select a.id, a.workspace_id, a.name, a.role, a.status, a.created_at,
          coalesce(sum(l.amount),0)::bigint,
          count(distinct l.conversation_id)::bigint
           from axiom_agents a
           left join axiom_credit_ledger l on l.agent_id=a.id
             and l.created_at >= date_trunc('month', now() at time zone 'UTC') at time zone 'UTC'
             and l.created_at < date_trunc('month', now() at time zone 'UTC') at time zone 'UTC' + interval '1 month' 
		  where a.workspace_id = $1
          group by a.id, a.workspace_id, a.name, a.role, a.status, a.created_at
		  order by a.created_at`, workspaceID)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	out := make([]Agent, 0, 4)
	for rows.Next() {
		var a Agent
		if err := rows.Scan(&a.ID, &a.WorkspaceID, &a.Name, &a.Role, &a.Status, &a.CreatedAt, &a.Credits, &a.Conversations); err != nil {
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

func (a *API) deleteAgent(ctx context.Context, in *GetInput) (*struct{}, error) {
	workspaceID, err := a.member(ctx, in.Session, in.WorkspaceID, true)
	if err != nil {
		return nil, err
	}
	agentID, err := uuid.Parse(in.AgentID)
	if err != nil {
		return nil, huma.Error422UnprocessableEntity("Invalid agent id")
	}
	tag, err := a.svc.DB.Exec(ctx, "delete from axiom_agents where id=$1 and workspace_id=$2", agentID, workspaceID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not delete agent", err)
	}
	if tag.RowsAffected() == 0 {
		return nil, huma.Error404NotFound("Agent not found")
	}
	return nil, nil
}

type renameAgentInput struct {
	GetInput
	Body struct {
		Name string `json:"name" minLength:"1" maxLength:"80"`
		Role string `json:"role,omitempty" maxLength:"60"`
	}
}

func (a *API) renameAgent(ctx context.Context, in *renameAgentInput) (*getOutput, error) {
	workspaceID, err := a.member(ctx, in.Session, in.WorkspaceID, true)
	if err != nil {
		return nil, err
	}
	agentID, err := uuid.Parse(in.AgentID)
	if err != nil {
		return nil, huma.Error422UnprocessableEntity("Invalid agent id")
	}
	name := strings.TrimSpace(in.Body.Name)
	if name == "" {
		return nil, huma.Error422UnprocessableEntity("Name is required")
	}
	agent := &Agent{}
	err = a.svc.DB.QueryRow(ctx,
		`update axiom_agents
		 set name=$1, role=coalesce(nullif($2,''), role)
		 where id=$3 and workspace_id=$4
		 returning `+columns,
		name, strings.TrimSpace(in.Body.Role), agentID, workspaceID).
		Scan(&agent.ID, &agent.WorkspaceID, &agent.Name, &agent.Role, &agent.Status, &agent.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Agent not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not rename agent", err)
	}
	return &getOutput{Body: *agent}, nil
}
