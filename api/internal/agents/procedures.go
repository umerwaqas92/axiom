package agents

import (
	"context"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
)

type procedure struct {
	ID          uuid.UUID `json:"id"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	Steps       []string  `json:"steps"`
	Status      string    `json:"status"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}
type procedureDraft struct {
	Name        string   `json:"name" maxLength:"160"`
	Description string   `json:"description" maxLength:"1000"`
	Steps       []string `json:"steps" maxItems:"12"`
	Status      string   `json:"status" enum:"active,draft"`
}
type procedureInput struct {
	GetInput
	Body procedureDraft
}
type procedureUpdateInput struct {
	GetInput
	ProcedureID uuid.UUID `path:"procedureID"`
	Body        procedureDraft
}
type procedureKey struct {
	GetInput
	ProcedureID uuid.UUID `path:"procedureID"`
}
type proceduresOutput struct {
	Body struct {
		Procedures []procedure `json:"procedures"`
	}
}
type procedureOutput struct{ Body procedure }

const procedureColumns = "id,name,description,steps,status,created_at,updated_at"

func (a *API) registerProcedures(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/procedures"
	huma.Register(api, huma.Operation{OperationID: "list-agent-procedures", Method: http.MethodGet, Path: path}, a.listProcedures)
	huma.Register(api, huma.Operation{OperationID: "create-agent-procedure", Method: http.MethodPost, Path: path, DefaultStatus: http.StatusCreated}, a.createProcedure)
	huma.Register(api, huma.Operation{OperationID: "update-agent-procedure", Method: http.MethodPut, Path: path + "/{procedureID}"}, a.updateProcedure)
	huma.Register(api, huma.Operation{OperationID: "delete-agent-procedure", Method: http.MethodDelete, Path: path + "/{procedureID}"}, a.deleteProcedure)
}

func normalizeProcedure(b *procedureDraft) error {
	b.Name = strings.TrimSpace(b.Name)
	b.Description = strings.TrimSpace(b.Description)
	if b.Name == "" {
		return huma.Error422UnprocessableEntity("Procedure name is required")
	}
	if b.Status == "" {
		b.Status = "draft"
	}
	if b.Status != "active" && b.Status != "draft" {
		return huma.Error422UnprocessableEntity("Choose an active or draft status")
	}
	steps := make([]string, 0, len(b.Steps))
	for _, step := range b.Steps {
		step = strings.TrimSpace(step)
		if step != "" {
			steps = append(steps, step)
		}
	}
	if len(steps) == 0 {
		return huma.Error422UnprocessableEntity("Add at least one procedure step")
	}
	b.Steps = steps
	for _, step := range b.Steps {
		if len([]rune(step)) > 500 {
			return huma.Error422UnprocessableEntity("Each step must be 500 characters or fewer")
		}
	}
	return nil
}

func (a *API) listProcedures(ctx context.Context, in *GetInput) (*proceduresOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, "select "+procedureColumns+" from axiom_agent_procedures where agent_id=$1 order by created_at,id", agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load procedures", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[procedure])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read procedures", err)
	}
	out := &proceduresOutput{}
	out.Body.Procedures = items
	return out, nil
}

func (a *API) createProcedure(ctx context.Context, in *procedureInput) (*procedureOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	if err = normalizeProcedure(&in.Body); err != nil {
		return nil, err
	}
	out := &procedureOutput{}
	err = a.svc.DB.QueryRow(ctx, "insert into axiom_agent_procedures(agent_id,name,description,steps,status) values($1,$2,$3,$4,$5) returning "+procedureColumns,
		agentID, in.Body.Name, in.Body.Description, in.Body.Steps, in.Body.Status).Scan(&out.Body.ID, &out.Body.Name, &out.Body.Description, &out.Body.Steps, &out.Body.Status, &out.Body.CreatedAt, &out.Body.UpdatedAt)
	if err != nil {
		return nil, mapProcedureError(err)
	}
	return out, nil
}

func (a *API) updateProcedure(ctx context.Context, in *procedureUpdateInput) (*procedureOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	if err = normalizeProcedure(&in.Body); err != nil {
		return nil, err
	}
	out := &procedureOutput{}
	err = a.svc.DB.QueryRow(ctx, "update axiom_agent_procedures set name=$3,description=$4,steps=$5,status=$6,updated_at=now() where agent_id=$1 and id=$2 returning "+procedureColumns,
		agentID, in.ProcedureID, in.Body.Name, in.Body.Description, in.Body.Steps, in.Body.Status).Scan(&out.Body.ID, &out.Body.Name, &out.Body.Description, &out.Body.Steps, &out.Body.Status, &out.Body.CreatedAt, &out.Body.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Procedure not found")
	}
	if err != nil {
		return nil, mapProcedureError(err)
	}
	return out, nil
}

func mapProcedureError(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) && pgErr.Code == "23505" {
		return huma.Error409Conflict("A procedure with this name already exists")
	}
	return huma.Error500InternalServerError("Could not save procedure", err)
}

func (a *API) deleteProcedure(ctx context.Context, in *procedureKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	tag, err := a.svc.DB.Exec(ctx, "delete from axiom_agent_procedures where agent_id=$1 and id=$2", agentID, in.ProcedureID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not delete procedure", err)
	}
	if tag.RowsAffected() == 0 {
		return nil, huma.Error404NotFound("Procedure not found")
	}
	return nil, nil
}

func (a *API) activeProcedures(ctx context.Context, agentID uuid.UUID) ([]procedure, error) {
	rows, err := a.svc.DB.Query(ctx, "select "+procedureColumns+" from axiom_agent_procedures where agent_id=$1 and status='active' order by name", agentID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowToStructByPos[procedure])
}

func procedureInstructions(items []procedure) string {
	if len(items) == 0 {
		return ""
	}
	var b strings.Builder
	b.WriteString("\n\nACTIVE PROCEDURES\nUse these step-by-step guides when they match the customer's request. Never claim an external action was completed unless a connected tool confirms it.\n")
	for _, item := range items {
		if item.Status != "active" {
			continue
		}
		fmt.Fprintf(&b, "\n%s: %s\n", item.Name, item.Description)
		for i, step := range item.Steps {
			fmt.Fprintf(&b, "%d. %s\n", i+1, step)
		}
	}
	return b.String()
}
