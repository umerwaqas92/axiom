package agents

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type integration struct {
	ID         uuid.UUID `json:"id"`
	Name       string    `json:"name"`
	URL        string    `json:"url"`
	Events     []string  `json:"events"`
	Enabled    bool      `json:"enabled"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`
	LastStatus string    `json:"last_status"`
	Deliveries int       `json:"deliveries"`
}

type integrationDraft struct {
	Name    string   `json:"name" maxLength:"80"`
	URL     string   `json:"url" maxLength:"2000"`
	Events  []string `json:"events" maxItems:"10"`
	Enabled bool     `json:"enabled"`
}

var integrationEvents = map[string]bool{
	"conversation.created":   true,
	"conversation.escalated": true,
	"message.staff":          true,
	"lead.captured":          true,
}

type integrationListOutput struct {
	Body struct {
		Integrations []integration `json:"integrations"`
	}
}
type integrationOutput struct{ Body integration }

type integrationCreateInput struct {
	GetInput
	Body integrationDraft
}
type integrationUpdateInput struct {
	GetInput
	IntegrationID uuid.UUID `path:"integrationID"`
	Body          integrationDraft
}
type integrationKey struct {
	GetInput
	IntegrationID uuid.UUID `path:"integrationID"`
}
type integrationTestOutput struct {
	Body struct {
		Status   string `json:"status"`
		Response string `json:"response"`
	}
}
type delivery struct {
	ID        int64     `json:"id"`
	Event     string    `json:"event"`
	Status    string    `json:"status"`
	Response  string    `json:"response"`
	CreatedAt time.Time `json:"created_at"`
}
type deliveriesOutput struct {
	Body struct {
		Deliveries []delivery `json:"deliveries"`
	}
}

const integrationColumns = `id, name, url, events, enabled, created_at, updated_at`

func (a *API) registerIntegrations(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/integrations"
	huma.Register(api, huma.Operation{OperationID: "list-integrations", Method: http.MethodGet, Path: path}, a.listIntegrations)
	huma.Register(api, huma.Operation{OperationID: "create-integration", Method: http.MethodPost, Path: path, DefaultStatus: http.StatusCreated}, a.createIntegration)
	huma.Register(api, huma.Operation{OperationID: "update-integration", Method: http.MethodPut, Path: path + "/{integrationID}"}, a.updateIntegration)
	huma.Register(api, huma.Operation{OperationID: "delete-integration", Method: http.MethodDelete, Path: path + "/{integrationID}"}, a.deleteIntegration)
	huma.Register(api, huma.Operation{OperationID: "test-integration", Method: http.MethodPost, Path: path + "/{integrationID}/test"}, a.testIntegration)
	huma.Register(api, huma.Operation{OperationID: "integration-deliveries", Method: http.MethodGet, Path: path + "/{integrationID}/deliveries"}, a.integrationDeliveries)
}

func (a *API) listIntegrations(ctx context.Context, in *GetInput) (*integrationListOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select `+integrationColumns+`,
 coalesce((select d.status from axiom_integration_deliveries d where d.integration_id=axiom_agent_integrations.id order by d.id desc limit 1),''),
 coalesce((select count(*) from axiom_integration_deliveries d where d.integration_id=axiom_agent_integrations.id),0)
 from axiom_agent_integrations where agent_id=$1 order by created_at desc`, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load integrations", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[integration])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read integrations", err)
	}
	out := &integrationListOutput{}
	out.Body.Integrations = items
	return out, nil
}

func validateIntegration(draft *integrationDraft) error {
	draft.Name = strings.TrimSpace(draft.Name)
	draft.URL = strings.TrimSpace(draft.URL)
	if draft.Name == "" {
		return huma.Error422UnprocessableEntity("Name the integration")
	}
	link, err := url.Parse(draft.URL)
	if err != nil || (link.Scheme != "http" && link.Scheme != "https") || link.Hostname() == "" {
		return huma.Error422UnprocessableEntity("Enter an HTTP or HTTPS webhook URL")
	}
	cleaned := make([]string, 0, len(draft.Events))
	seen := map[string]bool{}
	for _, event := range draft.Events {
		event = strings.TrimSpace(event)
		if event == "" || seen[event] {
			continue
		}
		if !integrationEvents[event] {
			return huma.Error422UnprocessableEntity("Unknown event " + event)
		}
		seen[event] = true
		cleaned = append(cleaned, event)
	}
	if len(cleaned) == 0 {
		return huma.Error422UnprocessableEntity("Choose at least one event")
	}
	draft.Events = cleaned
	return nil
}

func (a *API) createIntegration(ctx context.Context, in *integrationCreateInput) (*integrationOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateIntegration(&draft); err != nil {
		return nil, err
	}
	events, _ := json.Marshal(draft.Events)
	item := integration{}
	err = a.svc.DB.QueryRow(ctx, `insert into axiom_agent_integrations(agent_id,name,url,events,enabled)
 values($1,$2,$3,$4,$5) returning `+integrationColumns,
		agentID, draft.Name, draft.URL, string(events), draft.Enabled).Scan(
		&item.ID, &item.Name, &item.URL, &item.Events, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not create integration", err)
	}
	return &integrationOutput{Body: item}, nil
}

func (a *API) updateIntegration(ctx context.Context, in *integrationUpdateInput) (*integrationOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateIntegration(&draft); err != nil {
		return nil, err
	}
	events, _ := json.Marshal(draft.Events)
	item := integration{}
	err = a.svc.DB.QueryRow(ctx, `update axiom_agent_integrations
 set name=$3,url=$4,events=$5,enabled=$6,updated_at=now()
 where agent_id=$1 and id=$2 returning `+integrationColumns,
		agentID, in.IntegrationID, draft.Name, draft.URL, string(events), draft.Enabled).Scan(
		&item.ID, &item.Name, &item.URL, &item.Events, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Integration not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not update integration", err)
	}
	return &integrationOutput{Body: item}, nil
}

func (a *API) deleteIntegration(ctx context.Context, in *integrationKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	if _, err := a.svc.DB.Exec(ctx, "delete from axiom_agent_integrations where agent_id=$1 and id=$2", agentID, in.IntegrationID); err != nil {
		return nil, huma.Error500InternalServerError("Could not delete integration", err)
	}
	return nil, nil
}

func (a *API) integration(ctx context.Context, agentID, integrationID uuid.UUID) (integration, error) {
	item := integration{}
	err := a.svc.DB.QueryRow(ctx, "select "+integrationColumns+" from axiom_agent_integrations where agent_id=$1 and id=$2", agentID, integrationID).
		Scan(&item.ID, &item.Name, &item.URL, &item.Events, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	return item, err
}

// deliver posts a payload to one integration and records the attempt.
func (a *API) deliver(ctx context.Context, agentID uuid.UUID, item integration, payload map[string]any) (string, string) {
	body, err := json.Marshal(payload)
	if err != nil {
		return "error", "Could not encode the payload"
	}
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, item.URL, bytes.NewReader(body))
	if err != nil {
		return "error", "Invalid webhook URL"
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("User-Agent", "AxiomIntegrations/1.0")
	client := http.Client{Timeout: 10 * time.Second}
	status, response := "ok", ""
	res, err := client.Do(req)
	if err != nil {
		status, response = "error", "The webhook endpoint could not be reached."
	} else {
		defer res.Body.Close()
		data, _ := io.ReadAll(io.LimitReader(res.Body, 2048))
		response = truncateText(strings.TrimSpace(string(data)), 800)
		if res.StatusCode >= 300 {
			status = "error"
		}
		if response == "" {
			response = res.Status
		}
	}
	event, _ := payload["event"].(string)
	_, _ = a.svc.DB.Exec(context.Background(), `insert into axiom_integration_deliveries(integration_id,agent_id,event,status,response)
 values($1,$2,$3,$4,$5)`, item.ID, agentID, event, status, truncateText(response, 1000))
	return status, response
}

// dispatchEvent sends an event to every enabled integration subscribed to it.
func (a *API) dispatchEvent(ctx context.Context, agentID uuid.UUID, event string, data map[string]any) {
	rows, err := a.svc.DB.Query(ctx, "select "+integrationColumns+", ''::text, 0 from axiom_agent_integrations where agent_id=$1 and enabled", agentID)
	if err != nil {
		return
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[integration])
	if err != nil {
		return
	}
	for _, item := range items {
		subscribed := false
		for _, name := range item.Events {
			if name == event {
				subscribed = true
				break
			}
		}
		if !subscribed {
			continue
		}
		payload := map[string]any{
			"event":      event,
			"agent_id":   agentID.String(),
			"created_at": time.Now().UTC().Format(time.RFC3339),
			"data":       data,
		}
		a.deliver(ctx, agentID, item, payload)
	}
}

func (a *API) testIntegration(ctx context.Context, in *integrationKey) (*integrationTestOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	item, err := a.integration(ctx, agentID, in.IntegrationID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Integration not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load integration", err)
	}
	status, response := a.deliver(ctx, agentID, item, map[string]any{
		"event":      "test",
		"agent_id":   agentID.String(),
		"created_at": time.Now().UTC().Format(time.RFC3339),
		"data":       map[string]any{"message": "Test delivery from Axiom"},
	})
	out := &integrationTestOutput{}
	out.Body.Status = status
	out.Body.Response = response
	return out, nil
}

func (a *API) integrationDeliveries(ctx context.Context, in *integrationKey) (*deliveriesOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select id,event,status,response,created_at from axiom_integration_deliveries
 where integration_id=$1 and agent_id=$2 order by id desc limit 50`, in.IntegrationID, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load deliveries", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[delivery])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read deliveries", err)
	}
	out := &deliveriesOutput{}
	out.Body.Deliveries = items
	return out, nil
}
