package agents

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"time"

	"github.com/danielgtaylor/huma/v2"
)

type backstageInput struct {
	GetInput
	Body struct {
		Messages []chatTurn `json:"messages" minItems:"1" maxItems:"12"`
	}
}

type backstageOutput struct {
	Body struct {
		Reply string `json:"reply"`
	}
}

func (a *API) registerBackstage(api huma.API) {
	huma.Register(api, huma.Operation{
		OperationID:  "backstage-messages",
		Method:       http.MethodPost,
		Path:         "/v1/workspaces/{workspaceID}/agents/{agentID}/backstage/messages",
		MaxBodyBytes: 65536,
	}, a.backstage)
}

func (a *API) backstage(ctx context.Context, in *backstageInput) (*backstageOutput, error) {
	agentID, err := a.authorizedAgent(ctx, in.GetInput, false)
	if err != nil {
		return nil, err
	}
	messages := in.Body.Messages
	if len(messages) == 0 || messages[len(messages)-1].Role != "user" {
		return nil, huma.Error422UnprocessableEntity("Ask a question")
	}
	instructions, err := a.getInstructions(ctx, &in.GetInput)
	if err != nil {
		return nil, err
	}

	snapshot := map[string]any{}
	var name, status string
	_ = a.svc.DB.QueryRow(ctx, `select name,status from axiom_agents where id=$1`, agentID).Scan(&name, &status)
	snapshot["agent"] = map[string]string{"name": name, "status": status}
	snapshot["instructions"] = truncateText(instructions.Body.Instructions, 1500)
	snapshot["guardrails"] = truncateText(instructions.Body.Guardrails, 800)

	var total, open, resolved, escalated int
	_ = a.svc.DB.QueryRow(ctx, `select count(*),
 count(*) filter (where status='open'),
 count(*) filter (where status='resolved'),
 count(*) filter (where status='escalated')
 from axiom_conversations where agent_id=$1 and created_at >= now() - interval '30 days'`, agentID).
		Scan(&total, &open, &resolved, &escalated)
	snapshot["conversations_30d"] = map[string]int{"total": total, "open": open, "resolved": resolved, "escalated": escalated}

	var up, down, withSources, withoutSources int
	_ = a.svc.DB.QueryRow(ctx, `select
 count(*) filter (where m.feedback='up'),
 count(*) filter (where m.feedback='down'),
 count(*) filter (where coalesce(jsonb_array_length(m.sources),0) > 0),
 count(*) filter (where coalesce(jsonb_array_length(m.sources),0) = 0)
 from axiom_conversation_messages m join axiom_conversations c on c.id=m.conversation_id
 where c.agent_id=$1 and m.role='assistant' and c.created_at >= now() - interval '30 days'`, agentID).
		Scan(&up, &down, &withSources, &withoutSources)
	snapshot["feedback_30d"] = map[string]int{"up": up, "down": down}
	snapshot["grounded_30d"] = map[string]int{"with_sources": withSources, "without_sources": withoutSources}

	var sourceCount, sourceBytes, chunks int
	_ = a.svc.DB.QueryRow(ctx, `select count(*), coalesce(sum(octet_length(content)+octet_length(answer)),0), coalesce(sum(chunks),0)
 from axiom_sources where agent_id=$1`, agentID).Scan(&sourceCount, &sourceBytes, &chunks)
	snapshot["sources"] = map[string]int{"count": sourceCount, "bytes": sourceBytes, "vectors": chunks}

	var testCount int
	_ = a.svc.DB.QueryRow(ctx, `select count(*) from axiom_agent_tests where agent_id=$1`, agentID).Scan(&testCount)
	latestTests := map[string]any{"count": testCount}
	var suiteTotal, suitePassed int
	var suiteAt time.Time
	err = a.svc.DB.QueryRow(ctx, `select total,passed,created_at from axiom_agent_test_suites
 where agent_id=$1 order by created_at desc,id desc limit 1`, agentID).Scan(&suiteTotal, &suitePassed, &suiteAt)
	if err == nil {
		latestTests["latest_suite"] = map[string]any{"total": suiteTotal, "passed": suitePassed, "at": suiteAt.Format(time.RFC3339)}
	}
	snapshot["tests"] = latestTests

	var actionCount, integrationCount int
	_ = a.svc.DB.QueryRow(ctx, `select count(*) from axiom_agent_actions where agent_id=$1 and enabled`, agentID).Scan(&actionCount)
	_ = a.svc.DB.QueryRow(ctx, `select count(*) from axiom_agent_integrations where agent_id=$1 and enabled`, agentID).Scan(&integrationCount)
	snapshot["actions_enabled"] = actionCount
	snapshot["integrations_enabled"] = integrationCount

	var credits int64
	var workspaceID string
	_ = a.svc.DB.QueryRow(ctx, `select workspace_id::text from axiom_agents where id=$1`, agentID).Scan(&workspaceID)
	_ = a.svc.DB.QueryRow(ctx, `select coalesce(sum(amount),0) from axiom_credit_ledger
 where workspace_id=$1 and created_at >= date_trunc('month', now())`, workspaceID).Scan(&credits)
	snapshot["credits_this_month"] = credits
	var plan string
	_ = a.svc.DB.QueryRow(ctx, `select plan from axiom_workspaces where id=$1`, workspaceID).Scan(&plan)
	if limits, ok := planCatalog[plan]; ok {
		snapshot["plan"] = map[string]any{"name": plan, "credit_limit": limits.Credits, "agent_limit": limits.Agents, "seat_limit": limits.Seats}
	}
	usageRows, usageErr := a.svc.DB.Query(ctx, `select a.name, coalesce(sum(l.amount),0)::bigint,
 count(distinct l.conversation_id)::bigint
 from axiom_agents a
 left join axiom_credit_ledger l on l.agent_id=a.id and l.created_at >= date_trunc('month', now())
 where a.workspace_id=$1 group by a.id,a.name order by 2 desc`, workspaceID)
	if usageErr == nil {
		usage := make([]map[string]any, 0)
		for usageRows.Next() {
			var agentName string
			var used, chats int64
			if usageRows.Scan(&agentName, &used, &chats) == nil {
				usage = append(usage, map[string]any{"agent": agentName, "credits": used, "conversations": chats})
			}
		}
		usageRows.Close()
		snapshot["usage_by_agent"] = usage
	}

	recentRows, err := a.svc.DB.Query(ctx, `select title,status,channel,updated_at from axiom_conversations
 where agent_id=$1 order by updated_at desc limit 5`, agentID)
	if err == nil {
		recent := make([]map[string]string, 0, 5)
		for recentRows.Next() {
			var title, state, channel string
			var updated time.Time
			if recentRows.Scan(&title, &state, &channel, &updated) == nil {
				recent = append(recent, map[string]string{
					"title": truncateText(title, 100), "status": state, "channel": channel,
					"updated": updated.Format(time.RFC3339),
				})
			}
		}
		recentRows.Close()
		snapshot["recent_conversations"] = recent
	}

	encoded, err := json.Marshal(snapshot)
	if err != nil {
		return nil, huma.Error500InternalServerError("Could not prepare agent data", err)
	}
	system := `You are Axiom Backstage, the operations assistant for the customer-experience agent "` + name + `".
Answer questions about this agent using ONLY the snapshot below. Be concise (under 180 words), concrete, and suggest next steps.
If asked to change something, tell the operator exactly which page to use: Instructions, Data Sources, Actions, Procedures, Guardrails, Tests, Channels, Integrations, Analytics, or Helpdesk.
Never invent numbers. If the snapshot lacks the answer, say so and point to the right page.
Snapshot: ` + string(encoded)

	turns := []chatTurn{{Role: "system", Content: system}}
	turns = append(turns, messages...)
	out, err := completeChat(ctx, turns, 0.2)
	if err != nil {
		return nil, err
	}
	result := &backstageOutput{}
	result.Body.Reply = strings.TrimSpace(out.Body.Reply)
	return result, nil
}
