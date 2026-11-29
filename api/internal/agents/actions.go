package agents

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"strings"
	"time"
	"unicode"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"
)

type agentAction struct {
	ID          uuid.UUID  `json:"id"`
	Name        string     `json:"name"`
	Description string     `json:"description"`
	Kind        string     `json:"kind" enum:"webhook,collect_lead,widget"`
	URL         string     `json:"url"`
	Method      string     `json:"method" enum:"POST,GET"`
	WidgetID    *uuid.UUID `json:"widget_id"`
	Enabled     bool       `json:"enabled"`
	CreatedAt   time.Time  `json:"created_at"`
	UpdatedAt   time.Time  `json:"updated_at"`
	LastStatus  string     `json:"last_status"`
	Runs        int        `json:"runs"`
}

type actionDraft struct {
	Name        string     `json:"name" maxLength:"80"`
	Description string     `json:"description" maxLength:"500"`
	Kind        string     `json:"kind" enum:"webhook,collect_lead,widget"`
	URL         string     `json:"url" maxLength:"2000"`
	Method      string     `json:"method" enum:"POST,GET"`
	WidgetID    *uuid.UUID `json:"widget_id"`
	Enabled     bool       `json:"enabled"`
}

type actionListOutput struct {
	Body struct {
		Actions []agentAction `json:"actions"`
	}
}
type actionOutput struct{ Body agentAction }

type actionCreateInput struct {
	GetInput
	Body actionDraft
}
type actionUpdateInput struct {
	GetInput
	ActionID uuid.UUID `path:"actionID"`
	Body     actionDraft
}
type actionKey struct {
	GetInput
	ActionID uuid.UUID `path:"actionID"`
}
type actionTestInput struct {
	GetInput
	ActionID uuid.UUID `path:"actionID"`
	Body     struct {
		Input string `json:"input" maxLength:"4000"`
	}
}
type actionTestOutput struct {
	Body struct {
		Status   string `json:"status"`
		Response string `json:"response"`
	}
}
type actionRun struct {
	ID        int64     `json:"id"`
	Status    string    `json:"status"`
	Request   string    `json:"request"`
	Response  string    `json:"response"`
	CreatedAt time.Time `json:"created_at"`
}
type actionRunsOutput struct {
	Body struct {
		Runs []actionRun `json:"runs"`
	}
}

const actionColumns = `id, name, description, kind, url, method, widget_id, enabled, created_at, updated_at`

func (a *API) registerActions(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/actions"
	huma.Register(api, huma.Operation{OperationID: "list-actions", Method: http.MethodGet, Path: path}, a.listActions)
	huma.Register(api, huma.Operation{OperationID: "create-action", Method: http.MethodPost, Path: path, DefaultStatus: http.StatusCreated}, a.createAction)
	huma.Register(api, huma.Operation{OperationID: "update-action", Method: http.MethodPut, Path: path + "/{actionID}"}, a.updateAction)
	huma.Register(api, huma.Operation{OperationID: "delete-action", Method: http.MethodDelete, Path: path + "/{actionID}"}, a.deleteAction)
	huma.Register(api, huma.Operation{OperationID: "test-action", Method: http.MethodPost, Path: path + "/{actionID}/test"}, a.testAction)
	huma.Register(api, huma.Operation{OperationID: "action-runs", Method: http.MethodGet, Path: path + "/{actionID}/runs"}, a.actionRuns)
}

func (a *API) listActions(ctx context.Context, in *GetInput) (*actionListOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `
select `+actionColumns+`,
 coalesce((select r.status from axiom_action_runs r where r.action_id=axiom_agent_actions.id order by r.id desc limit 1),''),
 coalesce((select count(*) from axiom_action_runs r where r.action_id=axiom_agent_actions.id),0)
from axiom_agent_actions where agent_id=$1 order by created_at desc`, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load actions", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[agentAction])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read actions", err)
	}
	out := &actionListOutput{}
	out.Body.Actions = items
	return out, nil
}

func validateAction(draft *actionDraft) error {
	draft.Name = strings.TrimSpace(draft.Name)
	draft.Description = strings.TrimSpace(draft.Description)
	draft.URL = strings.TrimSpace(draft.URL)
	if draft.Kind == "" {
		draft.Kind = "webhook"
	}
	if draft.Method == "" {
		draft.Method = http.MethodPost
	}
	if draft.Name == "" {
		return huma.Error422UnprocessableEntity("Name the action")
	}
	if draft.Kind == "widget" {
		if draft.WidgetID == nil {
			return huma.Error422UnprocessableEntity("Choose a widget to show")
		}
		draft.URL = ""
		draft.Method = http.MethodPost
	}
	if draft.Kind == "webhook" {
		link, err := url.Parse(draft.URL)
		if err != nil || (link.Scheme != "http" && link.Scheme != "https") || link.Hostname() == "" {
			return huma.Error422UnprocessableEntity("Enter an HTTP or HTTPS endpoint URL")
		}
		if draft.Method != http.MethodPost && draft.Method != http.MethodGet {
			return huma.Error422UnprocessableEntity("Use POST or GET")
		}
	}
	return nil
}

func (a *API) createAction(ctx context.Context, in *actionCreateInput) (*actionOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateAction(&draft); err != nil {
		return nil, err
	}
	item := agentAction{}
	err = a.svc.DB.QueryRow(ctx, `insert into axiom_agent_actions(agent_id,name,description,kind,url,method,widget_id,enabled)
 values($1,$2,$3,$4,$5,$6,$7,$8) returning `+actionColumns,
		agentID, draft.Name, draft.Description, draft.Kind, draft.URL, draft.Method, draft.WidgetID, draft.Enabled).Scan(
		&item.ID, &item.Name, &item.Description, &item.Kind, &item.URL, &item.Method, &item.WidgetID, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not create action", err)
	}
	return &actionOutput{Body: item}, nil
}

func (a *API) updateAction(ctx context.Context, in *actionUpdateInput) (*actionOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	draft := in.Body
	if err := validateAction(&draft); err != nil {
		return nil, err
	}
	item := agentAction{}
	err = a.svc.DB.QueryRow(ctx, `update axiom_agent_actions set name=$3,description=$4,kind=$5,url=$6,method=$7,widget_id=$8,enabled=$9,updated_at=now()
 where agent_id=$1 and id=$2 returning `+actionColumns,
		agentID, in.ActionID, draft.Name, draft.Description, draft.Kind, draft.URL, draft.Method, draft.WidgetID, draft.Enabled).Scan(
		&item.ID, &item.Name, &item.Description, &item.Kind, &item.URL, &item.Method, &item.WidgetID, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Action not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not update action", err)
	}
	return &actionOutput{Body: item}, nil
}

func (a *API) deleteAction(ctx context.Context, in *actionKey) (*struct{}, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	_, err = a.svc.DB.Exec(ctx, "delete from axiom_agent_actions where agent_id=$1 and id=$2", agentID, in.ActionID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not delete action", err)
	}
	return nil, nil
}

func (a *API) actionRuns(ctx context.Context, in *actionKey) (*actionRunsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	rows, err := a.svc.DB.Query(ctx, `select id,status,request,response,created_at from axiom_action_runs
 where action_id=$1 and agent_id=$2 order by id desc limit 50`, in.ActionID, agentID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load runs", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[actionRun])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read runs", err)
	}
	out := &actionRunsOutput{}
	out.Body.Runs = items
	return out, nil
}

func (a *API) action(ctx context.Context, agentID, actionID uuid.UUID) (agentAction, error) {
	item := agentAction{}
	err := a.svc.DB.QueryRow(ctx, "select "+actionColumns+" from axiom_agent_actions where agent_id=$1 and id=$2", agentID, actionID).
		Scan(&item.ID, &item.Name, &item.Description, &item.Kind, &item.URL, &item.Method, &item.WidgetID, &item.Enabled, &item.CreatedAt, &item.UpdatedAt)
	return item, err
}

func (a *API) testAction(ctx context.Context, in *actionTestInput) (*actionTestOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	item, err := a.action(ctx, agentID, in.ActionID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Action not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load action", err)
	}
	input := in.Body.Input
	if strings.TrimSpace(input) == "" {
		input = "Test request from Axiom"
	}
	args, _ := json.Marshal(map[string]string{"input": input, "notes": input})
	status, response := a.executeAction(ctx, agentID, item, nil, input, string(args))
	out := &actionTestOutput{}
	out.Body.Status = status
	out.Body.Response = response
	return out, nil
}

// --- tools -------------------------------------------------------------

type chatWidgetView struct {
	ID          uuid.UUID     `json:"id"`
	Kind        string        `json:"kind"`
	Title       string        `json:"title"`
	Body        string        `json:"body"`
	ButtonLabel string        `json:"button_label"`
	URL         string        `json:"url"`
	Fields      []widgetField `json:"fields"`
}

type chatTool struct {
	Name        string
	Description string
	Parameters  map[string]any
	Action      agentAction
}

func toolName(action agentAction) string {
	var b strings.Builder
	for _, r := range strings.ToLower(action.Name) {
		if unicode.IsLetter(r) || unicode.IsDigit(r) {
			b.WriteRune(r)
		} else if b.Len() > 0 {
			b.WriteRune('_')
		}
	}
	base := strings.Trim(b.String(), "_")
	if base == "" {
		base = "action"
	}
	if runes := []rune(base); len(runes) > 40 {
		base = string(runes[:40])
	}
	return base + "_" + strings.ReplaceAll(action.ID.String()[:8], "-", "")
}

func (a *API) agentTools(ctx context.Context, agentID uuid.UUID) ([]chatTool, error) {
	rows, err := a.svc.DB.Query(ctx, "select "+actionColumns+", ''::text, 0 from axiom_agent_actions where agent_id=$1 and enabled order by created_at", agentID)
	if err != nil {
		return nil, err
	}
	actions, err := pgx.CollectRows(rows, pgx.RowToStructByPos[agentAction])
	if err != nil {
		return nil, err
	}
	tools := make([]chatTool, 0, len(actions))
	for _, action := range actions {
		tool := chatTool{
			Name:        toolName(action),
			Description: action.Name + ": " + action.Description,
			Action:      action,
		}
		if action.Kind == "widget" {
			tool.Parameters = map[string]any{
				"type":       "object",
				"properties": map[string]any{},
			}
		} else if action.Kind == "collect_lead" {
			tool.Parameters = map[string]any{
				"type": "object",
				"properties": map[string]any{
					"name":  map[string]any{"type": "string", "description": "The visitor's full name."},
					"email": map[string]any{"type": "string", "description": "The visitor's email address."},
					"notes": map[string]any{"type": "string", "description": "Anything else worth passing to the team."},
				},
				"required": []string{"name", "email"},
			}
		} else {
			tool.Parameters = map[string]any{
				"type": "object",
				"properties": map[string]any{
					"input": map[string]any{"type": "string", "description": "The request or details to send to this action endpoint."},
				},
				"required": []string{"input"},
			}
		}
		tools = append(tools, tool)
	}
	return tools, nil
}

func truncateText(text string, max int) string {
	runes := []rune(text)
	if len(runes) <= max {
		return text
	}
	return string(runes[:max]) + "…"
}

// executeAction runs one action and records the attempt. It always returns a
// short text result for the model plus a status for the run log.
func (a *API) executeAction(ctx context.Context, agentID uuid.UUID, action agentAction, convID *uuid.UUID, input, rawArgs string) (string, string) {
	status, response := "ok", ""
	if action.Kind == "widget" {
		status, response = "ok", "Displayed widget "+action.Name+"."
	} else if action.Kind == "collect_lead" {
		var args struct {
			Name  string `json:"name"`
			Email string `json:"email"`
			Notes string `json:"notes"`
		}
		_ = json.Unmarshal([]byte(rawArgs), &args)
		if args.Name == "" || args.Email == "" {
			status, response = "error", "Missing name or email."
		} else {
			if _, err := a.svc.DB.Exec(ctx, `insert into axiom_contacts(agent_id,name,email) values($1,$2,$3)`,
				agentID, args.Name, args.Email); err != nil {
				status, response = "error", "Could not save the lead."
			} else {
				if convID != nil {
					_, _ = a.svc.DB.Exec(ctx, `update axiom_conversations set visitor_name=$2, visitor_email=$3, updated_at=now() where id=$1`,
						*convID, args.Name, args.Email)
				}
				lead := map[string]any{"name": args.Name, "email": args.Email, "notes": args.Notes}
				if convID != nil {
					lead["conversation_id"] = convID.String()
				}
				go a.dispatchEvent(context.Background(), agentID, "lead.captured", lead)
				response = fmt.Sprintf("Lead captured for %s <%s>.", args.Name, args.Email)
			}
		}
	} else if action.URL == "" {
		status, response = "error", "This action has no endpoint."
	} else {
		{
			var body io.Reader
			endpoint := action.URL
			if action.Method == http.MethodGet {
				sep := "?"
				if strings.Contains(endpoint, "?") {
					sep = "&"
				}
				endpoint += sep + "input=" + url.QueryEscape(input)
			} else {
				payload, _ := json.Marshal(map[string]any{
					"action":          action.Name,
					"conversation_id": convID,
					"input":           input,
					"arguments":       json.RawMessage(rawArgs),
				})
				body = bytes.NewReader(payload)
			}
			req, err := http.NewRequestWithContext(ctx, action.Method, endpoint, body)
			if err != nil {
				response = "Invalid action endpoint."
			} else {
				req.Header.Set("Content-Type", "application/json")
				req.Header.Set("User-Agent", "AxiomActions/1.0")
				client := http.Client{Timeout: 15 * time.Second}
				res, callErr := client.Do(req)
				if callErr != nil {
					response = "The action endpoint could not be reached."
				} else {
					defer res.Body.Close()
					data, _ := io.ReadAll(io.LimitReader(res.Body, 4096))
					response = truncateText(strings.TrimSpace(string(data)), 1200)
					if res.StatusCode >= 300 {
						status = "error"
					}
					if response == "" {
						response = res.Status
					}
				}
			}
		}
	}
	_, _ = a.svc.DB.Exec(ctx, `insert into axiom_action_runs(action_id,agent_id,conversation_id,status,request,response)
 values($1,$2,$3,$4,$5,$6)`, action.ID, agentID, convID, status, truncateText(rawArgs, 2000), truncateText(response, 2000))
	return status, truncateText(response, 2000)
}

// executeTool finds the action behind a tool name and runs it.
func (a *API) executeTool(ctx context.Context, agentID uuid.UUID, tools []chatTool, convID *uuid.UUID, name, args string) (string, *chatWidgetView, error) {
	for _, tool := range tools {
		if tool.Name == name {
			_, response := a.executeAction(ctx, agentID, tool.Action, convID, args, args)
			if response == "" {
				response = "The action ran but returned no content."
			}
			var view *chatWidgetView
			if tool.Action.Kind == "widget" && tool.Action.WidgetID != nil {
				item, err := a.widget(ctx, agentID, *tool.Action.WidgetID)
				if err == nil {
					view = &chatWidgetView{
						ID: item.ID, Kind: item.Kind, Title: item.Title, Body: item.Body,
						ButtonLabel: item.ButtonLabel, URL: item.URL, Fields: item.Fields,
					}
				}
			}
			return response, view, nil
		}
	}
	return "", nil, fmt.Errorf("unknown action %s", name)
}
