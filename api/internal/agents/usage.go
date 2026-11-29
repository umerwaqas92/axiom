package agents

import (
	"context"
	"github.com/danielgtaylor/huma/v2"
	"github.com/jackc/pgx/v5"
	"time"
)

type usageInput struct {
	WorkspaceID string `path:"workspaceID" format:"uuid"`
	Session     string `cookie:"ax_session" required:"false"`
	Period      string `query:"period" enum:"month,previous,90d" default:"month"`
}
type agentUsage struct {
	Agent         string `json:"agent"`
	Name          string `json:"name"`
	Credits       int64  `json:"credits"`
	Conversations int64  `json:"conversations"`
}
type usageOutput struct {
	Body struct {
		From    string       `json:"from"`
		Through string       `json:"through"`
		Agents  []agentUsage `json:"agents"`
	}
}

func (a *API) usage(ctx context.Context, in *usageInput) (*usageOutput, error) {
	ws, err := a.member(ctx, in.Session, in.WorkspaceID)
	if err != nil {
		return nil, err
	}
	today := time.Now().UTC().Truncate(24 * time.Hour)
	start := time.Date(today.Year(), today.Month(), 1, 0, 0, 0, 0, time.UTC)
	end := today.AddDate(0, 0, 1)
	switch in.Period {
	case "previous":
		end = start
		start = start.AddDate(0, -1, 0)
	case "90d":
		start = end.AddDate(0, 0, -90)
	}
	rows, err := a.svc.DB.Query(ctx, `with usage as (
 select agent_id, sum(amount)::bigint as credits, count(distinct conversation_id) as chats
 from axiom_credit_ledger where workspace_id=$1 and created_at >= $2 and created_at < $3 group by agent_id
 ), agents as (select id,name from axiom_agents where workspace_id=$1)
 select coalesce(agents.id::text,''),coalesce(agents.name,'Unassigned'),coalesce(credits,0),coalesce(chats,0)
 from agents full join usage on usage.agent_id=agents.id order by 3 desc,2,1`, ws, start, end)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load workspace usage", err)
	}
	items, err := pgx.CollectRows(rows, pgx.RowToStructByPos[agentUsage])
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not read workspace usage", err)
	}
	out := &usageOutput{}
	out.Body.From = start.Format(time.DateOnly)
	out.Body.Through = end.AddDate(0, 0, -1).Format(time.DateOnly)
	out.Body.Agents = items
	return out, nil
}
