package agents

import (
	"context"
	"net/http"

	"github.com/danielgtaylor/huma/v2"
)

type analyticsInput struct {
	GetInput
	Days int `query:"days" required:"false" minimum:"7" maximum:"90"`
}
type analyticsDaily struct {
	Day   string `json:"day"`
	Count int64  `json:"count"`
}
type analyticsOutput struct {
	Body struct {
		Days       int              `json:"days"`
		Total      int64            `json:"total"`
		Open       int64            `json:"open"`
		Resolved   int64            `json:"resolved"`
		Escalated  int64            `json:"escalated"`
		Messages   int64            `json:"messages"`
		Web        int64            `json:"web"`
		Playground int64            `json:"playground"`
		Daily      []analyticsDaily `json:"daily"`
	}
}

func (a *API) registerAnalytics(api huma.API) {
	huma.Register(api, huma.Operation{OperationID: "agent-analytics", Method: http.MethodGet, Path: "/v1/workspaces/{workspaceID}/agents/{agentID}/analytics"}, a.agentAnalytics)
}

func (a *API) agentAnalytics(ctx context.Context, in *analyticsInput) (*analyticsOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	days := in.Days
	if days == 0 {
		days = 30
	}
	if days != 7 && days != 30 && days != 90 {
		return nil, huma.Error422UnprocessableEntity("Choose 7, 30, or 90 days")
	}
	out := &analyticsOutput{}
	out.Body.Days = days
	err = a.svc.DB.QueryRow(ctx, `select count(*),
 count(*) filter (where status='open'),
 count(*) filter (where status='resolved'),
 count(*) filter (where status='escalated'),
 count(*) filter (where channel='web'),
 count(*) filter (where channel='playground')
		from axiom_conversations where agent_id=$1 and created_at >= (((now() at time zone 'UTC')::date-($2::int-1))::timestamp at time zone 'UTC')`, agentID, days).Scan(
		&out.Body.Total, &out.Body.Open, &out.Body.Resolved, &out.Body.Escalated, &out.Body.Web, &out.Body.Playground)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load analytics", err)
	}
	err = a.svc.DB.QueryRow(ctx, `select count(*) from axiom_conversation_messages m join axiom_conversations c on c.id=m.conversation_id where c.agent_id=$1 and c.created_at>=(((now() at time zone 'UTC')::date-($2::int-1))::timestamp at time zone 'UTC')`, agentID, days).Scan(&out.Body.Messages)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not count conversation messages", err)
	}
	rows, err := a.svc.DB.Query(ctx, `with dates as (
 select generate_series(((now() at time zone 'UTC')::date-($2::int-1)),(now() at time zone 'UTC')::date,interval '1 day')::date as day
), counts as (
 select (created_at at time zone 'UTC')::date as day,count(*)::bigint as count from axiom_conversations
 where agent_id=$1 and created_at>=(((now() at time zone 'UTC')::date-($2::int-1))::timestamp at time zone 'UTC') group by 1
)
select to_char(d.day,'YYYY-MM-DD'),coalesce(c.count,0)::bigint from dates d left join counts c using(day) order by d.day`, agentID, days)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not load analytics timeline", err)
	}
	defer rows.Close()
	out.Body.Daily = make([]analyticsDaily, 0, days)
	for rows.Next() {
		var item analyticsDaily
		if err = rows.Scan(&item.Day, &item.Count); err != nil {
			return nil, huma.Error500InternalServerError("Could not read analytics timeline", err)
		}
		out.Body.Daily = append(out.Body.Daily, item)
	}
	if err = rows.Err(); err != nil {
		return nil, huma.Error500InternalServerError("Could not finish reading analytics timeline", err)
	}
	return out, nil
}
