package agents

import (
	"context"
	"errors"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5"

	"github.com/axiom/api/internal/auth"
)

type API struct {
	svc  *Service
	auth *auth.Service
}

func Register(api huma.API, svc *Service, authSvc *auth.Service) {
	a := &API{svc: svc, auth: authSvc}
	huma.Register(api, huma.Operation{OperationID: "workspace-usage", Method: http.MethodGet, Path: "/v1/workspaces/{workspaceID}/usage"}, a.usage)
	a.registerSources(api)
	a.registerSuggestions(api)
	a.registerGuardrails(api)
	a.registerActions(api)
	a.registerBilling(api)
	a.registerIntegrations(api)
	a.registerBackstage(api)
	a.registerWidgets(api)
	a.registerMissions(api)
	a.startMissions()
	a.registerOutbound(api)
	a.startOutbound()
	a.registerVoice(api)
	a.registerKeys(api)
	a.registerChannels(api)
	a.registerInstructions(api)
	a.registerContacts(api)
	a.registerConversations(api)
	a.registerAnalytics(api)
	a.registerProcedures(api)
	a.registerTests(api)
	a.registerWidget(api)
	a.registerStreaming(api)

	huma.Register(api, huma.Operation{
		OperationID: "list-agents",
		Method:      http.MethodGet,
		Path:        "/v1/workspaces/{workspaceID}/agents",
		Summary:     "List the agents in a workspace",
		Tags:        []string{"agents"},
	}, a.list)

	huma.Register(api, huma.Operation{
		OperationID:   "create-agent",
		Method:        http.MethodPost,
		Path:          "/v1/workspaces/{workspaceID}/agents",
		Summary:       "Create an agent",
		Tags:          []string{"agents"},
		DefaultStatus: http.StatusCreated,
	}, a.create)

	huma.Register(api, huma.Operation{OperationID: "rename-agent", Method: http.MethodPatch, Path: "/v1/workspaces/{workspaceID}/agents/{agentID}"}, a.renameAgent)

	huma.Register(api, huma.Operation{
		OperationID: "delete-agent",
		Method:      http.MethodDelete,
		Path:        "/v1/workspaces/{workspaceID}/agents/{agentID}",
	}, a.deleteAgent)

	huma.Register(api, huma.Operation{
		OperationID: "get-agent",
		Method:      http.MethodGet,
		Path:        "/v1/workspaces/{workspaceID}/agents/{agentID}",
		Summary:     "Get one agent",
		Tags:        []string{"agents"},
	}, a.get)
}

type listInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
}

type listOutput struct {
	Body struct {
		Agents []Agent `json:"agents"`
	}
}

type GetInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	AgentID     string `path:"agentID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
}

type getOutput struct {
	Body Agent
}

type createInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
	Body        struct {
		Name string `json:"name" required:"true" minLength:"1" maxLength:"80"`
		Role string `json:"role,omitempty" maxLength:"60"`
	}
}

type createOutput struct {
	Body Agent
}

// memberRole resolves the workspace and the caller's role in it.
func (a *API) memberRole(ctx context.Context, session, workspaceID string) (uuid.UUID, string, error) {
	wsID, err := uuid.Parse(workspaceID)
	if err != nil {
		return uuid.Nil, "", huma.Error422UnprocessableEntity("Invalid workspace id")
	}

	user, err := a.auth.SessionUser(ctx, session)
	if errors.Is(err, auth.ErrNoSession) {
		return uuid.Nil, "", huma.Error401Unauthorized("Not signed in")
	}
	if err != nil {
		return uuid.Nil, "", huma.Error500InternalServerError("Could not verify your session", err)
	}

	role, err := a.auth.Role(ctx, user.ID, wsID)
	if err != nil {
		if errors.Is(err, auth.ErrNotMember) {
			return uuid.Nil, "", huma.Error403Forbidden("You do not have access to this workspace")
		}
		return uuid.Nil, "", huma.Error500InternalServerError("Could not verify workspace access", err)
	}
	return wsID, role, nil
}

func (a *API) member(ctx context.Context, session, workspaceID string, write ...bool) (uuid.UUID, error) {
	wsID, role, err := a.memberRole(ctx, session, workspaceID)
	if err != nil {
		return uuid.Nil, err
	}
	if len(write) > 0 && write[0] && role != "owner" && role != "member" {
		return uuid.Nil, huma.Error403Forbidden("You cannot modify sources in this workspace")
	}
	return wsID, nil
}

func (a *API) list(ctx context.Context, in *listInput) (*listOutput, error) {
	wsID, err := a.member(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}

	agents, err := a.svc.List(ctx, wsID)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load agents", err)
	}

	out := &listOutput{}
	out.Body.Agents = agents
	return out, nil
}

func (a *API) get(ctx context.Context, in *GetInput) (*getOutput, error) {
	wsID, err := a.member(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}

	agentID, err := uuid.Parse(in.AgentID)
	if err != nil {
		return nil, huma.Error422UnprocessableEntity("Invalid agent id")
	}

	agent, err := a.svc.Get(ctx, wsID, agentID)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, huma.Error404NotFound("Agent not found")
	}
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load the agent", err)
	}
	return &getOutput{Body: *agent}, nil
}

func (a *API) create(ctx context.Context, in *createInput) (*createOutput, error) {
	wsID, err := a.member(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}

	agent, err := a.svc.Create(ctx, wsID, in.Body.Name, in.Body.Role)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not create the agent", err)
	}
	return &createOutput{Body: *agent}, nil
}
