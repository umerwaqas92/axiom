package agents

import (
	"context"
	"errors"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type source struct {
	ID        uuid.UUID `json:"id"`
	Kind      string    `json:"kind"`
	Name      string    `json:"name"`
	Bytes     int       `json:"bytes"`
	CreatedAt time.Time `json:"created_at"`
}

type sourceList struct {
	Body struct {
		Sources []source `json:"sources"`
	}
}

type sourceKey struct {
	GetInput
	SourceID uuid.UUID `path:"sourceID"`
}

type sourceDraft struct {
	Kind    string `json:"kind" enum:"text,qa,file,website"`
	Name    string `json:"name" maxLength:"160"`
	Content string `json:"content" maxLength:"65536"`
	Answer  string `json:"answer,omitempty" maxLength:"65536"`
}

type sourceCreate struct {
	GetInput
	Body sourceDraft
}

type sourceCreated struct {
	Body source
}

type sourcePreview struct {
	Body sourceDraft
}

const sourceColumns = "id, kind, name, octet_length(content) + octet_length(answer), created_at"

func (a *API) registerSources(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/sources"
	huma.Register(api, huma.Operation{OperationID: "list-sources", Method: http.MethodGet, Path: path}, a.listSources)
	huma.Register(api, huma.Operation{
		OperationID: "create-source", Method: http.MethodPost, Path: path,
		DefaultStatus: http.StatusCreated, MaxBodyBytes: 900000,
	}, a.createSource)
	huma.Register(api, huma.Operation{OperationID: "preview-source", Method: http.MethodGet, Path: path + "/{sourceID}"}, a.previewSource)
	huma.Register(api, huma.Operation{OperationID: "delete-source", Method: http.MethodDelete, Path: path + "/{sourceID}"}, a.deleteSource)
}

func (a *API) authorizedAgent(ctx context.Context, in GetInput, write bool) (uuid.UUID, error) {
	workspaceID, err := a.member(ctx, in.Session, in.WorkspaceID, write)
	if err != nil {
		return uuid.Nil, err
	}
	agentID, err := uuid.Parse(in.AgentID)
	if err != nil {
		return uuid.Nil, huma.Error422UnprocessableEntity("Invalid agent id")
	}
	_, err = a.svc.Get(ctx, workspaceID, agentID)
	if errors.Is(err, pgx.ErrNoRows) {
		return uuid.Nil, huma.Error404NotFound("Agent not found")
	}
	if err != nil {
		return uuid.Nil, huma.Error500InternalServerError("Could not load the agent", err)
	}
	return agentID, nil
}

func (a *API) listSources(ctx context.Context, in *GetInput) (*sourceList, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, "select "+sourceColumns+" from axiom_sources where agent_id = $1 order by created_at desc, id", agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load sources", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[source])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load sources", err)
	}
	out := &sourceList{}
	out.Body.Sources = items
	return out, nil
}

func (a *API) createSource(ctx context.Context, in *sourceCreate) (*sourceCreated, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	draft.Name = strings.TrimSpace(draft.Name)
	draft.Content = strings.TrimSpace(draft.Content)
	draft.Answer = strings.TrimSpace(draft.Answer)
	if draft.Name == "" || draft.Content == "" || (draft.Kind == "qa" && draft.Answer == "") {
		return nil, huma.Error422UnprocessableEntity("Complete all source fields")
	}
	if strings.ContainsRune(draft.Name+draft.Content+draft.Answer, 0) {
		return nil, huma.Error422UnprocessableEntity("Source fields must contain plain text")
	}
	if draft.Kind != "qa" {
		draft.Answer = ""
	}
	if draft.Kind == "website" {
		link, err := url.Parse(draft.Content)
		if err != nil || (link.Scheme != "http" && link.Scheme != "https") || link.Hostname() == "" || link.User != nil {
			return nil, huma.Error422UnprocessableEntity("Enter an HTTP or HTTPS URL")
		}
	}
	item := source{}
	err = a.svc.DB.QueryRow(ctx, "insert into axiom_sources (agent_id, kind, name, content, answer) values ($1, $2, $3, $4, $5) returning "+sourceColumns,
		agentID, draft.Kind, draft.Name, draft.Content, draft.Answer).
		Scan(&item.ID, &item.Kind, &item.Name, &item.Bytes, &item.CreatedAt)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save source", err)
	}
	return &sourceCreated{Body: item}, nil
}

func (a *API) previewSource(ctx context.Context, in *sourceKey) (*sourcePreview, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	out := &sourcePreview{}
	err = a.svc.DB.QueryRow(ctx, "select kind, name, content, answer from axiom_sources where agent_id = $1 and id = $2", agentID, in.SourceID).
		Scan(&out.Body.Kind, &out.Body.Name, &out.Body.Content, &out.Body.Answer)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Source not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not preview source", err)
	}
	return out, nil
}

func (a *API) deleteSource(ctx context.Context, in *sourceKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	_, err = a.svc.DB.Exec(ctx, "delete from axiom_sources where agent_id = $1 and id = $2", agentID, in.SourceID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not remove source", err)
	}
	return nil, nil
}
