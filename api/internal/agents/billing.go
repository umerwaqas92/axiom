package agents

import (
	"context"
	"net/http"
	"time"

	"github.com/danielgtaylor/huma/v2"
)

type planLimits struct {
	Credits int `json:"credits"`
	Agents  int `json:"agents"`
	Seats   int `json:"seats"`
	Price   int `json:"price"`
}

var planCatalog = map[string]planLimits{
	"free":     {Credits: 50, Agents: 3, Seats: 3, Price: 0},
	"pro":      {Credits: 5000, Agents: 10, Seats: 10, Price: 79},
	"business": {Credits: 25000, Agents: 50, Seats: 50, Price: 249},
}

type billingOutput struct {
	Body struct {
		Plan         string `json:"plan"`
		Role         string `json:"role"`
		CreditsUsed  int64  `json:"credits_used"`
		CreditLimit  int    `json:"credit_limit"`
		Agents       int64  `json:"agents"`
		AgentLimit   int    `json:"agent_limit"`
		Members      int64  `json:"members"`
		SeatLimit    int    `json:"seat_limit"`
		PeriodStart  string `json:"period_start"`
		PeriodEnd    string `json:"period_end"`
		CheckoutLive bool   `json:"checkout_live"`
	}
}

type billingPlanInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
	Body        struct {
		Plan string `json:"plan" enum:"free,pro,business"`
	}
}

func (a *API) registerBilling(api huma.API) {
	const path = "/v1/workspaces/{workspaceID}/billing"
	huma.Register(api, huma.Operation{OperationID: "workspace-billing", Method: http.MethodGet, Path: path}, a.workspaceBilling)
	huma.Register(api, huma.Operation{OperationID: "change-plan", Method: http.MethodPatch, Path: path}, a.changePlan)
}

func billingPeriod() (time.Time, time.Time) {
	now := time.Now().UTC()
	start := time.Date(now.Year(), now.Month(), 1, 0, 0, 0, 0, time.UTC)
	return start, start.AddDate(0, 1, 0)
}

func (a *API) workspaceBilling(ctx context.Context, in *listInput) (*billingOutput, error) {
	wsID, role, err := a.memberRole(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	start, end := billingPeriod()
	out := &billingOutput{}
	out.Body.Role = role
	out.Body.PeriodStart = start.Format(time.DateOnly)
	out.Body.PeriodEnd = end.AddDate(0, 0, -1).Format(time.DateOnly)
	err = a.svc.DB.QueryRow(ctx, `select plan from axiom_workspaces where id=$1`, wsID).Scan(&out.Body.Plan)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load the plan", err)
	}
	limits, ok := planCatalog[out.Body.Plan]
	if !ok {
		limits = planCatalog["free"]
	}
	out.Body.CreditLimit = limits.Credits
	out.Body.AgentLimit = limits.Agents
	out.Body.SeatLimit = limits.Seats
	if err := a.svc.DB.QueryRow(ctx, `select coalesce(sum(amount),0) from axiom_credit_ledger
 where workspace_id=$1 and created_at >= $2 and created_at < $3`, wsID, start, end).Scan(&out.Body.CreditsUsed); err != nil {
		return nil, huma.Error500InternalServerError("Could not load credit usage", err)
	}
	if err := a.svc.DB.QueryRow(ctx, `select count(*) from axiom_agents where workspace_id=$1`, wsID).Scan(&out.Body.Agents); err != nil {
		return nil, huma.Error500InternalServerError("Could not count agents", err)
	}
	if err := a.svc.DB.QueryRow(ctx, `select count(*) from axiom_members where workspace_id=$1`, wsID).Scan(&out.Body.Members); err != nil {
		return nil, huma.Error500InternalServerError("Could not count members", err)
	}
	return out, nil
}

func (a *API) changePlan(ctx context.Context, in *billingPlanInput) (*billingOutput, error) {
	wsID, role, err := a.memberRole(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	if role != "owner" {
		return nil, huma.Error403Forbidden("Only the workspace owner can change the plan")
	}
	if _, ok := planCatalog[in.Body.Plan]; !ok {
		return nil, huma.Error422UnprocessableEntity("Unknown plan")
	}
	if _, err := a.svc.DB.Exec(ctx, `update axiom_workspaces set plan=$2 where id=$1`, wsID, in.Body.Plan); err != nil {
		return nil, huma.Error500InternalServerError("Could not change the plan", err)
	}
	return a.workspaceBilling(ctx, &listInput{WorkspaceID: in.WorkspaceID, Session: in.Session})
}
