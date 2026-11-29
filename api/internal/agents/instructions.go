package agents

import (
	"context"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
)

type instructionsBody struct {
	Instructions string  `json:"instructions" maxLength:"30000"`
	Guardrails   string  `json:"guardrails" maxLength:"30000"`
	Temperature  float64 `json:"temperature" minimum:"0" maximum:"1"`
}

type instructionsInput struct {
	GetInput
	Body instructionsBody
}

type instructionsOutput struct {
	Body instructionsBody
}

func (a *API) registerInstructions(api huma.API) {
	const base = "/v1/workspaces/{workspaceID}/agents/{agentID}"
	huma.Register(api, huma.Operation{OperationID: "publish-agent", Method: http.MethodPost, Path: base + "/publish"}, a.publish)
	huma.Register(api, huma.Operation{OperationID: "agent-versions", Method: http.MethodGet, Path: base + "/versions"}, a.versions)
	huma.Register(api, huma.Operation{OperationID: "playground-chat", Method: http.MethodPost, Path: base + "/playground/messages"}, a.playground)
	const path = "/v1/workspaces/{workspaceID}/agents/{agentID}/instructions"
	huma.Register(api, huma.Operation{OperationID: "get-instructions", Method: http.MethodGet, Path: path}, a.getInstructions)
	huma.Register(api, huma.Operation{OperationID: "save-instructions", Method: http.MethodPut, Path: path}, a.saveInstructions)
}

func (a *API) getInstructions(ctx context.Context, in *GetInput) (*instructionsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, *in, false)
	if err != nil {
		return nil, err
	}
	out := &instructionsOutput{}
	err = a.svc.DB.QueryRow(ctx, "select instructions, guardrails, temperature from axiom_agents where id=$1", agentID).Scan(&out.Body.Instructions, &out.Body.Guardrails, &out.Body.Temperature)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load instructions", err)
	}
	return out, nil
}

func (a *API) saveInstructions(ctx context.Context, in *instructionsInput) (*instructionsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, true)
	if err != nil {
		return nil, err
	}
	result, err := a.svc.DB.Exec(ctx, "update axiom_agents set instructions=$2, guardrails=$3, temperature=$4 where id=$1", agentID, in.Body.Instructions, in.Body.Guardrails, in.Body.Temperature)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not save instructions", err)
	}
	if result.RowsAffected() == 0 {
		return nil, huma.Error404NotFound("Agent not found")
	}
	return &instructionsOutput{Body: in.Body}, nil
}
